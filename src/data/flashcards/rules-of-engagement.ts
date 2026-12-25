import type { Flashcard } from '../schemas';

const lesson = 'rules-of-engagement';

export default [
  {
    id: 'a2-permission',
    lesson,
    front: 'What separates a security test from an attack?',
    back: 'Written permission, given before the first request, by everybody who owns a part of the target. The requests can be the same.',
    kind: 'concept',
  },
  {
    id: 'a2-control',
    lesson,
    front: 'What do you ask about each line in the rules of engagement?',
    back: 'If the tester does it anyway, by mistake, what refuses? If the answer is “nothing”, the line is a wish.',
    kind: 'concept',
  },
  {
    id: 'a2-name-address',
    lesson,
    front: 'The host name is on the allowed list. What else must a scope check look at?',
    back: 'All addresses that the name leads to, and then it must connect to exactly those. Also the scheme, the port and the time. A redirect starts the check again.',
    kind: 'concept',
  },
  {
    id: 'a2-policy-proxy',
    lesson,
    front: 'NetworkPolicy vs an outgoing proxy?',
    back: 'The policy closes every direct way out, but knows no host names and writes no log. The proxy compares names and records refusals, but only for traffic that must pass through it. Use both.',
    kind: 'trade-off',
  },
  {
    id: 'a2-zero-refusals',
    lesson,
    front: 'The proxy’s log shows no refused connection. What does that prove?',
    back: 'Nothing yet. Start each run with one harmless request that must be refused, and look for it in the log. Without it, the control may simply be off.',
    kind: 'concept',
  },
  {
    id: 'a2-smallest-proof',
    lesson,
    front: 'How do you prove that one member can read the trips of another?',
    back: 'Read one trip of a second invented account, and stop. Give both account numbers, the time and the run ID. Do not count how many more there are.',
    kind: 'concept',
  },
  {
    id: 'a2-stop',
    lesson,
    front: 'Who may stop a test, and what if a worker cannot read the switch?',
    back: 'Anybody who sees trouble, without giving a reason. A worker that cannot read the switch stops. Remember what already waits in queues.',
    kind: 'concept',
  },
  {
    id: 'a2-count',
    lesson,
    front: 'Why count before and after, if a script cleans up by run ID?',
    back: 'The script removes only what its author thought of. The count covers every database, queue, bucket and index, and a place that nobody counted must look like a problem.',
    kind: 'concept',
  },
  {
    id: 'a2-security-txt',
    lesson,
    front: 'Which two fields must a security.txt file have, and does it allow testing?',
    back: '`Contact` and `Expires`, with the end date less than a year away. It gives no permission. That comes from the disclosure policy, if there is one.',
    kind: 'number',
  },
] satisfies Flashcard[];
