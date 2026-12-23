import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'case-studies',
  q1: {
    prompt:
      'Your mobile app retries `POST /payments` after a timeout, and so does your gateway. You are adding idempotency keys. Where should the key come from, and how long must it be kept?',
    options: [
      {
        id: 'A',
        text: 'The app generates one random key (such as a version 4 UUID) per payment attempt and sends it on every retry; the server claims it in the same transaction as the payment and keeps it, with a request fingerprint and the response, for longer than any client keeps retrying. The cost is a lookup and a row per payment, and handling a duplicate that arrives while the first is still running.',
        correct: true,
        why: 'A key chosen once per attempt makes every retry of that attempt recognisable. Claiming it in the payment’s own transaction means a crash cannot leave a charge without its key. The fingerprint catches a key reused for a different request, and keeping it past the retry window matters because a late retry with a pruned key is treated as new, as Stripe’s documentation says of its own keys.',
      },
      {
        id: 'B',
        text: 'The gateway generates a fresh key for each HTTP attempt it forwards, so every request is uniquely traceable.',
        correct: false,
        why: 'A new key per attempt makes every retry look like a new payment, which is exactly the double charge the key exists to prevent. Traceability needs a request ID; idempotency needs a key that stays the same across retries.',
      },
      {
        id: 'C',
        text: 'The server derives the key from a hash of amount, card and merchant, so clients need not change.',
        correct: false,
        why: 'Two genuine payments with the same amount, card and merchant (two coffees ten minutes apart) collide, and the second is silently swallowed. Only the client knows which requests are retries of one attempt.',
      },
      {
        id: 'D',
        text: 'Rely on the payment provider’s idempotency keys and store nothing yourself.',
        correct: false,
        why: 'The provider de-duplicates the charge, within its own window and scope (Adyen keeps keys 7 to 14 days and does not check them across its regions). Your own side effects still happen twice unless you de-duplicate them: the order and the ledger entry with your own key table, in the same transaction; the receipt email with a key the email provider de-duplicates on, because between sending an email and recording it there is always a window.',
      },
    ],
  },
  q2: {
    prompt:
      'During a regional outage your team fails over from region A to region B. Region B’s dashboards were green beforehand. Within minutes: logins work but image uploads fail; ten minutes later region B’s interface is overwhelmed by about five times its normal traffic; and the next day, customers report orders placed in the minute before the failover are missing. What went wrong, and what do you fix first?',
    modelAnswer: `**What went wrong.**

1. **A hidden dependency on region A.** The upload service in B still reads something that lives only in A, such as a configuration bucket or a metadata service. Nobody had rehearsed losing all of region A at once, so the dependency was never seen. Cloudflare’s 2023 outage had the same shape: services in its redundant cluster depended on systems that ran only in the facility that failed.
2. **A thundering herd.** Every client retried its failed requests and reconnected at the same moment, on top of region A’s normal share of traffic, and region B had not been sized to absorb both at once.
3. **Lost writes from asynchronous replication.** Orders committed in A in its last seconds had not reached B. That is the RPO of asynchronous replication, paid at failover (Lesson 14).

**Fix, in this order.**

1. **Stabilise B now:** rate-limit and shed non-essential traffic and make clients back off with jitter. Add capacity to B if its provisioning still works, but do not count on it: launching servers is a control plane call, which may be degraded in a regional event, and that is why step 3 pre-provisions. If possible, turn uploads off cleanly rather than letting them fail slowly.
2. **Reconcile the missing orders** when region A’s data is reachable: compare what A committed with what B has, replay or re-create the missing orders idempotently, and tell affected customers. Do not fail back until this is understood, or you risk losing B’s new writes as well.
3. **Afterwards:** map every cross-region dependency; pre-provision B for the full load (static stability); switch traffic with data-plane controls; and rehearse losing a whole region, not single services.`,
    rubric: [
      {
        id: 'dependency',
        criterion:
          'Identifies the upload failure as a hidden dependency on the failed region, found because full-region loss was never rehearsed',
        points: 1,
      },
      {
        id: 'herd',
        criterion:
          'Explains the overload as retries and reconnections plus region A’s traffic, and fixes it with shedding, rate limits, backoff and pre-provisioned capacity',
        points: 1,
      },
      {
        id: 'rpo',
        criterion:
          'Explains the missing orders as writes asynchronous replication had not carried, and reconciles them before failing back',
        points: 2,
      },
      {
        id: 'prevent',
        criterion:
          'Proposes rehearsing full-region failover, dependency mapping and data-plane traffic controls',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Design the “where is my driver?” map for a ride-hailing app in one large city. While a rider waits for pickup, the driver’s icon should move smoothly and be at most a few seconds behind reality; dispatch also needs the available drivers nearest a pickup point. Assume 50,000 drivers online at peak, each phone able to send a position every few seconds. Cover ingest, storage, the nearby query, delivery to the rider, and what happens when things fail.',
    modelAnswer: `**Ingest.** Phones send position, heading and a timestamp every few seconds over a long-lived connection, or in small batches when the connection drops. A stateless ingest tier behind a load balancer validates updates, drops any older than the last one seen for that driver, and partitions work by driver ID.

**Latest position.** An in-memory key-value store, one key per driver, with an expiry of a few intervals; an expired driver counts as offline. Losing it costs seconds, so it does not need a durable write per update.

**Nearby query.** A spatial index of map cells (S2, H3 or geohash), each holding the set of available drivers in it, updated only when a driver changes cell. Dispatch reads the pickup’s cell and its neighbours, then checks exact distance on the candidates. Shard by cell; split cells that get hot, such as the airport.

**Delivery to the rider.** The rider’s app subscribes to its own driver’s updates over server push (WebSocket or server-sent events, Lesson 9). The server sends at most about one update a second, and the app animates between points so movement looks smooth.

**History.** Every update also goes to a log for trip records, pricing and analytics.

**Failures.** Reconnect storms after a network blip: clients back off with jitter. A failed in-memory node: positions return with the next updates, and dispatch skips that shard briefly. Out-of-order and noisy positions: drop older updates, smooth on the client. Stale drivers: the expiry removes them.

**Scale check.** 50,000 drivers at one update every 4 seconds is about 12,500 writes a second: comfortably handled by a small in-memory cluster, so do not over-build.`,
    rubric: [
      {
        id: 'latest',
        criterion:
          'Keeps only the latest position per driver in memory with an expiry, and explains why durability is not needed per update',
        points: 1,
      },
      {
        id: 'spatial',
        criterion:
          'Uses a cell-based spatial index with neighbour lookup and an exact distance check, and handles hot cells',
        points: 2,
      },
      {
        id: 'push',
        criterion:
          'Pushes updates only to the watching rider, throttled, with smoothing on the client',
        points: 1,
      },
      {
        id: 'failures',
        criterion:
          'Covers reconnect storms, out-of-order updates, stale drivers and a lost in-memory node, and sizes the write rate',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
