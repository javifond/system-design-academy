import type { Flashcard } from '../schemas';

const lesson = 'ai-security-testers';

export default [
  {
    id: 'a7-candidate',
    lesson,
    front: 'An agent reports a flaw. What turns this candidate into a finding?',
    back: 'A separate step repeats it several times from a clean start, code judges it by a rule written before, and a control with a permitted account is judged as allowed.',
    kind: 'concept',
  },
  {
    id: 'a7-reasoning',
    lesson,
    front: 'Why must the validator not see the explorer’s reasoning?',
    back: 'A good story persuades. The validator may agree with it instead of testing the claim. It gets the route, the accounts and the rule, and nothing else.',
    kind: 'concept',
  },
  {
    id: 'a7-repeat-control',
    lesson,
    front: 'Repeats and a control: which mistake does each one catch?',
    back: 'Repeats catch chance: 1 in 10 becomes 1 in 100,000 after five. A control catches a wrong check, which would be wrong five times out of five.',
    kind: 'concept',
  },
  {
    id: 'a7-unproven',
    lesson,
    front:
      'A flaw shows in half of all attempts. How often does it pass a gate that wants five of five?',
    back: 'About 3% of the time. So “three of five” must not be thrown away. It is unproven, and a person looks at it.',
    kind: 'number',
  },
  {
    id: 'a7-tool-scope',
    lesson,
    front: 'Scope in the prompt or scope in the tool?',
    back: 'In the tool. The model chooses from a list of routes and accounts, and the tool adds the host and the password, counts the budget and refuses the rest. A prompt is a wish.',
    kind: 'trade-off',
  },
  {
    id: 'a7-cost',
    lesson,
    front: 'How many hours of people does one real finding cost?',
    back: 'Hours for one candidate ÷ share that is real. At one hour each and 5% real, 20 hours. At 15%, 6.7 hours.',
    kind: 'number',
  },
  {
    id: 'a7-ctf',
    lesson,
    front: 'What does a high CTF result say about an agent on your system?',
    back: 'That it has the technique. In a CTF a flaw is certain to exist and the string proves it. False candidates are not counted, and your business rules are not in it.',
    kind: 'concept',
  },
  {
    id: 'a7-misses',
    lesson,
    front: 'What do agents that test security typically miss?',
    back: 'Business rules that nobody wrote down, harm to people, effects outside the system, and everything without an oracle. Plant known flaws to see how much is missed.',
    kind: 'concept',
  },
  {
    id: 'a7-sign',
    lesson,
    front: 'Which three things do people sign when agents do the testing?',
    back: 'The scope before the test, the severity after the proof, and the closing of a finding. Proof shows that something happens, not that it matters.',
    kind: 'concept',
  },
] satisfies Flashcard[];
