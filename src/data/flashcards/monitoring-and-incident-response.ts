import type { Flashcard } from '../schemas';

const lesson = 'monitoring-and-incident-response';

export default [
  {
    id: 's9-audit-vs-debug',
    lesson,
    front: 'Audit log vs debugging log?',
    back: 'Audit: who did what, in fixed fields, no gaps, and nobody can delete it before its period ends. Debugging: why a request failed, may be sampled, kept for days or weeks.',
    kind: 'trade-off',
  },
  {
    id: 's9-what-to-record',
    lesson,
    front: 'Which seven questions does an audit entry answer?',
    back: 'Who, on whose behalf, what, which object, when, from where, and with what result. Never a password, a token, a session identifier or a card number.',
    kind: 'concept',
  },
  {
    id: 's9-out-of-reach',
    lesson,
    front: 'How do you keep a log out of the reach of an intruder?',
    back: 'Send it to a separate account, where the application can only add. Lock it for a fixed period, seal it with signed digests, and raise an alarm when it goes silent.',
    kind: 'concept',
  },
  {
    id: 's9-base-rate',
    lesson,
    front:
      '50,000 sign-ins a day, 5 thieves. A detector catches 99% and wrongly flags 1%. How many alarms are real?',
    back: 'About 1 in 100: 5 real and 500 false. Fewer false alarms help far more than catching the last 1%.',
    kind: 'number',
  },
  {
    id: 's9-canary',
    lesson,
    front: 'What is a canary token, and what does it miss?',
    back: 'Something planted that nobody has a reason to touch, such as a false customer or an unused key. Any use is news. It misses an intruder who never trips over it.',
    kind: 'concept',
  },
  {
    id: 's9-containment-order',
    lesson,
    front: 'In which order do you contain an intruder?',
    back: 'Save evidence that costs minutes. End sessions and tokens, not only the password. Look for new accounts and keys. Rotate all that could have been read. Close the hole. If data is flowing out and saving is slow, cut first.',
    kind: 'concept',
  },
  {
    id: 's9-watch-or-cut',
    lesson,
    front: 'Watch the intruder, or cut them off?',
    back: 'Watching may show how far they got, and gives them time. NIST wants the lawyers asked first. For a product team, cut off: your log should show the scope.',
    kind: 'trade-off',
  },
  {
    id: 's9-gdpr-clock',
    lesson,
    front: 'GDPR breach notice: how long, from when, and to whom?',
    back: 'The controller tells the authority within 72 hours of becoming aware, where feasible, unless a risk to people is unlikely. A processor tells the controller without undue delay. People are told if a high risk is likely, with a few exceptions.',
    kind: 'number',
  },
  {
    id: 's9-review',
    lesson,
    front: 'What does a blameless review ask, and what does it leave behind?',
    back: 'How did each choice make sense at the time? It leaves a few actions, each with an owner, a date and a test, and a threat model with the missing threat in it.',
    kind: 'concept',
  },
] satisfies Flashcard[];
