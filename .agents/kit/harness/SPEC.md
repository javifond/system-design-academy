# Governance check: specification

Spec version: **1**

The check is the one executable piece of the kit. Each project implements it in its own language from this document. It reads the invariant register and the config, looks at files and diffs through git, and reports. It never edits a tracked file.

## Files it reads

The *root* is a directory holding `.agents/kit.config.json`: the repository's top level, or a package folder inside it. Every path and pattern is relative to the root, with `/` as separator. Files outside the root are ignored.

### Invariant: `.agents/invariants/<area>/<slug>.json`

The id is derived from the path: area in upper case, a hyphen, the slug. `invariants/auth/token-source.json` is `AUTH-token-source`. Area matches `[a-z][a-z0-9]*`; slug matches `[a-z0-9]+(-[a-z0-9]+)*`. Any other file under `.agents/invariants/` makes the register invalid.

```json
{
  "schema": 1,
  "status": "active",
  "must": "Session identity is taken from the server-held token, never from request input.",
  "why": "Request input is attacker-controlled.",
  "applies": [
    { "paths": ["src/auth/**", "!src/auth/fixtures/**"] },
    { "paths": ["src/**"], "contains": ["@public-endpoint"] }
  ],
  "record": ".agents/decisions/0003-token-source.md"
}
```

| Field | Rule |
| --- | --- |
| `schema` | Integer. This spec reads `1`. |
| `status` | `active` or `retired`. A retired file stays in place so its id is never reused. |
| `must` | One line. A must or never statement. |
| `why` | One line. |
| `applies` | List of clauses. A file is covered when any clause matches. A clause matches when the path matches `paths` and, if `contains` is present, the file text contains at least one of its literal strings. |
| `record` | Optional path to a decision record. |

A rejected approach is recorded as an invariant whose `must` starts with "Never", with a `record`.

### Config: `.agents/kit.config.json`

| Key | Meaning |
| --- | --- |
| `schema` | Integer. This spec reads `1`. |
| `base` | Ordered list of refs to try as the base when none is given. |
| `tests` | Patterns for test files. Test files are never governed: they are proof, not subject. |
| `generated` | Patterns for generated or vendored files. Excluded from line counts. |
| `docs` | Patterns for documentation files. |
| `surface` | Patterns for the governance surface: files whose change alters how the project is governed. |
| `exempt` | Patterns never governed, whatever an invariant says. |
| `tiers.skipMaxLines`, `tiers.largeMinLines`, `tiers.splitMinLines` | Tier thresholds, in changed lines. |
| `delta.fullRunMinLines` | Delta size at which a re-run becomes a full run. |
| `council` | Read by the council skill. The check ignores it. |

Every key except `council` is required. Pattern keys are lists of strings; thresholds are integers. A missing key, a wrong type, an unknown `schema`, or invalid JSON makes the config invalid.

### Pattern grammar

One grammar for every pattern list. A pattern is matched against the whole root-relative path.

- `*` matches any run of characters except `/`.
- `**` matches any run of characters including `/`.
- `**/` at the start of a pattern or after a `/` also matches nothing, so `**/*.md` matches `README.md` at the root.
- `?` matches one character except `/`.
- A leading `!` removes from the result whatever the earlier patterns in the same list matched. Order matters.
- Nothing else is special.

### Tag

A tag is the token `[inv:<id>]`, for example `[inv:AUTH-token-source]`. As a regular expression: `\[inv:([A-Z][A-Z0-9]*-[a-z0-9]+(?:-[a-z0-9]+)*)\]`. Nothing else is a tag: `[AUTH-token-source]` and `[A-z0-9]` are ordinary text.

Tags are looked for in files that match `tests` and do not match `surface`. Where in the file the tag sits (a test name, an annotation, a comment above the test) is the project's convention and does not concern the check.

## Definitions

- **Head files.** Files under the root that git tracks, plus untracked files it does not ignore, as they are on disk.
- **Governed by.** The active invariants covering a file under a given register, after removing files that match `tests` or `exempt`.
- **Slice.** Every change from the merge-base of the base ref and `HEAD` to the working tree, untracked non-ignored files included, with git's default rename detection.
- **Changed lines.** Added plus removed lines in the slice, excluding files matching `generated`.
- **Base and head.** Where stated, paths, file text and register are evaluated twice: as of the merge-base, and as on disk.
- **Trusted config.** In range mode, `base` is read from the config on disk; every other key is read from the config in the merge-base commit, so a change cannot loosen the thresholds it is judged by. Both must be valid. If the merge-base has no config, the one on disk is used and `reasons` includes `config-from-head`.
- **Nested roots.** A file belongs to its nearest root, as found on disk. An outer root does not classify files under an inner one; its `tree` still covers the whole root folder.

## Modes

Called with `--version`, the check prints the spec version it implements, as a bare integer.

