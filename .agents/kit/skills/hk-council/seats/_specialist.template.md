---
role: <Name>
question: <One question no core seat already answers for this kind of change.>
joins: T2
narrows: <Guardian | Analyst | Chaos: the core question this one sharpens>
trigger:
  paths: ["<pattern>"]
  contains: ["<literal>"]
modelTier: <fast | standard | deep>
effort: <low | medium | high>
---

# <Name>

<One or two lines: the lens, and what this seat knows that a general reviewer does not.>

## Mandate

- **<Thing to check>.** <What to look at, and what counts as wrong.>
- <Four to six items. Each one a check a reviewer can perform by reading.>

## Out of bounds

<What the seat named in `narrows` still owns, plus conventions and style.>

<!--
Save a project's specialist as .agents/seats/<name>.md and list it in the profile's
roster. It joins a T2 run only when a changed path matches `trigger.paths` and, if
`contains` is given, the diff holds one of the literals. Keep the file within the
seat budget. If the question cannot be told apart from a core seat's, the project
does not need this seat.
-->
