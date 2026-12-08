import type { Flashcard } from '../schemas';

const lesson = 'long-polling-websockets-sse';

export default [
  {
    id: 'l9-four',
    lesson,
    front: 'Short polling vs long polling vs SSE vs WebSocket: direction?',
    back: 'Short and long polling: the client asks, the server answers. SSE: one open response, server to client only. WebSocket: one upgraded connection, frames both ways.',
    kind: 'trade-off',
  },
  {
    id: 'l9-long-poll',
    lesson,
    front: 'What does long polling cost?',
    back: 'Full HTTP headers on every message, held requests on every server and proxy, and events that bunch up wait: up to three network trips. RFC 6202 calls a 30-second timeout safer than longer ones.',
    kind: 'concept',
  },
  {
    id: 'l9-long-poll-timeout',
    lesson,
    front: 'Long-poll timeout RFC 6202 recommends?',
    back: '30 seconds. Experiments worked up to 120 seconds, but proxies and servers along the path often cut sooner.',
    kind: 'number',
  },
  {
    id: 'l9-sse-format',
    lesson,
    front: 'What fields can an SSE event have?',
    back: '`data` (the payload), `event` (its type), `id` (the stream position) and `retry` (milliseconds before reconnecting). A line starting with a colon is a comment, useful as a keep-alive.',
    kind: 'concept',
  },
  {
    id: 'l9-last-event-id',
    lesson,
    front: 'How does SSE resume after a dropped connection?',
    back: 'The browser reconnects and sends `Last-Event-ID` with the last `id` it saw. The server must keep recent events somewhere it can replay them from, on any server.',
    kind: 'concept',
  },
  {
    id: 'l9-sse-non-200',
    lesson,
    front: 'When does an `EventSource` stop reconnecting?',
    back: 'On `204`, which is the intended way to stop it, but also on any other non-`200` status or wrong content type. A `503` during a deploy stops it for good unless your code opens a new one.',
    kind: 'concept',
  },
  {
    id: 'l9-ws-handshake',
    lesson,
    front: 'How does a WebSocket start, and why are client frames masked?',
    back: 'An HTTP/1.1 request with `Upgrade: websocket`, answered by `101 Switching Protocols`. Client frames are masked so a script cannot craft bytes a proxy would mistake for an HTTP request and cache.',
    kind: 'concept',
  },
  {
    id: 'l9-ws-missing',
    lesson,
    front: 'What does the WebSocket protocol not give you?',
    back: 'Reconnection, resume after a drop, acknowledgements and ordering across connections. It has ping, pong and close frames; the rest is application work.',
    kind: 'concept',
  },
  {
    id: 'l9-idle-timeouts',
    lesson,
    front: 'Why do quiet real-time connections drop, and what fixes it?',
    back: 'Every hop has an idle timeout: Amazon’s load balancer 60 s by default, Google Cloud’s backend timeout 30 s, API Gateway WebSockets 10 minutes. Send heartbeats more often than the shortest one.',
    kind: 'number',
  },
  {
    id: 'l9-http2',
    lesson,
    front: 'Why does HTTP/2 help SSE?',
    back: 'On HTTP/1.1 each stream uses one of the few connections a browser allows per server. On HTTP/2 streams share one connection, and servers should allow at least 100 concurrent streams.',
    kind: 'concept',
  },
  {
    id: 'l9-reconnect-storm',
    lesson,
    front: 'How do you avoid a reconnect storm?',
    back: 'Exponential backoff with jitter on clients, cheap reconnects (resume, not reload), limits on new connections at the edge, and deploys that drain servers gradually.',
    kind: 'concept',
  },
  {
    id: 'l9-mobile',
    lesson,
    front: 'Why can’t a mobile app rely on a socket for updates?',
    back: 'Apps in the background are suspended shortly after leaving the foreground and may be terminated. Use push notifications through Apple’s service or Firebase Cloud Messaging, and reconnect when the app opens.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
