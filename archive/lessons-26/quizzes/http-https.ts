import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'http-https',
  q1: {
    prompt:
      'Your mobile app’s API moves from HTTP/1.1, where the app kept six connections per host, to HTTP/2 on one connection. Many users are on patchy mobile networks. What is the main trade-off?',
    options: [
      {
        id: 'A',
        text: 'Fewer connections and handshakes, and no more waiting behind a slow response, but one lost TCP packet now stalls every request in flight.',
        correct: true,
        why: 'HTTP/2 multiplexes streams on one connection, which removes HTTP-level head-of-line blocking and the cost of extra handshakes. TCP still delivers one ordered byte stream, so a lost packet holds up every stream until it is retransmitted. On lossy links that can make one HTTP/2 connection slower than six HTTP/1.1 connections; HTTP/3 over QUIC removes this.',
      },
      {
        id: 'B',
        text: 'Requests become safe to retry, because HTTP/2 makes every request idempotent.',
        correct: false,
        why: 'Idempotency belongs to the method and the server’s behaviour, not the HTTP version. A `POST` is no safer to repeat over HTTP/2 than over HTTP/1.1.',
      },
      {
        id: 'C',
        text: 'TLS is no longer needed, because HTTP/2 encrypts its own frames.',
        correct: false,
        why: 'HTTP/2 frames are not encrypted by HTTP/2. Browsers use HTTP/2 over TLS, negotiated with `h2` in the TLS handshake.',
      },
      {
        id: 'D',
        text: 'Responses become cacheable by CDNs by default.',
        correct: false,
        why: 'Cacheability comes from `Cache-Control` and related headers, which mean the same in every HTTP version.',
      },
    ],
  },
  q2: {
    prompt:
      'Your single-page app serves `index.html` with `Cache-Control: public, max-age=3600` through a CDN, and scripts named by content hash (`app.3f9a1c.js`) with `max-age=31536000, immutable`. Each deploy uploads the new files and deletes the old ones. After this morning’s deploy, a share of users get a blank page and the console shows 404s for `app.3f9a1c.js`. What went wrong, and what do you fix first?',
    modelAnswer: `**What went wrong.** The CDN (and some browsers) still hold the old \`index.html\` for up to an hour. That page references the old bundle, \`app.3f9a1c.js\`, which the deploy deleted. Anyone who gets the cached page asks for a file that no longer exists, so the page loads with no scripts. The fingerprinted files were fine; the page that points to them was cached for too long and the old files were removed too early.

**Fix first: restore the old files.** Put the previous deploy's assets back (or roll the deploy back). That fixes every user immediately, whatever copy of the page they have. Purging \`index.html\` from the CDN helps new requests but cannot reach browsers that already cached it for an hour.

**Then fix the process.**
- Serve \`index.html\` with \`no-cache\` (and an \`ETag\`), or a very short \`max-age\`, so clients revalidate it on each load. A \`304\` keeps that cheap.
- Keep old fingerprinted assets for at least as long as any page referencing them can be cached, for example for several deploys or a few days.
- Upload new assets before switching the page to them, never the other way round.
- Add a smoke test after deploy that loads the page through the CDN and checks every referenced asset returns 200.`,
    rubric: [
      {
        id: 'stale-html',
        criterion: 'Says the cached page still references the old bundle',
        points: 2,
      },
      {
        id: 'deleted-assets',
        criterion: 'Identifies deleting old assets as what turned a stale page into a broken one',
        points: 2,
      },
      {
        id: 'restore-first',
        criterion:
          'Restores the old assets or rolls back first, noting a CDN purge cannot fix browser caches',
        points: 2,
      },
      {
        id: 'html-headers',
        criterion: 'Changes the page’s headers to `no-cache` with a validator or a short `max-age`',
        points: 1,
      },
      {
        id: 'retention',
        criterion: 'Keeps old assets for a retention window and uploads new assets before the page',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'You run a SaaS product where each customer can serve the app from their own domain (for example `shop.customer.example`). There are 10,000 such domains today and more every week, all pointing at your CDN. Certificates issued from March 2029 may be valid for at most 47 days. Design how these domains get and keep working HTTPS. Cover issuing, serving, renewing, where TLS ends, and what happens when a customer moves their domain away.',
    modelAnswer: `**Serving many names.** One set of edge addresses serves every customer; the client names the host it wants with SNI, and the edge picks that customer's certificate. Certificates live in a store the edge can load on demand, not in a config file per domain.

**Issuing and renewing.** Everything is automated: when a customer adds a domain, verify they control it (it already points at you, or they add a record you ask for), then request a certificate from a certificate authority's automated issuance service. Renew on a schedule, at about two-thirds of the lifetime, with retries and backoff, and spread renewals out so 10,000 domains do not all renew on the same day. With 47-day certificates that is a renewal roughly every month per domain, so the job runs continuously.

**Monitoring.** Alert on any certificate within a couple of weeks of expiry, on renewal failure rates, and on validation failures per customer. Test the full chain clients receive, not only the leaf.

**Where TLS ends.** Terminate at the edge for speed, then open a separate encrypted connection to the origin. Do not leave the inner hop in plain text.

**HSTS.** Each customer owns their domain, so let them opt in to HSTS; do not send \`includeSubDomains\` on their behalf, because you do not know what else runs under their domain.

**Customer leaves.** When their domain stops pointing at you, renewal validation fails. Keep serving the current certificate until it expires, notify the customer, then stop renewing and remove it. Never let one customer's failures block renewals for others.`,
    rubric: [
      {
        id: 'sni',
        criterion: 'Uses SNI to serve many certificates from shared edge addresses',
        points: 2,
      },
      {
        id: 'automation',
        criterion:
          'Automates validation, issuance and renewal well before expiry, spread over time',
        points: 2,
      },
      {
        id: 'monitoring',
        criterion: 'Monitors expiry and renewal failures, including the full chain',
        points: 1,
      },
      {
        id: 'origin-tls',
        criterion: 'Terminates at the edge and encrypts the hop to the origin',
        points: 1,
      },
      {
        id: 'lifecycle',
        criterion:
          'Handles a customer moving away: validation fails, serve until expiry, notify, stop renewing',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
