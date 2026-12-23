import type { Mock } from './schemas';

/** Week 3 mock interviews. Kept in its own file so parallel weeks don't edit the same lines. */
export const MOCKS_WEEK_3: Mock[] = [
  {
    id: 'seat-booking',
    kind: 'hld',
    title: 'Seat reservations for a concert on-sale',
    prompt:
      'Design seat reservations for a concert on-sale. Fans pick specific seats on a seat map. The seats they choose are held for them for 10 minutes while they pay; a hold that is not paid for expires and frees its seats. A seat must never be sold twice. Payment goes through an external card processor, which can be slow, time out, or answer after you have given up.',
    scale:
      'Hypothetical scale for this exercise: one 60,000-seat stadium; 1 million fans arrive in the first 5 minutes after sales open, most of them refreshing the seat map; the seats sell out in about 20 minutes. Targets: a seat map at most a few seconds old, and a hold confirmed or refused within a second.',
    bestAfterWeek: 2,
    phases: [
      {
        id: 'requirements',
        name: 'Requirements',
        minutes: 5,
        guidance:
          'Pin down specific seats or best available, how long a hold lasts, the most seats per order, and what happens when a hold expires mid-payment. Agree that the seat map is a hint and the hold is the truth: a fan may click a seat that has just gone. Say what you leave out, such as resale and dynamic pricing.',
      },
      {
        id: 'estimation',
        name: 'Estimation',
        minutes: 5,
        guidance:
          'Seat-map reads per second at the peak, hold attempts per second, payments per second, and how many holds can be live at once. Notice the asymmetry: successful writes are bounded by the number of seats, reads are bounded only by the crowd. Round hard and say each assumption aloud.',
      },
      {
        id: 'api-data-model',
        name: 'API and data model',
        minutes: 10,
        guidance:
          'A `GET` for the seat map, a `POST` that holds a list of seats, a `POST` that pays for a hold with an idempotency key, and what each returns when it loses a race (`409 Conflict`). Then the tables: one row per seat per event with its status, hold and expiry; holds; orders. Say which constraint or statement makes a double sale impossible in the database itself.',
      },
      {
        id: 'high-level-design',
        name: 'High-level design',
        minutes: 10,
        guidance:
          'A waiting room in front of the on-sale, the seat map served from a cache or CDN with a short TTL, a hold service writing to the database of record, a payment service that talks to the card processor, and a job that releases expired holds. Show where each check happens and which one is authoritative.',
      },
      {
        id: 'deep-dive',
        name: 'Deep dive',
        minutes: 10,
        guidance:
          'Take the riskiest part and go deep: two fans holding the same seat at once (which mechanism, which isolation level, what the loser sees), a hold that expires while its payment is in flight, or a payment whose response is lost and retried.',
      },
      {
        id: 'wrap-up',
        name: 'Wrap-up',
        minutes: 5,
        guidance:
          'Recap the design in a minute, name the two or three trade-offs you made, and what you would monitor: hold conflicts, expired holds, payment retries, and seats sold twice, which must stay at zero.',
      },
    ],
    rubric: [
      {
        id: 'scope',
        criterion:
          'Clarified seats, hold length and order size, and that the seat map is a hint while the hold is the authoritative check',
        points: 1,
      },
      {
        id: 'estimate',
        criterion:
          'Estimated seat-map reads against hold and payment writes, and noticed that successful writes are bounded by the number of seats',
        points: 1,
      },
      {
        id: 'no-double-sale',
        criterion:
          "Named a mechanism that makes a double sale impossible in the database: a unique constraint on event and seat, a conditional write such as `UPDATE … WHERE status = 'free'`, or a row lock with `SELECT … FOR UPDATE`; and the isolation level it needs (read committed is enough for these; a plain read-then-write check is not)",
        points: 2,
      },
      {
        id: 'hold-expiry',
        criterion:
          'Made holds expire: an expiry time checked when paying, and a job or conditional write that frees expired seats without racing a payment',
        points: 1,
      },
      {
        id: 'burst',
        criterion:
          'Handled the burst: a waiting room or queue that admits fans at a rate the hold service can take, and a seat map served from a cache, with the authoritative check only when holding',
        points: 2,
      },
      {
        id: 'payment',
        criterion:
          'Made payment safe to retry with an idempotency key per attempt (Lesson 1), and defined what happens when a payment succeeds after its hold expired',
        points: 2,
      },
      {
        id: 'observe',
        criterion:
          'Named what to monitor, including a check for seats sold twice that should always read zero',
        points: 1,
      },
    ],
    followUps: [
      'Two fans click the same seat in the same millisecond. Walk me through exactly what each one sees.',
      'The card processor confirms a payment 30 seconds after its hold expired and the seat was held by someone else. What now?',
      'Your seat map shows seats as free that are already held. Is that a bug? What would fixing it cost?',
      'How would you offer “best available” instead of a seat map, and what changes in the write path?',
      'Twenty on-sales open at the same minute. What becomes the bottleneck first?',
    ],
  },
];
