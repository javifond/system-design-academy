import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'consistent-hashing',
  q1: {
    prompt:
      'Your application spreads keys over 12 cache servers with `hash(key) % 12`. Before a big sale you must add 4 servers, and the database behind the cache can take at most three times its normal load. What do you do, and what does it cost?',
    options: [
      {
        id: 'A',
        text: 'Move clients to a consistent hashing ring with many virtual nodes per server before the sale, then add the four servers one at a time.',
        correct: true,
        why: 'On a ring each new server takes only about its fair share of keys, a little from every server, so each addition costs roughly one key in 13 to 16 in misses instead of most of the cache. Adding them one at a time spreads the misses out. The costs: a ring library in every client, all clients must agree on the server list, and the switch from `mod N` to the ring itself remaps keys, so do it well before the sale.',
      },
      {
        id: 'B',
        text: 'Keep `mod N`, but add the four servers at night when traffic is low.',
        correct: false,
        why: 'Night softens the blow but does not change it: going from 12 to 16 servers with `mod N` still moves most keys, so the cache is nearly cold for the morning of the sale.',
      },
      {
        id: 'C',
        text: 'Use a ring with one point per server, which is simpler.',
        correct: false,
        why: 'It moves few keys, but with one point each the arcs vary a lot in size, so some servers carry far more than others, and each new server takes all its keys from a single neighbour instead of a little from everyone.',
      },
      {
        id: 'D',
        text: 'Go straight to 24 servers, so that the new modulus is a multiple of the old one.',
        correct: false,
        why: 'With `mod 24` instead of `mod 12`, a key stays only if both give the same answer, which happens for about half the keys. Half the cache misses at once, still well over three times normal load for the database.',
      },
    ],
  },
  q2: {
    prompt:
      'A team moved its cache tier of 8 servers to a consistent hashing library and kept the library’s default of one point per server. Three problems followed: one server uses three times the memory and CPU of the others; yesterday, when a server was taken out for patching, its clockwise neighbour fell over, then that server’s neighbour did too; and during a rolling deploy that added a ninth server, users saw outdated prices for several minutes. What is going on, and what do you fix?',
    modelAnswer: `**What is going on.**

1. **Uneven arcs.** With one random point per server, arc sizes vary widely, so one server owns far more of the key space than the rest. That is the server using three times the resources.
2. **Cascading failure.** Removing a server hands its whole arc to one neighbour. That neighbour was already loaded, it fell over, and its arc plus the inherited one moved to the next server: a cascade round the ring.
3. **Split membership.** During the rolling deploy, application servers with the new list sent some keys to the ninth server, and those with the old list sent them to the old owner. Each copy was updated by some writers and read by others, so stale values were served until all clients agreed and old entries expired.

**What to fix.**

1. **Virtual nodes:** give each server many points (hundreds is common for caches with random placement), so arcs even out and a leaving server’s keys spread over all the others.
2. **Cap per-server load,** with bounded loads or by spilling to the next server, so one hot arc or key cannot overload a server.
3. **Change membership in one step:** distribute the server list from service discovery with a version, switch all clients together, and keep cache entry lifetimes short enough to bound staleness.
4. **Drain before removing:** take a server out when load is low, and watch its successors’ load during the change.`,
    rubric: [
      {
        id: 'arcs',
        criterion: 'Explains the hot server as uneven arc sizes from one point per server',
        points: 1,
      },
      {
        id: 'cascade',
        criterion: 'Explains the cascade: a removed server’s whole arc lands on one neighbour',
        points: 1,
      },
      {
        id: 'membership',
        criterion:
          'Explains the stale prices as clients disagreeing about membership during the deploy, and fixes it with one-step, versioned membership changes',
        points: 2,
      },
      {
        id: 'vnodes-cap',
        criterion: 'Fixes balance with virtual nodes and a per-server load cap',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Design request routing for a fleet of 40 servers that package video segments and cache them on local disk. Each video should be served by the same server so its segments stay cached; servers are added during evening peaks and removed overnight; a few videos go viral every day. Choose the placement scheme, where it runs, and how you handle viral videos and scaling events.',
    modelAnswer: `**Placement.** Consistent hashing on the video ID, so every segment of a video goes to the same server and scaling moves only about 1/N of the videos. Use virtual nodes, or a table-based scheme such as Maglev in the load balancer if even balance matters more than perfect stability.

**Where it runs.** In the load balancer tier (for example Envoy’s ring hash, or HAProxy’s consistent hashing), hashing on the video ID taken from the request path, so clients need no library and there is one place that knows the server list. Membership comes from health checks and service discovery.

**Viral videos.** Hashing balances videos, not views. Add a load cap: bounded-load consistent hashing (HAProxy’s \`hash-balance-factor\`) sends requests to the next server on the ring when the preferred one is more than a set fraction above average, so a viral video spreads over a few servers. Optionally, replicate the hottest videos to two or three servers on purpose, and put a content delivery network in front.

**Scaling events.** Add and remove servers one at a time, and before removing one at night, let it drain. With virtual nodes each change moves a small slice of videos from many servers, so the miss rate rises a little, not all at once.

**Watch:** cache hit rate per server, the load spread (busiest server against the mean) and the origin’s request rate during scaling.`,
    rubric: [
      {
        id: 'placement',
        criterion:
          'Uses consistent hashing on the video ID, with virtual nodes or an equivalent, and explains why not `mod N`',
        points: 2,
      },
      {
        id: 'location',
        criterion:
          'Places the hashing in the load balancer or proxy, with membership from health checks or service discovery',
        points: 1,
      },
      {
        id: 'hot',
        criterion:
          'Handles viral videos with a load cap (bounded loads) or deliberate replication, not only more servers',
        points: 1,
      },
      {
        id: 'scaling',
        criterion:
          'Adds and removes servers gradually with draining, and watches hit rate and origin load',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
