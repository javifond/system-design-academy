---
name: hk-governance
description: Check a plan against the invariants that govern the files it touches, and change the invariant register. Use before changing behaviour in a file the edit hook reports as governed, when adding, altering or retiring an invariant, or when recording a rejected approach.
---

# Governance

An *invariant* is a behaviour that must never break, declared once in `.agents/invariants/`. Its proof is a test carrying the *tag* `[inv:<id>]`. Format and check behaviour: `.agents/kit/harness/SPEC.md`.

Run the start check in `.agents/kit/skills/_start.md` first. Extension points: `collect`, `register-change`.

## Steps

### 1. Scope

List every file the plan will change. Classify each with the check's hook mode (commands are in the profile); if the work already exists, use range mode instead.

If no file is governed and the plan changes no invariant, report "nothing governed" and stop.

Done when every planned file is listed as governed by named ids, or not governed.

### 2. Collect

For each id, read its invariant file. Follow `record` when present. *Extension point `collect`.*

Done when each id's `must` is quoted in your notes.

### 3. Interrogate the plan

One row per invariant: how does the plan keep it true? Settle each row from the code first: read the path the change takes, its callers, the existing tagged tests. Ask the user only about rows the code cannot settle, one question at a time, and wait for each answer.

| Invariant | Kept? | Mechanism | Source |
| --- | --- | --- | --- |
| `AREA-slug` | yes / FLAG | the specific thing that keeps it true | file:line or the user's answer |

"It still works" is not a mechanism. A FLAG row is an unresolved contradiction between the plan and an invariant; it blocks the build until the plan is amended, and the amended row is checked again.

Done when every row is `yes` with a mechanism, or the plan is stopped on a FLAG.

### 4. Change

Build. For each behaviour the change adds or alters under an invariant, name the tagged test that would fail if the change broke it. If none would, write one and tag it where the profile says tags go. Cover the failure path as well as the happy path; test through the module's public surface.

Done when every governed file changed has a named tagged test covering the new behaviour, or the invariant demonstrably does not concern the change.

### 5. Register change

Only when a rule itself changes. *Extension point `register-change`.*

| Change | Do |
| --- | --- |
| New invariant | New file with one-line `must` and `why`, the narrowest `applies` that covers the risk, and a tagged test in the same change |
| Alter `must` or `applies` | Edit the file; bring the tagged tests in line |
| Relax or retire | Write a decision record first, from `.agents/decisions/TEMPLATE.md`. Set `status` to `retired` and keep the file. Remove or retag its tests |
| Record a rejected approach | A "Never ..." invariant with a `record` explaining what was rejected and why |

Then run range mode and read `invariants`: this change must introduce no `unproven`, `orphans`, `unknownTags` or `brokenRecords` entry.

Done when range mode shows none introduced, and any retire or relax has its decision record.

### 6. Report

State: which files were governed and by what, the interrogation table, any register change, and what was not checked.

## What earns an invariant

- Breaking it causes real harm: a security boundary, money, data loss, a public contract, a concurrency guarantee.
- A test can prove it.
- It states behaviour, not implementation.
- It is one of a few. A register where everything is an invariant protects nothing.

A convention, a style rule or a performance preference belongs in the rulebook or a linter.
