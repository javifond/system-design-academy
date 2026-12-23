# Scope table

Pick the smallest row that fits the ticket. When two fit, ask. The row is recorded in `spec.md` and decides which steps run.

| Scope | Runs | Leaves out |
| --- | --- | --- |
| **Bug fix** | 0 · 1 with the gap table as reproduction and cause · 3 · 4 as baseline reproduction → fix → regression test · 5 · 6 · 7 · 8 | Design sources, layers |
| **Single-layer change** | Everything | Stacking |
| **Multi-layer feature** | Everything, with `stacking.md` | Nothing |
| **Docs or config only** | 0 · 3 · 5 (the council will report SKIPPED unless the governance surface is touched) · 6 | Verification matrix beyond the gate, QA brief |
| **Spike** | 0 · 1 · 3, then findings and fog | Council, commits to a shared branch, PR. A spike is thrown away or re-planned as one of the rows above |

A step that is left out is named as left out in the hand-off. Nothing is skipped silently.
