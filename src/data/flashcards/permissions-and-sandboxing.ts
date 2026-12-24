import type { Flashcard } from '../schemas';

const lesson = 'permissions-and-sandboxing';

export default [
  {
    id: 'h6-three-causes',
    lesson,
    front: 'What are three ways an agent’s step goes wrong?',
    back: 'A mistake, too much eagerness (going further than you allowed), and hijacking by text from outside. The defence is the same: limit what the step can reach.',
    kind: 'concept',
  },
  {
    id: 'h6-trifecta',
    lesson,
    front: 'What is the lethal trifecta?',
    back: 'Private data, untrusted text and a way to send data out, all in one session. Remove any one, and that kind of theft is not possible.',
    kind: 'concept',
  },
  {
    id: 'h6-injection',
    lesson,
    front: 'Can you prevent prompt injection?',
    back: 'Not completely. OWASP says it is unclear whether a fool-proof method exists. Filters help, but design as if the attack has worked.',
    kind: 'concept',
  },
  {
    id: 'h6-rules-walls',
    lesson,
    front: 'Permission rules vs sandbox?',
    back: 'Rules decide whether an action may be tried, and understand meaning. A sandbox limits what a process can reach, including its children. Rules can be avoided by another spelling; walls cannot judge a refund. Use both.',
    kind: 'trade-off',
  },
  {
    id: 'h6-files-network',
    lesson,
    front: 'Why must a sandbox limit both files and network?',
    back: 'With an open network, readable files can be sent away. With open files, the agent can change something that lets it out, and get the network back.',
    kind: 'concept',
  },
  {
    id: 'h6-undo',
    lesson,
    front: 'Which actions need a person?',
    back: 'Those that cannot be undone or that leave the company, such as payments, emails and deletions. The agent never changes its own controls.',
    kind: 'concept',
  },
  {
    id: 'h6-fatigue',
    lesson,
    front: 'What did sandboxing do to permission prompts in Anthropic’s internal use?',
    back: 'It reduced them by 84%. Fewer questions matter, because people who are asked too often stop reading.',
    kind: 'number',
  },
  {
    id: 'h6-auto-review',
    lesson,
    front: 'How good was Claude Code’s automatic reviewer in Anthropic’s tests?',
    back: 'It blocked 0.4% of 10,000 ordinary actions by mistake, and missed 17% of 52 real overeager ones. Better than no check, not a replacement for careful review.',
    kind: 'number',
  },
  {
    id: 'h6-where-enforced',
    lesson,
    front: 'Where should an agent’s limits be enforced?',
    back: 'Where the agent cannot edit them: in the operating system, the harness, and the system that acts. The payment service checks the refund limit itself.',
    kind: 'concept',
  },
] satisfies Flashcard[];
