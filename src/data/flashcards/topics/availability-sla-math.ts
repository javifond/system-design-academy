import type { Flashcard } from '../../schemas';

const lesson = 'capacity-and-scaling';

export default [
  {
    id: 'l5-sli-slo-sla',
    lesson,
    front: 'SLI vs SLO vs SLA?',
    back: 'SLI: a precise measurement (share of requests that succeed). SLO: a target for it (99.9% over 30 days). SLA: a contract with consequences if missed. No explicit consequence means it is an SLO.',
    kind: 'concept',
  },
  {
    id: 'l5-nines',
    lesson,
    front: 'Downtime a year at 99.9%, 99.99% and 99.999%?',
    back: 'About 8 h 46 min, 52 min 34 s and 5 min 15 s. Each nine allows a tenth of the downtime.',
    kind: 'number',
  },
  {
    id: 'l5-month',
    lesson,
    front: 'Downtime a month at 99.9% and 99.99%?',
    back: 'About 43 minutes and 4 minutes 23 seconds (a 365/12-day month).',
    kind: 'number',
  },
  {
    id: 'l5-error-budget',
    lesson,
    front: 'What is an error budget, and what makes it work?',
    back: '100% − SLO: the unreliability you accept, for example 43.2 minutes over 30 days at 99.9%. It works only with a policy agreed in advance for what happens when it runs out, such as slowing releases and putting reliability first.',
    kind: 'concept',
  },
  {
    id: 'l5-burn-rate',
    lesson,
    front: 'What is burn rate, and when does the Workbook suggest paging for a 99.9% SLO?',
    back: 'How fast the budget is used, relative to the SLO (1 = exactly on budget). Page when 2% of a 30-day budget burns in 1 hour (burn rate 14.4) or 5% in 6 hours (burn rate 6); ticket for 10% in 3 days.',
    kind: 'number',
  },
  {
    id: 'l5-series',
    lesson,
    front: 'How do hard dependencies combine?',
    back: 'They multiply: every one must work. Three at 99.99% give 99.97%. You can never beat your weakest hard dependency, and each one you add lowers the ceiling.',
    kind: 'concept',
  },
  {
    id: 'l5-parallel',
    lesson,
    front: 'How do independent redundant copies combine?',
    back: '1 − the product of their failure rates. Two at 99.9% give 1 − (0.001 × 0.001) = 99.9999%, but only if they fail independently.',
    kind: 'concept',
  },
  {
    id: 'l5-independence',
    lesson,
    front: 'Why is computed availability a best case?',
    back: 'The formulas assume independent failures. Copies that share a zone, region, deploy, configuration or dependency fail together, so real availability is lower.',
    kind: 'trade-off',
  },
  {
    id: 'l5-mtbf-mttr',
    lesson,
    front: 'How do MTBF and MTTR give availability, and which is easier to improve?',
    back: 'Availability ≈ MTBF ÷ (MTBF + MTTR); 150 days and 1 hour give 99.97%. Halving MTTR equals doubling MTBF, and repair time (detection, rollback) is usually easier to cut.',
    kind: 'trade-off',
  },
  {
    id: 'l5-sla-credit',
    lesson,
    front: 'What does a cloud provider’s SLA actually give you when it is missed?',
    back: 'A service credit: a share of that service’s monthly bill (for Amazon compute, 10%, 30% or 100% by tier), usually as the sole remedy and not as cash. It does not cover your lost revenue.',
    kind: 'trade-off',
  },
  {
    id: 'l5-az',
    lesson,
    front: 'What does spreading across Availability Zones protect against, and what not?',
    back: 'It protects against one zone’s data centres failing (power, cooling, network). It does not protect against a fault in a regional service all zones use, or a bad deploy or configuration pushed everywhere.',
    kind: 'concept',
  },
  {
    id: 'l5-soft-dependency',
    lesson,
    front: 'How do you stop a dependency capping your availability?',
    back: 'Make it redundant, or make it soft: take it off the request path with a queue, a cache or a degraded mode, so its failure delays or degrades work instead of failing the request.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
