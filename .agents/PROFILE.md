# Project profile

Prose values the kit's skills read. Numbers and patterns live in `kit.config.json`, never here.

kit: 0.1.0

Adopted: levels 0 to 2 of the kit's adoption guide. The review council and the delivery flow (level 3) are not in use, so their tables are left out.

## Governance check

| Mode   | Command                                        |
| ------ | ---------------------------------------------- |
| Hook   | `node scripts/governance/check.ts hook <path>` |
| Staged | `node scripts/governance/check.ts staged`      |
| Range  | `node scripts/governance/check.ts range`       |

Tag placement in this project's tests: in a comment on the line above the test, `// [inv:<id>]`.

## Tracker

None.

## Code host

|                |                                           |
| -------------- | ----------------------------------------- |
| Default branch | `main`. Every push to it deploys the site |

## Conventions

|                                   |                                                                                                                                                                                                     |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Branch name                       | Short kebab-case, for example `condensed-course`. No hook checks it                                                                                                                                 |
| Commit subject                    | `type(scope): subject`, for example `feat(course): add a lesson`. Types in use: `feat`, `fix`, `content`, `docs`, `style`, `test`, `chore`. The scope is optional. No hook rewrites or validates it |
| Commit body                       | Kept. No attribution trailers or generated-by footers                                                                                                                                               |
| Commit identity                   | The clone's own git configuration. Never change it                                                                                                                                                  |
| Merge style on the default branch | Merge commit                                                                                                                                                                                        |

The pre-commit hook lints and type-checks the whole working tree, not only what is staged.

## Consent bundles

None.

## Paths

|                  |                          |
| ---------------- | ------------------------ |
| Scratchpad       | `.scratch/` (gitignored) |
| Decision records | `.agents/decisions/`     |
