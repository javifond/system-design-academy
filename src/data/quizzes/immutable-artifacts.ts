import type { Quiz } from '../schemas';

export default {
  lesson: 'immutable-artifacts',
  q1: {
    prompt:
      'A travel company builds its web shop three times from each commit: for test, for staging and for production. It does so because the bundler writes the address of the API and a payment key identifier into the JavaScript. Twice this year, production behaved differently from staging although the commit was the same. Which change helps most?',
    options: [
      {
        id: 'A',
        text: 'Build one bundle, let each environment serve a small settings file that the page reads when it starts, and promote that bundle by its digest.',
        correct: true,
        why: 'Production gets exactly the bytes that staging ran, and an address can change without a build. The price is one more request before the first screen, and a new way to fail: the settings file can be missing or wrong. So the page must check it at the start, and it must never hold a secret.',
      },
      {
        id: 'B',
        text: 'Make the build reproducible to the byte, build in each environment, and compare the digests of the three results before every release.',
        correct: false,
        why: 'Identical bytes would be strong proof that nothing drifted. Here they are impossible, because each build contains another address on purpose. And if the values were taken out first, one build would be enough and there would be nothing left to compare.',
      },
      {
        id: 'C',
        text: 'Run the three builds side by side in one pipeline, minutes apart, and run the full test suite against each of them before staging opens.',
        correct: false,
        why: 'Building at the same moment leaves little time for a tag to move, and each bundle is really tested. But it costs three times the machines and time, the production bundle is tested away from its own API, and a changed address needs a new build and new tests.',
      },
      {
        id: 'D',
        text: 'Keep the three builds, but pin the base image by digest, use an exact version of every build tool, and install only from the lockfile.',
        correct: false,
        why: 'Pinning is worth doing in any case, and it removes most ways in which the builds can drift apart. But there are still three products, and the one that customers get is the one that nobody tested. It protects against the inputs that you remembered.',
      },
    ],
  },
  q2: {
    prompt: `A theatre chain sells tickets through a service with six copies on Kubernetes. Release 2.7.0 went out at 09:10 and charges the adult price for children. This is the rest of the morning:

\`\`\`text
09:10  tickets:2.7.0 rolled out, 6 of 6 ready
09:40  autoscaler adds node-4
10:05  hotfix merged: "fix child price"
10:12  build ok, all tests green
10:13  pushed registry.example/tickets:2.7.0
10:14  kubectl rollout restart deployment/tickets
10:16  rollout complete, 6 of 6 ready
10:30  support: some children still pay adult price
\`\`\`

Part of the Deployment:

\`\`\`yaml
containers:
  - name: tickets
    image: registry.example/tickets:2.7.0
\`\`\`

At 10:32 an engineer lists the running copies:

\`\`\`text
NODE    STARTED  IMAGE ID
node-1  10:14    …/tickets@sha256:9c41…
node-1  10:14    …/tickets@sha256:9c41…
node-2  10:15    …/tickets@sha256:9c41…
node-2  10:15    …/tickets@sha256:9c41…
node-4  10:15    …/tickets@sha256:e07b…
node-4  10:16    …/tickets@sha256:e07b…
\`\`\`

Explain what happened and why only some customers are affected. What do you do first? What do you change so that it cannot happen again?`,
    modelAnswer: `**The cause.** Two different images were pushed under one name. The hotfix did not get a new version, so \`tickets:2.7.0\` was moved from \`9c41\` (the faulty build) to \`e07b\` (the fix).

The Deployment names a tag that is not \`latest\`, and sets no pull policy. Kubernetes then uses \`IfNotPresent\`: a machine that already has an image with this name does not ask the registry again. node-1 and node-2 ran the first release, so they started the old image once more. node-4 joined at 09:40 and had never seen the image. It downloaded the tag after 10:13 and got the fix.

**Why only some customers.** Four of the six copies are old. If traffic is spread evenly, about two of every three requests still get the wrong price. The same customer can see both prices. “Rollout complete” was true, and said only that six copies were ready.

**First action.** Deploy the fix by its digest:

\`\`\`sh
kubectl set image deployment/tickets \\
  tickets=registry.example/tickets@sha256:e07b…
\`\`\`

That name can mean only one image. node-1 and node-2 do not have it, so they must download it. node-4 already does. Check that it is the digest from the 10:12 build, and afterwards that all six copies report it. If I doubted the fix, I would go back to the release before 2.7.0 instead. \`kubectl rollout undo\` is of no use now: the revision before the restart names the same tag.

Another restart would change nothing on node-1 and node-2. Deleting the image from the machines by hand might work, but it leaves no record, and the next machine is a new gamble.

**Then repair the damage.** Find the child tickets sold since 09:10 at the adult price, not since 10:05, and refund the difference.

**The lasting change.**

1. The pipeline deploys the digest that it has just built and tested, not a tag.
2. Tags in the registry are immutable. The push at 10:13 would have failed, with a clear message.
3. Every build gets its own tag, for example from the commit, so that a forgotten version number does no harm.
4. After a rollout, the pipeline compares the image ID of every copy with the digest that it wanted. The release is finished only when they agree.

\`imagePullPolicy: Always\` alone is weaker. It would have hidden this case, but the tag could still move between the start of two copies, and going back to “2.7.0” would still not say which one.`,
    rubric: [
      {
        id: 'same-tag',
        criterion: 'Sees that two different images were pushed under the tag 2.7.0.',
        points: 2,
      },
      {
        id: 'cached',
        criterion:
          'Explains that node-1 and node-2 already had an image with that name and did not ask the registry again, while node-4 downloaded the new one.',
        points: 2,
      },
      {
        id: 'share',
        criterion:
          'Connects four old copies of six with the fact that only some requests are wrong.',
        points: 1,
      },
      {
        id: 'first-action',
        criterion:
          'First deploys the fix by digest or under a new tag, or goes back to an earlier release, and does not just restart again.',
        points: 2,
      },
      {
        id: 'verify',
        criterion:
          'Checks that every running copy reports the expected digest, now and after each rollout.',
        points: 1,
      },
      {
        id: 'lasting',
        criterion:
          'Deploys digests from now on, or makes tags immutable and unique for each build.',
        points: 1,
      },
      {
        id: 'repair',
        criterion: 'Finds and refunds the wrong charges, counted from 09:10.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A company makes scheduling software for operating theatres. It runs inside 60 hospitals, on their own servers. Today each hospital gets its own build, because its logo, language, addresses and licensed modules are compiled in. One build takes 25 minutes and a full test run 40 minutes. There are four releases a year, and before each one only the builds of three hospitals are tested. Hospitals may stay up to two years behind. Eight of them have no connection to the internet. The contract says that a serious security fix in the base image must be offered to every hospital within 14 days, and an auditor may ask at any time what a hospital is running. You have three engineers. How do you build, promote and record releases from now on?',
    modelAnswer: `**What the numbers say.** 60 builds of 25 minutes are 25 hours of machine time for one release. To test them all would need 60 × 40 minutes, another 40 hours, so only three are tested. That means that 57 of 60 hospitals, 95%, get an artifact that nobody has tested, in an operating theatre. The build differs per hospital only because of settings.

**One image for all.** 25 minutes to build and 40 to test: after about 65 minutes there is one tested digest, for everybody.

- Logo, language and addresses move to a settings file that each hospital mounts beside the image. The program checks it when it starts, and refuses to run with a clear message if something is missing.
- Licensed modules are all inside the image and are switched on by a signed licence file. This is a real change: a customer now holds code that they have not paid for. I accept that, because the alternative is 60 products.
- The front end reads its settings at the start, so nothing is frozen into the JavaScript.

**What must still be tested per hospital.** The image is the same, but the settings are not. The pipeline starts the tested image with each of the 60 settings files and runs a short check: it starts, the modules are right, the language is there. At two minutes each, that is two hours, or 12 minutes with ten side by side.

**Promotion.** The digest moves through groups: our own test system, then three hospitals that agreed to go first, then about 15, then the rest. For each hospital, a file in Git names the digest and the version of its settings. A change to that file is the promotion, with a name and a date.

**The eight without a connection.** They get the same image as a file on a disk, in the standard image layout, and import it into their own registry. The installer compares the digest with the one on a signed release note. The hospital sends back a small report with digest, settings version and date. We cannot see these eight, so their entry says “reported on”, not “running”.

**The auditor.** For each hospital: digest, commit, test report, settings version, who approved it and when. The 52 connected ones report their digest every day, and a difference from Git raises an alert.

**Keeping old versions.** Two years with four releases are eight releases, and security rebuilds come on top. We keep every image that any hospital runs, and the one before it, however old. No rule of “the newest 20”. The clean-up reads the list of hospitals first.

**A security fix in 14 days.** The base image is pinned by digest, and a bot proposes the update. The difficulty is age: a hospital that is two years behind cannot take the newest release in two weeks. So I would rebuild every supported release with the new base, and not ask anybody to jump versions. Today that is eight releases: 8 × 65 minutes, less than nine hours. Each gets a new digest and the full tests. For new contracts I would shorten the promise from two years to one, which halves this work. Days 1 and 2 for this, days 3 to 5 for the first group, then all the others, with the disks sent on day 5.

**Going back.** The installer keeps the previous image and settings, and one command returns to them. If a release changes the database, the old version must still be able to read it for one release. Otherwise the way back is closed, and the release note has to say so.

**The order of work.** First the settings out of the build, for ten hospitals, then for all: about one quarter. The register of digests in the same quarter, because it is small. The bot after that. I would not work on byte-identical builds this year.

**The trade-off.** One image means that one fault can reach 60 hospitals, where a bad build used to reach one. That is why the groups and the way back are part of the plan and not an extra.`,
    rubric: [
      {
        id: 'untested',
        criterion:
          'Uses the numbers to show the problem: 57 of 60 builds are never tested, or testing all would take about 40 hours.',
        points: 1,
      },
      {
        id: 'one-image',
        criterion:
          'Builds one image for all hospitals and promotes the same digest, with a stated price for this choice.',
        points: 2,
      },
      {
        id: 'settings',
        criterion:
          'Moves logo, language, addresses and modules out of the build, front end included, and checks each hospital’s settings.',
        points: 2,
      },
      {
        id: 'record',
        criterion:
          'Keeps a record for each hospital of digest, source, approval and date that can answer the auditor.',
        points: 1,
      },
      {
        id: 'offline',
        criterion:
          'Handles the eight hospitals without a connection, with a check of the digest after the import.',
        points: 1,
      },
      {
        id: 'patch',
        criterion:
          'Shows how a base image fix reaches everybody in 14 days, including hospitals on old versions.',
        points: 2,
      },
      {
        id: 'back',
        criterion:
          'Keeps old images for as long as somebody may need them, and says how a hospital goes back.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
