import { describe, expect, test } from 'vitest';
import {
  DEFAULT_CONFIG,
  DOCUMENTED_DEFAULTS,
  LIMITS,
  PRESETS,
  simulate,
  withoutBreaker,
  type BreakerConfig,
  type Scenario,
} from './model';

// A small breaker so every transition can be worked by hand: calls every 100 ms.
const SMALL: BreakerConfig = {
  failureRateThreshold: 50,
  slidingWindowSize: 4,
  minimumNumberOfCalls: 4,
  waitDurationInOpenStateMs: 500,
  permittedNumberOfCallsInHalfOpenState: 3,
};
const scenario = (
  durationMs: number,
  outages: Scenario['outages'],
  callIntervalMs = 100,
): Scenario => ({ callIntervalMs, durationMs, outages });

const outcomes = (config: BreakerConfig, s: Scenario) =>
  simulate(config, s).calls.map((c) => `${String(c.atMs)} ${c.state} ${c.outcome}`);

describe('the downstream', () => {
  test('calls start at 0 and come every interval until the duration ends', () => {
    const calls = simulate(SMALL, scenario(450, [])).calls;
    expect(calls.map((c) => c.atMs)).toEqual([0, 100, 200, 300, 400]);
  });

  test('a failure rate of 0.5 fails every second call in the outage, the same way every run', () => {
    const s = scenario(800, [{ fromMs: 200, toMs: 800, failureRate: 0.5 }]);
    const run = () => withoutBreaker(s).map((c) => c.outcome);
    expect(run()).toEqual([
      'success',
      'success',
      'success',
      'failure',
      'success',
      'failure',
      'success',
      'failure',
    ]);
    expect(run()).toEqual(run());
  });

  test('an outage covers calls from its start up to, but not including, its end', () => {
    const s = scenario(500, [{ fromMs: 100, toMs: 300, failureRate: 1 }]);
    expect(withoutBreaker(s).map((c) => c.outcome)).toEqual([
      'success',
      'failure',
      'failure',
      'success',
      'success',
    ]);
  });
});

describe('closed to open', () => {
  test('opens when the failure rate is exactly the threshold', () => {
    // Calls 0–300 alternate success, failure: 2 of 4 = 50%.
    const s = scenario(400, [{ fromMs: 0, toMs: 400, failureRate: 0.5 }]);
    expect(simulate(SMALL, s).transitions).toEqual([{ atMs: 300, from: 'closed', to: 'open' }]);
  });

  test('stays closed one point below it', () => {
    const s = scenario(400, [{ fromMs: 0, toMs: 400, failureRate: 0.5 }]);
    expect(simulate({ ...SMALL, failureRateThreshold: 51 }, s).transitions).toEqual([]);
  });

  test('computes no rate before the minimum number of calls: 9 failures of 9 do not open it', () => {
    const config = { ...SMALL, slidingWindowSize: 10, minimumNumberOfCalls: 10 };
    const nine = scenario(900, [{ fromMs: 0, toMs: 2000, failureRate: 1 }]);
    const result = simulate(config, nine);
    expect(result.transitions).toEqual([]);
    expect(result.calls.every((c) => c.state === 'closed' && c.outcome === 'failure')).toBe(true);
    // The tenth failure is the first time a rate is computed.
    const ten = scenario(1000, [{ fromMs: 0, toMs: 2000, failureRate: 1 }]);
    expect(simulate(config, ten).transitions).toEqual([{ atMs: 900, from: 'closed', to: 'open' }]);
  });

  test('judges only the last slidingWindowSize calls', () => {
    // Four successes then two failures: the window of 4 holds 2 failures of 4 at 500 ms.
    const s = scenario(600, [{ fromMs: 400, toMs: 600, failureRate: 1 }]);
    expect(simulate(SMALL, s).transitions).toEqual([{ atMs: 500, from: 'closed', to: 'open' }]);
    // With a window of 6, the same calls are 2 of 6, and it stays closed.
    const wide = { ...SMALL, slidingWindowSize: 6 };
    expect(simulate(wide, s).transitions).toEqual([]);
  });

  test('treats a minimum above the window size as the window size, as Resilience4j does', () => {
    const s = scenario(400, [{ fromMs: 0, toMs: 400, failureRate: 1 }]);
    const config = { ...SMALL, minimumNumberOfCalls: 50 };
    expect(simulate(config, s).transitions).toEqual([{ atMs: 300, from: 'closed', to: 'open' }]);
  });
});

