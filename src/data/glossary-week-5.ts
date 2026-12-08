import type { GlossaryDraft } from './glossary';

/** Week 5 glossary entries. Kept in its own file so parallel weeks don't edit the same lines. */
export const GLOSSARY_WEEK_5: GlossaryDraft[] = [
  {
    id: 'lfu',
    term: 'LFU',
    expansion: 'Least frequently used',
    short: 'An eviction policy that removes the entry read the fewest times.',
    definition:
      'When a cache is full, evict the entry with the lowest access count. It protects popular entries from one-off scans, but without some decay it clings to entries that used to be popular. Redis offers an approximate version whose counters decay over time.',
    lesson: 'caching-strategies-eviction',
  },
  {
    id: 'alb',
    term: 'ALB',
    expansion: 'Application Load Balancer (AWS)',
    short:
      'Amazon’s layer 7 load balancer: it reads each HTTP request and routes it on its content.',
    definition:
      'The Elastic Load Balancing product that works at the application layer. It terminates the client’s connection, can route on paths, headers, methods and query parameters, supports sticky sessions with cookies, and opens its own connections to the targets.',
    lesson: 'scaling-load-balancers',
  },
  {
    id: 'nlb',
    term: 'NLB',
    expansion: 'Network Load Balancer (AWS)',
    short: 'Amazon’s layer 4 load balancer: it forwards connections by address and port.',
    definition:
      'The Elastic Load Balancing product that works at the transport layer. It picks a target per connection with a flow hash and does not read requests; whether targets see the client’s IP address depends on the target group’s settings.',
    lesson: 'scaling-load-balancers',
  },
  {
    id: 'ecmp',
    term: 'ECMP',
    expansion: 'Equal-cost multipath',
    short:
      'Routers spread packets over several equally good next hops, keeping each connection on one.',
    definition:
      'A routing technique: when several paths to a destination cost the same, the router hashes each packet’s addresses and ports to choose one, so a connection’s packets stay on the same path. Large layer 4 load balancers sit behind it; when the set of paths changes, the hash can move existing connections.',
    lesson: 'scaling-load-balancers',
  },
];
