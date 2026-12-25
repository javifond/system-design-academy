import type { Flashcard } from '../schemas';

const lesson = 'security-testing-methods';

export default [
  {
    id: 'a1-oracle',
    lesson,
    front: 'What is a test oracle, and what does a security test find without one of its own?',
    back: 'The rule that tells a test that something is wrong. Without one, it finds crashes and known patterns, and nothing that is wrong only in your company.',
    kind: 'concept',
  },
  {
    id: 'a1-origins',
    lesson,
    front: 'Name four origins of an oracle.',
    back: 'Implicit: nearly always wrong, such as a crash. Derived: compared with something else. Specified: written down. Human: somebody judges. The best step is to move rules from the last to the third.',
    kind: 'concept',
  },
  {
    id: 'a1-three-ways',
    lesson,
    front: 'Manual, automated, autonomous: what does each miss?',
    back: 'Manual: what does not fit into the time. Automated: everything without a pattern or a rule. Autonomous: rules that are in no text, and it may state something wrong with confidence.',
    kind: 'trade-off',
  },
  {
    id: 'a1-false-alarm-miss',
    lesson,
    front: 'Why do teams talk about false alarms, and hardly about misses?',
    back: 'False alarms are in the list, so they can be counted. Misses are in no list. Keep a second list: flaws that came to light later, through whom, and which rule would have known.',
    kind: 'concept',
  },
  {
    id: 'a1-hours',
    lesson,
    front:
      '40 results, four real, 6 minutes each. 20 candidates, four real, 30 minutes each. Which is cheaper for each flaw?',
    back: 'The first: 4 hours for four flaws, so 1 hour each. The second: 10 hours, so 2.5 each. The first has more false alarms, and is still cheaper.',
    kind: 'number',
  },
  {
    id: 'a1-second-method',
    lesson,
    front: 'How do you choose the second method of testing?',
    back: 'By the flaws that it adds, weighed by their harm, for the hours that it costs. Not by how many it finds alone, because the first method may have found the same.',
    kind: 'trade-off',
  },
  {
    id: 'a1-clean',
    lesson,
    front: 'What does a clean report prove?',
    back: 'That certain methods, in certain hours, with certain accounts, found nothing in a certain part of a certain version. Not that nothing is there.',
    kind: 'concept',
  },
  {
    id: 'a1-curl',
    lesson,
    front:
      'curl was audited in 2016. 71 vulnerabilities were reported by the next audit, in 2022. How many had been in the audited version?',
    back: '42. The audit was good, and it was still a sample. The number says nothing against audits, but much against the words “tested and secure”.',
    kind: 'number',
  },
  {
    id: 'a1-people',
    lesson,
    front: 'Which three decisions in a security test stay with people?',
    back: 'The scope and the permission, how much harm a finding or a test can do, and accepting a risk, with a name, a reason and an end date.',
    kind: 'concept',
  },
] satisfies Flashcard[];
