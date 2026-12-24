import type { Flashcard } from '../schemas';

const lesson = 'tools-and-mcp';

export default [
  {
    id: 'h4-visible-parts',
    lesson,
    front: 'What can a model see of a tool?',
    back: 'Its name, its description with the inputs it accepts, and what it returns. Never the code. Anything that matters must be in one of those.',
    kind: 'concept',
  },
  {
    id: 'h4-task-tools',
    lesson,
    front: 'One tool for each API endpoint, or one for each task?',
    back: 'For each task. A tool that finishes a job moves work into tested code. Chained lookups cost tokens, and each link can go wrong.',
    kind: 'trade-off',
  },
  {
    id: 'h4-description',
    lesson,
    front: 'What does a good tool description include?',
    back: 'What it does, when to use it, when not to and which tool to use instead, and whether it can be undone.',
    kind: 'concept',
  },
  {
    id: 'h4-errors',
    lesson,
    front: 'What makes a tool error useful to an agent?',
    back: 'It says what was wrong and what to do next. It also differs clearly from an empty result: “nothing found” and “could not search” are not the same.',
    kind: 'concept',
  },
  {
    id: 'h4-definition-cost',
    lesson,
    front: 'What do 58 tools from five MCP servers cost before any work starts?',
    back: 'About 55,000 tokens in Anthropic’s example. Finding tools by search instead used 85% fewer tokens.',
    kind: 'number',
  },
  {
    id: 'h4-mcp-roles',
    lesson,
    front: 'What are the three roles in MCP, and what can a server offer?',
    back: 'Host: the AI application. Client: its connector, one for each server. Server: the program that offers tools, resources and prompts.',
    kind: 'concept',
  },
  {
    id: 'h4-when-mcp',
    lesson,
    front: 'When does MCP earn its place?',
    back: 'When several applications need the same integration, or another team maintains it. For one agent and one internal service, a function is enough.',
    kind: 'trade-off',
  },
  {
    id: 'h4-mcp-version',
    lesson,
    front: 'How are MCP versions named, and why check them?',
    back: 'By date. In 2026-07-28 the protocol is stateless, and roots, sampling and protocol logging are deprecated, so older guides can mislead.',
    kind: 'number',
  },
  {
    id: 'h4-third-party',
    lesson,
    front: 'What are you doing when you install a third-party MCP server?',
    back: 'Running somebody’s code, and putting their text into your model’s context. Pin the version, review updates, and give it only the access it needs.',
    kind: 'concept',
  },
] satisfies Flashcard[];
