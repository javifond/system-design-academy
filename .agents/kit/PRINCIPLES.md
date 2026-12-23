# Principles

Seven concepts. Everything else in the kit is procedure or values that serve one of them. Each states what it is, why it exists, what a project supplies, how it is enforced, and where it stops working.

## 1. One source of instructions

- **What.** `AGENTS.md` at the root is the only place agent instructions are written. Every other tool reads it through a symlink or a one-line pointer.
- **Why.** A copied rule drifts, and the agent that read the stale copy breaks a rule everyone else believes is in force.
- **Project supplies.** `AGENTS.md`: commands, the verification gate, hard rules, a read-on-demand map.
- **Enforced by.** The maintenance checklist; the council reports a restated rule as a finding.
- **Limit.** A pointer works only when its wording says when to follow it.

## 2. Declared invariants with proof

- **What.** The few things that must never break are each declared once as an *invariant*: a stable id, a one-line statement, where it applies, why. Proof is an ordinary test carrying the id as a *tag*.
- **Why.** Governance attached to files produces a governance diff in every PR, so nobody reads it. Governance attached to invariants produces a diff only when a safety rule moves, so the diff is always worth reading.
- **Project supplies.** `.agents/invariants/<area>/<slug>.json` files and tagged tests. Format: [`harness/SPEC.md`](harness/SPEC.md).
- **Enforced by.** The harness check at edit, commit and review time; the Guardian seat; optionally CI.
- **Limit.** Proof is per invariant, not per file: one tagged test satisfies the check for every file the invariant covers. A tag proves a test exists, not that it runs or asserts anything. Coverage rows and the Guardian cover both gaps by judgment.

## 3. Guardrail ladder

- **What.** Every rule lives on the cheapest rung that can enforce it: edit-time nudge → commit gate → required CI check → review.
- **Why.** A rule enforced late costs a round trip; a rule enforced twice costs attention and teaches people to skim.
- **Rules of the ladder.**
  - One owner per rule. Once a tool enforces it, the prose rule is deleted.
  - Legacy is handled by ratchet: a touched file must be fully clean, untouched files are left alone.
  - A check that cannot run says so and never reads as clean.
  - Every gate ships a must-fail case, so a gate that silently stopped biting is noticed.
- **Project supplies.** Its linters, tests and CI, wired as in [`adapters/enforcement.md`](adapters/enforcement.md).
- **Limit.** Advisory rungs depend on the agent reading them. Anything that must hold belongs on a blocking rung.

## 4. Consent gates

- **What.** A fixed list of actions that each need an explicit yes, given after evidence.

  | Gate | Held by |
  | --- | --- |
  | Build | Plan approval |
  | Commit | The commit skill's stop |
  | Push, force-push | Tool permission that asks |
  | Open or ready a PR | Tool permission that asks |
  | Post to any external system | Tool permission that asks |

- **Why.** Approval to do the work is not approval to publish it. "Go", "continue" and "sounds good" authorise building only. Silence authorises nothing.
- **Bundles.** One yes may cover a named set stated up front ("these four commits"). Bundles exist only for gates held by a skill's stop; a permission prompt fires per action.
- **Project supplies.** The permission lists for its tools ([`adapters/claude-code.md`](adapters/claude-code.md)).
- **Limit.** A gate held only by prompt wording will eventually be skipped. Move it to a permission wherever the tool allows.

## 5. Evidence

- **What.** Every claim cites a line, a command output or a reproduction. Done means every row of the verification matrix has evidence or is listed as a *finding*. Every report ends with what was not checked.
- **Why.** "It works" from an agent is a prediction. The question "how do you know?" must have an answer that can be opened.
- **Project supplies.** A verification gate (the commands that mirror CI) in `AGENTS.md`.
- **Limit.** Evidence shows what was looked at. The not-checked list is what keeps that honest.

## 6. Independent review

- **What.** A council: blind *seats* with one question each, a *moderator* that verifies before anything counts, and a verdict bound to the exact content reviewed.
- **Why.** The author cannot see its own blind spots, one reviewer has one lens, and an unverified finding costs more than a missed minor.
- **One review authority.** Comments from other reviewers, human or bot, are inputs to triage, not parallel gates.
- **Project supplies.** A roster and model tiers in the profile; optional specialist seats.
- **Limit.** Seats read; they do not run the system. A PASS means no verified blocker was found in what was read, and the coverage map says what that was.

## 7. Working memory and learning loop

- **What.** A gitignored *scratchpad* per task: spec, numbered decisions rewritten in place, *fog* (what is still unknown), evidence, out-of-scope findings. It is updated in the same turn as the work.
- **Why.** Context is lost at every compaction and hand-off. Decisions that live only in chat get re-litigated or silently reversed.
- **Learning loop.** A correction is folded back where it will be read again: shared ones into a skill, the rulebook or an automated check; personal ones into user preferences. The council's ledger gives this a schedule.
- **Project supplies.** A scratchpad path, and someone who does the tune-up when it comes due.
- **Limit.** The scratchpad is local. Anything another person needs goes in the PR body or a decision record.

## Two patterns for project skills

Projects will write their own skills. Two shapes recur.

**Seam guide.** A skill that teaches one extension seam of the codebase (adding an event, a route, a migration). It holds: the invariants that govern the seam, a table for choosing the right helper, the recipe for adding one more, a checklist, one worked example. No phases, no gates.

**Builder and fresh critic.** One agent builds; a second, with no access to the builder's reasoning, judges the running result against the target and names the single weakest piece. The loop ends when the human says so. The critic never reads the builder's summary: a builder grading itself stops at the first acceptable thing.
