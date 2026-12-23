import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'structural-design-patterns',
  q1: {
    prompt:
      'Three apps share an `ApiClient` class. App A needs response caching and request logging, app B needs retries and logging, app C needs all three, and next quarter someone will ask for metrics. How do you add these behaviours, and what does it cost?',
    options: [
      {
        id: 'A',
        text: 'Subclasses: `CachingApiClient`, `LoggingCachingApiClient`, `RetryingLoggingApiClient` and so on, one per combination the apps use.',
        correct: false,
        why: 'Combinations multiply with every new behaviour (three behaviours already allow seven), and every subclass depends on the base class’s internals, so a change to `ApiClient` can break all of them. Inheritance is the wrong tool for behaviours you mix and match.',
      },
      {
        id: 'B',
        text: 'Decorators: each behaviour wraps an object with the same interface, and each app builds its own stack. The cost is that order matters, every wrapper is a new object, and stack traces get longer.',
        correct: true,
        why: 'Each behaviour is written and tested once, apps compose only what they need, and metrics next quarter is one more wrapper. The price is real but manageable: decide and document the order (a cache outside a retry behaves differently from one inside it), and do not rely on the identity of the wrapped object.',
      },
      {
        id: 'C',
        text: 'Give `ApiClient` boolean options (`cache`, `log`, `retry`) and branch on them inside each method.',
        correct: false,
        why: 'It works for one behaviour and decays with each one after: every addition edits the core class and its tests, the flags interact in ways each method must handle, and apps pay for code paths they never use.',
      },
      {
        id: 'D',
        text: 'An adapter per app that turns `ApiClient` into the app’s own interface, with that app’s behaviours inside it.',
        correct: false,
        why: 'Adapters change an interface; here nobody needs a different interface. Putting cross-cutting behaviour inside three adapters copies the same retry and caching logic three times, which is the duplication decorators avoid.',
      },
    ],
  },
  q2: {
    prompt:
      'Your checkout added a second payment provider through an adapter like the one in this lesson’s first exercise. It has run in Europe and the United Kingdom for months. A week after launching in Japan, finance reports that orders paid through the new provider were charged one hundredth of their price: a ¥1,200 order was charged ¥12. Orders paid through the first provider are fine. What went wrong, and what do you fix first?',
    modelAnswer: `**What went wrong.**

1. **The new adapter assumes two decimal places.** Checkout sends amounts in minor units. The yen has no minor unit, so a ¥1,200 order is \`1200\`. The adapter divides by 100 to build the provider’s decimal string and sends \`"12.00"\`. Stripe’s documentation, for example, lists the yen as a zero-decimal currency: you send 500 to charge 500 yen.
2. **The first provider is fine because it takes minor units directly,** so nothing is converted on that path.
3. **Nothing stopped it.** The currency list was extended without revisiting the conversion, the adapter’s tests only covered two-decimal currencies, and no check compared what was charged with what the order cost.

**Fix, in this order.**

1. **Contain it.** Route Japanese payments to the first provider, or switch the new provider off for the yen, before touching code.
2. **Fix the conversion.** Use a table of decimal places per currency (zero for the yen), and refuse a currency the adapter does not know instead of guessing. Add tests for zero-decimal currencies, and contract tests that run both adapters through the same cases.
3. **Reconcile.** List the affected orders by comparing charged amounts with order totals. Whether to absorb the difference or ask customers is a business decision for finance and legal; do not quietly charge cards again.
4. **Detect it next time.** Alert when the amount a provider reports charging differs from the order total, per provider and currency.`,
    rubric: [
      {
        id: 'cause',
        criterion:
          'Identifies the hard-coded two-decimal conversion in the new adapter, and that the yen has no minor unit',
        points: 2,
      },
      {
        id: 'contain',
        criterion:
          'Contains the damage first by routing Japanese payments away from the faulty path or switching it off',
        points: 1,
      },
      {
        id: 'fix',
        criterion:
          'Fixes the conversion with per-currency decimal places, refuses unknown currencies, and adds tests for them',
        points: 1,
      },
      {
        id: 'reconcile',
        criterion:
          'Reconciles affected orders with finance and adds a check that charged amounts match order totals',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Your React app calls 12 backend services with hand-written `fetch` calls spread through its components. Over the next quarter you need auth headers on every call, retries for requests that are safe to repeat, request timings sent to your metrics, a fake backend for component tests, and three services moving from REST to GraphQL without the screens noticing. Design the client layer: which structural patterns, where each one lives, in what order, and what you would deliberately not build.',
    modelAnswer: `**One client type.** Every call goes through one \`HttpClient\` function type, as in the second exercise. Components never call \`fetch\` directly.

**Decorators for cross-cutting behaviour, built in one module.** From the outside in:

1. **Timing,** outermost, so it measures what the user waits for, retries included.
2. **Retry,** for safe methods and requests with an idempotency key, with capped backoff and jitter.
3. **Timeout,** per attempt, inside the retry.
4. **Auth,** innermost, so every attempt carries a current token; on a 401, refresh once and retry.

The order is written down next to the code that builds the stack.

**Adapters per service, behind domain interfaces.** Screens depend on \`OrdersApi\` with methods such as \`listOrders()\`, which return the app’s own types. \`RestOrdersApi\` implements it today; \`GraphqlOrdersApi\` implements it for the three services that move. The switch happens behind a flag, and contract tests check that both adapters return the same domain objects for the same data.

**Facades only where a flow spans services,** such as \`checkout.placeOrder()\` over cart, pricing and payments, so screens do not orchestrate calls.

**Fakes for tests** implement the same interfaces (a fake \`HttpClient\`, or a fake \`OrdersApi\`) and are injected, for example through context, rather than patched in globally.

**Not built:** a general plugin framework; a JavaScript \`Proxy\` that wraps every method automatically, which hides behaviour and breaks identity checks; adapters for services that have no second implementation coming; and retries on writes without idempotency keys.`,
    rubric: [
      {
        id: 'one-interface',
        criterion:
          'Routes every call through one client interface, with behaviours added as decorators built in one place',
        points: 1,
      },
      {
        id: 'order',
        criterion:
          'States a decorator order and why: timing outside retries, a timeout per attempt, auth applied on every attempt',
        points: 2,
      },
      {
        id: 'adapters',
        criterion:
          'Puts each service behind a domain interface with one adapter per transport, so the GraphQL move swaps adapters, checked by contract tests',
        points: 2,
      },
      {
        id: 'fakes',
        criterion:
          'Tests use fakes that implement the same interfaces, injected rather than patched globally',
        points: 1,
      },
      {
        id: 'restraint',
        criterion:
          'Names what not to build: plugin frameworks, adapters with no second implementation, retries on unsafe writes',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
