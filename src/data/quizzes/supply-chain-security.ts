import type { Quiz } from '../schemas';

export default {
  lesson: 'supply-chain-security',
  q1: {
    prompt:
      'A team of eight runs a public web app with 900 npm packages in its tree. A bot opens about 30 update requests a week, and the tests are good. Last year two things went wrong: attackers used a flaw whose fix had waited for two months, and a malicious version was merged 40 minutes after its release. Which update policy helps most?',
    options: [
      {
        id: 'A',
        text: 'Merge each update automatically as soon as the tests pass, so that no known flaw stays open for more than a day.',
        correct: false,
        why: 'It would have prevented the first event, and it costs the team almost no time. But it makes the second one more likely: the team becomes one of the first to run every release, and a malicious version is built to pass tests.',
      },
      {
        id: 'B',
        text: 'Let routine updates wait for several days, then merge them in groups. Let a fix for a flaw that attackers can reach skip the wait.',
        correct: true,
        why: 'It gives each problem its own speed. The wait lets others find the loud attacks first, and the fast lane keeps a reachable flaw from waiting two months. The cost is a triage step and a named exception for each urgent fix. A patient attack can still outlast the wait, so scripts and pipeline access need limits too.',
      },
      {
        id: 'C',
        text: 'Merge only the updates that fix a known flaw, as soon as they appear, and leave every other package at its present version.',
        correct: false,
        why: 'Fewer changes do mean fewer chances to take a bad version. But it skips the wait for every fix, even for flaws that nobody can reach. The other packages drift, until an urgent fix needs a jump over three major versions and takes weeks again.',
      },
      {
        id: 'D',
        text: 'Accept updates only from packages with signed provenance, and check the source commit of each one before you merge it.',
        correct: false,
        why: 'Provenance is a good signal, and it stops a stolen token from being used elsewhere. It proves where a package was built, not that it is safe. Reading 30 changes a week in strangers’ code will not last, and many good packages have no provenance.',
      },
    ],
  },
  q2: {
    prompt: `A company keeps its component library in a public repository on GitHub and takes pull requests from anybody. This workflow puts a preview of each request online. The repository’s policy allows the event. \`HOST_TOKEN\` can publish to every site that the company hosts.

\`\`\`yaml
name: preview
on: pull_request_target
permissions:
  contents: read
  pull-requests: write
jobs:
  preview:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: gh pr checkout "$PR"
        env:
          GH_TOKEN: \${{ github.token }}
          PR: \${{ github.event.number }}
      - run: npm ci
      - run: npm run build
      - run: ./scripts/deploy.sh dist
        env:
          HOST_TOKEN: \${{ secrets.HOST_TOKEN }}
\`\`\`

The team feels safe for three reasons: \`npm ci\` uses a lockfile, npm 12 does not run the install scripts of dependencies, and only the last step receives the token.

What can a stranger do with one pull request? Show it, answer the team’s three reasons, fix the workflow, and say what your fix does not cover.`,
    modelAnswer: `**The flaw.** \`pull_request_target\` runs with the trust of the company’s own repository, including its secrets. The second step then replaces the files with the stranger’s version. From there on, every command runs the stranger’s code.

**The exploit.** The stranger opens a pull request that changes one file:

\`\`\`sh
# scripts/deploy.sh, in the fork
echo "my code runs here, and can read HOST_TOKEN"
\`\`\`

Nobody has to approve or merge it. The workflow runs when the request is opened. The stranger can now publish to every site of the company.

**The team’s three reasons.**

- **The lockfile** also comes from the fork. It fixes the versions that the stranger chose.
- **Blocked install scripts** concern dependencies, and the list of approved ones is in the fork’s own \`package.json\`. The project’s own install scripts still run, and \`npm run build\` runs whatever that file says.
- **Only the last step has the token,** but that step runs a script from the fork. Even if the script were safe, all steps share one machine, so an earlier step can change what a later one runs.

\`actions/checkout\` version 7 refuses to fetch a fork’s code for this event. The workflow goes round that with \`gh pr checkout\`.

**The fix: two workflows.** The first runs the stranger’s code, and holds nothing:

\`\`\`yaml
name: preview-build
on: pull_request
permissions:
  contents: read
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-artifact@v7
        with: { name: site, path: dist }
\`\`\`

The second holds the token, and runs only our own code, from the main branch:

\`\`\`yaml
name: preview-deploy
on:
  workflow_run:
    workflows: [preview-build]
    types: [completed]
permissions:
  contents: read
  actions: read
jobs:
  deploy:
    if: >-
      github.event.workflow_run.event
      == 'pull_request' &&
      github.event.workflow_run.conclusion
      == 'success'
    runs-on: ubuntu-latest
    environment: preview
    steps:
      - uses: actions/checkout@v7
      - uses: actions/download-artifact@v8
        with:
          name: site
          path: \${{ runner.temp }}/site
          run-id: \${{ github.event.workflow_run.id }}
          github-token: \${{ github.token }}
      - run: ./scripts/deploy.sh "$RUNNER_TEMP/site"
        env:
          HOST_TOKEN: \${{ secrets.HOST_TOKEN }}
\`\`\`

The second workflow treats the files as data. It must never run them, or install from them.

**Also change.**

- Replace \`HOST_TOKEN\` with one that can publish previews only, and rotate the old one. It may already have been read.
- Pin the actions to commits.
- Require approval before a first-time contributor’s workflow runs.

**What this does not cover.** The preview itself is still a stranger’s page, with a stranger’s scripts. Put it on a separate domain with no cookies and no company sign-in, so that it cannot act for a visitor. And a maintainer can still merge bad code, so review stays.`,
    rubric: [
      {
        id: 'trigger',
        criterion:
          'Says that `pull_request_target` runs with the repository’s own trust and secrets, while the files come from the fork.',
        points: 2,
      },
      {
        id: 'exploit',
        criterion:
          'Shows a concrete change in the fork, such as to `scripts/deploy.sh` or the build script, that gets the token without any merge.',
        points: 2,
      },
      {
        id: 'reasons',
        criterion:
          'Answers the three reasons: the lockfile and the build script belong to the fork, and steps in one job share a machine.',
        points: 2,
      },
      {
        id: 'split',
        criterion:
          'Builds the fork’s code with `pull_request` and no secrets, and deploys from a separate workflow that runs only trusted code.',
        points: 2,
      },
      {
        id: 'token',
        criterion: 'Limits the token to previews, and rotates the old one.',
        points: 1,
      },
      {
        id: 'limits',
        criterion:
          'Says what is left: the preview is untrusted content and needs its own domain, or the built files must be treated as data.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A public transport company has 12 teams and 60 repositories: a ticket website, a mobile API, screens in stations and internal planning tools. A scan shows 2,400 known flaws. Of these, 90 score 9 or more in CVSS, and 25 of the 90 are in systems on the internet. Another 7 flaws are in KEV: 4 on the internet and 3 inside. The teams can fix about 40 a week. Last month a popular package was malicious for a few hours, and it took two days to learn that three repositories had installed it. All repositories deploy through one shared build server that stores a permanent administrator key for the cloud. Design the programme for the next 90 days: how you rank and set deadlines, how you limit a malicious package, how you answer “do we use it?” in ten minutes, what comes first, and what you accept.',
    modelAnswer: `**The position.** At 40 a week, 2,400 flaws take 60 weeks, and new ones arrive every day. Fixing them all is not a plan. And the scan is not the biggest risk: one bad package on that build server gets the whole cloud. So I work on two tracks.

**First week.**

1. Replace the permanent key. Each deployment job gets a token through OIDC, for one repository and one role, valid for that job. Then delete the old key. If it will take longer, cut its rights to deployment today.
2. Fix the 7 KEV flaws. The 4 on the internet have three days, and we look for signs that somebody already used them.
3. Start on the 25 severe ones on the internet. 7 + 25 is 32, which fits into one week’s 40.

**The rule for ranking.** Four questions, in this order: is it in what we run, can an attacker reach it, is it in KEV, and how likely and how bad is it?

| Group | Deadline |
|---|---|
| In KEV and on the internet | 3 days, and look for signs of use |
| In KEV, inside | 14 days |
| On the internet, severe or likely to be used | 14 days |
| On the internet, the rest | 60 days |
| Inside and unlikely, or cannot be reached | With the next routine update |

The other 65 severe ones are inside. They follow the rule, not the score. “Cannot be reached” needs a reason, a name and a date six months ahead. Station screens count as exposed, because strangers can touch them.

**Limiting a malicious package.** One shared setup for all 60 repositories, in this order:

- Install from a frozen lockfile. Block install scripts, with a short list of approved ones.
- Wait three days for new versions. An urgent fix skips the wait by name, with a second person’s approval.
- Give each job a clean machine. The job that builds has no secrets, and the job that deploys installs nothing.
- Release jobs restore no cache. Build actions are pinned to a commit.
- Private packages move to our own scope, so that nobody can register their names in public.

**“Do we use it?” in ten minutes.** Every build writes an SBOM and stores it with the version that was deployed, in one place that everybody can search. That covers what is running. For “did we install it at 14:00?” I also keep the lockfiles and install logs of the build jobs, because a build-time package may not appear in the product. We practise with an invented alert in week 6.

**The order.** Week 1: the key, KEV, the 25. Weeks 2 to 4: the shared setup, starting with the ticket website, which handles payments. Weeks 5 to 8: the SBOM store and the drill. Weeks 9 to 13: the other repositories, routine updates in groups, and removal of unused packages, which lowers the count without fixing anything.

**What I measure.** The age of the oldest flaw in each group, the share of repositories on the shared setup, and the minutes to answer the drill. Not the total: it rewards easy fixes.

**What I accept.** Most of the 2,400 stay open for months. The head of technology signs that, with the reasons. A patient attack can outlast three days, so each running service also gets only the access it needs.

**Trade-off.** One shared setup means that a mistake in it reaches 60 repositories, and teams lose some freedom. I accept that for the speed. Its own changes need two reviewers, and it goes to two repositories before the rest.`,
    rubric: [
      {
        id: 'two-tracks',
        criterion: 'Separates known flaws from malicious packages, and gives each its own defence.',
        points: 1,
      },
      {
        id: 'key',
        criterion:
          'Treats the permanent key on the shared build server as an urgent risk, and replaces it with short-lived access per job.',
        points: 2,
      },
      {
        id: 'ranking',
        criterion:
          'Ranks by exposure, KEV, likelihood and harm, not by CVSS alone, and sets a deadline for each group.',
        points: 2,
      },
      {
        id: 'capacity',
        criterion:
          'Uses the numbers: 60 weeks for everything, against 32 urgent ones that fit into the first week.',
        points: 1,
      },
      {
        id: 'limit',
        criterion:
          'Limits a malicious package with a frozen lockfile, blocked scripts, a waiting period and a build job without secrets.',
        points: 2,
      },
      {
        id: 'inventory',
        criterion:
          'Answers “do we use it?” from an SBOM or lockfile per build, stored in one searchable place, and practises it.',
        points: 1,
      },
      {
        id: 'accept',
        criterion: 'Says openly what stays unfixed, with an owner, and names the main trade-off.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
