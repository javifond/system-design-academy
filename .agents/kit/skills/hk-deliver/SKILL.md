---
name: hk-deliver
description: Take a ticket from intake to a reviewed draft PR.
disable-model-invocation: true
argument-hint: "[ticket ids] [spec or design links]"
---

# Deliver

End to end: intake → plan → build → verify → council → commits → draft PR → feedback → close. Each step ends on a condition; each gate is its own yes.

Run the start check in `.agents/kit/skills/_start.md` first. Extension points: `intake`, `plan`, `build`, `verify`, `deliver`, `close`.

Arguments: $ARGUMENTS

## Ground rules

- **Gates.** Each consent gate in the agent file is its own yes, given after evidence. Bundles are the ones named in the profile. "Go" means build.
- **Ask, do not guess.** A decision that is the user's goes to them with a recommendation and the cost of the alternative. Unexpected scope means stop and ask.
- **Ground every claim** in a line, a command output or a reproduction. "How do you know?" always has an answer that can be opened.
- **Scope.** A problem outside the ticket goes to `findings.md`. A PR is never widened past its ticket.
- **Decisions** are numbered in `map.md` and rewritten in place when revisited.
- **History.** Amend and rebase freely until a branch's first push. After that, new commits only, synced by merge.
- **Shared things.** Stop only the processes you started. Print no secret. Treat other repositories as read-only.
- **Missing input or tool.** Say so and ask. A silent workaround hides the gap.
- **Delegation.** Wide reading goes to subagents in parallel; the main context keeps the decisions.

## 0. Intake

Ask first; do nothing else. *Extension point `intake`.* Ask only for what the arguments lack, at most four questions a round, recommended option first: the ticket, the spec or design sources, the scope row ([`rules/scope.md`](rules/scope.md)), which source wins when they disagree.

Restate the inputs as a table and wait for an ok.

Done when the user has confirmed the table and a scope row is chosen. The row decides which later steps run.

## 1. Plan

In the tool's plan mode where it has one. *Extension point `plan`.* Fetch first; the base is the latest default branch.

The plan lists:

1. **Gap table**: each acceptance criterion → what exists today → what will change.
2. **Sources read**, with what each one settled. Where a link does not match what the ticket describes, say so.
3. **Reuse**: what already exists that this will use. Building new needs a stated reason.
4. **Consumers** of every shared piece the change touches.
5. **Governance**: steps 1–3 of `hk-governance`. A FLAG row blocks the plan.
6. **Layers and commit plan**: [`rules/delivery.md`](rules/delivery.md).
7. **Verification matrix**: [`rules/verification.md`](rules/verification.md).
8. **Findings** so far, and **fog**: what is still unknown and what would resolve it.

Done when the user approves the plan. That approval is the build yes.

## 2. Scratchpad

Create the task folder as laid out in `.agents/scratchpad.md` and write `spec.md` and `map.md` from the approved plan. From here on it is updated in the same turn as the work.

Done when the decisions, by-design notes and out-of-scope list are on disk.

## 3. Build

In the order of the commit plan. *Extension point `build`.*

- After each slice works, record it in `map.md`.
- Code a slice replaces is deleted in that slice.
- A change to a governed file follows steps 4–5 of `hk-governance`.

Done when every planned slice is built and `map.md` matches what was built.

## 4. Verify

Everything, before showing the user. *Extension point `verify`.* Follow [`rules/verification.md`](rules/verification.md).

Done when every matrix row has evidence in the scratchpad or is listed as a finding, and the not-checked list is written.

## 5. Review, hand off, commit

Per layer, bottom first. A layer is reviewed before the next one starts.

1. **Council.** Run `hk-council --base <layer below>` on the uncommitted layer. Fix verified findings on the user's yes, then run the council again; its re-run rules decide how much it repeats.
2. **Hand-off.** One line per file, the decisions taken, what each check proved, what was not checked. Stop with the work uncommitted so the user can review the tree.
3. **Commit.** On a yes, run `hk-commit --tree <id from the verdict line>`.

Done when the layer is committed, the tree matches the reviewed content, and `map.md` records the verdict line.

## 6. Deliver

*Extension point `deliver`.* Follow [`rules/delivery.md`](rules/delivery.md); for more than one layer also [`rules/stacking.md`](rules/stacking.md).

1. Sync with the default branch and report what moved.
2. Draft each PR body in the scratchpad and show it.
3. Push, on its own yes.
4. Open each PR as a draft, on its own yes. The user marks it ready.

Done when every layer has a draft PR whose body carries the latest verdict line.

## 7. Feedback

When review comments arrive: [`rules/feedback-triage.md`](rules/feedback-triage.md).

## 8. Close

*Extension point `close`.*

1. Draft the QA brief ([`rules/qa-brief.md`](rules/qa-brief.md)); post it on a yes.
2. Walk the ready checklist in `rules/delivery.md`.
3. Give the closing list: findings (offer to post those of medium severity or higher to the tracker), fog that remains, anything that must happen at deploy.
4. Corrections made during this session: propose shared ones as an overlay, a rulebook line or a kit change; personal ones go to the user's preferences.

Done when the user has the closing list and each offer has an answer.
