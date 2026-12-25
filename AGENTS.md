# System Design Academy — agent instructions

A static study site of nine-lesson courses (system design foundations, harness engineering, application security, testing and deployment, debugging and observability, performance and cloud FinOps, security testing) with quizzes, flashcards, mock interviews and cheatsheets. TypeScript, Astro, React islands, Tailwind, pnpm.
This is the only instruction file. Other tools read it through a symlink or pointer.

## Commands

| Task                           | Command                                                                   |
| ------------------------------ | ------------------------------------------------------------------------- |
| Install                        | `pnpm install`, then once per clone `git config core.hooksPath .githooks` |
| Run locally                    | `pnpm dev`                                                                |
| Unit tests, all                | `pnpm test`                                                               |
| Unit tests, one file           | `pnpm exec vitest run <file>`                                             |
| Browser tests                  | `pnpm build && pnpm test:e2e` (they run against `dist/`, so build first)  |
| Lint, format                   | `pnpm lint`, `pnpm format`                                                |
| Type-check                     | `pnpm typecheck`                                                          |
| Build, then JavaScript budgets | `pnpm build`, `pnpm size`                                                 |

**Verification gate, run before claiming done:** `pnpm verify`. It runs lint, type-check, unit tests, build, size and browser tests. There is no CI: the pre-push hook runs this gate, and every push to `main` deploys the site.

## Architecture

- `src/data/curriculum.ts` is the source of truth for courses, weeks, lessons and slugs. A lesson is an MDX file in `src/content/lessons/<course>/` plus its quiz, flashcards and glossary entries in `src/data/`.
- A course lives at `/courses/<course>/`, with its own lessons, plan and cheatsheet, and mock interviews if it has any. The glossary and flashcards are shared. Why: `.agents/decisions/0001-multi-course-routing.md`.
- Lesson slugs are unique across courses and never change: saved progress is keyed by slug alone.
- Logic lives in pure, unit-tested modules: `src/lib/`, and a `model.ts` beside each widget. Components stay thin.
- React is for interactive islands and widgets only. Other behaviour is static Astro markup with a small script.
- There is no backend. Progress lives in the browser's `localStorage`, always through `src/lib/storage.ts`.
- `src/offline/sw.js` is a template. `src/integrations/offline.ts` fills it in at build, and it precaches every built file.
- Search titles and descriptions live in `src/data/seo.ts`; every lesson, course and mock interview needs an entry. Canonical links, the sitemap, `robots.txt` and `llms.txt` follow from `site` in `astro.config.ts`.
- Content rules (lesson structure, citations, acronyms) are checked by `src/lib/content-integrity.ts` and `src/plugins/`, and fail the build.

## Hard rules

- Back every factual claim with a primary source: an RFC or specification, official documentation, a company writing about its own systems, or the original paper. Books and third-party blogs are further reading.
- Mark a claim you could not verify with `<Verify>`. Never invent a company's internals.
- Mark made-up numbers with `<Illustrative>`, and made-up or reduced scenarios with `<Hypothetical>` or `<Simplified>`.
- When you correct a fact, pin the correct version in a test beside the others (`src/data/lesson-facts/`).
- Write content and interface text in British English, in sentence case.
- Build internal links with `lessonHref()` and `courseHref()` from `src/lib/routes.ts`, or `href()` from `src/lib/url.ts` for shared pages, never as literal paths, so a `base` path keeps working.
- Leave `archive/` and `docs/superpowers/plans/` as written: they are records.
- Set `PW_PORT` to a free port for browser tests when another server may be on 4321. Playwright reuses whatever answers there.

## Consent

Each of these needs its own explicit yes, after evidence: commit · push · force-push · open, ready or merge a PR · deploy · post to any external system. "Go" and "continue" authorise building only.

## Governance

Some behaviour is protected by invariants in `.agents/invariants/`. The edit hook names the ones that govern a file you touch. Before changing the behaviour of a governed file, run `hk-governance`.

## Read on demand

- Project values the kit's skills read → `.agents/PROFILE.md`, `.agents/kit.config.json`
- Why these practices exist → `.agents/kit/PRINCIPLES.md`
- Committing → `hk-commit`
- Past decisions → `.agents/decisions/`
- Writing or restructuring a lesson → `docs/condensed-course.md` for what goes where, `docs/design.md` for the authoring workflow
- Deploying, or a stale page on localhost → `README.md`
