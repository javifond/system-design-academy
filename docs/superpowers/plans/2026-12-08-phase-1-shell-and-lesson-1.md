# Phase 1 — Lean Shell, Quiz Engine and Lesson 1: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static Astro site where Lesson 1 works end to end: all six template sections, glossary tooltips, quiz with grading, self-score and Copy for review, unlocking, saved progress, dashboard, glossary, cheatsheet and Cmd/Ctrl+K search. `/flashcards`, `/plan` and `/mock` are placeholder pages.

**Architecture:** Astro 7 builds static pages from MDX lessons and typed data files. The unified Markdown pipeline runs custom remark plugins for glossary terms, lesson structure and Mermaid. Every user-visible string from data files goes through the same pipeline at build time, so the acronym check covers everything. Client state is one nanostores atom persisted through a safe-storage wrapper. React islands are used only for interactive features. Small vanilla scripts handle theme, sidebar status, lock overlay, tooltips and Mermaid.

**Tech Stack:** Astro 7.4, `@astrojs/mdx` 8, `@astrojs/react` 7, `@astrojs/markdown-remark` 7.3 (`unified()` processor), React 19.3, Tailwind 4.3 (`@tailwindcss/vite`) + `@tailwindcss/typography`, nanostores 1.5 + `@nanostores/react` 2, zod via `astro/zod`, `astro-pagefind` 2 + pagefind 1.6, mermaid 12, motion 15, Vitest 5, Playwright 1.65, ESLint 10 + typescript-eslint 8.75, TypeScript **6.0.x**, Prettier 3.

**Spec:** `docs/design.md` (approved design). Phase 1 = design § Phases item 1.

## Global Constraints

- Node ≥ 22.23.4 (local: 24.19). pnpm 10. ESM only. `astro.config.ts` (TypeScript config).
- Pin `typescript@~6.0.3`. TS 7 is `latest` on npm, but typescript-eslint requires `<6.1.0` and `@astrojs/check` requires `^5 || ^6`.
- For a11y lint use `eslint-plugin-jsx-a11y-x` (supports ESLint 10), not `eslint-plugin-jsx-a11y` (its peer range stops at ESLint 9).
- Astro 7's default Markdown processor is Sätteri. Set `markdown.processor: unified({ remarkPlugins, rehypePlugins })` from `@astrojs/markdown-remark`, because the custom plugins are remark plugins. MDX inherits it.
- Set `compressHTML: true`. Astro 7's default `'jsx'` strips whitespace between inline elements, which would glue `<abbr class="term">` to the words around it.
- Astro 7's Rust compiler rejects unclosed tags and does not fix invalid nesting (no block elements inside `<p>`).
- Import `z` from `astro/zod` everywhere (content config, `src/data`, `src/lib`) so there is one Zod 4 instance. Zod 4 uses top-level `z.url()`, not `z.string().url()`.
- `tsconfig.json` extends `astro/tsconfigs/strictest`. React islands use strict TS, with no `any` and no non-null assertions.
- Mobile-first: at a 375 px viewport, `document.documentElement.scrollWidth <= 375` on every route.
- Light and dark themes come from CSS variable tokens. `<html data-theme="light|dark">` is resolved before first paint.
- All internal links go through `href()` (Task 2). Never hard-code a `/`-rooted path.
- Content is in British English. Accuracy rules from the design apply: primary sources, `<Verify>`, `<Illustrative>`, `<Simplified>`/`<Hypothetical>`, no invented company internals.
- **Authoring rule:** user-visible text in MDX goes in component *children*, never in string props, so the remark acronym check sees it.
- No git commits unless the user asks. Tasks end with green verification, not commits.
- React islands are only for interactive features: Quiz, SearchPalette, Dashboard, SettingsPanel, RequestLifecycle. Everything else is static Astro or a vanilla `<script>`.

## Review Focus

1. **Storage throws** (Safari private mode, storage disabled, quota exceeded). The app keeps working in memory, a banner says progress won't persist, and nothing crashes. Tests are in Task 3 (unit) and Task 12 (e2e, with `localStorage` patched to throw).
2. **Corrupt or foreign data**, in `localStorage` or in an imported file. Corrupt stored state is backed up under `sda:v1:corrupt:<iso>`, replaced with the default, and the user is told. A bad import file is rejected with a readable error and the current state is left untouched. Tests are in Task 3.
3. **Clipboard unavailable or denied** (http, permission refused). "Copy for review" falls back to a dialog with the Markdown pre-selected in a read-only textarea. Tests are in Task 6.
4. **Reload or a second tab mid-quiz.** Drafts survive a reload. A submitted quiz stays submitted and revealed. Submitting twice does nothing. The other tab reflects changes through the `storage` event. Tests are in Tasks 3 and 6.
5. **Wide content at 375 px** (Compare tables, Mermaid SVG, code blocks, widget SVG). Each scrolls inside its own box and the page never scrolls sideways. Tests are in Task 12.

---

### Task 1: Scaffold and toolchain

**Files:**
- Create: `package.json`, `astro.config.ts`, `tsconfig.json`, `eslint.config.js`, `.prettierrc.json`, `.prettierignore`, `.gitignore`, `vitest.config.ts`, `playwright.config.ts`, `src/pages/index.astro` (temporary "System Design Academy" heading), `src/env.d.ts` if Astro needs it
- Test: `tests/e2e/smoke.spec.ts`, `src/lib/sanity.test.ts` (deleted in Task 3)

**Interfaces:**
- Produces scripts: `dev`, `build`, `preview`, `lint` (`eslint .`), `format` (`prettier --write .`), `typecheck` (`astro check`), `test` (`vitest run`), `test:e2e` (`playwright test`, expects built `dist/`), `verify` (`pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm test:e2e`).

