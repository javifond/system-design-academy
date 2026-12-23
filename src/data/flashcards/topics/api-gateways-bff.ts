import type { Flashcard } from '../../schemas';

const lesson = 'apis-and-realtime';

export default [
  {
    id: 'l8-gateway-jobs',
    lesson,
    front: 'What are an API gateway’s three jobs?',
    back: 'Routing many services behind one endpoint; offloading shared work (TLS termination, authentication, rate limits, monitoring); and aggregation, which is better placed in a service behind the gateway.',
    kind: 'concept',
  },
  {
    id: 'l8-gateway-rules',
    lesson,
    front: 'Two rules that keep an API gateway healthy?',
    back: 'Never put business logic in it. Make backends accept traffic only through it, or clients can go around it and skip authentication, limits and logging.',
    kind: 'concept',
  },
  {
    id: 'l8-gw-lb-mesh',
    lesson,
    front: 'API gateway vs load balancer vs service mesh?',
    back: 'Load balancer: spreads traffic across copies of one service. Gateway: traffic entering the system, with routing, authentication and rate limits. Mesh: traffic between services, with mutual TLS, retries and telemetry.',
    kind: 'trade-off',
  },
  {
    id: 'l8-token-bucket',
    lesson,
    front: 'How does a token bucket rate limit work?',
    back: 'Tokens drip in at a steady rate up to a capacity; each request takes one; an empty bucket means `429`. The rate caps long-run traffic, the capacity sets the largest burst.',
    kind: 'concept',
  },
  {
    id: 'l8-windows',
    lesson,
    front: 'Fixed window vs sliding window rate limits?',
    back: 'Fixed windows reset on the minute, so a client can send a full quota on each side of the boundary. A sliding window weights the previous window’s count by its overlap: two counters, and Cloudflare measured 0.003% of requests wrongly allowed or limited.',
    kind: 'trade-off',
  },
  {
    id: 'l8-local-global',
    lesson,
    front: 'Local vs global rate limits at the gateway?',
    back: 'Local buckets live in each gateway process, so the effective limit grows with the number of instances. Global limits ask a shared service: accurate, but an extra call and dependency. Combine them, and fail open if the store is down.',
    kind: 'trade-off',
  },
  {
    id: 'l8-aws-limits',
    lesson,
    front: 'Amazon API Gateway’s default throttle and REST integration timeout?',
    back: '10,000 requests a second per account and Region, with a 5,000 burst bucket. Integration timeout 50 ms to 29 s, which Regional and private APIs can raise.',
    kind: 'number',
  },
  {
    id: 'l8-bff',
    lesson,
    front: 'What is a BFF, and who should own it?',
    back: 'One backend per user experience, shaping and combining calls for that client. Owned by the team that builds the client, so both ship together. Costs: an extra hop, some duplicated code, more services.',
    kind: 'concept',
  },
  {
    id: 'l8-bff-tokens',
    lesson,
    front: 'Why is a BFF the most secure pattern for OAuth in browser apps?',
    back: 'The BFF is the OAuth client and keeps tokens on the server; the browser holds only an `HttpOnly` session cookie, so injected scripts have no tokens to steal. They can still send requests through the BFF while the page is open.',
    kind: 'concept',
  },
  {
    id: 'l8-federation',
    lesson,
    front: 'BFF per client vs GraphQL federation?',
    back: 'BFFs: each client team shapes its own responses, with some duplication. Federation: each backend team owns a subgraph, a router joins them into one graph, and every client queries it. Costs a router and schema governance.',
    kind: 'trade-off',
  },
  {
    id: 'l8-timeouts',
    lesson,
    front: 'How should timeouts and retries be set across gateway, BFF and services?',
    back: 'Each layer gets less time than its caller, so inner layers give up first. Retry at one layer only: three attempts at each of five layers can mean 243 times the load on the database.',
    kind: 'concept',
  },
  {
    id: 'l8-edge-config',
    lesson,
    front: 'What do the Cloudflare 2019 and Google Cloud 2025 outages teach about the edge?',
    back: 'A bad rule or policy pushed everywhere at once breaks every client at once. Validate config, roll it out in stages, fail open where safe, and restart with randomised backoff to avoid a herd.',
    kind: 'concept',
  },
] satisfies Flashcard[];
