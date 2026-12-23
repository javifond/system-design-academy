import type { Flashcard } from '../../schemas';

const lesson = 'request-path';

export default [
  {
    id: 'l2-http2-hol',
    lesson,
    front: 'Which head-of-line blocking does HTTP/2 remove, and which does it leave?',
    back: 'It removes HTTP-level blocking: many streams share one connection instead of one response at a time. It leaves TCP-level blocking: one lost packet stalls every stream until it is retransmitted.',
    kind: 'trade-off',
  },
  {
    id: 'l2-http3-why',
    lesson,
    front: 'What does HTTP/3 gain by running over QUIC instead of TCP?',
    back: 'Loss stalls only the streams in the lost packet; transport and TLS handshakes are combined; connections survive a change of network (connection migration).',
    kind: 'concept',
  },
  {
    id: 'l2-0rtt',
    lesson,
    front: 'What is the risk of 0-RTT (early) data, and how do you handle it?',
    back: 'An attacker can replay it. Only send or accept requests that are safe to repeat in early data.',
    kind: 'trade-off',
  },
  {
    id: 'l2-tls-gives',
    lesson,
    front: 'What three properties does TLS give a connection?',
    back: 'The server is authenticated (the client optionally), the data is confidential, and it cannot be changed without detection (integrity).',
    kind: 'concept',
  },
  {
    id: 'l2-sni',
    lesson,
    front: 'What problem does SNI solve?',
    back: 'Many sites on one address: the client names the host in its first TLS message, so the server can present the right certificate.',
    kind: 'concept',
  },
  {
    id: 'l2-hsts',
    lesson,
    front: 'What does HSTS protect against that a redirect to HTTPS does not?',
    back: 'After the first visit the browser never sends a plain HTTP request, so there is nothing for an attacker to intercept or downgrade. Users also cannot click past certificate errors.',
    kind: 'trade-off',
  },
  {
    id: 'l2-cert-lifetime',
    lesson,
    front:
      'Maximum validity of a public TLS certificate issued from March 2026, March 2027 and March 2029?',
    back: '200 days, 100 days, 47 days (CA/Browser Forum Baseline Requirements). Renewal must be automated.',
    kind: 'number',
  },
  {
    id: 'l2-no-cache',
    lesson,
    front: '`no-cache` vs `no-store`?',
    back: '`no-cache`: caches may store it but must revalidate with the server before every reuse. `no-store`: no cache may store it at all.',
    kind: 'trade-off',
  },
  {
    id: 'l2-private',
    lesson,
    front: 'What does `Cache-Control: private` allow and forbid?',
    back: 'The browser may store and reuse it; shared caches such as a CDN or proxy must not store it. Use it for personalised responses.',
    kind: 'concept',
  },
  {
    id: 'l2-immutable',
    lesson,
    front:
      'How do you cache static files so they are never revalidated, yet updates reach users at once?',
    back: 'Put a content hash in the file name and serve it with `max-age=31536000, immutable`. A new version gets a new name, referenced by a page that is itself revalidated.',
    kind: 'concept',
  },
  {
    id: 'l2-304',
    lesson,
    front: 'What does a `304 Not Modified` save, and what does it not?',
    back: 'It saves sending the body again. It does not save the round trip: the client still had to ask.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
