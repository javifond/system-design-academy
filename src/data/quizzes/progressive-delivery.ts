import type { Quiz } from '../schemas';

export default {
  lesson: 'progressive-delivery',
  q1: {
    prompt:
      'A search service runs on 60 servers, each with a large cache in memory. Every release starts three new servers with the new version, gives them 5% of the traffic for an hour, and compares their 99th percentile latency with that of the other 57. In the last month, 9 of 14 releases were stopped because the canary was slower. Afterwards, engineers found nothing wrong with 8 of those 9. Which change helps most?',
    options: [
      {
        id: 'A',
        text: 'Ignore the canary’s first 30 minutes, so that its caches can fill before the comparison with the 57 servers begins.',
        correct: false,
        why: 'A warm-up is cheap, and it removes part of the noise. But nobody knows whether 30 minutes is enough, and the 57 servers have been running for days. You also stop looking in exactly the minutes in which a bad release does its first harm.',
      },
      {
        id: 'B',
        text: 'Start three more new servers with the old version at the same time, give them 5% as well, and compare the two groups.',
        correct: true,
        why: 'Both groups now have equally cold caches, the same hour and the same share of traffic, so the version is the only planned difference. It costs three servers for an hour. It does not show faults that slow down both groups, such as an overloaded database, so keep a fixed limit too.',
      },
      {
        id: 'C',
        text: 'Compare the canary with the latency of the whole service in the same hour one week earlier, when no release was running.',
        correct: false,
        why: 'The same weekday and hour is a better choice than yesterday, and it needs no servers. But last week’s traffic was different traffic, and last week’s servers had warm caches as well. It adds a source of noise and keeps the old one.',
      },
      {
        id: 'D',
        text: 'Allow the canary to be up to 50% slower than the other servers, and stop the release only above that limit.',
        correct: false,
        why: 'It would end most of the false alarms today, and a wide limit is right for finding disasters. But it accepts a real loss of 40% in every release, and the comparison is still between new servers and old ones.',
      },
    ],
  },
  q2: {
    prompt: `A parcel company has a service that makes shipping labels. At night it gets 30 requests a minute, and in working hours 3,000. A new version, with a redesigned customs form, was rolled out last night. These are the steps and the check:

\`\`\`yaml
steps:
  - setWeight: 1
  - pause: { duration: 10m }
  - analysis: { templates: [{ templateName: errors }] }
  - setWeight: 5
  - pause: { duration: 10m }
  - analysis: { templates: [{ templateName: errors }] }
  - setWeight: 25
  - pause: { duration: 10m }
  - analysis: { templates: [{ templateName: errors }] }
\`\`\`

\`\`\`yaml
successCondition: >-
  len(result) == 0 || result[0] <= 0.02
query: |
  sum(rate(label_errors_total{
    track="canary"}[10m]))
  /
  sum(rate(label_requests_total{
    track="canary"}[10m]))
\`\`\`

\`\`\`text
02:00  canary at 1%
02:10  value: []   Successful
02:10  canary at 5%
02:20  value: []   Successful
02:20  canary at 25%
02:30  value: []   Successful
02:30  new version at 100%
08:05  errors rise from 0.1% to 4.1% of requests
08:41  on-call engineer opens the incident
\`\`\`

The counter \`label_errors_total\` first appears in Prometheus when a version reports its first error. All failed requests since 08:05 are for parcels that go abroad. Such parcels are 4% of the requests in working hours, and there are hardly any at night.

Explain why three checks were green. Say what you do first at 08:41, and what you change so that this cannot happen again in the same way. What would your change still not catch?`,
    modelAnswer: `**Why the checks were green.** Three causes work together.

1. **An empty result counts as success.** The condition begins with \`len(result) == 0 ||\`. All three measurements were \`[]\`. The check never saw a number.
2. **\`[]\` has two meanings here.** The error counter does not exist until the first error. So a healthy canary returns nothing, and a canary without any requests also returns nothing. Somebody probably added \`len(result) == 0\` because good releases kept failing the check.
3. **There was hardly anything to measure.** 1% of 30 requests a minute for ten minutes is 3 requests. The next steps had 15 and 75. That is 93 requests in total, at an hour when almost no parcel goes abroad. Even a perfect query would have found no fault.

The fault is in the customs form. From 08:05 it failed for every parcel that goes abroad: 4% of 3,000 is 120 a minute. In 36 minutes, about 4,320 labels.

**First action at 08:41.** Go back to the previous version. Do not repair the form first.

\`\`\`sh
kubectl argo rollouts undo labels
kubectl argo rollouts promote labels --full
\`\`\`

The rollout is complete, so going back counts as a new release. Without the second command it would wait through 30 minutes of steps, with the same blind check. Watch that the errors for parcels abroad stop. Then make the missing labels again from the failed requests. Going back does not do that. Also check that the old version can read what the new one has stored since 02:00.

**The lasting change.**

- **Separate “no errors” from “no data”.** Add \`or vector(0)\` to the sum of errors, so that a healthy canary gives 0.
- **Ask for a minimum.** Make the window as long as the step, 30 minutes instead of 10, and return a result only if the canary had at least 500 requests in it.
- **Give the check a third answer.** Success if there is a value of at most 0.02, failure if there is a value above it. An empty result meets neither, so the rollout pauses and waits.
- **Run it when the traffic is there.** In working hours, 1% is 30 requests a minute. A first step of 30 minutes has 900 requests, about 36 of them for abroad. That is 4% errors, over the limit of 2%, and only customers in the 1% are affected.
- **Measure parcels for abroad separately,** because that is what the release changes.

**What this still does not catch.** A label that is printed with a wrong customs value is not an error. A fault in 1% of the requests stays under the limit of 2%. A slow fault, such as a leak, needs more than 30 minutes. For the first, compare a sample of labels from both versions. For the others, compare with a control group and add a longer step.`,
    rubric: [
      {
        id: 'empty',
        criterion: 'Finds that the condition treats an empty result as success.',
        points: 2,
      },
      {
        id: 'ambiguous',
        criterion:
          'Explains that no errors and no requests both give an empty result, because the counter appears only with the first error.',
        points: 1,
      },
      {
        id: 'volume',
        criterion:
          'Shows that the canary had far too few requests (3, 15 and 75), at an hour without parcels for abroad.',
        points: 2,
      },
      {
        id: 'first',
        criterion:
          'Goes back to the old version first, without waiting through the steps, and then makes the missing labels again.',
        points: 2,
      },
      {
        id: 'third-answer',
        criterion:
          'Adds a minimum number of requests, and makes too little data pause the rollout instead of passing it.',
        points: 2,
      },
      {
        id: 'limits',
        criterion:
          'Names something that the new check still misses, such as wrong labels without an error, small faults or slow ones.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A payment company handles 2,000 card payments a minute by day and 100 at night. Twelve large shops send 60% of them, and 8,000 small shops send the rest. About 0.2% of payments fail for technical reasons, and the fraud check refuses 6%. Every night at 01:00 a job pays the shops for the day. The next release contains a new fraud model and a rewritten refund function. It is known that real fraud is reported two to six weeks after a payment. Until now, each release went to everybody at once, at 03:00. Design the rollout: what goes out together, who gets it first, how long each step lasts, what stops it, and what going back cannot repair.',
    modelAnswer: `**Two releases, not one.** The refund code and the fraud model fail in different ways and need different figures. Together, a bad result would not say which one to blame. The refund code goes first, because it is easier to judge. The model follows when the code is at 100%.

**Not at 03:00.** At night there are 100 payments a minute. 1% of that is one a minute. We start at 09:00 on a weekday, when there is traffic and people are at work.

**Divide by shop, not by payment.** One shop should see one behaviour, for payments and for refunds of those payments. But twelve shops send 60%, about 100 a minute each. One of them in a group would decide its result. So small shops go first, and the large ones one at a time at the end.

| Step | Who | Lasts |
|---|---|---|
| 0 | Our own test shops, real cards, small amounts | 1 hour |
| 1 | 500 small shops, and 500 as control | 24 hours |
| 2 | 2,000 small shops, and 2,000 as control | 24 hours |
| 3 | All small shops, then the large ones in turn | 1 week |

**Is step 1 large enough?** Small shops send 40% of 2,000, so 800 a minute, or 0.1 for each shop. 500 shops send 50 a minute. The rule is 16 × p × (1 − p) ÷ d².

- Technical failures, from 0.2% to 0.4%: 7,984 payments in each group, about 2 hours and 40 minutes.
- Refusals, from 6% to 7.2%: 6,267 payments in each group, about 2 hours and 5 minutes.

So the traffic is enough before one o’clock. We still wait 24 hours, because **the job at 01:00 must run once** with payments from the new version.

**What stops it.**

- *Back at once, without asking:* technical failures over 2% in the canary, in any five minutes with at least 100 payments. Or the nightly job differs from the ledger for even one shop.
- *Back after the comparison:* failures or refusals clearly above the control. For the model, clearly fewer refusals is a warning too: it may be letting fraud through.
- *Wait:* fewer payments than the step needs, or no data.
- The same figures against the error budget, from the canary’s payments alone.

**The part that no canary can show.** Whether the model stops fraud is known only after two to six weeks. Before the release, the new model scores real payments silently for some weeks, and we compare its answers with fraud that has since been reported. After the release, 500 small shops stay on the old model for six weeks as a control.

**Going back.** Routing by shop moves everybody back in seconds, as long as the old version still runs. It does not repair:

- payments that were wrongly refused: those customers have left;
- refunds that were sent twice: we need a list by version, and a correction for each;
- money that the nightly job has already paid out.

For this reason every payment and refund records the version that decided it. And the new refund code may not write anything that the old code cannot read.

**The trade-off.** This takes about nine days for each half, where one night was enough before. I accept that for money. For a fix of a security hole I would shorten steps 1 and 2 to a few hours, with more people watching, and keep step 0.`,
    rubric: [
      {
        id: 'separate',
        criterion: 'Releases the fraud model and the refund code separately, with a reason.',
        points: 1,
      },
      {
        id: 'split',
        criterion:
          'Divides by shop, keeps each shop on one version, and does not let the twelve large shops distort a group.',
        points: 2,
      },
      {
        id: 'volume',
        criterion:
          'Calculates whether a step has enough payments, and moves the start from the night to the day.',
        points: 2,
      },
      {
        id: 'time',
        criterion: 'Makes a step long enough to include the job at 01:00.',
        points: 1,
      },
      {
        id: 'gates',
        criterion:
          'Names stop signals with limits, including the share of refusals, and says what happens with too little data.',
        points: 2,
      },
      {
        id: 'late',
        criterion:
          'Sees that fraud shows weeks later, and plans for it with silent scoring or a control group that stays.',
        points: 1,
      },
      {
        id: 'back',
        criterion:
          'Gives a way back, and names what it does not repair, such as refused payments or money already sent.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
