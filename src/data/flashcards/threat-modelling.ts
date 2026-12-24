import type { Flashcard } from '../schemas';

const lesson = 'threat-modelling';

export default [
  {
    id: 's1-four-questions',
    lesson,
    front: 'What are the four questions of threat modelling?',
    back: 'What are we working on? What can go wrong? What are we going to do about it? Did we do a good enough job?',
    kind: 'concept',
  },
  {
    id: 's1-design-vs-implementation',
    lesson,
    front: 'Insecure design vs insecure implementation?',
    back: 'Insecure design: the control was never planned. Insecure implementation: it was planned, and coded wrongly. Perfect code cannot fix the first, and a scanner cannot see it.',
    kind: 'trade-off',
  },
  {
    id: 's1-boundary',
    lesson,
    front: 'How do you find a trust boundary that is not the internet edge?',
    back: 'Ask at each arrow: does somebody else control the sender, does the customer change, do the rights change, does the owner change?',
    kind: 'concept',
  },
  {
    id: 's1-stride',
    lesson,
    front: 'What do the six letters of STRIDE stand for?',
    back: 'Spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege.',
    kind: 'concept',
  },
  {
    id: 's1-properties',
    lesson,
    front: 'Which property does each STRIDE threat break?',
    back: 'Spoofing: authentication. Tampering: integrity. Repudiation: non-repudiation. Disclosure: confidentiality. Denial of service: availability. Elevation: authorisation.',
    kind: 'concept',
  },
  {
    id: 's1-per-element',
    lesson,
    front: 'Which STRIDE threats apply to a data flow or a data store?',
    back: 'Three: tampering, information disclosure and denial of service. A process has all six. An outside party has spoofing and repudiation.',
    kind: 'number',
  },
  {
    id: 's1-four-answers',
    lesson,
    front: 'What are the four answers to a threat, and which do you look for first?',
    back: 'Mitigate, eliminate, transfer, accept. Look for eliminate first: it needs no maintenance, and it is cheapest while the design is a drawing. Accepting needs an owner and a date.',
    kind: 'concept',
  },
  {
    id: 's1-trigger',
    lesson,
    front: 'When does a change need a threat model?',
    back: 'When a line moves: a new input from outside, a new party, a new kind of sensitive data, a new right, or money moving in a new way.',
    kind: 'concept',
  },
  {
    id: 's1-model-vs-pentest',
    lesson,
    front: 'Threat model vs penetration test?',
    back: 'A threat model checks the design before the code, and finds missing controls. A penetration test attacks the running system, and finds what really works. Neither replaces the other.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
