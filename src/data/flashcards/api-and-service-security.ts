import type { Flashcard } from '../schemas';

const lesson = 'api-and-service-security';

export default [
  {
    id: 's5-api-key',
    lesson,
    front: 'What does an API key identify, and how should you store it?',
    back: 'A program, not a person. Make it long and random, with a prefix that says what it is. Store only a fast hash, show it once, and give it the fewest rights that work.',
    kind: 'concept',
  },
  {
    id: 's5-rotation',
    lesson,
    front: 'How do you replace an API key without an outage?',
    back: 'Allow two valid keys. Create the new one, deploy it, watch the old one’s use fall to nothing, then revoke the old one.',
    kind: 'concept',
  },
  {
    id: 's5-key-vs-client-credentials',
    lesson,
    front: 'API key vs OAuth client credentials for a partner?',
    back: 'A key is simple, but the secret travels on every call, so one logged request leaks it. With client credentials, the secret goes only to the token service, and calls carry a short-lived token. The cost is running that service.',
    kind: 'trade-off',
  },
  {
    id: 's5-mtls',
    lesson,
    front: 'What does mTLS prove, and what does it not?',
    back: 'It proves which service is at the other end. It does not say what that service may do, or which user it acts for. Both need their own check.',
    kind: 'concept',
  },
  {
    id: 's5-confused-deputy',
    lesson,
    front: 'What is a confused deputy, and how do you avoid it between services?',
    back: 'A service with more rights is tricked into acting for a caller who lacks them. Send two identities, the calling service and the user, in a short-lived token meant for one receiver. Check both.',
    kind: 'concept',
  },
  {
    id: 's5-webhook-steps',
    lesson,
    front: 'What are the six steps for handling a webhook safely?',
    back: 'Verify the signature over the raw bytes. Compare in constant time. Check the signed time. Do each event id once. Store, answer, then work. Ask the provider before money moves.',
    kind: 'concept',
  },
  {
    id: 's5-raw-body',
    lesson,
    front: 'Why must a webhook signature be checked over the raw body?',
    back: 'Parsing and writing JSON again changes spaces and numbers, so genuine messages fail. Then somebody turns the check off.',
    kind: 'concept',
  },
  {
    id: 's5-webhook-window',
    lesson,
    front: 'How old may a signed webhook be by default in Stripe’s libraries?',
    back: 'Five minutes. The time is part of what is signed, so it cannot be changed. A copy can still pass within the window, so check the event id too.',
    kind: 'number',
  },
  {
    id: 's5-limits',
    lesson,
    front: 'Why is a rate limit by address alone not enough?',
    back: 'An attacker can use thousands of addresses, and one honest office may share one. Count by account, key and cost as well. Count operations, because one request can carry a batch of them.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
