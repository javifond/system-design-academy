import type { Flashcard } from '../schemas';

const lesson = 'immutable-artifacts';

export default [
  {
    id: 'd4-build-once',
    lesson,
    front: 'Why not build again for production, from the same commit?',
    back: 'A test tells you about the thing that was tested, not about its commit. A second build has other inputs: base image, tools, system packages, time. So build once and promote.',
    kind: 'concept',
  },
  {
    id: 'd4-tag-digest',
    lesson,
    front: 'Tag vs digest?',
    back: 'A tag is a pointer that somebody can move. A digest is computed from the content, so it always means the same bytes. Tags for people, digests for machines.',
    kind: 'concept',
  },
  {
    id: 'd4-lts-moved',
    lesson,
    front: 'How far can a tag such as `node:lts-slim` move in one week?',
    back: 'In October 2026, from Node 24.22.1 on Debian bookworm to Node 26.13.0 on Debian trixie. A new major version of both, with no change in your repository.',
    kind: 'number',
  },
  {
    id: 'd4-lockfile',
    lesson,
    front: 'What does a lockfile not fix?',
    back: 'The base image, system packages, globally installed build tools, the Dockerfile syntax and time stamps. It covers your packages only.',
    kind: 'concept',
  },
  {
    id: 'd4-repeatable',
    lesson,
    front: 'Repeatable vs reproducible build?',
    back: 'Repeatable: pinned inputs give an equivalent result. Reproducible: identical bytes, so anybody can check them. The second also needs fixed time stamps, through `SOURCE_DATE_EPOCH`.',
    kind: 'trade-off',
  },
  {
    id: 'd4-front-end',
    lesson,
    front: 'Why can a front end break “build once”, and what is the way round it?',
    back: 'The bundler writes `VITE_` or `NEXT_PUBLIC_` values into the JavaScript at build time. Call `/api` on the same domain, fetch a settings file at the start, or let the server write the values.',
    kind: 'concept',
  },
  {
    id: 'd4-build-secret',
    lesson,
    front: 'How do you give a build a token without leaving it in the image?',
    back: 'Mount it for one command with `RUN --mount=type=secret`. Build arguments and environment variables persist in the image, and deleting a copied file later only hides it.',
    kind: 'concept',
  },
  {
    id: 'd4-going-back',
    lesson,
    front: 'What must be true so that you can go back to the last release at once?',
    back: 'Its image still exists, it is named by digest and not by a moved tag, and the database still fits it. Clean-up rules should spare every image that was promoted.',
    kind: 'concept',
  },
  {
    id: 'd4-pin-price',
    lesson,
    front: 'What does pinning by digest cost, and how do you pay it?',
    back: 'Security fixes no longer arrive by themselves. A bot proposes new digests, your tests judge them, and somebody merges them every week.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
