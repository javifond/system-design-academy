import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import {
  POLICIES,
  PRESETS as EVICTION_PRESETS,
  simulate as simulateEviction,
} from '../widgets/cache-eviction/model';
import { COPY as BREAKER_COPY } from '../widgets/circuit-breaker/copy';
import {
  DEFAULT_CONFIG,
  DOCUMENTED_DEFAULTS,
  PRESETS as BREAKER_PRESETS,
  simulate as simulateBreaker,
} from '../widgets/circuit-breaker/model';
import cachingCards from './flashcards/topics/caching-strategies-eviction';
import resiliencyCards from './flashcards/topics/resiliency-circuit-breakers';
import resiliencyQuiz from '../../archive/lessons-26/quizzes/resiliency-circuit-breakers';

const lesson = (file: string): string =>
  readFileSync(new URL(`../../archive/lessons-26/lessons/${file}`, import.meta.url), 'utf8');
const card = (cards: { id: string; front: string; back: string }[], id: string): string => {
  const found = cards.find((c) => c.id === id);
  return found ? `${found.front}\n${found.back}` : '';
};

const L1 = lesson('01-client-server-request-lifecycle.mdx');
const L7 = lesson('07-graphql-vs-grpc.mdx');
const L8 = lesson('08-api-gateways-bff.mdx');
const L19 = lesson('19-scaling-load-balancers.mdx');
const L20 = lesson('20-caching-strategies-eviction.mdx');
const L21 = lesson('21-availability-patterns.mdx');
const L22 = lesson('22-resiliency-circuit-breakers.mdx');
const WEEK_5 = [L19, L20, L21, L22];

