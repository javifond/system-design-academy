import type { Flashcard } from '../schemas';

const lesson = 'chaos-engineering';

export default [
  {
    id: 'd8-experiment',
    lesson,
    front: 'Experiment vs test?',
    back: 'A test checks something that you know. An experiment asks about something that you believe and have not seen. If you know that it will break, fix it instead.',
    kind: 'concept',
  },
  {
    id: 'd8-card',
    lesson,
    front: 'What belongs on the card of a chaos experiment?',
    back: 'Steady state, hypothesis, one fault, blast radius, stop conditions, the person who stops, and the result: predicted against seen.',
    kind: 'concept',
  },
  {
    id: 'd8-steady-state',
    lesson,
    front: 'What makes a good steady state?',
    back: 'A number that customers would notice, such as orders completed a minute. Processor load can double while everybody is happy, or stay flat while nobody can pay.',
    kind: 'concept',
  },
  {
    id: 'd8-slow-dead',
    lesson,
    front: 'Why is a slow dependency worse than a dead one?',
    back: 'A dead one refuses and gives your connection back. A slow one keeps it, so the pool fills and pages that never needed that dependency stop too. Often no error is reported.',
    kind: 'trade-off',
  },
  {
    id: 'd8-arithmetic',
    lesson,
    front:
      '5 payments a second, 40 connections, and a provider that now takes 30 seconds. What happens?',
    back: 'You need 5 × 30 = 150 connections. The 40 are full after 8 seconds, and at most 80 payments a minute finish, of 300.',
    kind: 'number',
  },
  {
    id: 'd8-netflix-limits',
    lesson,
    front: 'Which limits did Netflix publish for its automated experiments?',
    back: 'Weekdays from 9 to 5, at most 5% of the traffic in any region at once, an automatic stop, and none while traffic is being moved out of a region.',
    kind: 'number',
  },
  {
    id: 'd8-production',
    lesson,
    front: 'Test environment vs production for an experiment?',
    back: 'A test environment harms nobody and proves less, above all with little traffic. Production tells the truth and carries risk. Go step by step: paper, test, test accounts, 1%, more.',
    kind: 'trade-off',
  },
  {
    id: 'd8-clock',
    lesson,
    front: 'When does the clock start in a recovery drill, and when does it stop?',
    back: 'It starts at the first failure that customers feel, not at the alert. It stops when their requests succeed again, not when the restore or the promotion is done.',
    kind: 'concept',
  },
  {
    id: 'd8-objective-sla',
    lesson,
    front: 'Recovery objective vs SLA?',
    back: 'An objective is a goal that you set and can test. An SLA is an agreement with customers, with consequences if you miss it. Keep the objective tighter than the contract.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