- [ ] **Step 1: Install.** Create `package.json` (`"type": "module"`, `"private": true`, `engines.node >=22.23.4`). Then run `pnpm add astro@^7.4 @astrojs/mdx@^8.1 @astrojs/react@^7.1 @astrojs/markdown-remark@^7.3 react@^19.3 react-dom@^19.3 tailwindcss@^4.3 @tailwindcss/vite@^4.3 @tailwindcss/typography nanostores@^1.5 @nanostores/react@^2 astro-pagefind@^2 pagefind@^1.6 mermaid@^12.4 motion@^15 unified remark-parse remark-gfm remark-rehype rehype-stringify unist-util-visit mdast-util-to-string`. Then run `pnpm add -D typescript@~6.0.3 @astrojs/check @types/react @types/react-dom vitest@^5 @playwright/test@^1.65 eslint@^10 typescript-eslint@^8.75 eslint-plugin-astro@^3.2 eslint-plugin-jsx-a11y-x eslint-plugin-react-hooks@^7 prettier@^3 prettier-plugin-astro prettier-plugin-tailwindcss @types/mdast @types/hast`, then `pnpm exec playwright install chromium`.
- [ ] **Step 2: Config.** `astro.config.ts` contains `integrations: [mdx(), react(), pagefind()]`, `vite.plugins: [tailwindcss()]`, `compressHTML: true`, and `markdown.processor: unified({ remarkPlugins: [], rehypePlugins: [] })`. Tasks 4 and 5 add the plugins. `vitest.config.ts` is plain Vitest (`environment: 'node'`, `include: ['src/**/*.test.ts']`) and does not use `getViteConfig`, because tests cover pure TS only. `playwright.config.ts` uses Chromium only, `webServer: { command: 'pnpm preview --host 127.0.0.1 --port 4321', url: 'http://127.0.0.1:4321', reuseExistingServer: true }`, `testDir: 'tests/e2e'`. ESLint uses typescript-eslint `strictTypeChecked`, astro `recommended` + `jsx-a11y-strict`, react-hooks `recommended`, and ignores `dist/` and `.astro/`. Prettier uses the astro + tailwind plugins.
- [ ] **Step 3: Write failing tests.** `smoke.spec.ts › home renders` does `page.goto('/')` and expects heading "System Design Academy". `sanity.test.ts` asserts `1 + 1 === 2`.
- [ ] **Step 4: Run** `pnpm verify`. Expected: all green. If lint or typecheck flags the scaffold, fix the config, not the rule.

---

### Task 2: Curriculum, schemas, tokens, base layout, header, sidebar

**Files:**
- Create: `src/data/curriculum.ts`, `src/data/schemas.ts`, `src/lib/url.ts`, `src/styles/tokens.css`, `src/styles/global.css`, `src/components/layout/{BaseLayout,Header,Sidebar,MobileNav,ThemeScript,ThemeToggle}.astro`, `src/components/layout/theme.ts`
- Test: `src/data/curriculum.test.ts`, `src/lib/url.test.ts`, `src/data/schemas.test.ts`, `tests/e2e/shell.spec.ts`

**Interfaces:**
- Produces `curriculum.ts`:
  ```ts
  export type WeekNumber = 1 | 2 | 3 | 4 | 5 | 6;
  export interface CurriculumLesson { slug: string; number: number; week: WeekNumber; title: string }
  export interface Week { number: WeekNumber; title: string; lessons: readonly CurriculumLesson[] }
  export const WEEKS: readonly Week[];
  export const LESSONS: readonly CurriculumLesson[];            // flattened, ordered 1–26
  export function lessonBySlug(slug: string): CurriculumLesson | undefined;
  export function lessonPosition(slug: string): { week: WeekNumber; index: number; weekTotal: number; overall: number; overallTotal: number };
  ```
  The 26 slugs and titles and the 6 week titles are copied exactly from the design § Curriculum table.
- Produces `schemas.ts` (zod from `astro/zod`, types via `z.infer`): `SourceSchema { id, title, url: z.url(), publisher, kind: 'rfc'|'spec'|'official-docs'|'eng-blog'|'paper'|'book' }`, `LessonFrontmatterSchema { summary ≤160, milestone, minutes, cheatsheet { bullets 3–4, sayAloud }, numbers?, sources ≥1 with unique ids, widgets[], related[] }`, `GlossaryEntrySchema { id, term, expansion?, short ≤140, definition, lesson, aliases[], seeAlso[] }`, `QuizSchema` (design § Quiz: exactly 4 options A–D, exactly one `correct`, every option has `why`, q2/q3 rubric ≥3 items with points ≥1), `FlashcardSchema { id, lesson, front, back, kind }`. Exported types: `Source, LessonFrontmatter, GlossaryEntry, Quiz, QuizOption, OptionId, RubricItem, Flashcard`. Number, week and title are **not** in frontmatter; `curriculum.ts` owns them.
- Produces `url.ts`: `export function href(path: string): string`, which prefixes `import.meta.env.BASE_URL` and collapses duplicate slashes.
- Produces theme contract: `<html data-theme>` holds the resolved theme. `localStorage['sda:v1'].settings.theme` holds the preference. The custom DOM event `sda:theme` fires on change. `theme.ts` exports `resolveTheme(pref: 'system'|'light'|'dark', prefersDark: boolean): 'light'|'dark'`.

- [ ] **Step 1: Write failing unit tests.** `curriculum.test.ts`: `LESSONS.length === 26`; week counts `[5,4,4,5,4,4]`; numbers are 1..26 in order; slugs are unique; `lessonPosition('dns')` deep-equals `{ week: 1, index: 3, weekTotal: 5, overall: 3, overallTotal: 26 }`. `url.test.ts`: with base `/`, `href('/glossary')` is `'/glossary'`; with base `/sda/`, it is `'/sda/glossary'`. Stub via `vi.stubEnv('BASE_URL', ...)`. `schemas.test.ts`: a quiz with 2 correct options fails; a quiz with 3 options fails; a rubric with 2 items fails; frontmatter with 5 bullets fails; duplicate source ids fail; a valid fixture passes. Also `resolveTheme('system', true) === 'dark'`.
- [ ] **Step 2: Run** `pnpm vitest run src/data src/lib/url.test.ts`. Expected: FAIL (modules missing).
- [ ] **Step 3: Implement** `curriculum.ts`, `schemas.ts`, `url.ts`, `theme.ts`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Write failing e2e** `shell.spec.ts`. The sidebar lists 26 lessons grouped under 6 week headings. The theme toggle cycles system → light → dark. After a reload, `html[data-theme="dark"]` persists. At 390×844, the sidebar is hidden and the menu button opens it in a `<dialog>`; Escape closes it.
- [ ] **Step 6: Implement layout.** `tokens.css` defines semantic tokens (`--bg --surface --surface-2 --fg --muted --border --accent --accent-fg --success --warn --danger --focus`) for `[data-theme=light]` and `[data-theme=dark]`. `global.css` contains `@import "tailwindcss"`, `@plugin "@tailwindcss/typography"`, `@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *))`, and `@theme inline` mapping `--color-*` to the tokens, plus prose colour vars mapped to tokens. `ThemeScript.astro` is an inline `is:inline` head script: try/catch-read `sda:v1`, resolve, and set `data-theme`. On error, fall back to system. `BaseLayout` has slots for main and an optional sidebar, a skip link, `<main id="main">`, and a storage banner placeholder `#storage-banner` (wired in Task 3). The sidebar renders every lesson as `<a data-lesson-slug>` with an empty status icon slot, using the format "1. Client-server model…". Lessons not written yet are still links. Task 7 decides their behaviour.
- [ ] **Step 7: Run** `pnpm build && pnpm exec playwright test tests/e2e/shell.spec.ts`. Expected: PASS.

