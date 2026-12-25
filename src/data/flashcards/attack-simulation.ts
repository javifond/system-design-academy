import type { Flashcard } from '../schemas';

const lesson = 'attack-simulation';

export default [
  {
    id: 'a9-six-links',
    lesson,
    front: 'Which six links lead from an attack to a person who acts?',
    back: 'Happened, recorded, stored, matched by a rule, alerted, seen. A simulation reports the first link that broke, because each one has a different repair.',
    kind: 'concept',
  },
  {
    id: 'a9-first-link',
    lesson,
    front: 'Why must a simulation prove that its own action happened?',
    back: 'A simulator that is signed out does nothing and finds no gap. Without a check of the first link, that looks like a quiet, healthy week.',
    kind: 'concept',
  },
  {
    id: 'a9-status-unset',
    lesson,
    front: 'What span status does a server set when it answers 403, and what follows for sampling?',
    back: 'It leaves the status unset. A policy that keeps only errors drops the refusal, unless a client span of your own in the same trace has the status Error.',
    kind: 'concept',
  },
  {
    id: 'a9-errors-only',
    lesson,
    front:
      'run-0412 had 1,300 unexpected answers. How many traces would an errors-only sampler keep?',
    back: '1,276: the 1,180 with 503 and the 96 with 500. It would lose the 24 cars that opened after a cancellation, because nothing failed there.',
    kind: 'number',
  },
  {
    id: 'a9-baggage',
    lesson,
    front:
      'A run ID travels in baggage. What do you do at the entrance, in the services and at the exit?',
    back: 'Entrance: check the value, and in production delete the header. Services: copy only allowed keys to spans, in staging only. Exit: remove baggage before calls to outsiders.',
    kind: 'concept',
  },
  {
    id: 'a9-metric-label',
    lesson,
    front: 'Why is a run ID never a metric label?',
    back: 'Each new value starts new time series, which are used for one run and never again. Label metrics with the environment, and find the run by its time.',
    kind: 'concept',
  },
  {
    id: 'a9-insert-perform',
    lesson,
    front: 'Insert an invented event into the store, or perform the harmless action?',
    back: 'Inserting is quick and tests the rule and its alert, for every change of a rule. Performing also tests recording and the way to the store, so do it every week.',
    kind: 'trade-off',
  },
  {
    id: 'a9-green-run',
    lesson,
    front: 'After a fix, the same run finds nothing. What else do you need before you believe it?',
    back: 'A count of how often the dangerous moment occurred and was handled. And the small test must fail when you take the fix out.',
    kind: 'concept',
  },
  {
    id: 'a9-purple-red',
    lesson,
    front: 'Red team exercise or purple team?',
    back: 'Red: defenders do not know, so you see how they react, once. Purple: both teams sit together and repair each gap at once, but nobody is surprised.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
