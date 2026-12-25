# System Design Academy — design proposal (step 1 of master prompt)

## Context

Greenfield, empty directory (no git). Goal: static study site taking a senior frontend architect / EM through a 6-week, 26-lesson system design roadmap (HLD + LLD interviews and real architecture decisions). Master prompt fixes stack, IA, lesson template, curriculum, widgets, and workflow. Step 1 of that workflow = propose file structure + content schema and wait for approval — this doc is that proposal, plus build phases. Approving it = go-ahead for step 2 (shell + quiz engine + Lesson 1, then stop).

## Calls I made (correct any)

| Area | Call | Why |
|---|---|---|
| Lesson structure | MDX body holds sections 2–4 (`## Real-life simile`, `## Deep dive`, `## Production scenario`). Layout renders §1 header from frontmatter, §5 cheat sheet from frontmatter, §6 quiz from typed quiz file. | Enforces exact template; cheat-sheet bullets reused by `/cheatsheet` without duplication. |
| Sources | Rendered as a footer block *after* the six sections; inline `<Cite id>` superscripts link to it. | Spec says "exact sections" *and* "link sources on the page" — footer satisfies both. |
| "Compare with" table | Required inside Deep dive via `<Compare>`; build fails if missing. | Spec: every concept gets one. |
| Header text | "Week 1 · Lesson 1 of 5 · 1/26 overall". | "Lesson Y of Z" ambiguous; show both. |
| Acronym rule | Acronym = token matching `[A-Z][A-Z0-9]+s?` (DNS, L4, APIs) **or** any glossary term/alias (gRPC, PACELC). Scanned in MDX prose, quiz, flashcard, mock and cheat-sheet text; code blocks/URLs skipped; small allowlist (OK, etc.). Unknown → build error with file:line. | "Build fails if acronym has no glossary entry" needs a precise definition. |
| Term tooltips | Remark plugin auto-wraps acronyms; tooltip on **first occurrence per section** (not every occurrence). Non-acronym terms via explicit `<Term id>`. Headings checked but not wrapped. | Every occurrence = visual noise. |
| Quiz markdown | Quiz/model-answer strings are Markdown, rendered **at build** through the same remark pipeline (tooltips + acronym check), passed to the Quiz island as HTML. Answers are in page source, hidden in UI only. | One pipeline; fine for self-study. |
| Lock | Off by default since December 2026: a reader arriving from a search must be able to read the lesson. The "Strict order" setting turns it on. Client-side only: a locked lesson is still routable, and shows an overlay with a link to the blocking lesson. | Static site, no backend. |
| Cross-island state | `nanostores` + `@nanostores/react`, persisted through safe-storage wrapper; `storage` event syncs tabs. | Astro-recommended way to share state between islands. |
| Sidebar ticks / lock icons | Static Astro markup + ~1 KB vanilla script reading the same store. No React. | Spec: React islands only for widgets; sidebar on every page. |
| Search | Pagefind (`astro-pagefind`), Cmd/Ctrl+K palette island lazy-loads index. Indexes lessons, glossary, cheatsheet. | Static, zero backend, build-time index. Caveat: in `pnpm dev`, index = last build. |
| Mermaid | Fenced ```` ```mermaid ```` → client-side render, lazy-loaded only when a diagram scrolls into view; re-renders on theme toggle; source shown if JS off. | Build-time rendering needs Chromium in deploy builds and can't follow the in-app theme toggle. |
| Animation | `motion` package (Framer Motion's current name; `motion/react`). Honour `prefers-reduced-motion`. | |
| Tailwind | v4, CSS-first: tokens as CSS vars in `tokens.css`, mapped via `@theme inline`; `data-theme` on `<html>`, set by inline head script (no flash). | Native fit for "CSS variable tokens". |
| Flashcards | SM-2 scheduler, in-house pure function (tested). Deck = per-lesson typed cards + auto cards from glossary, only for submitted lessons. Again/Hard/Good/Easy. | No dependency; well-documented algorithm. |
| Mock interviews | Engine + phased 45-min timer (survives reload via `startedAt`), per-phase notes, rubric self-score, Copy for review. Engine + first HLD + LLD prompts in Week 2 phase, more each week → ~5 HLD + 3 LLD total, each tagged "best after week N". | Prompts match material covered. |
| L25 LLD exercises | Prompt + TS starter code + collapsible reference solution + rubric + Copy for review. No in-browser code runner. | No backend; runner adds weight for little gain. |
| Settings & data | Panel on dashboard (strict order, theme, export/import JSON, reset). No extra route. | Keeps spec'd IA. |
| Links | All internal hrefs via base-aware helper. | Deploy target (Vercel / Netlify / GitHub Pages subpath) can be chosen at the end. |
| Concept granularity | One simile + one production scenario **per lesson**; the simile maps each sub-concept (as the §8 restaurant does). Deep dive has a `<Compare>` table for each sub-concept that has a common confusion; ≥1 required. | Matches §8 reference depth without bloating lessons. |
| Primary source | Counts: RFC/spec, official docs, company engineering blog (about its own systems), peer-reviewed/original paper (Dynamo, Spanner, Raft). Books (e.g. DDIA) and third-party blogs = "further reading", never sole verification → claim gets `<Verify>`. | Brief lists RFCs, official docs, company eng blogs. |
| Spelling | British English in content (matches your prompt). | |
| Git | `git init` in Phase 1; commit only when you say so. | |

## Curriculum → slugs (source of truth: `src/data/curriculum.ts` + frontmatter)

| Wk | # | Slug | Widget |
|---|---|---|---|
| 1 Foundations, networking, metrics | 1 | `client-server-request-lifecycle` | Request lifecycle stepper: per-hop latency sliders, warm/cold connection toggle |
| | 2 | `http-https` | |
| | 3 | `dns` | |
| | 4 | `latency-vs-throughput` | |
| | 5 | `availability-sla-math` | Availability calculator: nines → downtime/yr·month·week; serial vs parallel composition |
| 2 APIs and real-time | 6 | `rest-design-status-codes` | |
| | 7 | `graphql-vs-grpc` | |
| | 8 | `api-gateways-bff` | |
| | 9 | `long-polling-websockets-sse` | Transport comparison: side-by-side message timelines, connection/overhead counts |
| 3 Databases and storage engines | 10 | `relational-model-indexes` | |
| | 11 | `acid-isolation-levels` | Isolation simulator: two interleaved txns, step-through; levels RU/RC/RR/Serializable × dirty read, non-repeatable read, phantom, lost update, write skew |
| | 12 | `document-wide-column-key-value` | |
| | 13 | `choosing-a-database` (incl. B-tree vs LSM-tree) | |
| 4 Distributed data | 14 | `replication-sync-async` | Replication lag: leader + followers, adjustable lag, read-your-writes / stale-read demo, sync vs async ack |
| | 15 | `sharding-partitioning` | |
| | 16 | `consistent-hashing` | Hash ring: add/remove nodes, virtual nodes toggle, moved-key count vs naive `mod N` |
| | 17 | `consistency-patterns` | |
| | 18 | `cap-pacelc` | |
| 5 Scaling, caching, resiliency | 19 | `scaling-load-balancers` (vertical/horizontal, L4 vs L7) | |
| | 20 | `caching-strategies-eviction` | Eviction playground: LRU/LFU/FIFO on same access trace, hit-rate comparison |
| | 21 | `availability-patterns` | |
| | 22 | `resiliency-circuit-breakers` | Circuit breaker: closed/open/half-open, failure injection, thresholds, timeline |
| 6 Architectures and patterns | 23 | `monolith-vs-microservices` | |
| | 24 | `event-driven-queues` (Kafka, RabbitMQ) | Queue backlog: producer/consumer rates, partitions, consumer-group scaling, lag graph |
| | 25 | `structural-design-patterns` (+ TS LLD exercises) | |
| | 26 | `case-studies` (ride location updates, payment idempotency, region failover) | |

## Lesson 1 reference (template for depth/tone of all 26)

- Milestone: narrate click → response; say where it can be slow or break.
- Simile: restaurant — diner = client, address lookup = DNS, waiter = HTTP, host = load balancer, kitchen = app server, pantry = database.
- Deep dive: DNS, TCP, TLS 1.3, HTTP, CDN, load balancer, app, cache, database; untrusted client; stateless vs stateful; failure modes: DNS TTL, expired certificates, pool exhaustion, timeouts, retry storms.
- Illustrative latency: DNS 50 + TCP 95 + TLS 95 + request/response 95 + server 50 = 385 ms; ≈145 ms on reused connection (≈95 ms RTT; TLS 1.3 = 1 RTT). Feeds the widget's defaults.
- Scenario: payment retry after lost response → idempotency key.
- Q1: sessions move from server memory to shared Redis — main trade-off (A lower latency/harder scaling; **B easier scaling + failover, extra hop + critical dependency**; C no LB needed; D better security).
- Q2: wallet API 200 ms → 8 s during big match; client timeout 5 s, 3 immediate retries; traffic ×4, double debits. What went wrong, what to fix first.
- Q3: users in Europe + LatAm, one region (Ireland), mostly static product page with changing price/stock. Cut latency; what not to cache; why.

## File structure

```
system-design-academy/
├─ astro.config.mjs            # mdx, react, pagefind, tailwind vite plugin, remark plugins, content-check integration
├─ package.json                # scripts below
├─ tsconfig.json               # extends astro/tsconfigs/strictest
├─ eslint.config.js            # typescript-eslint strict, astro, react-hooks, jsx-a11y
├─ .prettierrc                 # prettier-plugin-astro, prettier-plugin-tailwindcss
├─ vitest.config.ts  playwright.config.ts
├─ public/
├─ tests/e2e/smoke.spec.ts
└─ src/
   ├─ content.config.ts        # lessons collection (glob loader) + zod frontmatter schema
   ├─ content/lessons/
   │  ├─ 01-client-server-request-lifecycle.mdx   # number prefix for sort; URL drops it
   │  └─ … 26 files
   ├─ data/                    # typed content, no components
   │  ├─ schemas.ts            # zod: Quiz, GlossaryEntry, Flashcard, Mock, CheatsheetNumber → inferred TS types
   │  ├─ curriculum.ts         # 6 weeks: title, theme, milestone label; expected lesson count per week
   │  ├─ glossary.ts
   │  ├─ quizzes/<slug>.ts     # one per lesson, `satisfies Quiz`
   │  ├─ flashcards/<slug>.ts
   │  ├─ mocks.ts
   │  └─ lld-exercises.ts      # L25
   ├─ lib/                     # pure logic, Vitest-covered
   │  ├─ storage.ts            # try/catch localStorage → in-memory fallback; reports `persistent: boolean`
   │  ├─ progress.ts           # store, selectors: isUnlocked, nextLesson, weekCompletion
   │  ├─ state-schema.ts       # AppState v1 zod + migrate()
   │  ├─ export-import.ts
   │  ├─ srs.ts                # SM-2
   │  ├─ review-markdown.ts    # "Copy for review" formatter (quiz, mock, LLD)
   │  ├─ acronyms.ts           # scanner shared by remark plugin + content check
   │  ├─ markdown.ts           # build-time md→html through term pipeline (quiz/cards/mocks)
   │  └─ url.ts                # base-aware href
   ├─ plugins/
   │  ├─ remark-terms.ts       # auto-wrap acronyms, fail on unknown
   │  ├─ remark-lesson-structure.ts  # exact H2 sequence, <Compare> present in Deep dive
   │  └─ remark-mermaid.ts
   ├─ integrations/content-check.ts  # build-start checks on data files (fails build)
   ├─ components/              # Astro, zero JS unless noted
   │  ├─ layout/   BaseLayout, LessonLayout, Header, Sidebar (+sidebar.ts), MobileNav, ThemeScript
   │  ├─ lesson/   LessonHeader, MilestoneTracker, CheatSheet, Sources, LockOverlay, PrevNext
   │  └─ content/  Term, Compare, Verify, Illustrative, Simplified, Cite, Callout, Mermaid
   ├─ islands/                 # React app features
   │  ├─ quiz/        Quiz.tsx, quiz-model.ts(+test)
   │  ├─ search/      SearchPalette.tsx
   │  ├─ dashboard/   MilestoneMap.tsx, ContinueButton.tsx, SettingsPanel.tsx
   │  ├─ flashcards/  FlashcardDeck.tsx
   │  ├─ mock/        MockInterview.tsx, mock-model.ts(+test)
   │  └─ plan/        PlanChecklist.tsx, plan-model.ts(+test)
   ├─ widgets/                 # React concept widgets: model.ts (pure, tested) + View.tsx
   │  ├─ request-lifecycle/     (L1)   ├─ availability-calculator/ (L5)
   │  ├─ realtime-transports/   (L9)   ├─ isolation-simulator/     (L11)
   │  ├─ replication-lag/       (L14)  ├─ consistent-hashing/      (L16)
   │  ├─ cache-eviction/        (L20)  ├─ circuit-breaker/         (L22)
   │  └─ queue-backlog/         (L24)
   ├─ pages/  index, lessons/[slug], glossary, flashcards, mock, cheatsheet, plan, 404
   └─ styles/ global.css (tailwind + @theme), tokens.css, print.css
