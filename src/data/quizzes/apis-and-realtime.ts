import type { Quiz } from '../schemas';

export default {
  lesson: 'apis-and-realtime',
  q1: {
    prompt:
      'Each partner may send 100 requests a second, enforced by a token bucket inside every gateway instance. Before a campaign you scale the gateway from 4 instances to 12. One partner’s traffic to your booking service triples, its database struggles, and nobody changed a limit. What do you change?',
    options: [
      {
        id: 'A',
        text: 'Keep small local buckets for bursts, and enforce the partner quota with a counter that all instances share. Let traffic through if that counter’s store is down.',
        correct: true,
        why: 'Each instance counts alone, so the real limit was 4 × 100 and became 12 × 100. A shared counter makes the quota independent of the number of instances. It costs a call and a dependency per request, which is why local buckets absorb bursts in front of it, and why it should fail open: a broken limiter must not become an outage.',
      },
      {
        id: 'B',
        text: 'Set the limit in each instance to 100 divided by the number of instances, and update it whenever the gateway scales, so that the total always adds up to the quota.',
        correct: false,
        why: 'The sum is right only if every partner’s traffic is spread evenly. A partner with a few long-lived connections reaches only some instances and is refused well below its quota. Every scaling event also becomes a config change at the edge.',
      },
      {
        id: 'C',
        text: 'Replace the token bucket with a sliding window, which has no burst at the start of each minute.',
        correct: false,
        why: 'The algorithm is not the fault. A sliding window kept in each instance multiplies by the number of instances in exactly the same way.',
      },
      {
        id: 'D',
        text: 'Remove the limit from the gateway and let the booking service count requests, because it knows its own capacity best.',
        correct: false,
        why: 'The service also runs as several instances, so the same multiplication returns, and each excess request has already crossed the edge and used a connection. A concurrency limit there is a useful last defence, but it does not share capacity fairly between partners.',
      },
    ],
  },
  q2: {
    prompt:
      'Couriers accept a job in the app, which sends `PATCH /jobs/812` with their courier id. The gateway waits 10 s. The BFF calls the jobs service over gRPC and sets no deadline. On Friday night the jobs service slows to 12 s per call. Couriers see `504` and tap again. Some jobs end up with two couriers on the way, the BFF runs out of memory and restarts, and the jobs service reports 100% success. Explain each symptom, then give your fixes in order.',
    modelAnswer: `**What happened.**

- **\`504\` with 100% success.** The gateway gives up at 10 s, but the jobs service finishes at 12 s and records a success. Both are telling the truth. A timeout means “I don’t know”, not “it failed”.
- **Two couriers on one job.** \`PATCH\` is not idempotent and nothing makes it conditional. Courier A’s request times out, and the job still looks free. Courier B accepts it. Both writes are applied, in some order, and the last one wins. Each courier may believe the job is theirs. This is a lost update.
- **The BFF runs out of memory.** gRPC sets no deadline by default, so calls continue after the gateway has gone. Repeated taps add more. Little’s Law: the same arrival rate at 12 s per call holds far more calls in flight than at normal speed, plus the repeats.

**Fixes, in order.**

1. **Stop the pile-up.** Set a deadline on the gRPC call below the gateway’s 10 s, for example 6 s, and pass it on, so that the jobs service stops working on abandoned calls. Cap the calls in flight in the BFF and answer \`503\` with \`Retry-After\` above the cap.
2. **Make accepting safe.** Send the \`ETag\` the courier saw as \`If-Match\`, and update the row only if it is still unassigned at that version. The loser gets \`412\` or \`409\` with a Problem Details \`type\` such as \`job-taken\`. The check must be part of the write itself, not a read before it.
3. **Make a repeat harmless.** If the same courier sends the request again after a timeout, return success for the job they already hold. An idempotency key, or the rule “already assigned to you is a success”, does it. Otherwise their own first attempt makes the second one fail.
4. **Tell the app what to do.** After a timeout it reads the job again before it shows a result, and only one layer retries.
5. **Find out why 12 s,** and alert on latency and on \`504\` at the edge as well as on the service’s own success rate.`,
    rubric: [
      {
        id: 'timeout-unknown',
        criterion:
          'Explains `504` alongside 100% success: the gateway gave up before the inner call finished, and a timeout does not mean the work failed.',
        points: 2,
      },
      {
        id: 'lost-update',
        criterion:
          'Identifies the double assignment as an unconditional write (a lost update), and fixes it with `If-Match` or a conditional update that returns `412` or `409`.',
        points: 2,
      },
      {
        id: 'deadline',
        criterion:
          'Links the memory growth to calls with no deadline, and sets one shorter than the gateway’s timeout.',
        points: 2,
      },
      {
        id: 'repeat',
        criterion:
          'Makes a repeated accept by the same courier succeed, so a precondition does not punish an honest retry.',
        points: 1,
      },
      {
        id: 'order',
        criterion:
          'Stops the overload first, then fixes correctness, and watches latency and edge errors.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'An energy company has 3 million customers with smart meters. On the web and in a mobile app they watch live usage while the page is open, and can switch tariff. Forty partner firms pull all of yesterday’s readings every night. Behind this are 12 services owned by five teams. Choose the API for each boundary, design the edge, and explain how live readings reach an open app. What breaks first during a deploy, and which trade-offs do you accept?',
    modelAnswer: `**Assumptions to state.** A small share of customers watch at once, say 100,000. A reading arrives every few seconds and a missed one matters little, but a tariff switch is a contract and must happen exactly once in effect.

**A style for each boundary.**

- **Partners: REST,** versioned, with Problem Details errors. Their integrations live for years, and they expect JSON. The nightly pull uses opaque cursors over a unique, ordered key, or an export job: \`202\` with a status monitor, then a file to download. Offsets would be slow at depth and skip rows as late readings arrive.
- **Our own apps: a BFF,** one for web and one for mobile if the screens differ, owned by the client teams. GraphQL is a fair alternative if the needs vary a lot, with batching, known queries only and cost limits.
- **Between services: gRPC,** with a deadline on every call, retries only for safe calls, and balancing per call. Keeping JSON over HTTP is acceptable with 12 services if the teams are not ready.

**The edge.** A thin gateway: TLS, token checks, routing, a token bucket per partner with a shared counter. No aggregation. The web BFF holds the OAuth tokens and gives the browser a session cookie. Each layer waits less than its caller, and one layer retries.

**The tariff switch.** \`POST /tariff-changes\` with an idempotency key, so a retry returns the first outcome. \`409\` if another change is pending. If a client edits an existing record, require \`If-Match\`.

**Live readings.** They flow from server to client only, so **SSE over HTTP/2**. Readings enter pub/sub, and connection servers subscribe for the customers they hold. Events carry an \`id\`; on reconnect the client gets the latest reading plus a short replay. Heartbeats every 15 s stay under the idle timeouts. When the app is in the background, close the stream, and use a push notification for an alert such as unusual usage.

**What breaks first in a deploy.** Connections. Restarting a connection server drops all its clients, and if they return together, sign-in and state loading take the hit. Drain servers slowly, reconnect with backoff and jitter, make the reconnect cheap, and limit new connections at the edge. Reopen the \`EventSource\` in code, because one \`503\` stops the browser’s own retries. Gateway config also goes out in stages.

**Trade-offs accepted.** Three API styles mean three sets of tools and skills. Two BFFs duplicate some code. Held connections need their own capacity and a slower deploy. If only a few customers watched live usage, polling every 10 to 30 seconds would be simpler and good enough.`,
    rubric: [
      {
        id: 'per-boundary',
        criterion:
          'Chooses a style per boundary (partners, own apps, services) with a reason for each, instead of one style everywhere.',
        points: 2,
      },
      {
        id: 'edge',
        criterion:
          'Keeps the gateway thin, puts shaping in a BFF or GraphQL layer with a clear owner, and limits partners by a shared quota.',
        points: 2,
      },
      {
        id: 'bulk',
        criterion:
          'Handles the nightly pull with cursors or an asynchronous export, and explains why offsets fail.',
        points: 1,
      },
      {
        id: 'safe-switch',
        criterion: 'Makes the tariff switch safe to retry and handles a conflicting change.',
        points: 1,
      },
      {
        id: 'push',
        criterion:
          'Chooses the push transport from direction and frequency, with fan-out, heartbeats and a resume point.',
        points: 2,
      },
      {
        id: 'deploy',
        criterion:
          'Names the reconnect storm as the deploy risk, with draining, jitter and cheap or limited reconnects.',
        points: 1,
      },
      {
        id: 'trade-offs',
        criterion:
          'Names the accepted costs, and a condition under which a simpler design would win.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