---

### Task 3: Safe storage, app state, progress store, export/import

**Files:**
- Create: `src/lib/storage.ts`, `src/lib/state-schema.ts`, `src/lib/progress.ts`, `src/lib/export-import.ts`, `src/components/layout/storage-banner.ts` (vanilla, imported by BaseLayout)
- Delete: `src/lib/sanity.test.ts`
- Test: `src/lib/storage.test.ts`, `src/lib/state-schema.test.ts`, `src/lib/progress.test.ts`, `src/lib/export-import.test.ts`

**Interfaces:**
- Consumes: `LESSONS`, `lessonBySlug`, `WeekNumber`, `OptionId` (Task 2).
- Produces:
  ```ts
  // storage.ts
  export interface SafeStorage { get(key: string): string | null; set(key: string, value: string): void; remove(key: string): void; readonly persistent: boolean }
  export function createSafeStorage(getBacking?: () => Storage | undefined): SafeStorage;
  // state-schema.ts
  export const STATE_KEY = 'sda:v1';
  export type Answers = { q1?: OptionId; q2?: string; q3?: string };
  export type Settings = { skipLock: boolean; theme: 'system' | 'light' | 'dark' };
  export type AppState = { version: 1; lessons: Record<string, { draft?: Answers; submitted?: { at: string; answers: Required<Answers>; selfScore: { q2: string[]; q3: string[] } } }>; cards: Record<string, { ef: number; interval: number; reps: number; due: string }>; mocks: Array<{ id: string; startedAt: string; endedAt?: string; notes: Record<string, string>; selfScore?: string[] }>; plan: { startDate?: string; manualChecked: string[] }; settings: Settings };
  export function defaultState(): AppState;
  export function parseStored(raw: string | null): { state: AppState; corrupt: boolean };
  export function migrate(input: unknown): AppState;              // throws ImportError
  export class ImportError extends Error {}
  // progress.ts — singleton on globalThis.__sdaProgress so vanilla scripts and islands share one atom even if bundled into separate chunks
  export const $state: WritableAtom<AppState>;
  export const $persistent: ReadableAtom<boolean>;
  export const $notice: ReadableAtom<string | null>;             // e.g. corrupt-state reset message
  export function initProgress(storage?: SafeStorage): void;     // idempotent: load, persist on change, sync on 'storage' events
  export function isSubmitted(s: AppState, slug: string): boolean;
  export function isUnlocked(s: AppState, slug: string): boolean; // number 1, previous submitted, or settings.skipLock
  export function nextLessonSlug(s: AppState): string | undefined; // first unsubmitted in curriculum order
  export function weekCompletion(s: AppState, week: WeekNumber): { done: number; total: number };
  export function saveDraft(slug: string, answers: Answers): void;
  export function submitQuiz(slug: string, answers: Required<Answers>, at?: Date): void; // no-op if already submitted
  export function setSelfScore(slug: string, q: 'q2' | 'q3', rubricIds: string[]): void;
  export function updateSettings(patch: Partial<Settings>): void;
  export function replaceState(next: AppState): void;
  export function resetState(): void;
  // export-import.ts
  export function exportState(s: AppState, now?: Date): { filename: string; json: string }; // filename sda-progress-YYYY-MM-DD.json, json pretty-printed
  export function importState(json: string): { ok: true; state: AppState } | { ok: false; error: string };
  ```

- [ ] **Step 1: Write failing tests.**
  - `storage.test.ts`: if the backing getter throws, the result is memory-backed with `persistent === false` and `set`/`get` round-trip. If the backing `setItem` throws `QuotaExceededError` after construction, the wrapper switches to memory, keeps the value, and flips `persistent` to false. If the backing is fine, `persistent === true`.
  - `state-schema.test.ts`: `parseStored(null)` gives the default with `corrupt: false`; `parseStored('{oops')` gives the default with `corrupt: true`; `parseStored(JSON.stringify({ version: 99 }))` gives `corrupt: true`; a valid state round-trips. `migrate({ version: 2 })` throws `ImportError`.
  - `progress.test.ts` (fresh module per test via `vi.resetModules`; storage fake): `isUnlocked(default, LESSONS[0].slug)` is true; lesson 2 is locked until lesson 1 is submitted; `skipLock` unlocks all; a second `submitQuiz` does not change `at`; `nextLessonSlug` advances; corrupt stored state copies the raw value to a key starting `sda:v1:corrupt:` and sets `$notice`; a dispatched `StorageEvent` with key `sda:v1` and new JSON updates `$state`; importing `progress.ts` twice after `resetModules` with the same `globalThis` returns the same atom.
  - `export-import.test.ts`: export→import round-trips deep-equal. Non-JSON gives `{ ok: false }` with an error containing "not valid JSON". Valid JSON with the wrong shape gives `{ ok: false }` with an error naming the first bad path. The filename for `new Date('2026-12-08T10:00Z')` is `sda-progress-2026-12-08.json`.
- [ ] **Step 2: Run** `pnpm vitest run src/lib`. Expected: FAIL.
- [ ] **Step 3: Implement.** Writes go through `$state.listen` → `storage.set(STATE_KEY, JSON.stringify(s))`. Ignore incoming `storage` events whose `newValue` equals the current serialised state, to avoid echo loops.
- [ ] **Step 4: Run** `pnpm vitest run src/lib`. Expected: PASS.
- [ ] **Step 5: Wire the banner.** `storage-banner.ts` calls `initProgress()`. If `$persistent` is false, it shows "Progress can't be saved in this browser. Export it from the dashboard before closing." If `$notice` is set, it shows that message with a dismiss button. Task 12 covers the e2e test.

