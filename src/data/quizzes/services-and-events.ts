import type { Quiz } from '../schemas';

export default {
  lesson: 'services-and-events',
  q1: {
    prompt:
      'Two teams run a well-structured monolith. Checkout calls an email provider inside the request, so when the provider is slow, checkout is slow, and when it is down, orders fail. The team lead proposes a new Notifications microservice, called over HTTP from checkout. What do you recommend?',
    options: [
      {
        id: 'A',
        text: 'Build the Notifications service as proposed. A separate process isolates checkout from the provider’s failures.',
        correct: false,
        why: 'Checkout would still wait for an answer over the network, so a slow provider still makes a slow checkout. You have added a hop, a pipeline and an on-call duty, and kept the synchronous dependency that caused the problem.',
      },
      {
        id: 'B',
        text: 'Build the service, but let it read the orders table directly, so checkout does not have to call it at all.',
        correct: false,
        why: 'That does remove the call, but two services now share a table. Neither can change its schema or release alone: a distributed monolith, built to solve a problem that needed no second service.',
      },
      {
        id: 'C',
        text: 'Keep the call in checkout, and publish an `OrderPlaced` event to a broker straight after the commit so that a consumer can send the email if the call failed.',
        correct: false,
        why: 'Checkout still waits for the provider. And publishing after the commit is a dual write: a crash in between loses the event, so some customers would get no email from either path.',
      },
      {
        id: 'D',
        text: 'Keep one codebase. Save an email job in the same transaction as the order, and let a background worker send it.',
        correct: true,
        why: 'The problem is a synchronous dependency, not a missing service. The job commits or rolls back with the order, checkout returns without waiting, and the worker retries while the provider is down. At this size a jobs table needs no broker. The worker can still send twice after a crash, so give the provider an idempotency key.',
      },
    ],
  },
  q2: {
    prompt:
      'A Loyalty service consumes `OrderPaid` events from a Kafka topic keyed by customer ID, with 12 partitions and 12 consumers. For each event it runs `balance = balance + points`. Three complaints arrive. Some customers get their points twice, mostly just after a deploy. Some paid orders never earn points, and no such event is in the topic. Since Monday one partition’s lag has been climbing while the other eleven stay near zero, and going from 12 to 24 consumers changed nothing. Explain each one, and say what you fix and in what order.',
    modelAnswer: `**Points twice: redelivery meets a consumer that is not idempotent.** A deploy restarts consumers and moves partitions between them. Events processed but not yet committed are read again by the new owner. That is normal at-least-once delivery. The bug is that adding points twice gives a different result from adding them once.

**No points: a dual write in the publisher.** The event is not in the topic, so Loyalty never had a chance. The order service saves the payment and then publishes. When it stops between the two, the order is paid and nobody hears about it.

**One partition behind: a hot key or a stuck message.** Look at the committed offset of that partition.

- If it **does not move**, one message fails every time and blocks everything behind it: a poison message. It could also be a consumer that is stuck after a rebalance.
- If it **moves, but too slowly**, one busy customer, such as a corporate account, sends more than one consumer can handle.

More consumers cannot help in either case. Each partition goes to one consumer in the group, so 12 of the 24 sit idle.

**Fixes, in order.**

1. **Unblock the partition.** Poison message: cap the attempts, move it to a dead-letter topic, alert on it. Hot key: make each event cheaper to process, for example by batching the updates for one customer.
2. **Make the consumer idempotent.** Insert the event ID into a table with a unique constraint, in the same transaction as the balance change. A duplicate fails the constraint and is skipped.
3. **Add an outbox to the order service,** so the payment and the event commit together and a relay publishes until it succeeds.
4. **Reconcile.** Compare paid orders with points granted, and correct both kinds of error. Do it after the fixes, or new errors keep arriving.
5. **Alert** on lag per partition, not only on the total.`,
    rubric: [
      {
        id: 'duplicates',
        criterion:
          'Explains the double points as redelivery after a restart or rebalance, meeting an operation that is not idempotent.',
        points: 2,
      },
      {
        id: 'dual-write',
        criterion:
          'Finds the dual write in the publisher from the clue that the event is not in the topic, and fixes it with an outbox.',
        points: 2,
      },
      {
        id: 'partition',
        criterion:
          'Tells a stuck message or consumer from a hot key by checking whether the offset moves, and matches the fix to the cause.',
        points: 2,
      },
      {
        id: 'cap',
        criterion: 'Says why 24 consumers do not help: one consumer per partition in a group.',
        points: 1,
      },
      {
        id: 'idempotent',
        criterion:
          'Records the event ID in the same transaction as the balance change, and reconciles past errors.',
        points: 2,
      },
    ],
  },
  q3: {
    prompt:
      'A travel site is a six-year-old monolith with 45 engineers in six teams, one release every two weeks. A trip is a flight, booked through an airline’s API that is slow and sometimes times out, a hotel room from the site’s own stock, and a card payment. A flight ticket cannot be cancelled once issued. Leadership asks for microservices, and customers must never end up paying for half a trip. Decide what you split and what you do not, design the booking flow, and say how you migrate.',
    modelAnswer: `**What to split.** First ask what the split should buy. The complaint is a shared release, so begin with a **modular monolith**: components for search, hotels, bookings, payments and support, each owned by a team, with boundaries checked in the build. Then extract what has a reason:

- **Airline integration:** it fails and scales differently from everything else, and it changes when airlines do.
- **Payments:** only if an audit boundary or a dedicated team justifies it.

Keep bookings and hotel stock together. They share a transaction, and splitting them would create a problem in order to solve it.

**The booking flow is an orchestrated saga.** The booking component keeps the state, and the customer sees “pending” until the end.

1. In one local transaction: create the booking, hold the room with an expiry time, and write an outbox row.
2. Reserve the money on the card, without taking it yet. Refused: release the room and stop.
3. Issue the flight ticket. This cannot be undone, so it comes after every step that might refuse.
4. Take the payment, confirm the room, and queue the email. From here the saga only goes forward, by retrying.

If the ticket is refused, release the money and the room.

**The hard case is a timeout from the airline.** It means “unknown”, not “failed”. Ask the airline for the status of our booking reference before trying again, and send the same reference on every attempt. Never compensate until you know, or you may release the money for a ticket that exists. If the answer does not come, keep the booking pending and alert a person.

**Making it reliable.** Every step saves its state and its outgoing message in one transaction. Every handler expects duplicates. Charges and refunds carry an idempotency key made from the booking ID and the step. Alert on sagas that stay pending too long, and reconcile with the airline and the payment provider daily.

**Migration.** Strangler fig: put a facade in front of the airline code, send a small share of bookings to the new service behind a flag, compare, increase, then delete the old path. Automated deploys, tracing and an on-call owner come first.

**Trade-off.** Customers wait in “pending” for a while, and the orchestrator is one more critical component. In exchange, a failure at any step ends in a whole trip or no trip. Measure lead time and deploy frequency, to see whether the split bought anything.`,
    rubric: [
      {
        id: 'split',
        criterion:
          'Starts from what the split should buy, keeps most of the product as a modular monolith, and names a reason for each extracted service.',
        points: 2,
      },
      {
        id: 'saga-order',
        criterion:
          'Orders the saga so that the irreversible ticket comes after every step that can refuse, with a compensation for each earlier step.',
        points: 2,
      },
      {
        id: 'unknown',
        criterion:
          'Treats an airline timeout as an unknown outcome: checks the status by reference before retrying or compensating.',
        points: 2,
      },
      {
        id: 'reliable',
        criterion: 'Uses an outbox for each step, idempotent handlers and keys on money movements.',
        points: 2,
      },
      {
        id: 'migrate',
        criterion:
          'Migrates one capability at a time behind a facade and a flag, and deletes the old path.',
        points: 1,
      },
      {
        id: 'trade-off',
        criterion:
          'Names the accepted cost, such as a visible pending state or a critical orchestrator.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
