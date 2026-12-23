# Delivery

## Commit plan

Written in the plan, followed in the build.

- One concern per commit.
- Order: data and types → fixes to what exists → new behaviour → cleanup → test data and fixtures.
- Each commit carries its own tests and docs, and any invariant file it changes.
- If the work spans layers that can be reviewed and merged separately, plan one branch per layer: see `stacking.md`. One layer means one PR.

## Before pushing

1. Fetch. If the default branch moved since the base was taken: list the new commits, intersect their files with yours, and report the impact before doing anything.
2. Sync. Before a branch's first push, rebase onto the new base. After its first push, merge the base in.
3. If syncing changed your slice, run the council again; an identical slice is re-stamped at no cost.

## PR body

From `.agents/pr-body.md`, drafted in the scratchpad and shown before the PR is opened.

- The link, one or two sentences on what changes and why, at most four bullets for behaviour a reviewer would not expect.
- A tested line and the council's latest verdict line.
- Screenshots only where something visibly changes, taken from the current code.
- Anything a reviewer needs from the scratchpad is written into the body. The scratchpad is local and cannot be linked.

## Opening the PR

Always as a draft. The user marks it ready. Record the PR in `map.md`.

## Ready checklist

Walked at close, reported line by line.

- [ ] The PR body matches what the branch now does.
- [ ] The verdict line in the body is from the latest council run, and the tree of the head matches it.
- [ ] CI is green, or each failure is explained.
- [ ] Every review thread is answered.
- [ ] Anything the change depends on (a lower layer, a config change, a migration) is merged or listed as a deploy step.
- [ ] Findings and remaining fog are listed for the user.
