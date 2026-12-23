import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'long-polling-websockets-sse',
  q1: {
    prompt:
      'A trading dashboard streams prices over SSE. Since it moved behind a cloud load balancer, two things happen: when the market is quiet, every stream drops after exactly 60 seconds and reconnects; and after each deploy, some users stop getting prices until they reload the page. What fixes both?',
    options: [
      {
        id: 'A',
        text: 'Send a comment line on every stream every 15 seconds so no idle timeout fires, and in the client, when the `EventSource` closes for good after an error, open a new one with jittered backoff.',
        correct: true,
        why: 'The 60-second drops are the load balancer’s idle timeout: a quiet stream looks dead. A heartbeat shorter than every timeout in the path keeps it open. The deploy problem is the spec’s rule that any non-`200` answer, such as a `503` from a restarting server, fails the connection and stops automatic reconnection. Only your own code can recover from that, and it should spread retries with jitter.',
      },
      {
        id: 'B',
        text: 'Raise the load balancer’s idle timeout to its maximum.',
        correct: false,
        why: 'That moves the problem rather than fixing it: other layers, such as proxies, a CDN or the server itself, have their own idle timeouts. And it does nothing for clients that stopped reconnecting after a deploy.',
      },
      {
        id: 'C',
        text: 'Switch from SSE to WebSockets.',
        correct: false,
        why: 'A quiet WebSocket hits the same idle timeout, and WebSockets have no automatic reconnection at all, so the deploy problem gets worse unless you build reconnection yourself, which is the same work as option A.',
      },
      {
        id: 'D',
        text: 'Switch to short polling every second, since requests never sit idle.',
        correct: false,
        why: 'It avoids idle timeouts, but at the cost of a request per client per second, mostly with nothing new, and up to a second of extra delay. It trades two fixable bugs for a permanent cost.',
      },
    ],
  },
  q2: {
    prompt:
      'A chat service keeps 2 million WebSocket connections across 40 servers. A routine deploy restarts 10 servers at a time. During the last one, new connections jumped to about 400,000 a second, the authentication service’s p99 went from 50 ms to 4 s and then it failed, and the whole chat service was down for 25 minutes. Logs show clients reconnecting immediately after each failure, and every reconnect loading the user’s full channel list and recent history. What went wrong, and what do you fix first?',
    modelAnswer: `**What went wrong.**

1. **The deploy dropped a quarter of all clients at once.** Restarting 10 of 40 servers disconnected about 500,000 clients in the same moment, with no draining.
2. **Everyone reconnected at the same time.** Immediate reconnects, with no backoff or jitter, put 400,000 handshakes a second on the system: a reconnect storm.
3. **Each reconnect was expensive.** A token check plus a full reload of channels and history is a whole session start. The storm became a flood on authentication and storage.
4. **Failures fed the storm.** When authentication slowed, connections failed, clients retried at once, and load grew further, so the system could not recover on its own.

**Fix first, in this order.**

1. **Clients:** reconnect with exponential backoff and full jitter, capped, so reconnects spread over a minute or more instead of a second.
2. **The edge:** limit new connections per second and answer the excess with \`503\` and \`Retry-After\`, so overload waits at the door instead of reaching authentication.
3. **Deploys:** restart one or two servers at a time, stop new connections first, and close existing ones gradually over minutes.
4. **Make reconnects cheap:** resume from the last message the client saw instead of reloading everything, and cache or extend tokens so a reconnect doesn’t always need a full check.`,
    rubric: [
      {
        id: 'synchronised',
        criterion:
          'Identifies the synchronised mass disconnect and immediate reconnects as a reconnect storm',
        points: 1,
      },
      {
        id: 'jitter',
        criterion:
          'Fixes client reconnection with exponential backoff and jitter, and explains why backoff alone is not enough',
        points: 1,
      },
      {
        id: 'cost',
        criterion: 'Notices that each reconnect does a full session load, and makes resume cheap',
        points: 1,
      },
      {
        id: 'edge-and-deploy',
        criterion:
          'Adds admission control for new connections at the edge and drains servers gradually during deploys',
        points: 2,
      },
    ],
  },
  q3: {
    prompt:
      'Design real-time updates for a food delivery app. Customers on web and mobile see their order’s status and the courier on a map while the app is open, and must hear “your food is here” even when the app is closed. Couriers’ phones report their location every few seconds. Choose transports for each flow and explain what you build around them.',
    modelAnswer: `**Per flow, by direction and frequency.**

- **Customer, app open: SSE** (or a WebSocket in the native apps if they already have one). The flow is server to client only: order status changes and courier positions every few seconds. SSE over HTTP/2 gives reconnection and \`Last-Event-ID\` resume for free; the customer’s rare actions, such as cancelling or tipping, are normal API requests.
- **Customer, app closed: push notifications** through Apple’s service and Firebase Cloud Messaging for the important moments: order accepted, courier nearby, delivered. A closed or backgrounded app cannot hold a connection.
- **Courier location: a plain \`POST\` every few seconds,** batched when the signal is poor, or a WebSocket if the courier app also receives frequent instructions. Uploads tolerate a few seconds of delay, and requests survive patchy mobile networks well.

**What goes around them.**
- **Fan-out:** location and status events go to a pub/sub topic per order; connection servers subscribe for the orders their clients are watching. No unique state on connection servers, so any server can take a reconnect.
- **Resume:** every event has an id; a short history per order lets clients catch up after a drop. The map only needs the latest position, so replay can be just the newest event.
- **Connection hygiene:** heartbeats under the shortest idle timeout, jittered reconnect backoff, connection limits at the edge, and draining deploys.
- **Cost control:** send courier positions to customers only while their app is open and the order is in delivery, and reduce the rate when the courier is far away.`,
    rubric: [
      {
        id: 'per-flow',
        criterion:
          'Chooses a transport per flow from its direction and frequency, with SSE or WebSocket for the open app',
        points: 2,
      },
      {
        id: 'push',
        criterion:
          'Uses push notifications for the closed app and explains why a socket cannot work there',
        points: 1,
      },
      {
        id: 'fan-out-resume',
        criterion: 'Describes fan-out through pub/sub and a resume mechanism for reconnects',
        points: 1,
      },
      {
        id: 'hygiene',
        criterion: 'Covers heartbeats, jittered reconnects or draining deploys',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
