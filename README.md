# System Design Academy

A static study site: a six-week, 26-lesson system design course for HLD and LLD interviews, with
quizzes, flashcards, mock interviews and a cheatsheet. Built with Astro, React islands and
Pagefind. Progress stays in the browser (`localStorage`); after the first visit the whole course
works offline.

## Develop

Needs Node 22.23.4 or later and pnpm.

```sh
pnpm install
pnpm dev        # http://localhost:4321 (no service worker in dev)
pnpm verify     # lint (ESLint + Prettier) → typecheck → unit tests → build → size → e2e
```

`pnpm build` writes the site to `dist/`, then the Pagefind index, then `dist/sw.js` (the offline
worker, which precaches every built file). `pnpm size` checks the JavaScript each page loads
against budgets; `pnpm preview` serves `dist/`.

## Deploy

The site is plain static files, hosted on Vercel. `vercel.json` sets the build and the cache
headers: `sw.js` and `manifest.webmanifest` are revalidated on every request, hashed files under
`/_astro/` are cached for a year, and HTML keeps Vercel's default (revalidated).

To connect the repository:

1. In Vercel, choose **Add New → Project** and import the Git repository.
2. Framework preset: **Astro**. Build command: `pnpm build`. Output directory: `dist`. Install
   command: the default (Vercel uses pnpm because of `pnpm-lock.yaml`). Node.js version: 22.x or
   later, under **Settings → Build and Deployment**.
3. No environment variables are needed. Leave **Trailing Slash** unset: `/lessons/dns` and
   `/lessons/dns/` must both serve the page, the shapes the offline worker expects.

Before every deploy, run `pnpm verify` and make sure it passes. Each push to the production branch
then deploys; open pages show “A new version of the course is ready” and update when the learner
chooses **Reload to update**.

To serve from a sub-path instead of a domain root, set `base` in `astro.config.ts`: links, the
worker and its precache list all follow it.
