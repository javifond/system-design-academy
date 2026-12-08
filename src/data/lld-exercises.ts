import paymentAdapterSolution from './lld/payment-adapter.solution.ts?raw';
import paymentAdapterStarter from './lld/payment-adapter.starter.ts?raw';
import permissionCompositeSolution from './lld/permission-composite.solution.ts?raw';
import permissionCompositeStarter from './lld/permission-composite.starter.ts?raw';
import timeoutRetrySolution from './lld/timeout-retry-decorator.solution.ts?raw';
import timeoutRetryStarter from './lld/timeout-retry-decorator.starter.ts?raw';
import { LldExercisesSchema, type LldExercise } from './schemas';

/**
 * Lesson 25 code exercises. Starters and solutions are real TypeScript modules in `./lld/`,
 * type-checked by `astro check` and tested by Vitest; the page shows their source unchanged.
 */
export const LLD_EXERCISES: readonly LldExercise[] = LldExercisesSchema.parse([
  {
    id: 'payment-adapter',
    title: 'Two payment providers behind one interface',
    pattern: 'adapter',
    prompt: `Your checkout talks to one payment provider today and must add a second for a new market. Checkout code should depend on one interface, \`PaymentGateway\`, and never on either provider’s client library.

Write \`LarkPayAdapter\` and \`WrenPayAdapter\`. Each implements \`PaymentGateway\` and wraps one client. Both providers are made up for this exercise, and you cannot change their client libraries:

- **Lark Pay** takes amounts in minor units and lower-case currency codes, and reports a decline as a payment whose state is \`failed\`.
- **Wren Pay** takes amounts as decimal strings such as \`"12.50"\`, throws \`WrenDeclinedError\` when a card is declined, and takes the idempotency key as a \`requestId\` option, for payments and refunds alike.

Requirements:

1. Amounts stay integers in minor units in checkout code. Convert exactly, without floating-point arithmetic on money. All three currencies here have two decimal places.
2. Map each provider’s outcome to \`ChargeResult\`, including the case where the bank wants the customer to authenticate (\`requires_action\`).
3. A decline is a result, not an exception. Errors that may be temporary, such as a network failure, must still throw, so the caller can retry with the same idempotency key (Lesson 1).
4. Pass the idempotency key to both providers, in the form each expects. Refunds carry their own key too (\`RefundRequest\`): a retried refund must not pay the money back twice.`,
    starter: paymentAdapterStarter,
    solution: paymentAdapterSolution,
    rubric: [
      {
        id: 'target',
        criterion:
          'Checkout depends only on `PaymentGateway`; no provider type or status string leaks through it',
        points: 2,
      },
      {
        id: 'money',
        criterion:
          'Converts minor units to Wren’s decimal string exactly, with integer arithmetic, and rejects amounts that are not whole minor units',
        points: 1,
      },
      {
        id: 'mapping',
        criterion:
          'Maps every provider outcome, including authentication required, and treats a decline as a result',
        points: 2,
      },
      {
        id: 'errors',
        criterion:
          'Lets errors that may be temporary propagate, so a retry can reuse the same idempotency key',
        points: 1,
      },
      {
        id: 'idempotency',
        criterion: 'Passes the idempotency key to both providers in the form each expects',
        points: 1,
      },
      {
        id: 'refund-key',
        criterion:
          'Gives a refund its own idempotency key and passes it to both providers, so a retried refund cannot pay out twice',
        points: 1,
      },
      {
        id: 'thin',
        criterion:
          'Keeps each adapter thin (no retries, routing or business rules) and tests it against a fake client',
        points: 1,
      },
    ],
    followUps: [
      'A third provider supports only full refunds. Does `PaymentGateway` change, and who handles a partial refund?',
      'Where would failover between the two providers live, and what stops a customer being charged twice if you fail over in the middle of a payment?',
      'How is an adapter different from a facade here? Would `PaymentGateway` still be an adapter if only one provider existed?',
    ],
  },
  {
    id: 'timeout-retry-decorator',
    title: 'Timeout and retry as decorators around a fetch-like client',
    pattern: 'decorator',
    prompt: `Every service call in your app goes through one function type, \`HttpClient\`: it takes a request and returns a promise of a response, like \`fetch\`. Add two behaviours without touching the client or its callers, as decorators that each return a new \`HttpClient\`:

- \`withTimeout(client, ms)\` fails a call with \`TimeoutError\` after \`ms\` milliseconds and aborts the underlying request. A caller’s own \`AbortSignal\` must keep working.
- \`withRetry(client, options)\` retries failures that are safe to retry: thrown errors (network failures, timeouts) and the statuses 408, 429, 502, 503 and 504. Between attempts it waits with capped exponential backoff and full jitter: a random delay from 0 up to \`min(maxDelayMs, baseDelayMs × 2^(attempt − 1))\`.

Rules:

1. Retry only requests that are safe to send twice: \`GET\`, \`HEAD\`, \`OPTIONS\`, \`PUT\` and \`DELETE\`, or any request carrying an \`Idempotency-Key\` header. Never retry other client errors, such as 400 or 404.
2. Stop after \`maxAttempts\` attempts, counting the first, and return the last response or throw the last error.
3. If the caller aborts, stop at once, even in the middle of a backoff wait, and make no further attempt.
4. Take \`sleep\` and \`random\` as options, so tests run without real waiting.

Then choose the order, \`withRetry(withTimeout(client, 2000), …)\` or \`withTimeout(withRetry(client, …), 2000)\`, and say why. Lesson 22 adds a circuit breaker to the same stack.`,
    starter: timeoutRetryStarter,
    solution: timeoutRetrySolution,
    rubric: [
      {
        id: 'shape',
        criterion:
          'Both decorators take and return `HttpClient`, so they stack in either order and callers do not change',
        points: 1,
      },
      {
        id: 'safe',
        criterion:
          'Retries only idempotent methods or requests with an `Idempotency-Key`, and never other client errors such as 400 or 404',
        points: 2,
      },
      {
        id: 'backoff',
        criterion: 'Uses capped exponential backoff with full jitter, and a cap on attempts',
        points: 1,
      },
      {
        id: 'abort',
        criterion:
          'The timeout aborts the underlying request, not just the waiting, and the caller’s own abort still works and stops retries, even during a backoff wait',
        points: 2,
      },
      {
        id: 'order',
        criterion:
          'Chooses the order deliberately: timeout inside retry bounds each attempt; outside, it bounds the whole call',
        points: 1,
      },
      {
        id: 'tests',
        criterion:
          'Injects `sleep` and `random` (or uses fake timers), so tests are fast and deterministic',
        points: 1,
      },
    ],
    followUps: [
      'A 503 response carries `Retry-After: 30`. What should `withRetry` do with it, and what if it says 3600?',
      'Five services in a chain each retry three times. What reaches the bottom one during an outage, and where would you retry instead?',
      'Where would a circuit breaker go in this stack, and on which side of the retry?',
    ],
  },
  {
    id: 'permission-composite',
    title: 'Nested permission groups',
    pattern: 'composite',
    prompt: `Your admin console gates features by permission strings such as \`invoices:read\`. Customers want groups: an “Accounts” group holds a few permissions and the whole “Viewer” group, and a user can belong to several groups. Model it so that code asking “may this user do this?” never needs to know whether it holds one permission or a group of groups.

Write:

- \`PermissionNode\`, the interface a single permission and a group share.
- \`Grant\`, a leaf for one permission. \`invoices:*\` grants every action on invoices, and nothing else.
- \`Group\`, which holds grants and other groups, nested to any depth.
- \`can(user, permission)\` for a user in several groups.

Rules:

1. Adding a group inside itself, directly or through its descendants, is an error, raised when the cycle would be created rather than later, when a check would loop forever.
2. One group may sit inside several others (a diamond). That is not a cycle.
3. \`permissions()\` lists everything a node grants, each permission once.`,
    starter: permissionCompositeStarter,
    solution: permissionCompositeSolution,
    rubric: [
      {
        id: 'uniform',
        criterion:
          'Leaf and group share one interface, and callers never check which one they hold',
        points: 2,
      },
      {
        id: 'recursive',
        criterion: 'A group answers by delegating to its children, to any depth',
        points: 1,
      },
      {
        id: 'cycles',
        criterion:
          'Refuses a cycle when it would be created and leaves the group unchanged, while allowing a shared subgroup',
        points: 2,
      },
      {
        id: 'wildcard',
        criterion:
          'Wildcard matching lives in the leaf, so groups do not change when matching rules do',
        points: 1,
      },
      {
        id: 'dedupe',
        criterion: '`permissions()` returns each permission once, however many routes lead to it',
        points: 1,
      },
    ],
    followUps: [
      'Product now wants deny rules: a group that removes `invoices:delete` whatever else a user has. What does that do to the composite, and to the order of evaluation?',
      'Checks run on every request and the tree has thousands of nodes. How would you cache or flatten it, and how do you invalidate when a group changes?',
      'Where should this check run: in the browser to hide buttons, on the server, or both? Why?',
    ],
  },
]);
