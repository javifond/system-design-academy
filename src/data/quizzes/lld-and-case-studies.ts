import type { Quiz } from '../schemas';

export default {
  lesson: 'lld-and-case-studies',
  q1: {
    prompt:
      'Checkout calls `gateway.charge(request)`. You are building the gateway from an adapter and a few decorators. Sometimes the provider charges the card but its answer never arrives, and the call must then be retried without charging again. Which design does that?',
    options: [
      {
        id: 'A',
        text: '`withRetry(withKey(withTimeout(adapter)))`, where `withKey` adds a fresh random idempotency key to every call that passes through it, so no caller can forget one.',
        correct: false,
        why: 'Each decorator is correct alone, and the order breaks them. The retry sits outside the key, so every attempt gets a new key and the provider sees a new payment each time. A key has to be chosen above everything that retries, and the app may retry too.',
      },
      {
        id: 'B',
        text: 'Checkout creates the key with the payment attempt and passes it in `request`. The gateway is `withRetry(withTimeout(adapter))`.',
        correct: true,
        why: 'The key now belongs to the payment attempt, so every retry, from this stack or from the app, carries the same one and the provider can recognise it. The timeout applies to each try. The adapter only translates the key into the form that the provider expects.',
      },
      {
        id: 'C',
        text: '`withTimeout(withRetry(adapter))` with no key. One overall deadline limits the number of attempts.',
        correct: false,
        why: 'An overall deadline is useful, but it limits how long you try, not what a second try does. The first attempt may already have charged the card, and nothing tells the provider that the second is the same payment.',
      },
      {
        id: 'D',
        text: 'The adapter derives the key by hashing the customer, card and amount, so checkout does not need to know about idempotency at all.',
        correct: false,
        why: 'Two genuine purchases of the same amount on the same card get the same key, and the second is silently not charged. Only the caller knows which requests are retries of one attempt. Hiding the key also hides a promise that callers depend on.',
      },
    ],
  },
  q2: {
    prompt:
      'Dispatch asks `DriverLocations.nearby(point)` for the available drivers around a pickup. On Friday the shard that holds the airport’s map cell reached 100% CPU, so someone wrapped the client in `CachedDriverLocations`: same interface, each answer kept for five minutes. CPU fell to 30% and every test passed. On Saturday, airport trips are offered to drivers who have left or gone off duty, offers time out, and riders wait longer. Riders already matched still see their driver move normally. What went wrong, what do you do first, and how do you fix the hot cell properly?',
    modelAnswer: `**What went wrong.** The wrapper has the right type and breaks the promise. Callers of \`nearby\` rely on answers that are a few seconds old at most: that is why each position expires after a few update intervals. A five-minute cache in front of it brings back exactly the drivers that the expiry removes. This is a Liskov substitution failure, and TypeScript cannot see it, because freshness was never written down or tested.

**Why matched riders are fine.** They read one driver’s latest position, pushed to them. That path does not go through \`nearby\` or its cache.

**First, contain it.** Do not simply remove the cache: the shard would go back to 100% and dispatch might get no answers at all. Cut the lifetime to a second or two, which still absorbs many identical queries at a busy cell. Then check each candidate against its latest position and status just before offering the trip, so that an old answer costs a lookup and not a lost offer.

**Then fix the hot cell.**

1. Split the busy cell into finer cells and spread them over several shards. Leave quiet cells large, because small cells everywhere make each query touch many of them.
2. If reads are still the problem, add read replicas for the hot shard.
3. Write to the index only when a driver changes cell or availability, not on every position.

**So that it does not happen again.** Put the promise in the interface, for example a \`maxAgeMs\` argument, or a timestamp on each result. Run one set of contract tests against every implementation, including “a driver who went off duty is gone within N seconds”. Alert on the age of the positions used in offers and on the share of offers that time out, not only on CPU.`,
    rubric: [
      {
        id: 'promise',
        criterion:
          'Explains that the cache keeps the type but breaks the freshness promise (Liskov substitution), which types and the existing tests could not catch.',
        points: 2,
      },
      {
        id: 'two-paths',
        criterion:
          'Explains why matched riders are unaffected: they get the latest position by push, not through `nearby`.',
        points: 1,
      },
      {
        id: 'contain',
        criterion:
          'Contains it without bringing the overload back: a lifetime of a second or two, and a check of each candidate before the offer.',
        points: 2,
      },
      {
        id: 'hot-cell',
        criterion:
          'Fixes the hot spot itself by splitting the busy cell across shards, and says why not to shrink every cell.',
        points: 2,
      },
      {
        id: 'contract',
        criterion:
          'Writes the promise into the interface and into contract tests, and monitors the age of the data.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A food delivery start-up works in one city: 3,000 couriers at peak, each reporting a position every 5 seconds, customers who follow their courier on a map, and card payments through one provider. A second provider is likely next year. The availability target is 99.9% a month, and there are five engineers. Design it as you would in a 45-minute interview. For each of this lesson’s three cases, say what you adopt, what you reduce and what you refuse to build, and when you would change your mind.',
    modelAnswer: `**Requirements and numbers.** 3,000 couriers ÷ 5 seconds = 600 position writes a second. One city. 99.9% of a 30-day month allows about 43 minutes of downtime. Money must be right from the first day; positions may be a few seconds old.

**Locations: reduce.** One in-memory store (with a replica) holds the latest position per courier, with an expiry of a few intervals. 600 small writes a second needs no sharding. For “who is near”, use the store’s or the database’s geospatial index: with 3,000 couriers, no custom cell index is needed. The customer’s app subscribes to its own courier, by push or by polling every few seconds, and animates between points. Keep history only if someone needs it: sampled rows in the main database will do before a log does.

**Payments: adopt in full.** The number of double charges a customer accepts does not depend on your size. One key per payment attempt, reused on every retry. Claim it with a unique constraint in the same transaction as the payment record, store the response, refuse the same key with different parameters, and pass a key to the provider. A timeout is unknown: ask, or retry with the same key. Compare records daily with the provider’s report.

**The code boundary.** Keep every provider call in one module now, with checkout using your own types: amounts in minor units with a currency, and a result of succeeded, requires action or declined. That is cheap, and it stops vendor types from spreading. Do not write a second adapter, a routing layer or a plugin system until the second provider is chosen. When it is, run both adapters through the same contract tests.

**Second region: refuse, for now.** Run in one region across several availability zones, with a database standby in another zone and backups copied to a second region. Rehearse a restore, so that you know how long it takes. A regional outage would probably break the target in that month. Say so to the business, because the alternative is doubled infrastructure, harder writes and rehearsals that five engineers cannot keep up.

**If the design fails.** Couriers’ phones reconnect with backoff and jitter. If the position store is lost, the map is empty for a few seconds while orders and payments continue, because neither depends on it.

**What would change my mind.** Locations: many cities, or a store near its limit in a load test. Provider: a signed contract. Region: a target or a customer contract that a single region cannot meet, or a loss per hour of outage that costs more than a second region.`,
    rubric: [
      {
        id: 'numbers',
        criterion:
          'Works out the load (about 600 writes a second) and the downtime allowance (about 43 minutes a month), and uses both to justify choices.',
        points: 2,
      },
      {
        id: 'locations',
        criterion:
          'Reduces the location design: latest position with an expiry and an ordinary geospatial index, no sharded cell index.',
        points: 2,
      },
      {
        id: 'payments',
        criterion:
          'Keeps the full payment design: one key per attempt claimed in the payment’s transaction, a key to the provider, and timeouts treated as unknown.',
        points: 2,
      },
      {
        id: 'boundary',
        criterion:
          'Owns the payment types in one module now, and leaves the second adapter and routing until the second provider is real.',
        points: 1,
      },
      {
        id: 'region',
        criterion:
          'Refuses a second region for a stated reason, with zones, tested backups and an honest statement of the risk.',
        points: 2,
      },
      {
        id: 'triggers',
        criterion: 'Names what would change each decision.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
