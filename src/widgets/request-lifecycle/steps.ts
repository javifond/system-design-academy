import type { SegmentId } from './model';

export interface StepCopy {
  /** Short label for the timeline bar. */
  label: string;
  title: string;
  happens: string;
  breaks: string;
}

/** Copy for each step of the request lifecycle widget (Lesson 1). */
export const STEPS: Record<SegmentId, StepCopy> = {
  dns: {
    label: 'DNS',
    title: 'DNS lookup',
    happens:
      'The browser asks a resolver for the server’s IP address. A cached answer is free; a cache miss walks the resolver chain and can take several round trips.',
    breaks:
      'Records still cached after you moved servers (the TTL has not expired), a resolver outage, or a name that no longer resolves because the domain expired.',
  },
  tcp: {
    label: 'TCP',
    title: 'TCP handshake',
    happens:
      'Client and server exchange three packets to open a connection. That costs one full round trip before any request bytes move.',
    breaks:
      'The server has hit its connection limit, a firewall silently drops packets so the connect attempt times out, or packet loss forces retransmissions.',
  },
  tls: {
    label: 'TLS',
    title: 'TLS handshake',
    happens:
      'Client and server agree on encryption keys and the server proves who it is with a certificate. TLS 1.3 needs one round trip; TLS 1.2 needed two.',
    breaks:
      'An expired or wrongly issued certificate, a missing intermediate certificate, a client clock that is far off, or no protocol version both sides support.',
  },
  request: {
    label: 'Request',
    title: 'Request travels',
    happens:
      'The HTTP request (method, path, headers, cookies, body) crosses the network: about half a round trip. It usually reaches a CDN or load balancer first.',
    breaks:
      'The load balancer has no healthy servers to send it to (502 or 503), the request is too large, or a security rule at the edge blocks it.',
  },
  server: {
    label: 'Server',
    title: 'Server work',
    happens:
      'The app checks the request, reads caches, queries the database and builds the response. This is usually where your own code spends its time.',
    breaks:
      'The database connection pool is exhausted, a query is slow, a downstream service times out, or the servers run out of CPU.',
  },
  response: {
    label: 'Response',
    title: 'Response returns',
    happens:
      'Status, headers and body travel back: another half round trip, longer for large bodies. Then the browser can render.',
    breaks:
      'The client gives up before the response arrives. The server may have finished the work, but the client never learns the outcome: a lost response.',
  },
};
