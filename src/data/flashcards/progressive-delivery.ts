import type { Flashcard } from '../schemas';

const lesson = 'progressive-delivery';

export default [
  {
    id: 'd6-control',
    lesson,
    front: 'What should a canary be compared with, and why?',
    back: 'A control group: the old version, started at the same time, with the same size and share of traffic. Yesterday had other traffic, and the old fleet has warm caches.',
    kind: 'concept',
  },
  {
    id: 'd6-sample-size',
    lesson,
    front:
      'How many requests does each group need before you can see a change d in a failure rate p?',
    back: 'About 16 × p × (1 − p) ÷ d², for 95% confidence and 80% power. From 0.5% to 1%, that is about 3,200. It assumes independent requests and a single look.',
    kind: 'number',
  },
  {
    id: 'd6-small-step',
    lesson,
    front: 'What can a 1% step find, and what can it not find?',
    back: 'It finds disasters: one request in five failing shows after about 100 requests. It rarely finds small losses, or a change in orders, because that needs far more traffic.',
    kind: 'trade-off',
  },
  {
    id: 'd6-time',
    lesson,
    front: 'A canary step has enough requests after four minutes. Why wait longer?',
    back: 'Some faults need time and not volume: memory leaks, caches that must expire, nightly jobs. Ask for enough requests and enough time.',
    kind: 'concept',
  },
  {
    id: 'd6-third-answer',
    lesson,
    front: 'Which three answers does a rollout gate need?',
    back: 'Go on, go back, and wait because there is too little data. If an empty result counts as success, a canary that nobody visits goes to 100%.',
    kind: 'concept',
  },
  {
    id: 'd6-fixed-vs-compare',
    lesson,
    front: 'A fixed limit vs a comparison with the control?',
    back: 'A fixed limit catches disasters and faults that hit both groups, such as a shared database that is overloaded. A comparison catches small changes from this release. Use both.',
    kind: 'trade-off',
  },
  {
    id: 'd6-burn-rate',
    lesson,
    front: 'Why can a canary that fails every request leave the error budget alert silent?',
    back: 'At 1% of the traffic and a target of 99.9%, the whole service burns its budget at only 10 times the normal rate. The one-hour alert fires at 14.4, and the six-hour alert needs hours. Work it out from the canary’s requests alone.',
    kind: 'number',
  },
  {
    id: 'd6-not-undone',
    lesson,
    front: 'What does an automatic way back not undo?',
    back: 'Data that the new version wrote, emails and payments already sent, messages in queues, and copies on devices, such as an app or a crashed computer.',
    kind: 'concept',
  },
  {
    id: 'd6-app-stores',
    lesson,
    front: 'How do app store rollouts differ from a canary on your servers?',
    back: 'You can pause them but not take the version back. Users who have it keep it, so the repair is a new version. Put risky features behind a flag.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
