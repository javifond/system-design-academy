import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'availability-sla-math',
  q1: {
    prompt:
      'Your API runs on one server at 99.9% availability. You add a second identical server behind a load balancer in the same rack, on the same power feed, deployed by the same pipeline at the same moment. The redundancy formula says 99.9999%. What is the honest assessment?',
    options: [
      {
        id: 'A',
        text: 'Real availability is well below 99.9999%: the formula assumes independent failures, and these servers share a rack, power, the load balancer and every deploy, so many failures hit both at once.',
        correct: true,
        why: '1 − (0.1% × 0.1%) only holds when the two servers fail independently. Shared power, a shared rack and simultaneous deploys mean the most likely failures take out both. The load balancer is also a new hard dependency in series. Put the copies in different zones and stagger deploys before counting them as independent.',
      },
      {
        id: 'B',
        text: 'It really is 99.9999%, because the arithmetic of redundancy does not depend on where the servers are.',
        correct: false,
        why: 'The arithmetic depends entirely on independence. Copies that share a failure domain fail together, and the formula overstates their availability.',
      },
      {
        id: 'C',
        text: 'It falls to 99.8%, because two servers multiply like dependencies in series.',
        correct: false,
        why: 'Servers that can each handle a request on their own are redundant, not in series. Multiplying availabilities applies when every component must work for the request to succeed.',
      },
      {
        id: 'D',
        text: 'It does not matter, because the cloud provider’s SLA guarantees the availability.',
        correct: false,
        why: 'An SLA is a refund policy: it says what credit you get when the provider misses, not how available your system will be. Credits are a share of the bill, not of your losses.',
      },
    ],
  },
  q2: {
    prompt:
      'Your service has a 99.9% availability SLO over 30 days. On day 9 a bad deploy causes 25 minutes of errors; on day 12 a database failover causes 15 more. The release train ships twice a day and a big feature launch is planned for day 14. Product says the service “felt fine” and wants to ship. What is the situation, and what happens now?',
    modelAnswer: `**The situation.** A 99.9% SLO over 30 days is an error budget of 43.2 minutes. Forty minutes are gone by day 12: about 93% of the budget with 18 days left. One more incident of the same size breaks the SLO. How it "felt" does not matter; the budget is the agreed measure of how unreliable the service may be.

**What happens now: follow the error budget policy.** If the team has one, it decides, not a debate. Typical actions: pause or slow risky releases, put reliability work first (the deploy that broke and the failover that took 15 minutes), and only ship changes that reduce risk. If there is no policy, this is the moment to agree one with product, before the launch, not during the next outage.

**For the launch.** Either move it until the budget recovers, or reduce its risk enough to ship within the remaining few minutes: feature flag it off by default, roll out to a small share of traffic, have a tested rollback, and watch burn-rate alerts during the rollout.

**Then fix the causes.** Why did a bad deploy take 25 minutes to undo (slow detection, manual rollback)? Why did the failover take 15? Cutting repair time is usually the quickest way to protect the budget.`,
    rubric: [
      {
        id: 'budget-math',
        criterion: 'Computes the budget (43.2 min) and how much is spent (about 93%)',
        points: 2,
      },
      {
        id: 'policy',
        criterion: 'Uses an error budget policy to decide, not opinions about how it felt',
        points: 2,
      },
      {
        id: 'launch-options',
        criterion: 'Delays the launch or makes it low-risk: flag, gradual rollout, rollback ready',
        points: 2,
      },
      {
        id: 'mttr',
        criterion: 'Targets repair time: faster detection and rollback for deploys and failover',
        points: 1,
      },
      {
        id: 'burn-alerts',
        criterion: 'Mentions burn-rate alerting to catch the next incident early',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A media company asks you to commit to 99.99% monthly availability for a video upload and playback product. Today it runs in one cloud region: a load balancer, app servers in two zones, a single-zone database, object storage and a third-party transcoding service. How do you decide what to promise and what to change? Show your reasoning with numbers where you can.',
    modelAnswer: `**Turn the target into a budget.** 99.99% a month is about 4 minutes 23 seconds of downtime. That rules out any failure that needs a person to notice and fix it, and most manual rollbacks.

**Separate the two journeys.** Playback and upload have different dependencies and needs. Playback must be highly available; upload can often retry later. Offer different SLOs per journey rather than one number for everything.

**Map the hard dependencies per journey and multiply.** Playback: load balancer × app tier × storage. Upload: those plus the database and transcoding. A single-zone database at, say, 99.95% caps upload at 99.95% on its own. Make the database multi-zone. Take transcoding off the request path: accept the upload, queue the transcoding, retry it, and show "processing" to the user. A failed transcode then delays the video instead of failing the request.

**Check independence.** Two zones protect against a building failing, not against a regional service failing, a bad deploy everywhere at once, or one configuration error. Stagger deploys by zone, automate rollback, and decide whether 99.99% needs a second region, with the cost and complexity that brings (data replication, failover, and the DNS caching from Lesson 3).

**Decide what to promise.** Commit in the SLA to what the measured, post-change system delivers with margin, for example 99.95% for upload and 99.99% for playback if history supports it. Keep internal SLOs tighter than the SLA, with burn-rate alerts. Make sure the SLA's credits and exclusions are understood: your vendors' SLAs only give you credits, not their availability.`,
    rubric: [
      {
        id: 'budget',
        criterion: 'Converts 99.99% a month into minutes and draws the consequence (automation)',
        points: 2,
      },
      {
        id: 'compose',
        criterion:
          'Multiplies hard dependencies per journey and finds the limiting ones (database, transcoding)',
        points: 2,
      },
      {
        id: 'soft-deps',
        criterion: 'Makes dependencies redundant or soft: multi-zone database, queued transcoding',
        points: 2,
      },
      {
        id: 'independence',
        criterion:
          'Questions independence: shared region, deploys, configuration; considers a second region',
        points: 1,
      },
      {
        id: 'promise',
        criterion: 'Promises an SLA below internal SLOs and what the system can measurably deliver',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