```

Scripts: `dev`, `build`, `preview`, `lint`, `format`, `typecheck` (`astro check`), `test` (Vitest), `test:e2e` (Playwright on `preview`), `verify` = all of lint → typecheck → test → build → test:e2e.

## Content schema

**Lesson frontmatter** (`content.config.ts`):
```ts
{
  number: 1,                    // 1–26, contiguous, unique
  week: 1,                      // must match curriculum.ts
  title: 'Client-server model and request lifecycle',
  summary: string /* ≤160 */,
  milestone: 'Narrate click → response; say where it can be slow or break',
  minutes: 45,
  cheatsheet: { bullets: string[3..4], sayAloud: string },
  numbers?: [{ label, value, illustrative: boolean, sourceId? }],   // feeds /cheatsheet numbers table
  sources: [{ id, title, url, publisher, kind: 'rfc'|'official-docs'|'eng-blog'|'paper'|'book' }] /* ≥1 */,
  widgets?: string[], related?: string[] /* slugs */,
}
```

**MDX body components:** `<Compare rows cols>` (scrolls inside its own box on mobile), `<Verify note>` (renders `⚠ verify`), `<Illustrative>` (labels numbers), `<Simplified>` / `<Hypothetical>` (scenario badges), `<Cite id>`, `<Term id>`, `<Callout kind>`, widgets as `<AvailabilityCalculator client:visible />`.

**Quiz** (`data/quizzes/<slug>.ts`):
```ts
{
  lesson: '<slug>',
  q1: { prompt, options: [{ id: 'A'|'B'|'C'|'D', text, correct: boolean, why: string }] },  // exactly 1 correct, 4 options, all explained
  q2: { prompt, modelAnswer, rubric: [{ id, criterion, points }] },   // troubleshooting, ≥3 rubric items
  q3: { prompt, modelAnswer, rubric: [...] },                         // open design decision
} satisfies Quiz
```
Flow: draft answers autosave → Submit (needs all three) → Q1 graded with every option explained; Q2/Q3 show model answer + rubric checkboxes → self-score → "Copy for review" (questions, my answers, rubric, my self-score as Markdown) → next lesson unlocks.

**Glossary entry:** `{ id, term, expansion?, short /* tooltip ≤140 */, definition, lesson /* slug where taught */, aliases?, seeAlso? }`.

**Flashcard:** `{ id, lesson, front, back, kind: 'concept'|'number'|'trade-off' }`.

**Mock:** `{ id, kind: 'hld'|'lld', title, prompt, bestAfterWeek, phases: [{ name, minutes, guidance }] /* sum 45 */, rubric, followUps }`. Default HLD phases: requirements 5 · estimation 5 · API + data model 10 · high-level design 10 · deep dive 10 · wrap-up 5.

**Persisted state** (`localStorage['sda:v1']`):
```ts
{
  version: 1,
  lessons: { [slug]: { draft?: Answers, submitted?: { at, answers, selfScore: { q2: rubricId[], q3: rubricId[] } } } },
  cards: { [cardId]: { ef, interval, reps, due } },
  mocks: [{ id, startedAt, endedAt?, notes: { [phase]: string }, selfScore?: rubricId[] }],
  plan: { startDate?: 'YYYY-MM-DD', manualChecked: string[] },
  settings: { skipLock: boolean /* unused, kept for old saves */, strictOrder?: boolean, theme: 'system'|'light'|'dark' },
}
```
Unlock: every lesson is open unless `strictOrder` is on; then lesson n is open if n = 1 or lesson n−1 is submitted. Storage unavailable → banner "progress won't persist; export before closing". Import validates with zod + `migrate()`, confirms before replacing.

## Build-time checks (fail `pnpm build`)

Unknown acronym · `<Term id>`/`<Cite id>` unresolved · glossary `lesson` missing · H2 sequence wrong or no `<Compare>` · lesson without quiz/flashcards · quiz shape rules above · lesson numbers non-contiguous or week mismatch · mock phases ≠ 45 min. Build also prints a report of `⚠ verify` counts per lesson (warning, not failure). Same checks run in Vitest for fast feedback.

## Per-lesson authoring workflow (accuracy rules)

1. Outline against template + Lesson 1 reference depth.
2. Research primary sources (RFCs, official docs, company engineering blogs) via web; each claim maps to a `sources` entry.
3. Draft MDX; illustrative numbers in `<Illustrative>`; scenarios badged simplified/hypothetical; never invent company internals; anything unverified → `<Verify>`.
4. Quiz, flashcards, glossary entries; Mermaid/animated diagram where it earns its place.
5. Checks pass.

Default: I write lessons sequentially. Option at any stop: fan out a week's lessons to parallel subagents, with me reviewing each — faster, more tokens.

## Phases (each ends with `pnpm verify` green, then STOP for your review)

1. **Lean shell + quiz engine + Lesson 1 end to end** (your pick) — scaffold (pnpm, Astro, strict TS, ESLint, Prettier, Vitest, Playwright), tokens/theme, layouts, header, sidebar + mobile drawer, storage/progress/export-import (full v1 state schema incl. cards/mocks/plan fields), settings, term pipeline + glossary page, build checks, content components, Quiz island + Copy for review, Cmd+K search, dashboard, cheatsheet aggregation, Lesson 1 content + request-lifecycle widget + L1 flashcard data/glossary. `/flashcards`, `/plan`, `/mock` = placeholder pages.
2. **Week 1** — L2–5 + availability calculator + flashcards (SM-2) + plan checklist.
3. **Week 2** — L6–9 + real-time transport comparison + mock engine with first HLD + LLD prompts.
4. **Week 3** — L10–13 + isolation anomaly simulator + 1 mock.
5. **Week 4** — L14–18 + replication lag + consistent hashing ring + 1 mock.
6. **Week 5** — L19–22 + cache eviction + circuit breaker + 1 mock.
7. **Week 6** — L23–26 + queue backlog + L25 LLD exercises + remaining mocks.
8. **Polish** — print stylesheet for /cheatsheet, axe a11y pass in Playwright, bundle check, pick deploy target + config.

## Verification

- Vitest: every `model.ts`, quiz grading/self-score, review-markdown output, storage fallback (localStorage throwing), export→import round trip + bad-file rejection, SM-2 intervals, unlock/skip-lock, acronym scanner, all content files parse.
- After approval, first act of Phase 1: copy this design into the repo as `docs/design.md`.
- Playwright smoke (Chromium, built site): each route renders; Lesson 1 shows six sections in order + sources; quiz submit reveals answers, writes clipboard, unlocks Lesson 2; Cmd/Ctrl+K opens search and finds "DNS"; theme toggle persists across reload; at 375 px every route has `scrollWidth ≤ 375`.
- Manual at each stop: click through new lessons in light/dark at 375 px and desktop; read `⚠ verify` report.
