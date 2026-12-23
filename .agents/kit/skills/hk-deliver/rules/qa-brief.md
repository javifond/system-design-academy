# QA brief

Written for a tester who will never open the code. A file, class or function name anywhere in the brief means the translation is unfinished: trace each changed thing to the screen, endpoint or behaviour a tester can reach.

## Inputs

- The ticket and its acceptance criteria.
- The diff, as the source of truth for what actually changed.
- The council's synthesis: each verified blocker or major becomes a first-priority scenario; each "needs manual check" becomes a manual item.
- Test steps already written on the ticket are the author's plan. The brief exists to catch what that plan missed.

## Risk

| Level | When |
| --- | --- |
| Critical | Money, sign-in, personal data, or data loss, live for every user |
| High | A main flow changes for many users |
| Medium | A secondary flow, or a main one behind a switch that is off by default |
| Low | Text, layout, internal tooling |

## Shape

```markdown
## What changed
<Two or three sentences in the tester's language.>

## What is affected
- Directly: <screens, endpoints, flows>
- Possibly: <only where there is a real reason; say the reason>

## Configuration
<Each setting the tester needs, with the value for each case. "None" when none.>

## Flagged risks
<From the review and the build. "None flagged" only after checking the ticket, the threads and the synthesis.>

## Test plan
1. [P1] <scenario> — steps → expected result
2. [P1] <the unhappy path of the above>
3. [P2] <regression: what must still work>
4. [Manual] <what could not be automated>

Risk: <level> — <why>
Test on: <the QA environment named in the profile>
```

## Posting

Draft it in the scratchpad's `qa.md` and show it. Post to the tracker on a yes. If the ticket already holds a brief, append under a dated heading. Then read the ticket back and confirm the text is there.