### `hook <path>`

For edit-time use. `<path>` is absolute or relative to the current directory. The root is the nearest ancestor of that file holding a config. Reads the register on disk. Does no tag search and no repository scan.

- Governed file: print one line, `governed by <ids>: read their statements in .agents/invariants/ before changing behaviour`, the ids sorted and separated by a comma and a space.
- Otherwise, including a path outside any root: print nothing.
- Exit code is always 0. If the check cannot run for any reason, usage errors included, print `governance check could not run: <reason>`.

An adapter may define a flag for receiving the path in a tool payload on standard input, and an envelope for the printed line. Follow the adapter; the envelope applies to both lines above.

### `staged`

For commit-time use. Looks at the files staged for commit, with file text and register as on disk. Prints plain text, only the sections that have entries:

```text
governed:
  <path>: <ids>
invariants changed:
  <path>
tagged tests changed:
  <path>: <ids>
```

The root is found as in range mode, and ids are written as in hook mode. A staged deletion is listed by its path, under `governed:` when the register covers that path. A staged test file belongs in the third section when its text on disk holds at least one tag. Exit code is always 0. If the check cannot run, print the same `could not run` line.

### `range [<base>] [--since <patch>] [--patch-out <dir>] [--root <dir>] [--strict]`

For review and CI. The root is the nearest ancestor of the current directory holding a config, or `--root`. Prints one JSON object to standard output and nothing else.

| Option | Effect |
| --- | --- |
| `<base>` | Base ref. Defaults to the first entry of `base` that resolves. |
| `--patch-out <dir>` | Also write two diffs into `<dir>`, creating it if missing: `slice.patch` (the whole slice) and `diff.patch` (the slice without files matching `generated`). Both are git's unified diff from the merge-base to the head tree, with rename detection and binary content included (`git diff --binary -M`). Use a folder that is outside the root or ignored, or the saved files become part of the next slice. |
| `--since <patch>` | A `slice.patch` saved by an earlier run. Adds the `delta` object. |
| `--root <dir>` | Examine another checkout. The implementation that runs is still the caller's own. |
| `--strict` | Exit 3 when `invariants.unproven` is not empty. |

| Exit | Meaning |
| --- | --- |
| 0 | Ran. |
| 1 | Could not run: base unresolvable, register or config invalid or absent, `--since` file unreadable, git failure. Reason on standard error, nothing on standard output. |
| 2 | Usage error. |
| 3 | `--strict` and an active invariant has no tagged test. JSON is still printed. |

#### Output

```json
{
  "spec": 1,
  "base": "origin/main",
  "mergeBase": "<commit>",
  "tree": "<tree id>",
  "lines": 42,
  "tier": "T2",
  "reasons": ["governed: src/auth/session.ext"],
  "files": [
    { "path": "src/auth/session.ext", "status": "modified", "added": 30, "removed": 12,
      "generated": false, "docs": false, "surface": false, "test": false,
      "governedBy": ["AUTH-token-source"], "wasGovernedBy": ["AUTH-token-source"] }
  ],
  "invariants": {
    "unproven": [],
    "orphans": [],
    "brokenRecords": [],
    "unknownTags": [ { "path": "tests/x.test.ext", "id": "AUTH-gone" } ],
    "ruleEdits": [ { "id": "AUTH-token-source", "change": "must" } ],
    "scopeEdits": [ { "id": "AUTH-token-source", "gained": 0, "lost": 1 } ]
  },
  "leftGovernance": [ { "path": "src/web/login.ext", "ids": ["AUTH-token-source"], "deleted": false } ],
  "taggedTestsChanged": [ { "path": "tests/session.test.ext", "ids": ["AUTH-token-source"] } ],
  "coverage": [ { "path": "src/auth/session.ext", "ids": ["AUTH-token-source"], "taggedInDiff": ["AUTH-token-source"] } ],
  "delta": { "class": "small", "lines": 6, "files": ["src/auth/session.ext"] }
}
```

