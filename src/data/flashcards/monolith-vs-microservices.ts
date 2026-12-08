import type { Flashcard } from '../schemas';

const lesson = 'monolith-vs-microservices';

export default [
  {
    id: 'l23-definition',
    lesson,
    front: 'Lewis and Fowler’s microservice, in three parts?',
    back: 'Small services, each in its own process; built around business capabilities; independently deployable by automated machinery. Their definition, not “the” definition: they say there is none precise.',
    kind: 'concept',
  },
  {
    id: 'l23-conway',
    lesson,
    front: 'Conway’s 1968 thesis, and what it means for service boundaries?',
    back: 'Organisations that design systems are constrained to produce designs that copy their communication structures. Draw service boundaries where you want team boundaries, around business capabilities, not technical layers.',
    kind: 'concept',
  },
  {
    id: 'l23-costs',
    lesson,
    front: 'Five things a function call gave you that a service call does not?',
    back: 'Speed (no network hop), reliability (no partial failure), a shared transaction, a contract you change in one commit, and one thing to deploy and debug.',
    kind: 'trade-off',
  },
  {
    id: 'l23-data',
    lesson,
    front: 'Microsoft’s rule on sharing data between services?',
    back: 'Two services should not share a data store. Sharing a physical database server is fine; sharing a schema or the same tables is the problem.',
    kind: 'concept',
  },
  {
    id: 'l23-transactions',
    lesson,
    front: 'What replaces a transaction across services?',
    back: 'Coordination without one: eventual consistency and compensating operations (cancel, refund), usually driven by events published reliably through an outbox.',
    kind: 'concept',
  },
  {
    id: 'l23-modular-monolith',
    lesson,
    front: 'What is a modular monolith?',
    back: 'One deployable, with strictly enforced boundaries between domains: components with public entry points and checked dependencies. Shopify’s Packwerk rejects pull requests that break them.',
    kind: 'concept',
  },
  {
    id: 'l23-logical-physical',
    lesson,
    front: 'Logical vs physical boundaries?',
    back: 'Logical: how code is organised and owned. Physical: how it is deployed and where it runs. Ghemawat and colleagues argue microservices conflate the two; you can have the first without the second.',
    kind: 'trade-off',
  },
  {
    id: 'l23-prime-video',
    lesson,
    front: 'What exactly did Prime Video move to a monolith in 2023?',
    back: 'One stream-quality monitoring service, built on Step Functions and serverless pieces, that hit a scaling limit at about 5% of expected load. In one process its infrastructure cost fell by over 90%. Not Prime Video as a whole.',
    kind: 'number',
  },
  {
    id: 'l23-segment',
    lesson,
    front: 'Why did Segment merge its destination services in 2018?',
    back: 'Over 140 services had diverging shared libraries and operational overhead that grew with each one. It consolidated them and built Centrifuge to keep one slow destination from blocking the rest.',
    kind: 'number',
  },
  {
    id: 'l23-uber',
    lesson,
    front: 'Uber’s answer to about 2,200 critical microservices (2020)?',
    back: 'Group them into domains (70), arrange domains in layers that limit dependencies, and give each domain one entry point, a gateway. Roughly half was implemented when the post was written.',
    kind: 'number',
  },
  {
    id: 'l23-distributed-monolith',
    lesson,
    front: 'What is a distributed (networked) monolith?',
    back: 'Services that look independent but must be deployed together to change anything safely: the costs of distribution without independent releases. Fix the contracts or merge the services.',
    kind: 'concept',
  },
  {
    id: 'l23-strangler',
    lesson,
    front: 'Strangler fig migration, step by step?',
    back: 'A facade routes requests; move one capability and its data to a new service; switch its traffic behind a flag; delete the old path. Keep the facade from becoming a single point of failure.',
    kind: 'concept',
  },
] satisfies Flashcard[];
