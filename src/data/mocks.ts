import type { CourseSlug } from './curriculum';
import { MOCKS_WEEK_3 } from './mocks-week-3';
import { MOCKS_WEEK_4 } from './mocks-week-4';
import { MOCKS_WEEK_5 } from './mocks-week-5';
import { MOCKS_WEEK_6 } from './mocks-week-6';
import { MockSchema, type Mock } from './schemas';

const HLD_PHASES = [
  {
    id: 'requirements',
    name: 'Requirements',
    minutes: 5,
    guidance:
      'Pin down what is in scope and what is not, who publishes updates, how events are ordered and corrected, the latency target and which clients matter. Say what you will leave out.',
  },
  {
    id: 'estimation',
    name: 'Estimation',
    minutes: 5,
    guidance:
      'Peak concurrent connections, messages per second after fan-out, egress bandwidth from an assumed message size, and the burst at kick-off or after a goal. Round hard and say each assumption aloud.',
  },
  {
    id: 'api-data-model',
    name: 'API and data model',
    minutes: 10,
    guidance:
      'The publish path, what a client fetches when it joins (a snapshot) and how it receives live updates, and the event record: match, sequence number, type, payload and a version for corrections.',
  },
  {
    id: 'high-level-design',
    name: 'High-level design',
    minutes: 10,
    guidance:
      'Ingest, validate and order, store, fan out. Choose the client transport and justify it against the alternatives. Show where the CDN, load balancers and a publish/subscribe tier sit.',
  },
  {
    id: 'deep-dive',
    name: 'Deep dive',
    minutes: 10,
    guidance:
      'Take the riskiest part and go deep: fan-out to millions of open connections, a reconnect storm after a network blip, resuming without missing events, or ordering and corrections.',
  },
  {
    id: 'wrap-up',
    name: 'Wrap-up',
    minutes: 5,
    guidance:
      'Recap the design in a minute, name the two or three trade-offs you made and what you would monitor or build next.',
  },
];

