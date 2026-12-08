// Lesson 22 widget model: a count-based circuit breaker in the style of Resilience4j, replayed over a
// deterministic stream of calls to a dependency that has outages.

export type BreakerState = 'closed' | 'open' | 'half-open';
export type Outcome = 'success' | 'failure' | 'rejected';

export interface BreakerConfig {
  /** Percentage of failed calls in the window at or above which the breaker opens. */
  failureRateThreshold: number;
  /** How many of the most recent calls the closed breaker judges (a count-based window). */
  slidingWindowSize: number;
  /** Calls that must be recorded before a failure rate is computed at all. */
  minimumNumberOfCalls: number;
  /** How long the breaker stays open before it lets a trial call through. */
  waitDurationInOpenStateMs: number;
  /** Trial calls in half-open; the breaker decides once they have all completed. */
  permittedNumberOfCallsInHalfOpenState: number;
}

export interface Scenario {
  callIntervalMs: number;
  durationMs: number;
  /** Each outage fails a share of the calls from `fromMs` up to, not including, `toMs`. */
  outages: { fromMs: number; toMs: number; failureRate: number }[];
}

export interface Call {
  atMs: number;
  outcome: Outcome;
  /** The state that handled the call, after any move from open to half-open that the call caused. */
  state: BreakerState;
}

export interface Transition {
  atMs: number;
  from: BreakerState;
  to: BreakerState;
}

export interface BreakerResult {
  calls: Call[];
  transitions: Transition[];
  /** Calls that reached the dependency. */
  downstreamCalls: number;
  /** Calls that reached the dependency and failed. */
  failures: number;
  /** Calls the breaker refused without calling the dependency. */
  rejected: number;
}

/** Resilience4j’s documented defaults (count-based window). */
export const DOCUMENTED_DEFAULTS: BreakerConfig = {
  failureRateThreshold: 50,
  slidingWindowSize: 100,
  minimumNumberOfCalls: 100,
  waitDurationInOpenStateMs: 60_000,
  permittedNumberOfCallsInHalfOpenState: 10,
};

/** The widget’s defaults: illustrative, smaller than the documented ones so a minute of calls shows every state. */
export const DEFAULT_CONFIG: BreakerConfig = {
  failureRateThreshold: 50,
  slidingWindowSize: 10,
  minimumNumberOfCalls: 5,
  waitDurationInOpenStateMs: 5_000,
  permittedNumberOfCallsInHalfOpenState: 3,
};

export const LIMITS: Record<keyof BreakerConfig, { min: number; max: number; step: number }> = {
  failureRateThreshold: { min: 10, max: 100, step: 5 },
  slidingWindowSize: { min: 2, max: 20, step: 1 },
  minimumNumberOfCalls: { min: 1, max: 20, step: 1 },
  waitDurationInOpenStateMs: { min: 1_000, max: 15_000, step: 500 },
  permittedNumberOfCallsInHalfOpenState: { min: 1, max: 10, step: 1 },
};

/** Call times: 0, interval, 2 × interval, … while before the end of the scenario. */
function callTimes(scenario: Scenario): number[] {
  if (scenario.callIntervalMs <= 0) throw new RangeError('callIntervalMs must be positive');
  const times: number[] = [];
  for (let at = 0; at < scenario.durationMs; at += scenario.callIntervalMs) times.push(at);
  return times;
}

/**
 * What the dependency does with each call if it receives it. Inside an outage the n-th call fails
 * when floor(n × rate) goes up, so a rate of 0.5 fails the 2nd, 4th, 6th… call: repeatable, and
 * spread evenly. Calls are counted whether or not a breaker lets them through, so a call the
 * breaker passes has the same outcome it would have had without one.
 */