---

### Task 4: Glossary, acronym scanner, remark-terms, build-time Markdown renderer, glossary page

**Files:**
- Create: `src/data/glossary.ts`, `src/lib/acronyms.ts`, `src/plugins/remark-terms.ts`, `src/lib/markdown.ts`, `src/components/content/Term.astro`, `src/components/layout/term-tooltip.ts`, `src/pages/glossary.astro`
- Modify: `astro.config.ts` (add `remarkTerms` with `{ glossary: GLOSSARY }`), `BaseLayout.astro` (load `term-tooltip.ts`)
- Test: `src/lib/acronyms.test.ts`, `src/plugins/remark-terms.test.ts`, `src/lib/markdown.test.ts`, `tests/e2e/glossary.spec.ts`

**Interfaces:**
- Consumes: `GlossaryEntry`, `GlossaryEntrySchema`, `LESSONS` (Task 2).
- Produces:
  ```ts
  // glossary.ts
  export const GLOSSARY: readonly GlossaryEntry[];  // parsed with GlossaryEntrySchema.array() at module load
  // acronyms.ts
  export const ACRONYM_ALLOWLIST: ReadonlySet<string>; // 'OK', 'Q1', 'Q2', 'Q3', 'TODO'
  export interface TermIndex { lookup(token: string): GlossaryEntry | undefined }
  export function buildTermIndex(glossary: readonly GlossaryEntry[]): TermIndex; // keys: term + aliases, case-sensitive
  export interface TermHit { token: string; start: number; end: number; entry: GlossaryEntry | undefined } // undefined = unknown acronym
  export function findTerms(text: string, index: TermIndex): TermHit[];
  // remark-terms.ts
  export interface RemarkTermsOptions { glossary: readonly GlossaryEntry[]; allowlist?: Iterable<string> }
  export default function remarkTerms(options: RemarkTermsOptions): (tree: Root, file: VFile) => void;
  // markdown.ts
  export function renderMarkdown(md: string, opts: { source: string; inline?: boolean }): Promise<string>;
  ```
- Term markup contract, shared by the plugin and `Term.astro`: `<abbr class="term" data-term="{id}" data-tip="{expansion — short}" tabindex="0">{text}</abbr>`. `term-tooltip.ts` shows one shared `role="tooltip"` element on hover, focus or tap, sets `aria-describedby`, and closes on Escape, blur or outside tap. On narrow screens it is clamped inside the viewport.

- [ ] **Step 1: Write failing tests.**
  - `acronyms.test.ts`: in `"DNS then TCP"`, both hits are known. `"APIs"` resolves to `API`. `"L4 vs L7"` gives two hits. `"gRPC"` is known via its glossary term (mixed case). `"FOO"` is unknown. `"OK"`, `"A"` and `"I"` give no hits. `"HTTP/2"` gives a hit on `HTTP`.
  - `remark-terms.test.ts`: run `unified().use(remarkParse).use(remarkTerms, {glossary}).use(remarkRehype).use(rehypeStringify)`. With `"DNS and DNS"` in one section, the first is wrapped and the second is plain. A second `## ` section wraps DNS again. `` `DNS` `` inline code and fenced code are not wrapped and not checked. `## DNS` heading is checked but not wrapped. A link text is checked but not wrapped. Unknown `FOO` on line 3 makes `process()` reject with a message containing `FOO` and `3:`.
  - `markdown.test.ts`: `renderMarkdown('**DNS**', { source: 'x', inline: true })` returns HTML with no `<p>` wrapper containing `class="term"`. Unknown acronym rejects with a message containing the `source`.
- [ ] **Step 2: Run** `pnpm vitest run src/lib/acronyms.test.ts src/plugins src/lib/markdown.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Use a word-token regex `/[A-Za-z0-9]+/g`. Strip a trailing `s` only when the rest is all caps or digits and is at least 2 characters. A token is known if the index has it. It is an unknown acronym if it matches `/^[A-Z][A-Z0-9]+$/` and is not allowlisted. The plugin resets its "seen" set at each depth-2 heading. It skips `code`, `inlineCode`, `mdxFlowExpression`, `mdxTextExpression` and MDX JSX attributes. Wrapped nodes are mdast nodes with `data.hName = 'abbr'` and `data.hProperties`, which work in both MDX and plain remark-rehype. Unknown terms call `file.fail(...)` with the node position. `renderMarkdown` uses parse → gfm → remarkTerms(GLOSSARY) → remark-rehype → rehype-stringify, sets `file.path = source`, and unwraps a single `<p>` when `inline`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Glossary data and page.** Seed `GLOSSARY` with every acronym Lesson 1 needs, at least: API, CDN, DNS, HTTP, HTTPS, TCP, TLS, LB, RTT, TTL, SLA, IP, JSON, UDP, QUIC, URL, CPU, DB, Redis (term, not acronym), plus non-acronym `idempotency-key`, `retry-storm`, `connection-pool`. Each entry's `lesson` is the curriculum slug where it is taught (DNS → `dns`, TLS → `http-https`). The glossary page lists entries A–Z. Each is an `<h2 id={id}>` with term and expansion, the definition rendered via `renderMarkdown`, and a link to its lesson. If the lesson is not written yet, it shows "Lesson N · coming in Week W". The page root has `data-pagefind-body` and `data-pagefind-meta="type:Glossary"`.
- [ ] **Step 6: Write and run e2e** `glossary.spec.ts`: `/glossary` shows `#dns` with "Domain Name System"; focusing an `abbr.term` shows a tooltip whose text includes the expansion. Run `pnpm build && pnpm exec playwright test tests/e2e/glossary.spec.ts`. Expected: PASS.

---

### Task 5: Content components, lesson-structure check, Mermaid

