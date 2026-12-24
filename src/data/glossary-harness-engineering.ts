import type { GlossaryDraft } from './glossary';

/** Terms first taught in the harness engineering course. */
export const GLOSSARY_HARNESS_ENGINEERING: GlossaryDraft[] = [
  {
    id: 'ai',
    term: 'AI',
    expansion: 'Artificial intelligence',
    short:
      'Software that performs tasks associated with human judgement, here built on language models.',
    definition:
      'Artificial intelligence: software that performs tasks usually associated with human judgement. In this academy it means applications and agents built on large language models.',
    lesson: 'prompt-context-harness',
  },
  {
    id: 'mcp',
    term: 'MCP',
    expansion: 'Model Context Protocol',
    short: 'An open protocol that connects AI applications to external tools and data.',
    definition:
      'An open protocol for connecting AI applications to external systems. A server exposes tools, resources and prompts; a client inside the application discovers and uses them, so one integration can serve many applications.',
    lesson: 'tools-and-mcp',
  },
  {
    id: 'llm',
    term: 'LLM',
    expansion: 'Large language model',
    short:
      'A model trained on large amounts of text that predicts the next piece of text, and so can write, answer and call tools.',
    definition:
      'Large language model: a neural network trained on large amounts of text to predict the next token. On its own it only produces text. An agent harness turns some of that text into tool calls and feeds the results back.',
    lesson: 'prompt-context-harness',
  },
  {
    id: 'harness',
    term: 'Harness',
    short:
      'The software around a model that runs its loop, supplies tools and context, limits its actions and checks its results.',
    definition:
      'The software around a model that makes it an agent. It runs the loop, supplies the tools, decides what enters the context window, limits which actions are allowed and checks the result before accepting it.',
    lesson: 'prompt-context-harness',
    aliases: ['agent harness'],
  },
  {
    id: 'context-window',
    term: 'Context window',
    short: 'Everything a model can see at one step, measured in tokens and limited in size.',
    definition:
      'The text a model can take into account at one step: instructions, files, tool results and earlier messages, measured in tokens. Its size is limited, and recall tends to get worse as it fills.',
    lesson: 'prompt-context-harness',
    aliases: ['context windows'],
  },
  {
    id: 'aci',
    term: 'ACI',
    expansion: 'Agent-computer interface',
    short: 'The commands an agent can use on a computer, and the feedback it gets from each.',
    definition:
      'Agent-computer interface: the set of commands an agent uses to work with a computer, and the form in which results come back. The term comes from the 2024 SWE-agent paper, which showed that its design changes how many tasks a model solves.',
    lesson: 'prompt-context-harness',
  },
  {
    id: 'swe',
    term: 'SWE',
    expansion: 'Software engineering',
    short:
      'Short for software engineering, as in the SWE-bench benchmark and the SWE-agent system.',
    definition:
      'Short for software engineering. SWE-bench is a benchmark of real issues from open-source Python projects; SWE-agent is a system built to solve them.',
    lesson: 'prompt-context-harness',
  },
  {
    id: 'ci',
    term: 'CI',
    expansion: 'Continuous integration',
    short: 'Building and testing every change automatically, on a clean copy, before it is merged.',
    definition:
      'Continuous integration: a shared pipeline that builds and tests every change on a clean copy of the code. For agent work it is a second gate, out of the agent’s reach.',
    lesson: 'prompt-context-harness',
  },
];
