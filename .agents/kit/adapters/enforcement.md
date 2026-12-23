# Adapter: commit gate and CI

Where each rung of the guardrail ladder is wired. Tool-neutral: translate each snippet to the project's hook runner and CI system.

## Choosing the rung for a rule

| The rule can be checked by | It belongs on |
| --- | --- |
| A linter, a type checker, a formatter | Commit gate and CI. Delete the prose rule |
| A test | CI, required. Tag the test if it proves an invariant |
| A script over the diff or the tree | A custom check on the commit gate and in CI |
| Only by reading with judgment | The rulebook, applied by the council |

A rule found on two rungs is removed from the later one.

## Commit gate

A pre-commit hook, in this order:

```sh
<type-check>            # blocking
<lint>                  # blocking
<other fast checks>     # blocking
<check command> staged  # advisory: prints, always exits 0
```

Keep it fast enough that nobody is tempted to bypass it. Slow suites stay in CI.

The hook must live in a tracked location so it is part of the governance surface. With a hook runner, that is the runner's folder. Without one, keep the script in a tracked folder and point git at it (`git config core.hooksPath <folder>`), noting the one-time command in the agent file's install row.

If the project validates commit messages or branch names in a hook, the same convention is written once in the profile, so the commit skill can pre-flight it.

## CI

Required checks mirror the verification gate in the agent file: the same commands, so "passes locally" and "passes in CI" mean the same thing. A project with no CI keeps the fast checks in the commit hook and runs the full gate from a pre-push hook; the rest of this section does not apply yet.

Optional strict governance step:

```sh
<check command> range origin/<default branch> --strict
```

It fails the build when an active invariant has no tagged test. Turn it on once the register is populated; before that, it only makes noise.

## Ratchet for legacy

To introduce a rule into code that already breaks it: check only files changed against the base, and require a changed file to be fully clean, including lines the change did not touch. Untouched files wait their turn. The backlog shrinks with every PR and no big-bang cleanup is needed.

## Must-fail case

Every custom check ships with an input it must reject, run in CI before the real run. If the check passes its must-fail case, the check is broken and the job fails. This catches the silent failure where a gate stops biting: a wrong exit code, a swallowed error, a threshold nobody collects.

## A check that cannot run

Blocking checks exit non-zero when they cannot run. Advisory checks print that they could not run. Neither is ever silent: a check that fails quietly reads as a pass.