**Files:**
- Create: `src/components/content/{Compare,Verify,Illustrative,Simplified,Hypothetical,Cite,Callout}.astro`, `src/plugins/remark-lesson-structure.ts`, `src/plugins/remark-mermaid.ts`, `src/components/content/mermaid-loader.ts`
- Modify: `astro.config.ts` (add both plugins); `LessonLayout.astro` (Task 7) loads `mermaid-loader.ts`
- Test: `src/plugins/remark-lesson-structure.test.ts`, `src/plugins/remark-mermaid.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export const REQUIRED_SECTIONS = ['Real-life simile', 'Deep dive', 'Production scenario'] as const;
  export const REQUIRED_DEEP_DIVE_SUBSECTIONS = ['Failure modes', 'When not to use it'] as const; // H3s inside Deep dive
  export default function remarkLessonStructure(): (tree: Root, file: VFile) => void; // acts only when file.path includes '/src/content/lessons/'
  export default function remarkMermaid(): (tree: Root) => void;
  ```
- Component contracts: `<Compare title>` wraps a GFM table passed as children in `<figure class="compare">` with a caption and an `overflow-x-auto` box. `<Verify note?>children</Verify>` renders the children followed by a `⚠ verify` badge (with `note` as a title tooltip), and the element carries `data-verify`. `<Illustrative>children</Illustrative>` renders the children plus an "illustrative" pill. `<Simplified/>` and `<Hypothetical/>` are scenario badges. `<Cite id>` renders `<sup><a href="#src-{id}">[n]</a></sup>`, where n is the 1-based index in frontmatter `sources`, passed via MDX `components` with a bound `sources` prop. `<Callout kind="note|warn|tip">`.
- Mermaid contract: the remark plugin turns ```` ```mermaid ```` into `div.mermaid-diagram[data-source]` with the source as fallback text. `mermaid-loader.ts` lazy-imports `mermaid` when the first diagram nears the viewport (IntersectionObserver, `rootMargin: '200px'`), renders with `theme: 'base'` and `themeVariables` read from computed token values, re-renders on `sda:theme`, and puts the SVG inside an `overflow-x-auto` wrapper.

- [ ] **Step 1: Write failing tests.**
  - `remark-lesson-structure.test.ts`: parse MDX with `remark-mdx` and pass `file.path` under `/src/content/lessons/`. The exact three H2s plus the Deep dive H3s and a `<Compare>` pass. A missing "Production scenario" fails with a message naming it. Swapped order fails. An extra H2 "Summary" fails. An H1 present fails. Deep dive without `<Compare>` fails. Deep dive without "When not to use it" fails. A file outside the lessons folder is ignored.
  - `remark-mermaid.test.ts`: a mermaid code block becomes HTML `<div class="mermaid-diagram" data-source="graph TD; A-->B">` containing the escaped source. A `ts` block is untouched.
- [ ] **Step 2: Run** `pnpm vitest run src/plugins`. Expected: FAIL.
- [ ] **Step 3: Implement** the plugins and components.
- [ ] **Step 4: Run** `pnpm vitest run src/plugins`. Expected: PASS.

---

### Task 6: Quiz engine and island

**Files:**
- Create: `src/islands/quiz/quiz-model.ts`, `src/lib/review-markdown.ts`, `src/lib/clipboard.ts`, `src/islands/quiz/Quiz.tsx`, `src/islands/quiz/ManualCopyDialog.tsx`
- Test: `src/islands/quiz/quiz-model.test.ts`, `src/lib/review-markdown.test.ts`, `src/lib/clipboard.test.ts`

**Interfaces:**
- Consumes: `Quiz`, `OptionId`, `RubricItem` (Task 2); `Answers`, `$state`, `initProgress`, `saveDraft`, `submitQuiz`, `setSelfScore` (Task 3).
- Produces:
  ```ts
  // quiz-model.ts
  export function canSubmit(a: Answers): a is Required<Answers>;       // q1 set; q2, q3 non-empty after trim
  export function gradeQ1(quiz: Quiz, choice: OptionId): { correct: boolean; correctId: OptionId };
  export function rubricScore(rubric: readonly RubricItem[], checked: readonly string[]): { earned: number; total: number }; // unknown ids ignored
  // RenderedQuiz: Quiz plus build-time HTML, passed as island props
  export type RenderedQuiz = Quiz & { html: { q1Prompt: string; options: Record<OptionId, { text: string; why: string }>; q2Prompt: string; q2Model: string; q2Rubric: Record<string, string>; q3Prompt: string; q3Model: string; q3Rubric: Record<string, string> } };
  // review-markdown.ts
  export function quizReviewMarkdown(i: { lessonTitle: string; lessonUrl: string; quiz: Quiz; answers: Required<Answers>; selfScore: { q2: string[]; q3: string[] } }): string;
  // clipboard.ts
  export function copyText(text: string, clipboard?: Pick<Clipboard, 'writeText'> | undefined): Promise<'copied' | 'manual'>;
  // Quiz.tsx
  export default function Quiz(props: { slug: string; lessonTitle: string; lessonUrl: string; quiz: RenderedQuiz }): React.JSX.Element;
  ```
- Fixed review Markdown format (the test pins it):
  ```md
  # Review request: {lessonTitle}
  Source: {lessonUrl}

  Please grade my answers against the rubric. Point out gaps, wrong claims and what a strong candidate would add.

  ## Q1 — Trade-offs (multiple choice)
  {q1.prompt}
  - A) … (one line per option)
  **My answer:** {id}) {text} — {✅ correct | ❌ incorrect; correct is X}

  ## Q2 — Production troubleshooting
  {q2.prompt}
  **My answer:**
  {answer}
  **Rubric (my self-check):**
  - [x] {criterion} ({points} pt)
  - [ ] …
  **Self-score:** {earned}/{total}

  ## Q3 — Design decision
  (same shape as Q2)
  ```

- [ ] **Step 1: Write failing tests.**
  - `quiz-model.test.ts`: `canSubmit({ q1: 'B', q2: ' ', q3: 'x' })` is false; with all three filled it is true. `gradeQ1(fixture, 'B')` gives `{ correct: true, correctId: 'B' }`; for `'A'` it gives `{ correct: false, correctId: 'B' }`. `rubricScore([{id:'a',points:2},{id:'b',points:1}], ['a','zzz'])` deep-equals `{ earned: 2, total: 3 }`.
  - `review-markdown.test.ts`: the fixture output equals the inline snapshot above, including headings, the ✅/❌ line, the `[x]`/`[ ]` marks, and `2/3`.
  - `clipboard.test.ts`: if `writeText` resolves, the result is `'copied'`; if it rejects, `'manual'`; if the clipboard is `undefined`, `'manual'`.
- [ ] **Step 2: Run** `pnpm vitest run src/islands/quiz src/lib/review-markdown.test.ts src/lib/clipboard.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement the model, formatter and clipboard.**
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Implement `Quiz.tsx`.** It reads `$state` via `useStore`. Before submit it shows Q1 radio options (HTML via `dangerouslySetInnerHTML` from build-time-rendered, trusted content) and Q2/Q3 textareas, and calls `saveDraft` debounced 400 ms. The submit button is disabled until `canSubmit`, with a hint saying which answer is missing. No answers, explanations or rubric are in the DOM before submit; render them conditionally rather than hiding them with CSS. After submit, Q1 marks the chosen and correct options and shows every option's `why`. Q2/Q3 show the user's answer, then the model answer, then rubric checkboxes bound to `setSelfScore`, with a live `earned/total`. "Copy for review" calls `copyText`; on `'manual'` it opens `ManualCopyDialog` (`<dialog>` with a read-only textarea, auto-selected). After submit, a banner reads "Lesson N+1 unlocked" with a link (or "arrives in a later phase" if that lesson isn't written yet). The e2e test is in Task 7.

---

### Task 7: Lesson page, lock overlay, sidebar status, Lesson 1 skeleton

**Files:**
- Create: `src/content.config.ts`, `src/data/quizzes/client-server-request-lifecycle.ts`, `src/data/flashcards/client-server-request-lifecycle.ts`, `src/data/load.ts`, `src/lib/content-integrity.ts`, `src/pages/lessons/[slug].astro`, `src/components/layout/LessonLayout.astro`, `src/components/lesson/{LessonHeader,MilestoneTracker,CheatSheet,Sources,LockOverlay,PrevNext}.astro`, `src/components/lesson/lock.ts`, `src/components/layout/sidebar-status.ts`, `src/content/lessons/01-client-server-request-lifecycle.mdx` (skeleton: real frontmatter, short placeholder sections that pass structure checks)
- Test: `src/lib/content-integrity.test.ts`, `tests/e2e/lesson.spec.ts`

**Interfaces:**
- Consumes: everything from Tasks 2–6.
- Produces:
  ```ts
  // content.config.ts: collection 'lessons', glob loader base './src/content/lessons', pattern '*.mdx',
  //   generateId strips /^\d+-/ and the extension; schema LessonFrontmatterSchema
  // load.ts
  export const QUIZZES: Readonly<Record<string, Quiz>>;          // import.meta.glob('./quizzes/*.ts', { eager: true }), key = filename slug, parsed with QuizSchema
  export const FLASHCARDS: Readonly<Record<string, Flashcard[]>>;
  // content-integrity.ts
  export interface IntegrityInput { lessons: Array<{ id: string; fileNumber: number; data: LessonFrontmatter; body: string }>; quizzes: Record<string, Quiz>; flashcards: Record<string, Flashcard[]>; glossary: readonly GlossaryEntry[] }
  export function checkIntegrity(i: IntegrityInput): string[];   // [] = OK
  export function countVerifyMarkers(body: string): number;      // occurrences of '<Verify'
  export function renderQuiz(q: Quiz, source: string): Promise<RenderedQuiz>; // via renderMarkdown
  ```
- `checkIntegrity` rules: lesson id is in curriculum. The filename number equals the curriculum number. Written lessons form a contiguous prefix 1..k. Each lesson has a quiz whose `quiz.lesson === id` and at least 1 flashcard. Every `<Cite id="x">` in the body is in `sources`, and every `<Term id="x">` is in the glossary. `related` slugs are in curriculum. Each glossary `lesson` is in curriculum. Glossary ids and terms/aliases are unique. Flashcard ids are unique.
- `[slug].astro`: `getStaticPaths` calls `checkIntegrity` and throws `new Error(errors.join('\n'))` if any errors are found. It logs `⚠ verify: {n} in {slug}` per lesson via `console.warn`. Each page renders: `LessonHeader` (§1: "Week 1 · Lesson 1 of 5 · 1/26 overall", the milestone, and `MilestoneTracker` with 6 week segments and the current one highlighted), then `<Content components={{ Cite: boundCite, Term, Compare, Verify, Illustrative, Simplified, Hypothetical, Callout }} />` (§2–4), then `CheatSheet` (§5, `<h2>Interview cheat sheet</h2>`, bullets and the say-aloud line via `renderMarkdown`), then `<h2>Quiz</h2>` and `<Quiz client:visible …>` (§6), then `Sources` (`<section id="sources">` with `<ol>` items `id="src-{id}"`, publisher and kind), then `PrevNext`. The `<article>` has `data-pagefind-body` and `data-pagefind-meta="type:Lesson"`.
- `lock.ts`: if `!isUnlocked`, show `LockOverlay` ("Finish Lesson N−1's quiz to unlock this lesson", a link to it, and "or turn on Skip lock on the dashboard") and set `inert` on the article. `sidebar-status.ts`: for each `[data-lesson-slug]`, set `data-status` to `done|open|locked`. Lessons not written yet get `data-written="false"` and a "soon" label, and their href goes to the dashboard. CSS shows ✓, ○ or 🔒 with an `aria-label`.

- [ ] **Step 1: Write failing tests.** `content-integrity.test.ts` has one test per rule above. Each starts from a valid fixture, breaks one thing, and asserts that exactly one error names the problem. `countVerifyMarkers('a <Verify>x</Verify> <Verify note="y">z</Verify>') === 2`.
- [ ] **Step 2: Run** `pnpm vitest run src/lib/content-integrity.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `content-integrity.ts`, `load.ts` and `content.config.ts`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Lesson 1 skeleton.** Frontmatter is final per design § Lesson 1 reference (milestone, cheatsheet, `numbers` with the illustrative latency figures, sources to be filled in Task 11). The quiz file contains Q1 with exactly the four options from the design (B correct) and a `why` for each, Q2/Q3 prompts verbatim from the design, and placeholder model answers and rubrics (≥3 items) to be finalised in Task 11. Add 1 flashcard.
- [ ] **Step 6: Write failing e2e** `lesson.spec.ts`:
  - `/lessons/client-server-request-lifecycle` shows the header text "Week 1 · Lesson 1 of 5". H2s appear in this order: Real-life simile, Deep dive, Production scenario, Interview cheat sheet, Quiz, Sources.
  - Before submit, the page has no text "Model answer" and Submit is disabled.
  - Fill Q1=B and Q2/Q3, reload, and the drafts are restored.
  - Submit. "Correct" is visible, there are 4 explanations, and 2 model answers.
  - Tick one rubric item and the score updates.
  - With the clipboard permission granted, Copy for review puts text containing `# Review request:` and the Q2 answer on the clipboard.
  - Reload and the page is still in the submitted state.
  - The sidebar item for lesson 2 has `data-status="open"`.
  - In a fresh context, the sidebar item for lesson 2 has `data-status="locked"`. The lock overlay's DOM gets its e2e test in Week 1, once lesson 2 exists; its logic is covered by the `isUnlocked` unit tests in Task 3.
- [ ] **Step 7: Implement** the page, layout, components and scripts. Then run `pnpm build && pnpm exec playwright test tests/e2e/lesson.spec.ts`. Expected: PASS.

---

### Task 8: Dashboard and settings

**Files:**
- Create: `src/islands/dashboard/Dashboard.tsx`, `src/islands/dashboard/SettingsPanel.tsx`, `src/islands/dashboard/ConfirmDialog.tsx`
- Modify: `src/pages/index.astro` (replace temporary page)
- Test: `tests/e2e/dashboard.spec.ts`

**Interfaces:**
- Consumes: `$state`, `isUnlocked`, `isSubmitted`, `nextLessonSlug`, `weekCompletion`, `updateSettings`, `replaceState`, `resetState`, `exportState`, `importState` (Task 3); `WEEKS` (Task 2). The page passes `writtenSlugs: string[]` and `milestones: Record<slug, string>` as props from `getCollection('lessons')`.
- `Dashboard` shows: overall progress (`submitted/26` and a %), a milestone map (6 week rows, each lesson a node with state done/open/locked/unwritten, and the milestone text on hover/focus for written lessons), and a Continue button linking to `nextLessonSlug`. If that lesson isn't written, the button is disabled with "Lesson N arrives in a later phase". `SettingsPanel` holds: Skip lock (switch); Theme (system/light/dark, which dispatches `sda:theme`); Export (Blob download of `exportState`); Import (file input → `importState`; on error, show the message inline; on ok, ask in `ConfirmDialog` "Replace your current progress?" then `replaceState`); Reset (`ConfirmDialog`, then `resetState`). Use no `window.confirm`.

- [ ] **Step 1: Write failing e2e** `dashboard.spec.ts`. A fresh visit shows 0/26 and Continue links to lesson 1. Turning on Skip lock makes the lesson 2 sidebar status `open`. Export triggers a download named `sda-progress-*.json`. Importing that file and confirming restores state. Importing a `.json` containing `{"version":7}` shows an error and keeps the state. Reset with confirm returns to 0/26.
- [ ] **Step 2: Run** `pnpm build && pnpm exec playwright test tests/e2e/dashboard.spec.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Use `client:load` for both islands.
- [ ] **Step 4: Run** the same command. Expected: PASS.

---

### Task 9: Cmd/Ctrl+K search

**Files:**
- Create: `src/islands/search/SearchPalette.tsx`, `src/islands/search/shortcut.ts`
- Modify: `src/components/layout/Header.astro` (search button with ⌘K/Ctrl K hint; mount `<SearchPalette client:idle />`)
- Test: `src/islands/search/shortcut.test.ts`, `tests/e2e/search.spec.ts`

**Interfaces:**
- Produces: `export function isSearchShortcut(e: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey'>): boolean` (true for Meta+K or Ctrl+K, either case, with no Alt). The header button dispatches the `sda:open-search` event.
- Palette: a `<dialog>`. On first open it lazy-loads `` `${import.meta.env.BASE_URL}pagefind/pagefind.js` `` via `import(/* @vite-ignore */ …)`. It uses `debouncedSearch` (Pagefind JS API) and shows up to 8 results, each with title, type badge (`meta.type`), sub-result heading where present, and excerpt HTML with `<mark>`. ↑/↓ move, Enter opens, Esc closes, and focus returns to the trigger. If the index fails to load (dev without a build), it shows "Search index not built yet. Run `pnpm build`."

- [ ] **Step 1: Write failing tests.** `shortcut.test.ts`: `{key:'k',metaKey:true}` is true; `{key:'K',ctrlKey:true}` is true; `{key:'k'}` is false; `{key:'k',ctrlKey:true,altKey:true}` is false. `search.spec.ts`: on `/`, press `Control+K`, the dialog opens, type "DNS", and at least 1 result is visible; Enter navigates to a URL containing `/glossary` or `/lessons/`.
- [ ] **Step 2: Run** `pnpm vitest run src/islands/search`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `pnpm vitest run src/islands/search && pnpm build && pnpm exec playwright test tests/e2e/search.spec.ts`. Expected: PASS.

---

### Task 10: Request lifecycle widget (L1)

**Files:**
- Create: `src/widgets/request-lifecycle/model.ts`, `src/widgets/request-lifecycle/RequestLifecycle.tsx`
- Test: `src/widgets/request-lifecycle/model.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface LifecycleInput { dnsMs: number; rttMs: number; serverMs: number; tls: '1.3' | '1.2'; warm: boolean }
  export const DEFAULT_INPUT: LifecycleInput; // { dnsMs: 50, rttMs: 95, serverMs: 50, tls: '1.3', warm: false }
  export type SegmentId = 'dns' | 'tcp' | 'tls' | 'request' | 'server' | 'response';
  export interface Segment { id: SegmentId; startMs: number; endMs: number }
  export function lifecycle(input: LifecycleInput): { segments: Segment[]; totalMs: number };
  ```
  Cold means DNS, then a TCP handshake of 1 RTT, then a TLS handshake of 1 RTT (1.3) or 2 RTT (1.2), then the request (½ RTT), server time, and the response (½ RTT). Warm means a reused connection with DNS cached: request, server, response only. Negative inputs are clamped to 0.
- View: a stepper (Prev/Next and a clickable segment bar) showing the current segment's label, what happens, and what can break there. Copy for each segment lives in a `STEPS` constant in the view file. Sliders: DNS 0–300 ms, RTT 5–300 ms, server 0–2000 ms. Toggles: cold/warm and TLS 1.3/1.2. A horizontal SVG timeline is proportional to ms, with a total readout and an "illustrative numbers" label. The animated progress marker uses `motion` and becomes static under `prefers-reduced-motion`. It is fully keyboard operable. The SVG uses `viewBox` and `width: 100%` so it never overflows at 375 px.

- [ ] **Step 1: Write failing tests.** With `DEFAULT_INPUT`, `totalMs` is 385 and the segments deep-equal `[dns 0–50, tcp 50–145, tls 145–240, request 240–287.5, server 287.5–337.5, response 337.5–385]`. With `warm: true`, the total is 145 and the segments are `[request 0–47.5, server 47.5–97.5, response 97.5–145]`. With `tls: '1.2'` cold, the total is 480. With `dnsMs: -10`, the DNS segment has length 0.
- [ ] **Step 2: Run** `pnpm vitest run src/widgets`. Expected: FAIL.
- [ ] **Step 3: Implement the model and view.**
- [ ] **Step 4: Run** `pnpm vitest run src/widgets`. Expected: PASS.

---

### Task 11: Lesson 1 content (research, write, verify)

**Files:**
- Modify: `src/content/lessons/01-client-server-request-lifecycle.mdx`, `src/data/quizzes/client-server-request-lifecycle.ts`, `src/data/flashcards/client-server-request-lifecycle.ts`, `src/data/glossary.ts`

**Interfaces:**
- Consumes: all content components (Task 5), `<RequestLifecycle client:visible />` (Task 10), Mermaid.

- [ ] **Step 1: Research.** Fetch and read the primary sources for each claim. Candidates to confirm: RFC 9110 (HTTP semantics), RFC 9112 (HTTP/1.1), RFC 9113 (HTTP/2), RFC 9114 (HTTP/3), RFC 9000 (QUIC), RFC 8446 (TLS 1.3 1-RTT handshake), RFC 9293 (TCP three-way handshake), RFC 1034/1035 (DNS and TTL), RFC 9111 (HTTP caching and `Cache-Control`), the IETF draft or Stripe docs on idempotency keys (`Idempotency-Key` header), and the AWS Builders' Library article on timeouts, retries and backoff with jitter. Record each as a `sources` entry. Anything that can't be confirmed gets `<Verify>`.
- [ ] **Step 2: Write the MDX** to the depth in design § Lesson 1 reference.
  - Simile: the restaurant mapping as a GFM table.
  - Deep dive:
    - Covers the hop-by-hop walk (DNS, TCP, TLS 1.3, HTTP, CDN, load balancer, app, cache, database), with a Mermaid sequence diagram and `<RequestLifecycle client:visible />`.
    - Covers the untrusted client.
    - Has a `<Compare>` for stateless vs stateful servers and a `<Compare>` for cold vs warm connections.
    - H3 "Failure modes" covers DNS TTL, expired certificates, pool exhaustion, timeouts and retry storms.
    - H3 "When not to use it" is about when the client-server request/response model is the wrong fit; point to Lesson 9 for push and streaming.
    - The latency example is wrapped in `<Illustrative>`.
  - Production scenario: the payment retry after a lost response, solved with an idempotency key, badged `<Simplified/>`.
- [ ] **Step 3: Finalise the quiz.** Write the Q2 and Q3 model answers. Q2 covers the retry storm (immediate retries ×3 → ×4 load), the missing idempotency key, timeouts set without regard to the dependency, the fix order (stop the bleeding with backoff + jitter / retry budget and an idempotency key on debits, then capacity), and reconciliation of the double debits. Q3 covers a CDN for the static shell, regional edge caching, not caching price/stock (or a short TTL with `stale-while-revalidate` only where acceptable), and an edge API or read replica trade-off. Give each a rubric of 4–5 items. Add 6–10 flashcards (concept, number, trade-off). Add any glossary entries the build reports as missing.
- [ ] **Step 4: Run** `pnpm build`. Expected: success, with the `⚠ verify` count logged for the lesson. Fix every unknown acronym or structure error it reports.

---

### Task 12: Cheatsheet, placeholders, 404, smoke sweep

**Files:**
- Create: `src/pages/cheatsheet.astro`, `src/styles/print.css`, `src/pages/flashcards.astro`, `src/pages/plan.astro`, `src/pages/mock.astro`, `src/pages/404.astro`
- Modify: `tests/e2e/smoke.spec.ts`

**Interfaces:**
- Cheatsheet: for each written lesson in curriculum order, show the title (linked), bullets and say-aloud line (via `renderMarkdown`). Below that, a "Numbers" table aggregating `numbers` across lessons, with an "illustrative" or source column. Add a Print button (vanilla `window.print()`). `print.css` hides header, sidebar and buttons and avoids breaks inside a lesson block. The page root has `data-pagefind-body` and `data-pagefind-meta="type:Cheatsheet"`.
- Placeholders: a heading, one sentence on what arrives and when ("Flashcards and the 6-week plan arrive with Week 1; mock interviews with Week 2"), and a link back to the dashboard.

- [ ] **Step 1: Write failing e2e** in `smoke.spec.ts`:
  - For each route `['/', '/lessons/client-server-request-lifecycle', '/glossary', '/cheatsheet', '/flashcards', '/plan', '/mock', '/nope']` at viewport 375×812, the main heading is visible and `scrollWidth <= 375` (404 status allowed for `/nope`).
  - `/cheatsheet` contains Lesson 1's say-aloud line.
  - Storage blocked: `context.addInitScript` redefines `window.localStorage` to throw on access. `/` loads, the banner text "can't be saved" is visible, and the quiz still submits on Lesson 1.
  - Corrupt storage: `addInitScript` sets `sda:v1` to `'{oops'`, so the notice is visible on `/` and the dashboard shows 0/26.
- [ ] **Step 2: Run** `pnpm build && pnpm exec playwright test tests/e2e/smoke.spec.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the pages. Fix any overflow the 375 px sweep finds at its source (Compare box, Mermaid wrapper, `pre` overflow, widget SVG).
- [ ] **Step 4: Run** the same command. Expected: PASS.

---

## Phase gate (end of Phase 1)

- [ ] `pnpm verify`: lint, typecheck, unit, build and e2e all green.
- [ ] Report the `⚠ verify` count from the build log and the list of sources used for Lesson 1.
- [ ] Manual pass in light and dark at 375 px and desktop: Lesson 1 reads well, tooltips work on touch, the quiz flow feels right, and search finds DNS.
- [ ] STOP for the user's review. Ask whether to commit.
