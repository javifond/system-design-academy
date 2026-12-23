import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'monolith-vs-microservices',
  q1: {
    prompt:
      'A company of 25 engineers in four teams runs one monolith. Releases are weekly and every team waits for the others, and a change in billing recently broke search because the two share internal classes. The head of engineering proposes splitting into microservices. What do you recommend first, and what does it cost?',
    options: [
      {
        id: 'A',
        text: 'Split into a dozen microservices now, one per current module, each with its own database, so teams stop blocking each other.',
        correct: false,
        why: 'It buys independence at the full price of distribution (network calls, partial failure, no cross-service transactions, a pipeline and on-call rotation per service) before anyone knows whether the current modules are the right boundaries. Moving a wrong boundary between services is much harder than between modules.',
      },
      {
        id: 'B',
        text: 'Make it a modular monolith: enforce component boundaries in the build, give each team its components, and extract a service only where a component needs its own release cadence or scaling. The cost is tooling and discipline, and releases stay shared for now.',
        correct: true,
        why: 'It fixes the actual failure (billing reaching into search’s internals) with enforced boundaries, gives teams ownership, and keeps function calls and transactions. Shopify took this route at far larger scale. Services remain an option for the components that turn out to need them.',
      },
      {
        id: 'C',
        text: 'Keep the monolith as it is and add more end-to-end tests to catch cross-team breakage.',
        correct: false,
        why: 'Tests catch some breakage later, but nothing stops the coupling that causes it, and slower test runs make the release queue worse. The problem is missing boundaries, not missing tests.',
      },
      {
        id: 'D',
        text: 'Split by technical layer: a frontend service, a business-logic service and a data-access service, each owned by one team.',
        correct: false,
        why: 'Every feature now crosses all three teams and all three deploys. Conway’s law works against you: boundaries should follow business capabilities, so a team can ship a feature on its own.',
      },
    ],
  },
  q2: {
    prompt:
      'Six months ago checkout was split out of the monolith into Orders, Payments and Inventory services, each with its own database. Since then: every Orders release needs Payments and Inventory deployed the same evening; checkout p99 latency went from 300 ms to 1.4 s; and a few times a week an order is confirmed but its stock is never reserved. What is going on, and what do you fix first?',
    modelAnswer: `**What is going on.**

1. **A distributed monolith.** Releases in lockstep mean the services are not independent: contracts change without backwards compatibility, or the boundaries cut through one capability. You pay for distribution without getting independent deploys.
2. **Latency from synchronous chains.** Checkout probably calls the services one after another, and they call each other several times per request (chatty APIs). Each hop adds a network round trip, and the p99 of the chain is worse than any single service’s.
3. **A lost update between services.** Creating the order and reserving stock used to be one database transaction. Now they are two writes in two services; when the second fails or times out after the first succeeded, nothing undoes or retries it.

**Fix first: correctness.**

1. Make the reservation reliable: write the order and an "order placed" event in the same local transaction (an outbox), have Inventory consume it idempotently, and define the compensation when stock is gone (cancel and refund, or back-order). Reconcile the orders already affected.

**Then independence.**

2. Make contract changes backwards compatible (add fields, never repurpose them; run old and new side by side), and add contract tests so each service can deploy alone. If two services still change together every time, merge them: the boundary is wrong.

**Then latency.**

3. Call independent services in parallel, replace chains of fine-grained calls with one coarser call, set a timeout budget per hop, and move work that does not need an answer (emails, analytics) to events.`,
    rubric: [
      {
        id: 'distributed-monolith',
        criterion:
          'Recognises lockstep releases as a distributed monolith: incompatible contracts or wrong boundaries',
        points: 1,
      },
      {
        id: 'consistency',
        criterion:
          'Explains the lost reservation as two writes without a transaction, and fixes it with an outbox or saga, idempotent consumers, compensation and reconciliation',
        points: 2,
      },
      {
        id: 'latency',
        criterion:
          'Attributes the latency to sequential or chatty network calls and proposes parallel calls, coarser APIs or merging services',
        points: 1,
      },
      {
        id: 'order',
        criterion: 'Fixes the data-correctness problem before latency and release convenience',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A food-delivery marketplace has 60 engineers in eight teams and a six-year-old monolith. Leadership wants microservices “to move faster”. Courier location updates arrive every few seconds from tens of thousands of phones and dominate the load; payments must pass an external security audit; everything else is ordinary product work. Propose an architecture plan for the next twelve months: what you split, what you do not, in what order, and how you will know it is working.',
    modelAnswer: `**Measure first.** Deploy frequency, lead time for changes, how often teams wait on each other, and which modules change together. “Move faster” needs a number, or you will not know whether the plan worked.

**Modular monolith for most of the product.** Define components around business capabilities (ordering, restaurants, couriers, payments, support), give each team its components, and enforce the boundaries in the build so calls go through public entry points. This fixes coupling without the network tax.

**Extract two services, each for a reason you can name.**
- **Courier location ingestion:** very different load and scaling from the rest, and it can accept some staleness. A separate service with its own store and a stream for consumers (Lesson 26 covers the design).
- **Payments:** a hard boundary for the audit, a small team that owns it, and idempotent APIs (Lesson 1).

**Migrate with a strangler fig.** A facade (the existing gateway) routes each capability to the new service behind a flag; data ownership moves with it; the old code is deleted when traffic has moved.

**Prerequisites before the first split:** automated deploys per service, tracing across services, dashboards and on-call ownership, and contract tests.

**Not doing:** splitting every component; sharing a database between services; a big-bang rewrite.

**Signals.** Lead time and deploy frequency per team improve; cross-team release waits fall; incidents caused by one team’s change in another’s code fall. If a split service keeps needing lockstep releases with the monolith, merge it back.`,
    rubric: [
      {
        id: 'measure',
        criterion: 'Defines what “move faster” means with measurable signals before and after',
        points: 1,
      },
      {
        id: 'modular',
        criterion:
          'Keeps most of the product as a modular monolith with enforced, capability-based boundaries',
        points: 2,
      },
      {
        id: 'justified',
        criterion:
          'Extracts only components with a named reason (location load, payments audit) and owns their data',
        points: 2,
      },
      {
        id: 'strangler',
        criterion:
          'Migrates incrementally with a facade, flags and deletion of the old path, with platform prerequisites in place first',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