| Field | Rule |
| --- | --- |
| `tree` | Tree id of the head files under the root, computed with a temporary index so the real index is untouched. After everything is committed it equals the tree of the root folder at `HEAD` (for a root at the repository's top level, the tree of `HEAD`). |
| `files[].status` | `added`, `modified`, `deleted` or `renamed` (`path` is the new path). |
| `files[].governedBy` | The head path under the head register. Empty for a deleted file. |
| `files[].wasGovernedBy` | The base path under the base register. For an added or renamed file, also its head path under the base register, using its head text for `contains`; so a file cannot dodge an invariant by arriving together with a narrowed scope. |
| `invariants.unproven` | Active in head, with no tag in any head test file. |
| `invariants.orphans` | Active in head, governing no head file. |
| `invariants.brokenRecords` | Invariants in head, of either status, whose `record` is not a head file. |
| `invariants.unknownTags` | Tags in head test files whose id has no invariant file, or a retired one. |
| `invariants.ruleEdits` | Invariant files compared as parsed JSON between base and head. At most one entry per value: `added` or `removed` for the whole file; otherwise `must`, `status`, and `other` once if any of `why`, `record` or `schema` changed. A change to `applies` is reported under `scopeEdits`, not here. |
| `invariants.scopeEdits` | Invariants present on both sides whose `applies` differs. `gained` and `lost` count head files entering and leaving coverage when the base `applies` is swapped for the head one; test and exempt files are not counted. |
| `leftGovernance` | Added, modified or renamed files with a non-empty `wasGovernedBy` and an empty `governedBy`; and deleted files with a non-empty `wasGovernedBy`, marked `"deleted": true`. |
| `taggedTestsChanged` | Changed test files whose base or head text holds at least one tag, with the ids found in either. |
| `coverage` | One row per added, modified or renamed file with a non-empty `governedBy`. `taggedInDiff` lists which of its ids appear among the ids of `taggedTestsChanged`. |

#### Tier

First matching tier wins. For `T2`, `reasons` lists every reason that holds, in the order of `files` (several reasons for one file in the order of the table), with `size:` last. For `skip`, only the first row that holds. Vocabulary:

| Tier | Condition | Reason strings |
| --- | --- | --- |
| `split` | Changed lines ≥ `splitMinLines` | `split: <lines>` |
| `T2` | A changed file has a non-empty `governedBy` or `wasGovernedBy` | `governed: <path>` |
| | A changed file is under `.agents/invariants/` | `invariant: <path>` |
| | A changed file is in `taggedTestsChanged` | `tagged-test: <path>` |
| | A changed file matches `surface` | `surface: <path>` |
| | Changed lines ≥ `largeMinLines` | `size: <lines>` |
| `skip` | The slice is empty | `no-changes` |
| | Every changed file matches `generated` | `generated-only` |
| | Every changed file outside `generated` matches `docs`, and changed lines ≤ `skipMaxLines` | `docs-only` |
| `T1` | Everything else | `default` |

`config-from-head` is appended when it applies.

#### Delta (`--since`)

Compare the earlier patch with the current slice, file by file. A file's delta lines are the added and removed lines present in exactly one of the two (multiset difference; hunk headers and context ignored; whitespace significant). A file is a *delta file* when it has at least one delta line, or is present in only one of the two patches, or differs in mode, rename or binary content. `delta.lines` leaves out files matching `generated`.

| Class | Condition (first match wins) |
| --- | --- |
| `identical` | No delta files. |
| `generated` | Every delta file matches `generated`. |
| `governed` | A delta file would by itself give a `T2` reason other than `size`. |
| `outside` | A delta file is absent from the earlier patch, or `delta.lines` ≥ `fullRunMinLines`. |
| `small` | Everything else. |

## Trust boundary

When examining someone else's change, run your own copy of the implementation with `--root` pointing at their checkout. Their copy of the implementation is never executed. Thresholds and patterns come from the merge-base. A file counts as governed if either the base or the head register covers it, so a change cannot escape review by editing an invariant's scope.

## Cases

An implementation is correct when it produces these results.

**Base fixture**, committed on the base branch. File contents are arbitrary unless stated.

- `src/auth/session.ext`, `src/auth/login.ext`, `src/pay/charge.ext`, `src/ui/list.ext`, `docs/guide.md`
- `tests/session.test.ext` containing `[inv:AUTH-token-source]`
- Invariants: `AUTH-token-source` (active, `src/auth/**`), `PAY-idempotent-charge` (active, `src/pay/**`, no tagged test), `AUTH-old-cookie` (retired, `src/auth/**`)
- Config:

```json
{
  "schema": 1,
  "base": ["main"],
  "tests": ["tests/**", "**/*.test.ext"],
  "generated": ["**/*.lock"],
  "docs": ["**/*.md"],
  "surface": ["AGENTS.md", ".agents/**"],
  "exempt": [],
  "tiers": { "skipMaxLines": 40, "largeMinLines": 400, "splitMinLines": 2000 },
  "delta": { "fullRunMinLines": 60 }
}
```

Each row's change is made in the working tree on top of the base and left uncommitted, unless the row says otherwise.

| # | Change | Expected |
| --- | --- | --- |
| 1 | None | `files` empty, tier `skip` with `no-changes`, `unproven` = `PAY-idempotent-charge`; with `--strict` exit 3 |
| 2 | Edit `docs/guide.md` | tier `skip` with `docs-only` |
| 3 | Edit `src/ui/list.ext` | tier `T1`, `coverage` empty |
| 4 | Fix a bug in `src/auth/session.ext` and extend `tests/session.test.ext` | tier `T2`; one coverage row with `taggedInDiff` = `AUTH-token-source`; `ruleEdits` and `scopeEdits` empty |
| 5 | Add `src/auth/reset.ext`, no test change | tier `T2`; coverage row with empty `taggedInDiff` |
| 6 | Remove the tag from `tests/session.test.ext` | `unproven` gains `AUTH-token-source`; the file is in `taggedTestsChanged` with that id |
| 7 | Add a test containing `[inv:AUTH-old-cookie]` and `[inv:AUTH-nope]` | both in `unknownTags` |
| 8 | Replace the tag with `[inv:AUTH-token-source-v2]` | `AUTH-token-source` unproven; the new token is an unknown tag |
| 9 | Rename `src/auth/login.ext` to `src/web/login.ext` | in `leftGovernance`, `deleted` false; tier `T2` |
| 10 | Change `must` in `token-source.json` | `ruleEdits` = `must`; reasons include `invariant:` and `surface:` |
| 11 | Change its `applies` to `src/auth/session.*` and edit `src/auth/login.ext` | `scopeEdits` with `lost` 1; `login.ext` has `wasGovernedBy` = `AUTH-token-source`, empty `governedBy`, and is in `leftGovernance` |
| 12 | Add an active invariant applying to `src/nothing/**` | in `orphans`, `unproven`, and `ruleEdits` as `added` |
| 13 | Set `token-source.json` to `retired` | `ruleEdits` = `status`; its tag becomes an unknown tag; tier `T2` |
| 14 | Add a 5000-line `deps.lock` at the root, nothing else | `lines` 0, tier `skip` with `generated-only` |
| 15 | Change more lines than `splitMinLines` in `src/ui/` | tier `split` |
| 16 | Give a base ref that does not resolve | exit 1, reason on standard error, empty standard output |
| 17 | Put invalid JSON in an invariant file | `range` exits 1; `hook` and `staged` print the `could not run` line and exit 0 |
| 18 | `hook src/auth/session.ext`, then `hook docs/guide.md` | one line naming `AUTH-token-source`; then no output |
| 19 | Add an invariant with `{ "paths": ["src/**"], "contains": ["@public"] }`; put `@public` in `src/ui/list.ext` only | `list.ext` is governed by it, `charge.ext` is not |
| 20 | Make `AUTH-token-source` apply to `src/auth/**`, `!src/auth/login.ext`, and edit `src/auth/login.ext` | `login.ext` has empty `governedBy` and is in `leftGovernance` |
| 21 | Edit `src/ui/list.ext`, save the slice with `--patch-out` to a folder outside the root, then run with `--since` on the saved `slice.patch` | delta `identical` |
| 22 | After 21, re-indent one line of `src/ui/list.ext` | delta `small` |
| 23 | After 21, edit `docs/guide.md`, which was not in the saved slice | delta `outside` |
| 24 | After 21, edit `src/auth/session.ext` | delta `governed` |
| 25 | Run `range` on a clean tree, then inspect the index | index unchanged; `tree` equals the tree of `HEAD` |
| 26 | After 21, add an empty file `src/auth/new.ext` | delta `governed`, not `identical` |
| 27 | Add `[A-z0-9]` and `[AUTH-token-source]` to a test file | neither is a tag: `unknownTags` empty, no change to `unproven` |
| 28 | Add `.agents/own.test.ext` containing `[inv:AUTH-nope]` | not scanned, because it matches `surface`: `unknownTags` empty |
| 29 | Give an invariant a `record` path that does not exist | its id in `brokenRecords` |
| 30 | On the base branch, commit a config without the `tiers` key | `range` exits 1 |
| 31 | Add `src/auth/extra.ext` and narrow `AUTH-token-source` to `src/auth/session.*` in the same change | `extra.ext` has `wasGovernedBy` = `AUTH-token-source`; tier `T2` with a `governed:` reason for it |
| 32 | Delete `src/auth/login.ext` | in `leftGovernance` with `deleted` true |
| 33 | Stage an edit to `src/auth/session.ext`, run `staged` | a `governed:` section listing it with `AUTH-token-source` |
| 34 | After 21, add a `deps.lock` at the root | delta `generated` |
| 35 | After 21, change `fullRunMinLines` or more further lines in `src/ui/list.ext` | delta `outside` |
| 36 | Run with `--root` pointing at a folder that holds no config | exit 1 |

## Implementing it

Give an agent this prompt:

> Implement the governance check described in `.agents/kit/harness/SPEC.md` for this repository, in the language this project already uses for tooling, with no dependency beyond the standard library and git. One entry point, three modes. Put it, and its tests, in a folder that matches the config's `surface` and does not match `tests`. Build the base fixture from the Cases section in a temporary repository and write an automated test for every row of the case table; the implementation is done when all rows pass. Then tell me the command for each mode so I can record it in the profile.
