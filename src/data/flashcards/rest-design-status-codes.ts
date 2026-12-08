import type { Flashcard } from '../schemas';

const lesson = 'rest-design-status-codes';

export default [
  {
    id: 'l6-idempotent',
    lesson,
    front: 'Which HTTP methods are idempotent, and why does it matter?',
    back: '`GET`, `HEAD`, `OPTIONS`, `TRACE`, `PUT` and `DELETE`. Repeating them has the same effect as sending once, so a client may resend after a dropped connection. `POST` and `PATCH` are not.',
    kind: 'concept',
  },
  {
    id: 'l6-put-patch-post',
    lesson,
    front: '`PUT` vs `PATCH` vs `POST`?',
    back: '`PUT`: create or replace the whole state; idempotent. `PATCH`: apply changes; not idempotent unless conditional. `POST`: the resource processes the input, often creating a child; not idempotent.',
    kind: 'trade-off',
  },
  {
    id: 'l6-idempotency-key',
    lesson,
    front: 'How does an idempotency key make a `POST` safe to retry?',
    back: 'The client sends a unique key per operation with every attempt. The server stores the first result under it and replays it for retries. Stripe keeps keys at least 24 hours and replays even a `500`.',
    kind: 'concept',
  },
  {
    id: 'l6-401-403',
    lesson,
    front: '`401` vs `403`?',
    back: '`401`: not authenticated; must send `WWW-Authenticate`; log in and retry. `403`: authenticated but not allowed; retrying with the same credentials won’t help.',
    kind: 'trade-off',
  },
  {
    id: 'l6-400-422',
    lesson,
    front: '`400` vs `422`?',
    back: '`400 Bad Request`: the general client error, typically malformed syntax. `422 Unprocessable Content`: well formed but breaks a rule, such as a booking in the past. Both mean fix the request, don’t retry.',
    kind: 'trade-off',
  },
  {
    id: 'l6-retryable',
    lesson,
    front: 'Which status codes should a client retry?',
    back: '`408`, `429` and 5xx (plus timeouts), with exponential backoff and jitter, honouring `Retry-After`, and only when the request is idempotent or carries an idempotency key.',
    kind: 'concept',
  },
  {
    id: 'l6-202',
    lesson,
    front: 'How should an API handle an operation that takes minutes?',
    back: 'Return `202 Accepted` with a status monitor URL the client polls (Azure uses an `operation-location` header). HTTP cannot send a second status code later.',
    kind: 'concept',
  },
  {
    id: 'l6-problem-details',
    lesson,
    front: 'What is Problem Details?',
    back: 'RFC 9457’s error format, `application/problem+json`, with `type` (a URL naming the problem), `title`, `status`, `detail` (for humans, not for parsing) and `instance`.',
    kind: 'concept',
  },
  {
    id: 'l6-lost-update',
    lesson,
    front: 'How do you stop two editors silently overwriting each other?',
    back: 'Send an `ETag`; require `If-Match` on updates; the stale writer gets `412 Precondition Failed`. Answer `428 Precondition Required` to updates that leave the condition out.',
    kind: 'concept',
  },
  {
    id: 'l6-cursor',
    lesson,
    front: 'Offset vs cursor pagination?',
    back: 'Offset: jump to any page and show totals, but deep pages are slow and inserts cause skips and duplicates. Cursor: stable and same cost at any depth, but next and previous only. Keep cursors opaque.',
    kind: 'trade-off',
  },
  {
    id: 'l6-versioning',
    lesson,
    front: 'How does Stripe keep old API versions working?',
    back: 'Dated versions; each account is pinned to its first version. Responses are built at the current version, then version change modules transform them back to the caller’s version.',
    kind: 'concept',
  },
  {
    id: 'l6-redirect',
    lesson,
    front: '`301` vs `308`?',
    back: 'Both are permanent redirects. After a `301` a client may turn a `POST` into a `GET`; `308` is the one to use when the method must be kept (`307` for temporary).',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
