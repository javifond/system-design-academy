import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'rest-design-status-codes',
  q1: {
    prompt:
      'A partner exports all 2 million appointments every night through `GET /appointments?page=N&size=100`, while patients keep booking. The partner reports missing and duplicated appointments, and the last pages take seconds each. Which change fixes it, and what does it cost?',
    options: [
      {
        id: 'A',
        text: 'Switch to cursor pagination over a unique, ordered key, with an opaque token and `has_more`: pages stay stable while rows are added and every page costs the same, but clients lose page numbers and an easy total count.',
        correct: true,
        why: 'Offsets are recomputed on every request, so inserts shift the window and rows are skipped or repeated, and the database reads and throws away `offset` rows on deep pages. A cursor continues after the last item seen, at the same cost at any depth. The trade-off is that you can only go forwards and backwards, and totals need a separate query.',
      },
      {
        id: 'B',
        text: 'Raise the page size to 10,000 so the export needs far fewer requests.',
        correct: false,
        why: 'Fewer pages means fewer chances to drift, but inserts between pages still skip or duplicate rows, deep offsets are still expensive, and responses become large and slow.',
      },
      {
        id: 'C',
        text: 'Keep offsets and cache each page at the CDN for an hour so repeated pages are cheap.',
        correct: false,
        why: 'Caching makes pages cheaper but not consistent: cached pages from different moments make the gaps and duplicates worse, and the export now also reads stale data.',
      },
      {
        id: 'D',
        text: 'Return all appointments in one response, so there is no pagination to go wrong.',
        correct: false,
        why: 'One huge response holds memory on the server, risks timeouts at every hop, and a single failure means starting again. It trades a consistency problem for an availability one.',
      },
    ],
  },
  q2: {
    prompt:
      'After a release that added stricter postcode validation to `POST /payments`, your dashboard shows 5xx responses rising from 0.1% to 4%, and requests from the mobile app have tripled while active users are flat. Gateway logs show the same request bodies arriving three or four times. A few customers report being charged twice. What went wrong, and what do you fix first?',
    modelAnswer: `**What went wrong.** The new validation rejects some postcodes by throwing, and the error handler turns that into \`500\`. To every client, gateway and library a 5xx means "temporary, try again", so each rejected payment is retried two or three more times: traffic triples with no new users. The retries cannot succeed, because the request itself is invalid. Worse, some \`POST\` requests are retried after the payment was actually taken (a timeout, or validation that runs after charging), and without an idempotency key each retry charges again.

**Fix first, in this order.**
1. Stop the double charges: find and refund duplicates, and make sure \`POST /payments\` requires an \`Idempotency-Key\` that the server stores and replays.
2. Return the right status: a broken rule is a client error, \`422 Unprocessable Content\` (or \`400\` for malformed input), with a Problem Details body naming the field. Clients stop retrying 4xx.
3. Check the retry policy: retries only on 408, 429 and 5xx, with exponential backoff, jitter and a cap, and only at one layer (app or gateway, not both).

**Then.** Add an alert on the ratio of 4xx to 5xx by endpoint after each release, and test that validation errors map to 4xx before shipping.`,
    rubric: [
      {
        id: 'cause-5xx',
        criterion: 'Identifies validation errors returned as 5xx as the trigger for retries',
        points: 2,
      },
      {
        id: 'amplification',
        criterion:
          'Explains the tripled traffic as retries at several layers of a request that cannot succeed',
        points: 1,
      },
      {
        id: 'double-charge',
        criterion:
          'Links double charges to retried `POST` requests without idempotency keys, and fixes that first',
        points: 2,
      },
      {
        id: 'status',
        criterion: 'Returns `422` or `400` with a Problem Details body instead of `500`',
        points: 2,
      },
      {
        id: 'retry-policy',
        criterion: 'Limits retries: retryable codes only, backoff with jitter, one layer',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Design the API for selling concert tickets. A buyer picks seats, which are held for 10 minutes, then pays. Clients are the web app, a mobile app and partner resellers whose integrations retry aggressively. Sketch the resources and methods, the status codes for the main failures, and how you stop double sales and lost holds.',
    modelAnswer: `**Resources.** \`/events/{id}\`, \`/events/{id}/seats\` (availability, cursor-paginated for big venues), \`/holds\`, \`/orders\`.

**Holding seats.** \`POST /holds\` with seat ids and an \`Idempotency-Key\`. On success \`201 Created\`, \`Location: /holds/{holdId}\`, and an \`expiresAt\` ten minutes out. A seat that is already held or sold gives \`409 Conflict\` with a Problem Details body listing the seats that clashed. A partner retrying the same request with the same key gets the same hold back, not a second one.

**Paying.** \`POST /orders\` with the hold id, payment details and its own idempotency key; the order is created only if the hold is still valid. An expired hold gives \`409\` (or \`410 Gone\` on the hold itself). If payment confirmation is slow, return \`202 Accepted\` with a status URL to poll rather than holding the connection.

**Stopping double sales.** The uniqueness lives in the database: a seat can belong to one active hold or order, enforced by a constraint or conditional update, not by a check-then-write in application code. Changes to an existing hold (adding a seat) use \`If-Match\` with the hold's \`ETag\`, so two tabs cannot overwrite each other: \`412\` for the stale one.

**Partners.** Per-partner rate limits with \`429\` and \`Retry-After\`; 4xx for anything they must fix, so their retries stop; dated versions so changes don't break them.

**Errors.** One Problem Details format with stable \`type\` URLs: seat-unavailable, hold-expired, payment-declined.`,
    rubric: [
      {
        id: 'resources',
        criterion:
          'Resource model with holds and orders as resources, created with `POST` and `201` + `Location`',
        points: 2,
      },
      {
        id: 'idempotency',
        criterion: 'Idempotency keys on hold and order creation, explained against partner retries',
        points: 2,
      },
      {
        id: 'conflicts',
        criterion:
          'Right status codes: `409` for taken seats or expired holds, `412` with `If-Match`, `429` with `Retry-After`',
        points: 2,
      },
      {
        id: 'integrity',
        criterion:
          'Prevents double sale in the data layer (constraint or conditional update), not check-then-write',
        points: 1,
      },
      {
        id: 'errors-evolution',
        criterion: 'Consistent Problem Details errors, and versioning or cursors where they matter',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
