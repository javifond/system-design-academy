# System Design Academy

A static study site of three-week, nine-lesson courses, with quizzes, flashcards, mock interviews
and cheatsheets: system design foundations (for HLD and LLD interviews), harness engineering,
application security, testing and deployment, debugging and observability, performance and cloud
FinOps, and security testing.
Each course lives at `/courses/<course>/`; the glossary and flashcards are shared. Built with Astro, React islands and
Pagefind. Progress stays in the browser (`localStorage`); after the first visit the whole site
works offline.

## Develop

Needs Node 22.23.4 or later and pnpm.

```sh
pnpm install
git config core.hooksPath .githooks   # once per clone: turns on the hooks below
pnpm dev        # http://localhost:4321 (no service worker in dev)
pnpm verify     # lint (ESLint + Prettier) → typecheck → unit tests → build → size → e2e
```

`pnpm build` writes the site to `dist/`, then the Pagefind index, then `dist/sw.js` (the offline
worker, which precaches every built file). `pnpm size` checks the JavaScript each page loads
against budgets; `pnpm preview` serves `dist/`.

The hooks in `.githooks/` stand in for CI. A commit runs lint and the type-check; a push runs
`pnpm verify` and checks that every invariant in `.agents/invariants/` still has a test. Agents
start from [`AGENTS.md`](AGENTS.md).

### The offline worker on localhost

The worker registers on a real host only. On `localhost` and `127.0.0.1` a production build
(`pnpm preview`) removes it instead, and so does `pnpm dev`, so a saved build never answers for
another server on the same port. To try offline locally, run this in the browser console on the
preview, then reload (the offline e2e does the same):

```js
localStorage.setItem('sda:offline-localhost', 'on');
```

`localStorage.removeItem('sda:offline-localhost')` turns it off again; the next page removes the
worker. A worker registered before these checks, or by another project on the same port, can
still serve old pages to `pnpm dev`. Clear it in Chrome DevTools: **Application → Service workers →
Unregister**, then **Application → Storage → Clear site data**, and reload.

## Search engines

`site` in `astro.config.ts` is the only place that holds the site's address. Canonical links, link
previews, `/sitemap.xml`, `/robots.txt` and `/llms.txt` are all built from it.

- **Titles and descriptions** for search results are in `src/data/seo.ts`. A lesson's description
  is its `summary`. A title may promise only what the page teaches.
- **A new kind of page** goes into `indexablePages()` in `src/lib/site-pages.ts`; the browser tests
  compare that list with the built site.
- **Link preview pictures** are in `public/og/`. After adding a course or renaming one, run
  `node scripts/make-og.ts`.

In [Search Console](https://search.google.com/search-console), use a **Domain** property for
`systemdesignacademy.es`. The DNS record that proves ownership must stay in place. Submit
`https://www.systemdesignacademy.es/sitemap.xml` once, under **Sitemaps**; Google reads it again on
its own. Bing Webmaster Tools can import the property from there.

## Deploy

The site is plain static files, hosted on Vercel at the domain root. `vercel.json` sets the build
and the cache headers: `/sw.js` and `/manifest.webmanifest` are revalidated on every request,
hashed files under `/_astro/` are cached for a year, and HTML keeps Vercel's default
(revalidated).

To connect the repository:

1. In Vercel, choose **Add New → Project** and import the Git repository.
2. Framework preset: **Astro**. Build command: `pnpm build`. Output directory: `dist`. Install
   command: the default (Vercel uses pnpm because of `pnpm-lock.yaml`). Node.js version: 22.x or
   later, under **Settings → Build and Deployment**.
3. No environment variables are needed. Leave **Trailing Slash** unset: `/glossary` and `/glossary/`
   must both serve the page, the shapes the offline worker expects.

Before every deploy, run `pnpm verify` and make sure it passes. Each push to the production branch
then deploys; open pages show “A new version of the course is ready” and update when the learner
chooses **Reload to update**.

Only a root deploy is configured. Setting `base` alone in `astro.config.ts` does not serve the
site from a sub-path on Vercel: links, the worker's scope and its precache list follow `base`, but
the build still writes the files at the top of `dist/`, which Vercel serves at the root, and the
header sources in `vercel.json` match root paths only. A sub-path such as `/sda` would also need
(untested) the files served under it, for example `outDir: './dist/sda'` in `astro.config.ts`
with the output directory still `dist`, and every header source moved under it (`/sda/sw.js`,
`/sda/manifest.webmanifest`, `/sda/_astro/(.*)`), with `src/lib/vercel-config.test.ts` to match.
