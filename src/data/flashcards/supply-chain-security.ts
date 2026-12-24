import type { Flashcard } from '../schemas';

const lesson = 'supply-chain-security';

export default [
  {
    id: 's7-two-problems',
    lesson,
    front: 'Vulnerable dependency vs malicious dependency: what is the right speed for each?',
    back: 'Vulnerable: an honest mistake with a public alert, so update quickly, in order of risk. Malicious: an attack with no alert yet, so do not take new versions too quickly.',
    kind: 'trade-off',
  },
  {
    id: 's7-routes',
    lesson,
    front: 'Name five ways in which a package turns bad.',
    back: 'A look-alike name, your private name registered in public (dependency confusion), a taken-over account, a new maintainer with a plan, and a compromised build.',
    kind: 'concept',
  },
  {
    id: 's7-lock-hash',
    lesson,
    front: 'What does the integrity hash in a lockfile prove?',
    back: 'That these are the same bytes as when the lockfile was written. It does not prove that they were good: a lockfile written during an attack installs the attack everywhere.',
    kind: 'concept',
  },
  {
    id: 's7-install-scripts',
    lesson,
    front: 'What do npm 12 and pnpm 11 do with a dependency’s install script by default?',
    back: 'Neither runs it. npm skips it and lists it at the end; pnpm fails the install until you decide. The package’s ordinary code still runs when you build, test or start the app.',
    kind: 'concept',
  },
  {
    id: 's7-wait',
    lesson,
    front: 'How long do npm 12 and pnpm 11 wait before they accept a new version, by default?',
    back: 'pnpm: one day. npm: no wait until you set one. Mind the units: `min-release-age` in npm is in days, `minimumReleaseAge` in pnpm is in minutes.',
    kind: 'number',
  },
  {
    id: 's7-three-signals',
    lesson,
    front: 'CVSS, EPSS and KEV: which question does each answer?',
    back: 'CVSS: how severe could it be? EPSS: how likely is use in the next 30 days? KEV: has it been used already? None knows whether an attacker can reach the flaw in your system.',
    kind: 'concept',
  },
  {
    id: 's7-sbom',
    lesson,
    front: 'What does an SBOM answer, and what does it not?',
    back: 'It answers where you use a package, and in which version. It does not say whether a flaw can be reached, or whether a component is honest.',
    kind: 'concept',
  },
  {
    id: 's7-provenance',
    lesson,
    front: 'What does provenance prove, and what did TanStack’s attack show about it?',
    back: 'It proves which build system made a package, and from which source. In May 2026 the bad versions came from the real release workflow, so it showed the right origin for a malicious package.',
    kind: 'concept',
  },
  {
    id: 's7-split-jobs',
    lesson,
    front: 'Why split build and deploy into two jobs, and what does that not solve?',
    back: 'The job that holds access installs nothing, so a bad package cannot take the key. It can still change the output of the build job, which the deploy job then ships.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
