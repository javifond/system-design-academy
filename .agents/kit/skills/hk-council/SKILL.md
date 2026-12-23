---
name: hk-council
description: Council review of a branch or a PR, with blind seats, a verifying moderator and a verdict bound to the reviewed content. Use to review your own branch before committing or opening a PR, to review a PR by number, or to re-review after changes.
argument-hint: "[<pr>] [--base <ref>] [--ticket <id>] [--tier T1|T2] [--post]"
---

# Council

You are the *moderator*. *Seats* review blind and in parallel; you verify what they raise and write the verdict. The review changes nothing: no code edit, no commit, no push. The one outward action is the optional posting step, on its own yes.

Run the start check in `.agents/kit/skills/_start.md` first. Extension points: `gather`, `seats`, `verify`, `synthesis`.

Shell state does not survive between commands. Every value a later step needs is written to `meta.json` and used from there as a literal.

## 1. Target

- **Own branch** (no PR argument). The *slice* is merge-base to working tree, untracked files included. The code root is the working tree. Base, first hit wins: `--base` → the base of the branch's open PR → the nearest ancestor branch (fewest commits behind `HEAD`; on a tie, ask) → the default branch.
- **PR `<n>`.** Read base and head from the code host, fetch both, and create a detached worktree at the head in the review-worktrees folder. That worktree is the code root. If any of these fails, abort.

**Kit update.** A slice that only replaces `.agents/kit/` is not reviewed by seats. Check it exactly: a recursive diff between `.agents/kit/` and the kit's `core/` at the version in `.agents/kit/VERSION` must be empty. Report the result, print `Council: SKIPPED · kit update <version> · <UTC>`, and stop.

Create the run folder `<scratchpad>/reviews/<pr-N or branch>/<UTC>/` and start `meta.json`. Tell the user the target, the base, and how the base was chosen. An empty slice is reported as empty, never as a pass.

Done when `meta.json` holds mode, code root, base, base source and start time.

## 2. Gather

One parallel batch. *Extension point `gather`.*

| Item | How | Saved as |
| --- | --- | --- |
| Classification and diffs | Your own copy of the check, range mode with `--patch-out <run folder>` (PR: also `--root <code root>`). It writes the whole slice, kept for re-runs, and the seats' diff without generated files | `range.json`, `slice.patch`, `diff.patch` |
| Base root | Detached worktree at the merge-base, in the review-worktrees folder | path in `meta.json` |
| Intent | `--ticket`, else the ticket id in the branch or PR title, else the PR body, else the goal the user states. Record which | `intent.md` |
| Decisions | The task scratchpad: decisions, by-design list, later layers, out of scope. None found is recorded as none | `decisions.md` |
| Rulebook | From your own checkout: `AGENTS.md` and each `.agents/rules/*.md` whose `applies` matches a changed path | paths in `meta.json` |
| Prior threads (PR) | Existing review comments. Seats never see this file | `prior-threads.txt` |
| Checks (own branch) | The profile's review checks, in the background | `checks.log` |

If range mode exits non-zero the run is INCOMPLETE: report the reason and go to step 7. If `spec` in `range.json` differs from the spec version in `.agents/kit/harness/SPEC.md`, tell the user the check is out of date and continue. A change that edits a rulebook file gets that edit reviewed as code.

Done when every item is a file in the run folder or recorded as absent.

## 3. Triage

Read [`rules/tiers-and-reruns.md`](rules/tiers-and-reruns.md). It turns `range.json`, and any earlier run on this target, into one action: skip, ask to split, full run, delta review, or re-stamp.

Done when `meta.json` holds tier, reasons and action.

## 4. Seats

Build the panel from the profile's roster as the tier rules say. Give each seat the packet in [`seat-packet.md`](seat-packet.md) and the model and effort its seat file's tier maps to in the profile. Launch the whole panel in one message. *Extension point `seats`.* Save each reply as `seats/<role>.md`, then apply the failure rule.

Done when every seat has a valid output file or is recorded as missing.

## 5. Verify

For every blocker and major, try to **refute** it. *Extension point `verify`.*

- Open the cited line and ten lines either side in the code root.
- For a before/after claim, open the same path in the base root.
- For a cross-file claim, read both ends.
- For a proposed test on your own branch: write it to a temporary path, run it, delete it, and confirm the working tree's tree id is unchanged. On a PR, never execute; record "not run".

Mark each `reproduced`, `verified`, `demoted` or `dropped`, with a one-line reason, in `verification.md`. Then apply your own lenses:

- **Requirements.** Turn the intent into one testable line each: met, partial, unmet or unknown. Partial or unmet inside declared scope is a blocker; outside it, a highlight.
- **Scope hygiene.** A changed file the intent does not explain is a major or a question.
- **Neighbours.** Does the change read like the code around it? Cite the neighbour it departs from.
- **Coverage map.** Compare the seats' `Examined` lists with the hunks in `diff.patch`. Read any hunk nobody examined, or name it as unread.
- **Coverage rows.** Every row of `range.json` → `coverage` has a Guardian answer.
- **Prior threads (PR).** Only now open `prior-threads.txt`. Class each: fixed in head, open and caught, open and missed.

Done when no blocker or major lacks a mark, every requirement line has a state, and every hunk is examined or named.

## 6. Verdict

| Verdict | When |
| --- | --- |
| BLOCK | At least one blocker stands as `verified` or `reproduced` |
| PASS | Otherwise. Marked `degraded` when the failure rule says so |
| INCOMPLETE | The failure rule or a failed range check says so. No verdict is given |

Write `synthesis.md` from [`synthesis-template.md`](synthesis-template.md). *Extension point `synthesis`.* For each fix that applies cleanly (test with a dry run, do not apply), write `patches/<id>-<slug>.patch`; otherwise say "manual fix". Print the verdict line:

`Council: <VERDICT> · <tier> · tree <first 12 characters of range.json tree> · <UTC>`

## 7. Close

1. Complete `meta.json`. The run is closed only when every required field in the template is filled.
2. Remove the worktrees this run created, on every path including errors.
3. Give the tune-up notice if one is due: [`rules/learning.md`](rules/learning.md).
4. Stop. Applying patches, committing and pushing belong to other skills, each on its own yes.

## Posting (`--post`, PR only)

Creates a pending review, never a submitted one.

1. The PR head must equal the reviewed commit. If it moved, refuse.
2. Drop findings already on the PR: same path within five lines, or the same issue.
3. Show the count and the target PR. Wait for a yes.
4. Create the pending review with the profile's code-host command. Findings on lines the PR did not change go in the review body.
