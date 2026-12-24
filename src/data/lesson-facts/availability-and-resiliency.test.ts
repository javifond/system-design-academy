import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { COPY } from '../../widgets/circuit-breaker/copy';
import {
  DEFAULT_CONFIG,
  DOCUMENTED_DEFAULTS,
  PRESETS,
  simulate,
} from '../../widgets/circuit-breaker/model';
import availabilityCards from '../flashcards/topics/availability-patterns';
import resiliencyCards from '../flashcards/topics/resiliency-circuit-breakers';

const LESSON = readFileSync(
  new URL('../../content/lessons/foundations/07-availability-and-resiliency.mdx', import.meta.url),
  'utf8',
);
const card = (cards: { id: string; back: string }[], id: string): string =>
  cards.find((c) => c.id === id)?.back ?? '';

describe('circuit breaker: lesson, widget and card agree', () => {
  test('Resilience4j’s documented defaults', () => {
    expect(DOCUMENTED_DEFAULTS).toMatchObject({
      failureRateThreshold: 50,
      slidingWindowSize: 100,
      minimumNumberOfCalls: 100,
      waitDurationInOpenStateMs: 60_000,
      permittedNumberOfCallsInHalfOpenState: 10,
    });
    expect(LESSON).toMatch(
      /50% failure rate, a count-based window of 100 calls, a minimum of 100 calls before judging, 60 seconds open, and 10 trial calls/,
    );
    expect(card(resiliencyCards, 'l22-r4j-defaults')).toMatch(/minimum 100 calls before judging/);
  });

  test('the minimum only delays the first judgement; a full window opens on the 50th failure', () => {
    const outageFromMs = 200_000;
    const result = simulate(DOCUMENTED_DEFAULTS, {
      callIntervalMs: 2_000,
      durationMs: 400_000,
      outages: [{ fromMs: outageFromMs, toMs: 400_000, failureRate: 1 }],
    });
    expect(result.transitions[0]?.atMs).toBe(outageFromMs + 98_000);
    expect(LESSON).toMatch(/only delays the first judgement/);
    expect(LESSON).toMatch(/at 30 calls a minute the 50th failure comes 98 seconds/);
    expect(LESSON).toMatch(/time-based window whose minimum exceeds/);
  });

  test('what the lesson says the presets do is what the model does', () => {
    const run = (id: string) => {
      const preset = PRESETS.find((p) => p.id === id);
      if (!preset) throw new Error(id);
      return simulate(DEFAULT_CONFIG, preset.scenario);
    };
    expect(LESSON).toMatch(/uses smaller, illustrative values/);
    expect(COPY.defaults).toMatch(/^These settings are illustrative/);
    expect(LESSON).toMatch(/In \*\*Long outage\*\*, the breaker opens after five failures/);
    const outage = run('outage');
    const opensAt = outage.transitions[0]?.atMs ?? -1;
    expect(outage.calls.filter((c) => c.atMs <= opensAt && c.outcome === 'failure')).toHaveLength(
      5,
    );
    expect(LESSON).toMatch(
      /In \*\*Short blip\*\*, four failures in a window of ten stay under 50%/,
    );
    const blip = run('blip');
    expect([blip.failures, blip.transitions.length]).toEqual([4, 0]);
  });
});

describe('retries and timeouts', () => {
  test('243× is up to three attempts, not three retries, at each of five layers', () => {
    expect(LESSON).toMatch(/Up to three attempts at each of five layers is 3⁵ = 243/);
    expect(LESSON).not.toMatch(/three retries at each of five layers/i);
    expect(card(resiliencyCards, 'l22-243')).toMatch(/3⁵ = 243/);
  });

  test('one layer, safe requests only, and each layer’s timeout below its caller’s', () => {
    expect(LESSON).toMatch(/\*\*Where:\*\* one layer/);
    expect(LESSON).toMatch(/writes with an idempotency key/);
    expect(LESSON).toMatch(/a little less time than its caller/);
  });

  test('a 503 is retried after its Retry-After, unless that passes the deadline', () => {
    expect(LESSON).toMatch(/a `503` after its `Retry-After`/);
    expect(LESSON).toMatch(/`Retry-After` beyond your deadline/);
  });

  test('a bulkhead caps calls in flight; a rate needs a rate limiter', () => {
    expect(LESSON).toMatch(/calls in flight, not calls per second/);
  });
});

describe('redundancy and containment', () => {
  test('static stability: 50% overprovisioning, each zone at about 66%', () => {
    expect(LESSON).toMatch(/overprovisions by 50%, so each runs at about 66% of its tested load/);
  });

  test('shuffle sharding spares customers on other pairs, not every other customer', () => {
    for (const text of [LESSON, card(availabilityCards, 'l21-shuffle')]) {
      expect(text).toMatch(/1\/28/);
      expect(text).toMatch(/same pair/);
      expect(text).toMatch(/different pair/);
      expect(text).not.toMatch(/any other customer shares at most one/);
    }
  });

  test('pilot light and warm standby lean on the control plane, marked as our inference', () => {
    expect(LESSON).toMatch(
      /Our inference: starting a pilot light and scaling a warm standby break this rule/,
    );
  });
});