const DRAFT: Mock[] = [
  {
    id: 'live-match-updates',
    kind: 'hld',
    title: 'Live match updates for a sports app',
    prompt:
      'Design live updates for a sports app. During a match, fans see the score, match events (goals, cards, substitutions) and a running commentary, on the web, iOS and Android. Updates come from an official data provider’s feed and from your own editors, who sometimes correct mistakes.',
    scale:
      'Hypothetical scale for this exercise: 20 million registered users; a final draws 5 million concurrent viewers; a match produces about 2,000 events and commentary lines over two hours, arriving in bursts. Target: 99% of updates on screen within 2 seconds of being published.',
    bestAfterWeek: 1,
    phases: HLD_PHASES,
    rubric: [
      {
        id: 'scope',
        criterion:
          'Clarified scope, ordering and correction of events, and the latency target before designing',
        points: 1,
      },
      {
        id: 'estimate',
        criterion:
          'Estimated peak connections, fan-out messages per second and egress bandwidth, with stated assumptions',
        points: 2,
      },
      {
        id: 'snapshot',
        criterion:
          'Separated the join snapshot (cacheable, for example at a CDN) from the live stream',
        points: 1,
      },
      {
        id: 'transport',
        criterion:
          'Chose a transport (SSE, WebSockets or polling) and justified it against the alternatives for one-way updates',
        points: 2,
      },
      {
        id: 'fan-out',
        criterion:
          'Sized a fan-out tier: connection servers fed by publish/subscribe, scaled separately from ingest',
        points: 2,
      },
      {
        id: 'resume',
        criterion:
          'Handled reconnects: sequence numbers or `Last-Event-ID` to resume, and jittered backoff to avoid a reconnect storm',
        points: 2,
      },
      {
        id: 'degrade',
        criterion:
          'Planned degradation: clients fall back to polling a cached snapshot when the push tier is overloaded',
        points: 1,
      },
      {
        id: 'observe',
        criterion:
          'Named an SLI for delivery latency (published to on screen) and how it would be measured',
        points: 1,
      },
    ],
    followUps: [
      'A goal is scored and 5 million phones drop their connections at the same moment. Walk me through the next 30 seconds.',
      'An editor reverses a goal that was wrongly awarded. How does every client end up with the right score?',
      'How would you add live betting odds, where a stale price costs money?',
      'What changes if the audience grows to 50 million concurrent viewers?',
    ],
  },
  {
    id: 'rate-limiter',
    kind: 'lld',
    title: 'A rate limiter library in TypeScript',
    prompt:
      'Design, and partly implement, an in-process rate limiter library in TypeScript that an API gateway or a Node.js service can use to enforce limits such as “100 requests per minute per API key, with bursts of up to 20”. Callers ask before doing the work and learn whether the request may go ahead and, if not, how long to wait.',
    scale:
      'Hypothetical scale for this exercise: one process handles up to 5,000 requests per second across about 50,000 distinct keys a day.',
    bestAfterWeek: 1,
    phases: [
      {
        id: 'clarify',
        name: 'Clarify',
        minutes: 5,
        guidance:
          'Limits per key or global? Burst allowance? Do some calls cost more than others? What does the caller do when refused (`429` with `Retry-After`)? One process now, many later?',
      },
      {
        id: 'public-api',
        name: 'Public API and types',
        minutes: 10,
        guidance:
          'Write the public types first: the configuration, the one method callers use and its result. Keep it small and hard to misuse.',
      },
      {
        id: 'class-design',
        name: 'Class design',
        minutes: 10,
        guidance:
          'Choose an algorithm (token bucket, fixed window, sliding window) and justify it. Sketch the classes: where per-key state lives, how time is supplied and how idle keys are evicted.',
      },
      {
        id: 'core-logic',
        name: 'Core logic in code',
        minutes: 10,
        guidance:
          'Write the core method in TypeScript: refill lazily from elapsed time, spend tokens, and work out the wait when refusing. No timer per key.',
      },
      {
        id: 'tests',
        name: 'Tests and edge cases',
        minutes: 5,
        guidance:
          'List the tests: a burst then a refusal, refill after waiting, a cost larger than the bucket, many keys, a clock that stands still or goes backwards.',
      },
      {
        id: 'wrap-up',
        name: 'Wrap-up and extensions',
        minutes: 5,
        guidance:
          'Explain how you would share limits across many gateway instances, and what that would cost you.',
      },
    ],
    rubric: [
      {
        id: 'requirements',
        criterion:
          'Clarified per-key limits, bursts, per-call cost and what the caller does when refused',
        points: 1,
      },
      {
        id: 'api',
        criterion:
          'Small typed public API: one method that returns whether the call is allowed and how long to wait',
        points: 2,
      },
      {
        id: 'algorithm',
        criterion:
          'Chose an algorithm and explained its trade-off against at least one alternative',
        points: 2,
      },
      {
        id: 'clock',
        criterion: 'Injected the clock so behaviour is deterministic in tests',
        points: 1,
      },
      {
        id: 'refill',
        criterion:
          'Correct lazy refill: tokens = min(capacity, tokens + elapsed × rate), with no per-key timers',
        points: 2,
      },
      {
        id: 'memory',
        criterion:
          'Bounded memory: idle keys are evicted (a key whose bucket would be full again carries no state)',
        points: 1,
      },
      {
        id: 'tests',
        criterion:
          'Named tests for bursts, refill, oversized cost, a clock going backwards and many keys',
        points: 1,
      },
      {
        id: 'distributed',
        criterion:
          'Discussed limits across instances: a shared store with atomic updates, or local limits with approximate totals',
        points: 2,
      },
    ],
    followUps: [
      'Twenty gateway instances must share one limit per customer. What do you build, and what happens when the shared store is slow?',
      'The server’s clock jumps back by ten seconds. What does your limiter do?',
      'Product wants different limits per pricing plan, changeable without a deploy. What changes?',
      'When would you pick a sliding window counter over a token bucket?',
    ],
  },
];

export const MOCKS: readonly Mock[] = MockSchema.array()
  .refine((mocks) => new Set(mocks.map((m) => m.id)).size === mocks.length, {
    error: 'Mock ids must be unique',
  })
  .parse([...DRAFT, ...MOCKS_WEEK_3, ...MOCKS_WEEK_4, ...MOCKS_WEEK_5, ...MOCKS_WEEK_6]);

/** A course's mock interviews. Only foundations has some; a course without any has no mock page. */
export function mocksFor(course: CourseSlug): readonly Mock[] {
  return course === 'foundations' ? MOCKS : [];
}
