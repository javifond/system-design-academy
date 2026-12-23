# Seat packet

What the moderator sends each seat. The diff stays in a file so it is never repeated per seat. Seats are named by role only, never by model: a seat told a position came from a model like its own tends to agree with it.

Seats are blind to other reviewers' comments, so their catch rate can be measured. They are not blind to the author's intent: decisions and by-design notes are in the packet, because a seat that does not know a choice was deliberate reports it as a defect.

## Packet

```markdown
You are the <ROLE> seat of a review council. Read your seat file first: <path to seat file>.

Target: <branch or PR> · <N files, +A −R>
Code root: <absolute path>      (the change as reviewed)
Base root: <absolute path>      (the same repository at the merge-base)

## Intent
<contents of intent.md>

## Decisions already taken
<contents of decisions.md, or "None recorded.">

## Check output
<Guardian only: the `invariants`, `coverage`, `leftGovernance` and `taggedTestsChanged`
 sections of range.json. Other seats: "Tier <T>, reasons: <...>".>

## Rulebook
<absolute paths, from the reviewer's checkout>

## Diff
<absolute path to diff.patch> — read it in full before anything else.
Generated files were left out: <paths marked generated in range.json, or none>.
```

## Rules every seat follows

- Answer your seat's one question. What another seat owns, and what a tool already enforces, is out of bounds.
- A finding sits on a changed line, or on an unchanged line the change directly breaks.
- Every finding quotes the line it rests on, read by you in the code root. `LINE` is the line number in that file, not a line of the patch.
- Every finding above minor states a **failure scenario**: a concrete input or state, and the wrong outcome it produces. No scenario, no rank above minor.
- A finding about convention or consistency cites the rule file, or the neighbouring code it departs from.
- Something listed under "Decisions already taken" is not a finding. If you believe a decision is itself harmful, say so once under `Needs manual check`.
- One finding per root cause; list every location.
- Between two severities, take the lower and say what would raise it.
- A problem the change did not introduce goes under `Pre-existing`, major at most.
- You read. You do not run, edit or fetch. If a test would settle a suspicion, write the test as text under `Test`.

## Severity

| Level | Meaning |
| --- | --- |
| `blocker` | Breaks an active invariant; removes or guts a tagged test without a decision record; or an in-scope requirement demonstrably fails |
| `major` | Any other defect with a failure scenario: an edge, an error path, a caller, a missing test for new behaviour |
| `minor` | Everything else worth a line |

## Output

```markdown
## Position
PASS | BLOCK        (BLOCK only if Findings holds at least one blocker)

## Findings
- [blocker|major|minor] path:LINE — the problem in one line
  Evidence: "<quoted line>"
  Scenario: <input or state> → <wrong outcome>
  Fix: <the change, as a suggestion block where it fits>
  Test: <optional: a failing test as text>

## Pre-existing
## Needs manual check
## Examined
<every file you read, with the hunks of the diff you actually examined>

## Confidence
<1-10>

## Reasoning
<four lines at most>
```
