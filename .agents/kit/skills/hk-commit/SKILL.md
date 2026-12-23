---
name: hk-commit
description: Group the current changes into atomic commits and create them after approval. Use when the user asks to commit, or when another skill reaches its commit step.
argument-hint: "[paths] [--tree <id>]"
---

# Commit

Two phases with a stop between them. Nothing is committed in the first; nothing is pushed in either.

Run the start check in `.agents/kit/skills/_start.md` first. Extension points: `grouping`, `message`.

## Phase 1: plan

### 1. Inspect

Read the status, the staged and unstaged diff, and the untracked files. Paths given as arguments restrict the plan to those paths.

### 2. Pre-flight the conventions

Read the branch and commit conventions in the profile. If the branch name, or a hook that derives or validates the message, would make every commit fail, stop and say what to rename. A plan that cannot pass is not presented.

### 3. Group

*Extension point `grouping`.*

- One concern per commit.
- Whole files only. A file mixing two concerns goes in one commit and is called out.
- A change travels with its tests, and with any invariant file it alters.
- Order so each commit stands on its own: what others depend on comes first.
- The fewest commits that keep concerns apart. Splitting further is noise.

### 4. Describe each commit

*Extension point `message`.*

- Subject in the project's convention, imperative, 72 characters or fewer.
- One to three sentences of reasoning, shown to the user. Include them in the commit body only if the profile says bodies are kept.
- The explicit list of files.

### 5. Stop

Show the plan and wait for explicit approval. An approved plan is a bundle: it covers exactly the commits in it.

Done when the user has approved, amended or rejected the plan.

## Phase 2: execute

### 6. Commit, one at a time

For each commit: clear the index, stage only its listed paths by name, commit. Hooks run as configured.

Stage by explicit path every time; a stage-everything command picks up files outside the plan.

### 7. On a hook failure

Stop at once. Show the hook's output. Leave the commits already made in place. Fix forward only on the user's word; bypassing a hook is never the fix.

### 8. Prove nothing was lost

If a reviewed tree id was passed (`--tree`, from the council's verdict line), compare it with the tree of the project root at `HEAD` after the last commit (the tree of `HEAD` itself when the root is the repository's top level). Report "tree matches the reviewed content", or list the differing paths.

Done when every planned commit exists, or the run stopped on a failure that was reported.

## When the commit gate checks the whole working tree

Some hooks validate everything on disk, not just what is staged, so a commit made while later work sits in the tree is not really proven by its own gate. Replaying checkpoints fixes that: see `.agents/kit/skills/hk-deliver/rules/stacking.md`.
