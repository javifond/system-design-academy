# Verification

Done means every row of the matrix has evidence, or is a finding. The matrix is written in the plan and filled here. Evidence is a file in the scratchpad's `evidence/` folder or a quoted command output.

## Matrix

| Row | Proves | Evidence |
| --- | --- | --- |
| **Baseline** | How the system behaved before any change. Captured first, on the base, so later differences can be told apart | `evidence/baseline/` |
| **Gate** | The verification gate in the agent file passes in full | Command output |
| **Acceptance** | Each criterion in the spec, exercised | One item per criterion |
| **States** | Empty, error, slow or loading, boundary values, not permitted: each state the change can be in | One item per state |
| **Consumers** | Every consumer of a shared piece the change touched still works | Test or exercise per consumer |
| **Production-like** | The change works as shipped, where that differs from how it is developed (optimised build, real configuration) | Build and run output |
| **Invariants** | Range mode of the governance check: this change introduced no unproven, orphan or unknown-tag entry | `range` output |
| **Regression** | Every difference from the baseline is intended | Baseline compared with after |

Rows that cannot apply are struck with a reason, not left blank.

## Rules

- **Before calling something pre-existing, reproduce it on committed code** with the change set aside. Pre-existing problems are findings.
- **A flaky failure** is run again on its own, and both runs are reported.
- **A running process the user started** is left alone. If a production-like run needs its port or its build folder, ask, or use a separate worktree.
- **A claim about an external system** (an API, a service) is proven against that system on the path the project actually calls. A mock proves the code handles the mock.
- **What a row could not show** goes on the not-checked list.

## Report

```markdown
| Row | Result | Evidence |
| --- | --- | --- |

Not checked: <each thing, and why>
```
