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
  {
    id: 'compaction',
    term: 'Compaction',
    short:
      'Replacing a long conversation with a shorter summary, so that an agent can go on working.',
    definition:
      'Replacing the older part of a conversation with a summary when the context window fills, so that the agent can continue. It frees space and loses detail, so decisions and open tasks must be kept on purpose.',
    lesson: 'context-management',
  },
  {
    id: 'prompt-injection',
    term: 'Prompt injection',
    short: 'Text that makes a model follow somebody else’s instructions instead of its owner’s.',
    definition:
      'An attack in which text given to a model changes its behaviour against the owner’s wishes. It is indirect when the text hides in something the model reads, such as a web page, a ticket or a file.',
    lesson: 'permissions-and-sandboxing',
    aliases: ['prompt injections'],
  },
  {
    id: 'owasp',
    term: 'OWASP',
    expansion: 'Open Worldwide Application Security Project',
    short: 'A non-profit foundation that publishes free guidance on software security.',
    definition:
      'Open Worldwide Application Security Project: a non-profit foundation that publishes free guidance on software security, including lists of the main risks for web applications and for applications built on language models.',
    lesson: 'permissions-and-sandboxing',
  },
  {
    id: 'gpu',
    term: 'GPU',
    expansion: 'Graphics processing unit',
    short: 'A processor that does many calculations at once, used to run and train large models.',
    definition:
      'Graphics processing unit: a processor that does many calculations at the same time. Large language models run on it. Its memory limits how many requests it can serve together.',
    lesson: 'observability-and-cost',
    aliases: ['GPUs'],
  },
  {
    id: 'kv-cache',
    term: 'KV cache',
    expansion: 'Key-value cache',
    aliases: ['KV'],
    short: 'The working state a model server keeps in memory for each token of an active request.',
    definition:
      'Key-value cache: the results that a model server keeps in GPU memory for each token it has processed, so that it need not compute them again. It grows with the length of the context, and limits how many requests can run together.',
    lesson: 'observability-and-cost',
  },
  {
    id: 'sdk',
    term: 'SDK',
    expansion: 'Software development kit',
    short: 'A library, with its tools and documentation, for building on somebody else’s product.',
    definition:
      'Software development kit: a library with tools and documentation for building on a product or service. An agent SDK supplies a ready-made loop, tools and permission checks.',
    lesson: 'agent-loop',
  },
  {
    id: 'metr',
    term: 'METR',
    expansion: 'Model Evaluation and Threat Research',
    short:
      'A non-profit organisation that measures what AI models can do and the risks they bring.',
    definition:
      'Model Evaluation and Threat Research: a non-profit organisation that measures what AI models can do on their own, and the risks that follow. This course cites its studies of reward hacking and of developer productivity.',
    lesson: 'verification-harnesses',
  },
  {
    id: 'pdf',
    term: 'PDF',
    expansion: 'Portable Document Format',
    short: 'A file format that keeps a document’s layout the same on every device.',
    definition:
      'Portable Document Format: a file format that keeps the layout of a document the same on every device. Text taken from one can carry hidden instructions to a model.',
    lesson: 'permissions-and-sandboxing',
  },
];
