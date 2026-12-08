import type { Flashcard } from '../schemas';

const lesson = 'client-server-request-lifecycle';

export default [
  {
    id: 'l1-cold-vs-warm',
    lesson,
    front:
      'Why is the first HTTPS request to a server much slower than the next one on the same connection?',
    back: 'The first pays for DNS, the TCP handshake and the TLS handshake before any HTTP bytes move. A reused (warm) connection skips all three.',
    kind: 'concept',
  },
  {
    id: 'l1-cold-latency',
    lesson,
    front:
      'Illustrative numbers: 95 ms RTT, 50 ms DNS, 50 ms server time, TLS 1.3. How long does a cold request take, and a warm one?',
    back: 'Cold ≈385 ms: DNS 50 + TCP 95 + TLS 95 + request and response 95 + server 50. Warm ≈145 ms: request and response 95 + server 50.',
    kind: 'number',
  },
  {
    id: 'l1-tls-round-trips',
    lesson,
    front:
      'How many round trips does a full TLS handshake add before application data, in TLS 1.3 and in TLS 1.2?',
    back: 'TLS 1.3: one. TLS 1.2: two.',
    kind: 'number',
  },
  {
    id: 'l1-dns-ttl',
    lesson,
    front: 'What does a DNS record’s TTL control, and why does it matter when you move a service?',
    back: 'How long resolvers may cache the answer. Until it expires, users keep reaching the old address, so lower the TTL well before a planned move.',
    kind: 'concept',
  },
  {
    id: 'l1-stateless',
    lesson,
    front:
      'Sessions move from app-server memory to a shared store. What do you gain, and what do you pay?',
    back: 'Gain: any instance can serve any request, so scaling and failover are easy and sticky sessions go away. Pay: an extra network hop per request and a new critical dependency to replicate and monitor.',
    kind: 'trade-off',
  },
  {
    id: 'l1-retry-storm',
    lesson,
    front: 'How do immediate client retries turn a slow dependency into an outage?',
    back: 'Each timeout creates more requests, multiplying load on the service that is already struggling (a retry storm). Use backoff with jitter, cap attempts and retry at one layer only.',
    kind: 'concept',
  },
  {
    id: 'l1-retry-multiplier',
    lesson,
    front:
      'Each of five layers makes up to three attempts at a failing call. How much load can reach the bottom layer?',
    back: '3⁵ = 243 times the original load. Retry at a single layer.',
    kind: 'number',
  },
  {
    id: 'l1-idempotency-key',
    lesson,
    front: 'A payment response is lost and the client retries. How do you avoid charging twice?',
    back: 'The client sends an idempotency key, reused on every retry. The server stores the key with the result in the same transaction as the charge and replays the stored result when the key repeats.',
    kind: 'concept',
  },
  {
    id: 'l1-untrusted-client',
    lesson,
    front: 'Why must the server re-check everything the client sends?',
    back: 'The client is code you do not control: anyone can replay or edit requests. Identity, permissions, validation and prices are decided on the server.',
    kind: 'concept',
  },
] satisfies Flashcard[];