describe('Review Focus 3: illustrative widget numbers vs documented defaults', () => {
  test('Lesson 22 states each Resilience4j default the widget records as documented', () => {
    expect(DOCUMENTED_DEFAULTS.failureRateThreshold).toBe(50);
    expect(L22).toMatch(/`failureRateThreshold` 50%/);
    expect(L22).toMatch(/`slidingWindowSize` of 100 calls/);
    expect(L22).toMatch(/`minimumNumberOfCalls` 100/);
    expect(L22).toMatch(/`waitDurationInOpenState` 60,000 ms \(60 s\)/);
    expect(DOCUMENTED_DEFAULTS.waitDurationInOpenStateMs).toBe(60_000);
    expect(L22).toMatch(/permittedNumberOfCallsInHalfOpenState<\/code> 10/);
    expect(DOCUMENTED_DEFAULTS.permittedNumberOfCallsInHalfOpenState).toBe(10);
    expect(L22).toMatch(/value: '50%; count-based window of 100 calls; minimum 100 calls'/);
    expect(L22).toMatch(/value: '60 s \(60,000 ms\) open; 10 permitted calls in half-open/);
    expect(card(resiliencyCards, 'l22-r4j-defaults')).toMatch(
      /50% failure threshold; count-based window of 100 calls; minimum 100 calls before judging; 60 s open; 10 trial calls/,
    );
  });

  test('the lesson and the widget both say the widget’s own numbers are illustrative and smaller', () => {
    expect(L22).toMatch(/The widget below uses smaller, illustrative values/);
    expect(BREAKER_COPY.defaults).toMatch(/^These settings are illustrative/);
    expect(DEFAULT_CONFIG.slidingWindowSize).toBeLessThan(DOCUMENTED_DEFAULTS.slidingWindowSize);
    expect(DEFAULT_CONFIG.minimumNumberOfCalls).toBeLessThan(
      DOCUMENTED_DEFAULTS.minimumNumberOfCalls,
    );
  });

  test('what Lesson 22 says the breaker presets do is what the model does', () => {
    const run = (id: string) => {
      const preset = BREAKER_PRESETS.find((p) => p.id === id);
      if (!preset) throw new Error(id);
      return simulateBreaker(DEFAULT_CONFIG, preset.scenario);
    };
    expect(L22).toMatch(/In \*\*Long outage\*\*, the breaker opens after five failures/);
    const outage = run('outage');
    const opensAt = outage.transitions[0]?.atMs ?? -1;
    expect(outage.calls.filter((c) => c.atMs <= opensAt && c.outcome === 'failure')).toHaveLength(
      5,
    );
    expect(L22).toMatch(/In \*\*Short blip\*\*, four failures in a window of ten stay under 50%/);
    const blip = run('blip');
    expect([blip.failures, blip.transitions.length]).toEqual([4, 0]);
  });
});

describe('Review Focus 1: what Lesson 20 says the eviction presets show', () => {
  const rates = (id: string) => {
    const preset = EVICTION_PRESETS.find((p) => p.id === id);
    if (!preset) throw new Error(id);
    return Object.fromEntries(
      POLICIES.map((p) => [p, simulateEviction(p, preset.capacity, preset.trace).hitRate]),
    );
  };

  test('A scan: LFU wins', () => {
    expect(L20).toMatch(/On \*\*A scan\*\*, LFU keeps the three popular keys and wins/);
    const r = rates('scan');
    expect(r['lfu']).toBeGreaterThan(Math.max(r['lru'] ?? 1, r['fifo'] ?? 1));
  });

  test('Popularity shifts: LRU and FIFO beat LFU', () => {
    expect(L20).toMatch(/On \*\*Popularity shifts\*\*.*LRU and FIFO win/);
    const r = rates('shift');
    expect(Math.min(r['lru'] ?? 0, r['fifo'] ?? 0)).toBeGreaterThan(r['lfu'] ?? 1);
  });

  test('Steady favourites: within a few points', () => {
    expect(L20).toMatch(/On \*\*Steady favourites\*\*, the three land within a few points/);
    const values = Object.values(rates('stable'));
    expect(Math.max(...values) - Math.min(...values)).toBeLessThanOrEqual(0.05);
  });

  test('no Week 5 text claims plain FIFO beats LRU, and the FIFO-based research is labelled as such', () => {
    for (const text of [...WEEK_5, card(cachingCards, 'l20-fifo-research')])
      expect(text).not.toMatch(/(?<!(claims that plain|show that) )FIFO (beats|outperforms) LRU/i);
    expect(L20).toMatch(/neither paper claims that plain FIFO beats LRU/);
  });
});

describe('Review Focus 4: retry and timeout advice agrees with Lessons 1, 7 and 8', () => {
  test('the 243× figure is three attempts at each of five layers, as in Lesson 1', () => {
    expect(L1).toMatch(/label: Retry amplification, up to 3 attempts at each of 5 layers/);
    expect(L22).toMatch(/label: Retry amplification, up to 3 attempts at each of 5 layers/);
    expect(L22).toMatch(/up to three attempts at each of five layers multiplies to 3⁵ = 243/);
    expect(card(resiliencyCards, 'l22-243')).toMatch(
      /up to three attempts at each of five layers is 3⁵ = 243/,
    );
    for (const text of WEEK_5) expect(text).not.toMatch(/three retries at each of five layers/i);
  });

  test('retries happen at one layer, as Lessons 1 and 8 say', () => {
    expect(L1).toMatch(/retrying at a single layer/);
    expect(L8).toMatch(/Retry at one layer/);
    expect(L22).toMatch(/\*\*Where to retry\.\*\* At one layer\./);
  });

  test('each layer’s timeout is shorter than its caller’s, as in Lesson 8, including the quiz’s budget', () => {
    expect(L8).toMatch(/give each layer a little less time than the layer calling it/);
    expect(L22).toMatch(/each layer gets a little less time than the layer calling it/);
    const budget =
      /The app waits (\d+) s; the gateway (\d+) s; the accounts service (\d+) s; each call to core banking (\d+) s/.exec(
        resiliencyQuiz.q3.modelAnswer,
      );
    const seconds = budget?.slice(1).map(Number) ?? [];
    expect(seconds).toHaveLength(4);
    expect(seconds).toEqual(seconds.toSorted((a, b) => b - a));
    expect(new Set(seconds).size).toBe(4);
  });

  test('gRPC deadlines and retries are described as Lesson 7 does', () => {
    expect(L7).toMatch(/“By default, gRPC does not set a deadline”/);
    expect(L22).toMatch(/Lesson 7 showed gRPC deadlines/);
    expect(L22).toMatch(/gRPC’s `UNAVAILABLE` \(Lesson 7\)/);
    // Lesson 7 gives gRPC’s retry jitter as 20%; Week 5 must not give another figure.
    for (const text of WEEK_5) expect(text).not.toMatch(/gRPC[^.]*jitter[^.]*\b(?!20)\d+%/);
  });

  test('retried writes need an idempotency key, as in Lessons 1 and 6', () => {
    expect(L22).toMatch(/writes carrying an idempotency key \(Lessons 1 and 6\)/);
    expect(card(resiliencyCards, 'l22-retry-what')).toMatch(/idempotency key/);
  });
});

describe('Week 5 numbers that appear twice agree', () => {
  test('static stability: 50% overprovisioning, each zone at about 66%', () => {
    expect(L21).toMatch(/we overprovision by 50 percent/);
    expect(L21).toMatch(/operating at only 66 percent/);
    expect(L21).toMatch(
      /value: 'Overprovision by 50%: each zone runs at about 66% of its tested load'/,
    );
  });

  test('shuffle sharding: 28 shards, 1\/28, 7× better', () => {
    expect(L21).toMatch(/there are 28 possible shuffle shards/);
    expect(L21).toMatch(
      /value: '28 shuffle shards: a problem reaches 1\/28 of customers, 7× better than 4 plain shards'/,
    );
  });

  test('Envoy’s panic threshold is 50% wherever it appears', () => {
    expect(L19).toMatch(/The default is 50%/);
    for (const text of WEEK_5) expect(text).not.toMatch(/panic threshold[^.]*\b(?!50)\d+%/);
  });

  test('Redis does not evict by default, in the lesson and the card', () => {
    expect(L20).toMatch(/`maxmemory-policy noeviction`/);
    expect(card(cachingCards, 'l20-redis-default')).toMatch(/`maxmemory-policy noeviction`/);
  });
});
