import type { Mock } from './schemas';

/** Week 6 mock interviews. Kept in its own file so parallel weeks don't edit the same lines. */
export const MOCKS_WEEK_6: Mock[] = [
  {
    id: 'notification-service',
    kind: 'hld',
    title: 'A notification service (push, email, SMS)',
    prompt:
      'Design a notification service for a marketplace app. Other services call it to tell a user about an order update, a message from a seller, a price drop or a security alert. It delivers by push notification to the iOS and Android apps, by email and by SMS, following each user’s preferences. Security alerts must arrive even when everything else is switched off; a marketing message must never arrive twice, or at 3 a.m. in the user’s time zone.',
    scale:
      'Hypothetical scale for this exercise: 30 million users; 50 million notifications on a normal day, plus marketing campaigns that send 10 million within an hour; security alerts delivered within 30 seconds at the 99th percentile. The email and SMS providers each rate-limit you and fail now and then.',
    bestAfterWeek: 6,
    phases: [
      {
        id: 'requirements',
        name: 'Requirements',
        minutes: 5,
        guidance:
          'Pin down the channels and notification types, who decides which channel (the sender or the user’s preferences), priorities (a security alert against a campaign), the guarantee each type needs, quiet hours and time zones, and what “delivered” means on each channel. Say what you leave out, such as an in-app inbox.',
      },
      {
        id: 'estimation',
        name: 'Estimation',
        minutes: 5,
        guidance:
          'Average and peak sends per second, split by channel; the campaign burst; how deep a queue gets while a provider is slow (arrival rate minus drain rate, times how long it lasts); storage for delivery records kept for a set period. Round hard and say each assumption aloud.',
      },
      {
        id: 'api-data-model',
        name: 'API and data model',
        minutes: 10,
        guidance:
          'The send call other services make: user, notification type, template and data, priority and an idempotency key. Preferences per user, type and channel, with quiet hours and a time zone. A delivery record per attempt: notification, channel, provider, status, attempt count and the provider’s message ID.',
      },
      {
        id: 'high-level-design',
        name: 'High-level design',
        minutes: 10,
        guidance:
          'Accept and validate, apply preferences and quiet hours, render the template, then a queue per channel and priority feeding channel workers that call the providers. Show where retries, the dead-letter queue, provider delivery callbacks and the record of what was sent sit.',
      },
      {
        id: 'deep-dive',
        name: 'Deep dive',
        minutes: 10,
        guidance:
          'Take the riskiest part and go deep: a worker that crashes between sending and recording, and how close you can get to notifying once; a campaign that must not delay security alerts; an email provider outage and failing over to another; provider rate limits and per-user limits; scheduling around quiet hours across time zones.',
      },
      {
        id: 'wrap-up',
        name: 'Wrap-up',
        minutes: 5,
        guidance:
          'Recap the design in a minute, name the trade-offs (at-least-once delivery with de-duplication rather than exactly once; isolation per channel and priority), and what you would monitor: queue lag per channel, provider error rates, and time from request to delivery.',
      },
    ],
    rubric: [
      {
        id: 'channel-queues',
        criterion:
          'A queue per channel (and priority), each with retries, exponential backoff with jitter, and a dead-letter queue for messages that keep failing',
        points: 2,
      },
      {
        id: 'dedupe',
        criterion:
          'Idempotency keys on the send call, and a key derived from the message ID passed to each provider that accepts one; minimises duplicates; names the window between send and record, where a crashed worker can notify twice (send first) or not at all (record first); says delivery is at least once',
        points: 2,
      },
      {
        id: 'preferences',
        criterion:
          'Preferences per type and channel, quiet hours in the user’s time zone, rate limits per user, and security alerts that ignore marketing opt-outs',
        points: 2,
      },
      {
        id: 'providers',
        criterion:
          'Provider failover for email and SMS, and back-pressure: workers slow down when a provider rate-limits, and queues absorb the burst instead of dropping it',
        points: 2,
      },
      {
        id: 'priority',
        criterion:
          'Isolates priorities, so a 10-million-message campaign cannot delay security alerts',
        points: 1,
      },
      {
        id: 'observe',
        criterion:
          'Measures queue lag per channel, provider error rates and time from request to delivery, using provider delivery receipts where they exist',
        points: 1,
      },
    ],
    followUps: [
      'A worker sends an SMS, then crashes before recording that it did. What happens when the message is retried, and how close can you get to exactly once?',
      'Your email provider returns errors for 20 minutes in the middle of a campaign. Walk me through what the queues, retries and failover do, and what users finally receive.',
      'Marketing wants a campaign to land at 9 a.m. in every time zone. How do you schedule it without starving security alerts?',
      'A user unsubscribes while a campaign message for them is already queued. How do you make sure the unsubscribe is honoured?',
    ],
  },
  {
    id: 'event-bus',
    kind: 'lld',
    title: 'A typed in-process event bus in TypeScript',
    prompt:
      'Design, and partly implement, a typed in-process event bus for a large frontend app or a Node.js service. Modules publish events such as `cart:item-added` with a payload, and other modules subscribe without importing each other. The compiler must reject a misspelled event name or a payload of the wrong shape, and a subscriber that throws must not break the others.',
    scale:
      'Hypothetical scale for this exercise: about 60 event types, up to 200 subscribers alive at once in a long-lived single-page app, and screens that mount and unmount their subscribers many times a session.',
    bestAfterWeek: 6,
    phases: [
      {
        id: 'clarify',
        name: 'Clarify',
        minutes: 5,
        guidance:
          'Synchronous or asynchronous delivery? Does `emit` wait for async handlers? What happens when a handler throws? Is order guaranteed, and in what sense? Wildcards, or replay of past events? One bus or several?',
      },
      {
        id: 'public-api',
        name: 'Public API and types',
        minutes: 10,
        guidance:
          'Write the types first: an event map from names to payload types, and `on`, `once` and `emit`, generic over that map so names and payloads are checked. Decide whether `on` returns an unsubscribe function or you add `off`.',
      },
      {
        id: 'class-design',
        name: 'Class design',
        minutes: 10,
        guidance:
          'Where handlers live (a map from event name to a set of handlers), what happens if a handler unsubscribes during an emit, and how errors are reported: an error callback, never a swallowed exception. Decide whether async handlers are awaited.',
      },
      {
        id: 'core-logic',
        name: 'Core logic in code',
        minutes: 10,
        guidance:
          'Write `on` returning an unsubscribe function, and `emit`: copy the handler list before calling it, catch and report each handler’s error, and return or await as you decided.',
      },
      {
        id: 'tests',
        name: 'Tests and edge cases',
        minutes: 5,
        guidance:
          'List the tests: a compile-time test that a wrong name or payload fails (`// @ts-expect-error`), delivery order, a throwing handler, unsubscribing inside a handler, `once`, and no handlers left after a screen unmounts.',
      },
      {
        id: 'wrap-up',
        name: 'Wrap-up and extensions',
        minutes: 5,
        guidance:
          'Explain how you would find leaked subscriptions in a long-lived page, and when an in-process bus is the wrong tool compared with direct calls, or with a real message broker between services (Lesson 24).',
      },
    ],
    rubric: [
      {
        id: 'typed-map',
        criterion:
          'Type-safe event map with generics: a wrong event name or payload shape fails to compile',
        points: 2,
      },
      {
        id: 'unsubscribe',
        criterion:
          '`on` returns an unsubscribe function (or `off` exists), `once` removes itself, and nothing leaks when a subscriber unmounts',
        points: 2,
      },
      {
        id: 'isolation',
        criterion:
          'One handler’s error does not stop the others: errors are caught per handler and reported, not swallowed',
        points: 2,
      },
      {
        id: 'async-order',
        criterion:
          'States the ordering guarantee (subscription order, within one emit) and how async handlers behave: whether `emit` awaits them and whether a slow one delays the rest',
        points: 2,
      },
      {
        id: 'snapshot',
        criterion:
          'Copies the handler list before calling it, so subscribing or unsubscribing during an emit is safe',
        points: 1,
      },
      {
        id: 'tests',
        criterion: 'Covers the edge cases in tests, including a compile-time test for the types',
        points: 1,
      },
    ],
    followUps: [
      'A handler emits another event while the first is still being delivered. What order do subscribers see, and is that what callers expect?',
      'Two teams want every event, for logging and analytics. How would you add wildcards without losing type safety?',
      'When would you replace this bus with direct function calls, and when with a real message broker between services?',
      'How would you make it impossible for a React component to leak a subscription?',
    ],
  },
];