export function withoutBreaker(
  scenario: Scenario,
): { atMs: number; outcome: 'success' | 'failure' }[] {
  const seen = new Map<number, number>();
  return callTimes(scenario).map((atMs) => {
    const index = scenario.outages.findIndex((o) => atMs >= o.fromMs && atMs < o.toMs);
    const outage = scenario.outages[index];
    if (!outage) return { atMs, outcome: 'success' };
    const n = (seen.get(index) ?? 0) + 1;
    seen.set(index, n);
    const fails = Math.floor(n * outage.failureRate) > Math.floor((n - 1) * outage.failureRate);
    return { atMs, outcome: fails ? 'failure' : 'success' };
  });
}

export function simulate(config: BreakerConfig, scenario: Scenario): BreakerResult {
  // Resilience4j: with a count-based window, a minimum above the window size is the window size.
  const minimum = Math.min(config.minimumNumberOfCalls, config.slidingWindowSize);
  // Widened on purpose: `move` changes it inside a closure, which narrowing cannot see.
  let state = 'closed' as BreakerState;
  let window: boolean[] = []; // true = failure; the closed state’s most recent calls
  let trials: boolean[] = []; // half-open trial outcomes
  let retryAfterMs = 0;
  const calls: Call[] = [];
  const transitions: Transition[] = [];

  const move = (atMs: number, to: BreakerState): void => {
    transitions.push({ atMs, from: state, to });
    state = to;
    if (to === 'closed') window = []; // a fresh window each time it closes
    if (to === 'half-open') trials = [];
    if (to === 'open') retryAfterMs = atMs + config.waitDurationInOpenStateMs;
  };
  const rate = (outcomes: readonly boolean[]): number =>
    (outcomes.filter(Boolean).length / outcomes.length) * 100;

  for (const { atMs, outcome } of withoutBreaker(scenario)) {
    // Open: only a call strictly after the wait moves it to half-open (Resilience4j’s `isAfter`).
    if (state === 'open') {
      if (atMs <= retryAfterMs) {
        calls.push({ atMs, outcome: 'rejected', state });
        continue;
      }
      move(atMs, 'half-open');
    }
    calls.push({ atMs, outcome, state });
    const failed = outcome === 'failure';

    if (state === 'closed') {
      window = [...window, failed].slice(-config.slidingWindowSize);
      if (window.length >= minimum && rate(window) >= config.failureRateThreshold)
        move(atMs, 'open');
    } else {
      trials = [...trials, failed];
      if (trials.length >= config.permittedNumberOfCallsInHalfOpenState)
        move(atMs, rate(trials) >= config.failureRateThreshold ? 'open' : 'closed');
    }
  }

  const downstream = calls.filter((c) => c.outcome !== 'rejected');
  return {
    calls,
    transitions,
    downstreamCalls: downstream.length,
    failures: downstream.filter((c) => c.outcome === 'failure').length,
    rejected: calls.length - downstream.length,
  };
}

export interface Preset {
  id: 'blip' | 'outage' | 'flapping';
  label: string;
  scenario: Scenario;
}

const MINUTE = { callIntervalMs: 500, durationMs: 60_000 };

export const PRESETS: readonly Preset[] = [
  {
    id: 'blip',
    label: 'Short blip',
    scenario: { ...MINUTE, outages: [{ fromMs: 20_000, toMs: 22_000, failureRate: 1 }] },
  },
  {
    id: 'outage',
    label: 'Long outage',
    scenario: { ...MINUTE, outages: [{ fromMs: 10_000, toMs: 40_000, failureRate: 1 }] },
  },
  {
    id: 'flapping',
    label: 'Flapping dependency',
    scenario: {
      ...MINUTE,
      outages: [
        { fromMs: 8_000, toMs: 12_000, failureRate: 1 },
        { fromMs: 20_000, toMs: 24_000, failureRate: 1 },
        { fromMs: 32_000, toMs: 36_000, failureRate: 1 },
        { fromMs: 44_000, toMs: 48_000, failureRate: 1 },
      ],
    },
  },
];