describe('open to half-open', () => {
  // Opens at 300; the wait of 500 ms ends exactly at 800, when a call arrives.
  const opensAt300 = (extra: Scenario['outages'] = [], durationMs = 1000) =>
    scenario(durationMs, [{ fromMs: 0, toMs: 400, failureRate: 1 }, ...extra]);

  test('rejects calls while the wait runs, including a call exactly when it ends', () => {
    expect(outcomes(SMALL, opensAt300()).slice(3)).toEqual([
      '300 closed failure',
      '400 open rejected',
      '500 open rejected',
      '600 open rejected',
      '700 open rejected',
      '800 open rejected',
      '900 half-open success',
    ]);
  });

  test('moves to half-open on the first call after the wait, not on a timer', () => {
    expect(simulate(SMALL, opensAt300()).transitions).toEqual([
      { atMs: 300, from: 'closed', to: 'open' },
      { atMs: 900, from: 'open', to: 'half-open' },
    ]);
    // With calls every 700 ms the wait ends at 500 but no call arrives until 700, so it moves then.
    const sparse = scenario(2200, [{ fromMs: 0, toMs: 2200, failureRate: 1 }], 700);
    const config = { ...SMALL, slidingWindowSize: 1, minimumNumberOfCalls: 1 };
    expect(simulate(config, sparse).transitions.slice(0, 2)).toEqual([
      { atMs: 0, from: 'closed', to: 'open' },
      { atMs: 700, from: 'open', to: 'half-open' },
    ]);
  });
});

describe('half-open', () => {
  const opensAt300 = (extra: Scenario['outages'], durationMs = 1600) =>
    scenario(durationMs, [{ fromMs: 0, toMs: 400, failureRate: 1 }, ...extra]);

  test('a failure does not reopen it at once: it decides after the permitted calls', () => {
    // Trial calls at 900 (fails), 1000 and 1100 (succeed): 1 of 3 is below 50%, so it closes.
    const result = simulate(SMALL, opensAt300([{ fromMs: 900, toMs: 1000, failureRate: 1 }]));
    expect(result.transitions.slice(1)).toEqual([
      { atMs: 900, from: 'open', to: 'half-open' },
      { atMs: 1100, from: 'half-open', to: 'closed' },
    ]);
    expect(result.calls.find((c) => c.atMs === 1000)?.state).toBe('half-open');
  });

  test('reopens when the trial calls reach the threshold, and the wait starts again', () => {
    // Trial calls at 900 and 1000 fail, 1100 succeeds: 2 of 3 reopens at 1100, wait until 1600.
    const result = simulate(SMALL, opensAt300([{ fromMs: 900, toMs: 1100, failureRate: 1 }], 1800));
    expect(result.transitions.slice(1)).toEqual([
      { atMs: 900, from: 'open', to: 'half-open' },
      { atMs: 1100, from: 'half-open', to: 'open' },
      { atMs: 1700, from: 'open', to: 'half-open' },
    ]);
    expect(result.calls.find((c) => c.atMs === 1600)?.outcome).toBe('rejected');
  });

  test('closing starts a fresh window: old failures do not count against it', () => {
    // Closes at 1100; one failure at 1200 is 1 call of a minimum of 4, so it stays closed.
    const result = simulate(
      SMALL,
      opensAt300([{ fromMs: 1200, toMs: 1300, failureRate: 1 }], 1500),
    );
    expect(result.transitions.at(-1)).toEqual({ atMs: 1100, from: 'half-open', to: 'closed' });
    expect(result.calls.at(-1)?.state).toBe('closed');
  });
});

