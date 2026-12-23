# Synthesis

## Rules

- Merge findings by root cause across seats; keep the strongest fix. Show which roles raised each.
- Only `verified` and `reproduced` findings appear above the fold. Demoted and dropped ones live in `verification.md`.
- Minors: list at most `council.minorBudget`, most useful first; state how many were left out. A delta review lists none.
- "What holds up" comes first and is specific. When the execution is weak, name the intent honestly.

## `synthesis.md`

```markdown
# Council: <VERDICT>
<the verdict line>

Target: <branch or PR> · Base: <ref> (<how chosen>) · Tier: <T> (<reasons>)
Panel: <roles that returned> · Missing: <roles, or none>
Checks: <result of the background checks, or not run>
Intent source: <ticket | PR body | stated goal>

## What holds up
- <two to five specific observations>

## Requirements
| # | Requirement | State | Note |
| --- | --- | --- | --- |

## Invariants
<register edits, coverage rows and the Guardian's answer to each; "none touched" when so>

## Blockers
- **B1** path:LINE — problem (roles) · reproduced | verified
  Scenario: ...
  Fix: patches/B1-<slug>.patch | manual fix

## Major
## Minor
<n listed, m left out>

## Pre-existing
## Needs manual check
## Unread
<hunks no seat examined and the moderator did not read; "none" when so>

## Compared with prior threads
<PR only: fixed in head · open and caught · open and missed (real or not) · council-only>
```

## `meta.json`

Written at the start, completed at close. Same keys every run.

```json
{
  "mode": "own",
  "target": "<branch or pr number>",
  "codeRoot": "<path>",
  "baseRoot": "<path>",
  "base": "<ref>",
  "baseSource": "flag",
  "mergeBase": "<commit>",
  "commit": null,
  "tree": "<tree id>",
  "startedAt": "<UTC>",
  "tier": "T1",
  "reasons": [],
  "action": "full",
  "sinceRun": null,
  "panel": [
    { "role": "Analyst", "modelTier": "standard", "valid": true, "retried": false, "seconds": null, "tokens": null }
  ],
  "phaseSeconds": { "gather": 0, "seats": 0, "verify": 0, "synthesis": 0 },
  "verdict": "PASS",
  "degraded": [],
  "counts": {
    "raised": 0, "reproduced": 0, "verified": 0, "demoted": 0, "dropped": 0,
    "blocker": 0, "major": 0, "minor": 0, "minorLeftOut": 0, "preExisting": 0
  },
  "droppedBySeat": {},
  "unreadHunks": 0,
  "prior": null,
  "finishedAt": "<UTC>"
}
```

| Field | Values |
| --- | --- |
| `mode` | `own`, `pr` |
| `baseSource` | `flag`, `pr`, `ancestor`, `default` |
| `commit` | Head commit in PR mode, otherwise null |
| `tier` | `skip`, `T1`, `T2`, `split` |
| `action` | `skipped`, `full`, `delta`, `restamp` |
| `sinceRun` | Run folder of the last full run, when this is a re-run |
| `verdict` | `PASS`, `BLOCK`, `INCOMPLETE`, `SKIPPED` |
| `prior` | PR mode: `{ "threads", "fixedInHead", "openCaught", "openMissed", "councilOnly" }` |

**Required to close a run:** every key above is present; `tier`, `action`, `verdict`, `tree`, `phaseSeconds`, `counts` and `finishedAt` hold real values. Per-seat `seconds` and `tokens` are filled where the tool reports them and left null where it does not.
