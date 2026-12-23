# Tiers and re-runs

The tier and the delta class are computed by the governance check, not judged. Read them from `range.json`. Thresholds are in `.agents/kit.config.json`; their meaning is in `.agents/kit/harness/SPEC.md`.

## Tier → panel

| `tier` | Action |
| --- | --- |
| `split` | Show changed lines per file and ask the user to split, or to say `--tier T2` and proceed |
| `skip` | No council. Print `Council: SKIPPED · <reasons> · tree <id> · <UTC>` and close. A skip is never written as PASS |
| `T1` | Analyst + Chaos |
| `T2` | Guardian + Analyst + Chaos, plus specialists from the roster whose trigger matches the diff, up to `council.specialistsMax` (most specific trigger first) |

`--tier` may raise the tier. It may lower `T2` only when every entry in `reasons` starts with `size:`.

## Re-runs

A re-run is any run on a target that already has a *full* run with a verdict. Find the latest such run folder, then run range mode again with `--since <that folder>/slice.patch` and read `delta.class`.

| `delta.class` | Action |
| --- | --- |
| `identical` | Re-stamp: print the earlier verdict line with the new tree id and time. No seats |
| `generated` | Run the profile's regenerate command. If it reproduces the files exactly, re-stamp. If there is no command or the result differs, treat as `small` |
| `governed` | Full run at T2 |
| `outside` | Full run at the tier in `range.json` |
| `small` | Delta review |

The delta is always measured from the last full run, so repeated small changes add up and eventually cross into a full run.

### Delta review

- Panel: the Analyst alone, with a packet whose diff is only the delta files' current slice, and a note naming the earlier run.
- Report blockers and majors only. A new minor on code the delta did not touch is not raised: this is what makes re-runs converge.
- Re-verify every finding that was open in the earlier run: fixed, still open, or changed.
- The verdict line carries `delta` in place of the tier.

## Failure rule

A seat fails when it returns nothing, errors, or returns output that does not follow the packet's shape.

1. Relaunch it once on the next model tier up (or down, if it was already on the highest).
2. If it fails again it is missing. The moderator does not take its place: on an own-branch review the moderator is the author's session.

| Situation | Result |
| --- | --- |
| T1, one seat missing | Verdict stands, marked `degraded: <role>` |
| T1, both missing | INCOMPLETE |
| T2, Guardian missing | INCOMPLETE |
| T2, fewer than two seats returned | INCOMPLETE |
| T2, a non-Guardian seat missing, two or more returned | Verdict stands, marked `degraded: <role>` |
| Delta review, Analyst missing | INCOMPLETE |

## When a verdict is stale

The verdict line names a tree id. It holds for exactly that content. After the commits are made, the tree of `HEAD` must equal it. If the content has moved, run the council again: the re-run table decides how much work that is.