describe('what reaches the downstream', () => {
  test('with no outage nothing is rejected and nothing changes state', () => {
    const result = simulate(DEFAULT_CONFIG, scenario(60_000, [], 500));
    expect(result.rejected).toBe(0);
    expect(result.transitions).toEqual([]);
    expect(result.downstreamCalls).toBe(120);
  });

  test('rejected calls never reach the downstream count', () => {
    for (const preset of PRESETS) {
      const result = simulate(DEFAULT_CONFIG, preset.scenario);
      const reached = result.calls.filter((c) => c.outcome !== 'rejected').length;
      expect(result.downstreamCalls).toBe(reached);
      expect(result.rejected).toBe(result.calls.length - reached);
      expect(result.failures).toBe(result.calls.filter((c) => c.outcome === 'failure').length);
    }
  });

  test('a call the breaker lets through has the outcome it would have had without one', () => {
    for (const preset of PRESETS) {
      const bare = withoutBreaker(preset.scenario);
      simulate(DEFAULT_CONFIG, preset.scenario).calls.forEach((call, i) => {
        if (call.outcome !== 'rejected') expect(call.outcome).toBe(bare[i]?.outcome);
      });
    }
  });
});

describe('defaults and presets', () => {
  test('the documented Resilience4j defaults are recorded as the docs state them', () => {
    expect(DOCUMENTED_DEFAULTS).toEqual({
      failureRateThreshold: 50,
      slidingWindowSize: 100,
      minimumNumberOfCalls: 100,
      waitDurationInOpenStateMs: 60_000,
      permittedNumberOfCallsInHalfOpenState: 10,
    });
  });

  test('the widget’s own defaults are smaller, for readability, and inside the control limits', () => {
    expect(DEFAULT_CONFIG.slidingWindowSize).toBeLessThan(DOCUMENTED_DEFAULTS.slidingWindowSize);
    expect(DEFAULT_CONFIG.waitDurationInOpenStateMs).toBeLessThan(
      DOCUMENTED_DEFAULTS.waitDurationInOpenStateMs,
    );
    for (const [name, value] of Object.entries(DEFAULT_CONFIG)) {
      const limit = LIMITS[name as keyof BreakerConfig];
      expect(value).toBeGreaterThanOrEqual(limit.min);
      expect(value).toBeLessThanOrEqual(limit.max);
    }
  });

  const run = (id: string) => {
    const preset = PRESETS.find((p) => p.id === id);
    if (!preset) throw new Error(`no preset ${id}`);
    return {
      result: simulate(DEFAULT_CONFIG, preset.scenario),
      bare: withoutBreaker(preset.scenario),
    };
  };

  test('blip: a short outage never opens the breaker', () => {
    const { result } = run('blip');
    expect(result.transitions).toEqual([]);
    expect(result.rejected).toBe(0);
    expect(result.failures).toBeGreaterThan(0);
  });

  test('outage: a long outage opens it, it probes, and it closes after recovery, sparing most failing calls', () => {
    const { result, bare } = run('outage');
    const kinds = result.transitions.map((t) => `${t.from}>${t.to}`);
    expect(kinds[0]).toBe('closed>open');
    expect(kinds).toContain('half-open>open');
    expect(kinds.at(-1)).toBe('half-open>closed');
    const bareFailures = bare.filter((c) => c.outcome === 'failure').length;
    expect(result.failures).toBeLessThan(bareFailures / 3);
    expect(result.calls.at(-1)?.state).toBe('closed');
  });

  test('flapping: a dependency that keeps failing and recovering opens and closes it repeatedly', () => {
    const { result } = run('flapping');
    const kinds = result.transitions.map((t) => `${t.from}>${t.to}`);
    expect(kinds.filter((k) => k === 'closed>open').length).toBeGreaterThanOrEqual(3);
    expect(kinds.filter((k) => k === 'half-open>closed').length).toBeGreaterThanOrEqual(2);
  });
});
