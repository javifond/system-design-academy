import type { Flashcard } from '../schemas';

const lesson = 'prompt-context-harness';

export default [
  {
    id: 'h1-harness',
    lesson,
    front: 'What is an agent harness?',
    back: 'The software around a model: it runs the loop, supplies the tools, decides what the model sees, limits what it can do and checks the result. Agent = model + harness.',
    kind: 'concept',
  },
  {
    id: 'h1-three-layers',
    lesson,
    front: 'Prompt vs context vs harness?',
    back: 'Prompt: what you ask. Context: everything the model can see at this step. Harness: the code around both, which decides what can happen and what counts as done.',
    kind: 'trade-off',
  },
  {
    id: 'h1-diagnose',
    lesson,
    front: 'An agent got it wrong. Which questions, in which order, find the layer?',
    back: 'At the first wrong step in the trace: Was the request clear? If not, prompt. Did the model see the facts it needed? If not, context. If it had both, what let the mistake through? Harness. Then: what if it comes back?',
    kind: 'concept',
  },
  {
    id: 'h1-ask-enforce',
    lesson,
    front: 'When is a written instruction enough, and when do you need code?',
    back: 'An instruction only changes the odds, so use it for rules that can have exceptions. If an exception is not acceptable, enforce the rule in the harness: a deny rule, a hook or a gate.',
    kind: 'trade-off',
  },
  {
    id: 'h1-compliance',
    lesson,
    front:
      'A rule is followed 95% of the time. How likely are 20 independent changes to all comply?',
    back: 'About 36%: 0.95²⁰. “Almost always” fails often once you repeat it.',
    kind: 'number',
  },
  {
    id: 'h1-six-parts',
    lesson,
    front: 'Name the six parts of a harness used in this course.',
    back: 'Agent loop, context management, tools and MCP, memory, permissions and sandboxes, verification. Traces and cost limits run through all six. It is a teaching model, not a standard.',
    kind: 'concept',
  },
  {
    id: 'h1-swe-agent',
    lesson,
    front: 'What did SWE-agent show about the harness in 2024?',
    back: 'One model solved 11% of SWE-bench Lite with only a shell and 18% with purpose-built commands. Removing the syntax check from the edit command cost three points.',
    kind: 'number',
  },
  {
    id: 'h1-own-work',
    lesson,
    front: 'Why not let the agent decide that its own work is done?',
    back: 'Agents tend to praise their own work, and a claim is not evidence. Run the check outside the agent’s control, and keep the tests and pipeline settings where it cannot change them unseen.',
    kind: 'concept',
  },
  {
    id: 'h1-stale-parts',
    lesson,
    front: 'Why remove parts from a harness that works?',
    back: 'Each part assumes something the model cannot do alone. Newer models can make that untrue, and then the part only adds time and cost. Remove one at a time, and measure.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
