import type { Flashcard } from '../../schemas';

const lesson = 'lld-and-case-studies';

export default [
  {
    id: 'l26-latest-position',
    lesson,
    front: 'Where does a driver’s latest position live, and why there?',
    back: 'In memory, one key per driver with a short expiry. Losing it costs a few seconds until the next updates; a durable write per update would pay for durability nobody needs. History goes to a log.',
    kind: 'concept',
  },
  {
    id: 'l26-spatial-index',
    lesson,
    front: 'How do you answer “which drivers are near this point?” at scale?',
    back: 'Index drivers by map cell (S2, H3 or geohash), read the point’s cell and its neighbours, then check exact distance on the few candidates. Shard by cell and split hot cells.',
    kind: 'concept',
  },
  {
    id: 'l26-s2',
    lesson,
    front: 'S2 cells: how many levels, and how small is the smallest?',
    back: 'Levels 0 to 30, made by projecting a cube onto the sphere and splitting each cell into four. A level 30 cell is about 1 cm across.',
    kind: 'number',
  },
  {
    id: 'l26-push',
    lesson,
    front: 'How does a waiting rider get the driver’s movements?',
    back: 'A server push subscription to that one driver, throttled to about one update a second, with the app animating between points. Not polling, and not a broadcast to everyone.',
    kind: 'concept',
  },
  {
    id: 'l26-key-per-attempt',
    lesson,
    front: 'An idempotency key per HTTP attempt or per payment attempt?',
    back: 'Per payment attempt, chosen by the client and reused on every retry. A new key per HTTP attempt makes every retry a new charge.',
    kind: 'concept',
  },
  {
    id: 'l26-claim',
    lesson,
    front: 'Four outcomes when a payment request arrives with an idempotency key?',
    back: 'New key: claim it in the payment’s transaction and do the work. Completed key: return the stored response. In progress: tell the client to retry later. Same key, different parameters: refuse.',
    kind: 'concept',
  },
  {
    id: 'l26-stripe-adyen',
    lesson,
    front: 'Stripe vs Adyen idempotency keys: length and lifetime?',
    back: 'Stripe: up to 255 characters; API v1 keys may be pruned once at least 24 hours old. Adyen: up to 64 characters, valid 7 to 14 days, and not checked across its regional endpoints.',
    kind: 'number',
  },
  {
    id: 'l26-unknown-outcome',
    lesson,
    front: 'A charge to the provider timed out. What do you do?',
    back: 'Treat it as unknown, not failed. Retry with the same key or ask the provider for the result; never retry with a new key until you know the first attempt failed. Reconcile daily.',
    kind: 'concept',
  },
  {
    id: 'l26-data-plane',
    lesson,
    front: 'Why fail over with data-plane controls, not control-plane calls?',
    back: 'Control planes (creating and changing resources) are often hosted in one region and may be impaired in the same incident. AWS advises not relying on a global service’s control plane for recovery.',
    kind: 'trade-off',
  },
  {
    id: 'l26-active-passive',
    lesson,
    front: 'Active-passive vs active-active across regions?',
    back: 'Active-passive: simpler writes, idle standby, proven only by rehearsals. Active-active: real traffic tests both regions daily, but writes need a home region or conflict handling, and each survivor needs capacity for the full load.',
    kind: 'trade-off',
  },
  {
    id: 'l26-cloudflare',
    lesson,
    front: 'What did Cloudflare’s November 2023 outage reveal about its failover?',
    back: 'Services in its redundant cluster depended on Kafka and ClickHouse running only in the failed facility, a full-facility loss had never been tested, and the recovery site met a thundering herd of retries.',
    kind: 'concept',
  },
  {
    id: 'l26-aws-2025',
    lesson,
    front: 'AWS us-east-1, October 2025: the trigger, and what made recovery harder?',
    back: 'A latent race condition left DynamoDB’s regional endpoint with an empty DNS record. Load balancer health check failovers removed capacity, and engineers disabled them to recover.',
    kind: 'concept',
  },
] satisfies Flashcard[];
