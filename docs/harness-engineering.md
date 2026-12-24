# Harness engineering: the nine-lesson course

How to build and run the software around a model, so that an agent's good work is easy, its bad steps are contained and "done" is proven. It opens at its own Lesson 1 and does not depend on the foundations course.

Lessons are written one at a time. `docs/design.md` has the authoring workflow; the lesson format is the same as in foundations.

## Syllabus and milestones

Three weeks, three lessons each.

| Week | # | Slug | Milestone: after it you can |
|---|---|---|---|
| 1. Loop and context | 1 | `prompt-context-harness` | Say whether a failure belongs to the prompt, the context or the harness |
| | 2 | `agent-loop` | Trace a run step by step and design its stop and recovery rules |
| | 3 | `context-management` | Set a window budget and choose what to retrieve, compact or drop |
| 2. Reach and limits | 4 | `tools-and-mcp` | Design tools an agent uses correctly, and decide when MCP earns its place |
| | 5 | `cross-session-memory` | Decide what persists, where it lives and when it expires |
| | 6 | `permissions-and-sandboxing` | Bound the damage of a bad step with least privilege and human gates |
| 3. Trust and operation | 7 | `verification-harnesses` | Combine tests, critics and bounded retries so that "done" is proven |
| | 8 | `observability-and-cost` | Trace a run and explain its cost in tokens and GPU spend |
| | 9 | `harness-iteration-and-capstone` | Turn a failure into a harness fix, and ship a capstone harness |

## Threads that run through the course

- **The six parts:** agent loop, context management, tools and MCP, memory, permissions and sandboxes, verification. This split is the course's teaching model, not an industry standard, and lessons must say so where it matters.
- **Specs, tests and code review:** introduced in lesson 1, taught in lesson 7, used in lesson 9.
- **Observability and FinOps:** introduced in lesson 1, taught in lesson 8.

## Sourcing

The field moves quickly and much of its writing comes from vendors describing their own products.

- Date every engineering article in its source title, and read it again before reusing a figure in a later lesson.
- Say what limits a vendor's result: one task, one repository, or an author judging their own work.
- State product behaviour, such as a default limit, only from the product's current documentation.
