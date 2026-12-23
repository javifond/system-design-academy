import type { Flashcard } from '../../schemas';

const lesson = 'capacity-and-scaling';

export default [
  {
    id: 'l19-up-out',
    lesson,
    front: 'Scaling up vs scaling out: the main trade-off?',
    back: 'Up: a bigger machine, no code changes or distributed problems, but a ceiling, a restart to resize and one machine to lose. Out: more machines, gradual capacity and partial failure, but servers must be stateless and you now run load balancing.',
    kind: 'trade-off',
  },
  {
    id: 'l19-stateless',
    lesson,
    front: 'What is the precondition for scaling out app servers?',
    back: 'Statelessness: anything that must outlive a request (sessions, uploads, caches others need) lives in a shared backing store, so any server can serve any request. Twelve-Factor calls processes “stateless and share-nothing”.',
    kind: 'concept',
  },
  {
    id: 'l19-l4-l7',
    lesson,
    front: 'L4 vs L7 load balancer: what can each see and do?',
    back: 'L4 sees addresses and ports and forwards connections: fast, any protocol, no routing on content. L7 terminates the connection and reads each request: routes on path, host, headers and cookies, terminates TLS, costs more per request.',
    kind: 'trade-off',
  },
  {
    id: 'l19-client-ip',
    lesson,
    front: 'Behind a proxy load balancer, how does the backend learn the client’s address?',
    back: 'From a header the balancer adds, such as `X-Forwarded-For`, trusted only when it comes from your own balancer. A passthrough L4 balancer can keep the original address, depending on product and settings.',
    kind: 'concept',
  },
  {
    id: 'l19-p2c',
    lesson,
    front: 'Power of two choices?',
    back: 'Pick two servers at random and send the request to the one with fewer in flight. Two choices give exponential improvement over one; three are only a constant factor better. Envoy’s least request balancer uses 2 by default, and it resists herding.',
    kind: 'concept',
  },
  {
    id: 'l19-algorithms',
    lesson,
    front: 'Round robin vs least outstanding requests: when each?',
    back: 'Round robin when requests and servers are similar. Least outstanding requests when request cost varies, so slow servers get fewer new requests.',
    kind: 'trade-off',
  },
  {
    id: 'l19-health',
    lesson,
    front: 'Active vs passive health checks?',
    back: 'Active: the balancer probes each server on a schedule. Passive: it watches real traffic and ejects servers that behave unlike the rest (Envoy’s outlier detection). They are often used together.',
    kind: 'concept',
  },
  {
    id: 'l19-panic',
    lesson,
    front: 'What is Envoy’s panic threshold, and why does it exist?',
    back: 'If healthy hosts fall below a share (50% by default), Envoy ignores health status and balances across all hosts. It stops failures cascading as the remaining hosts take more load: health checks fail open.',
    kind: 'number',
  },
  {
    id: 'l19-draining',
    lesson,
    front: 'Draining a server before removal: what happens, and AWS’s default?',
    back: 'The balancer stops sending it new requests and waits for those in flight. AWS calls it deregistration delay: 300 s by default, finishing at once if nothing is in flight.',
    kind: 'number',
  },
  {
    id: 'l19-sticky',
    lesson,
    front: 'Three costs of sticky sessions?',
    back: 'Uneven load after a scale-out (old users stay on old servers), lost sessions when a server goes, and a reason never to make servers stateless. Twelve-Factor says never rely on them.',
    kind: 'trade-off',
  },
  {
    id: 'l19-hpa',
    lesson,
    front: 'Kubernetes Horizontal Pod Autoscaler: the formula and its asymmetry?',
    back: 'Desired = ceil(current replicas × current value ÷ target), skipped within 0.1 of a ratio of 1. Scale-up acts at once; scale-down looks back over 300 s by default to avoid flapping.',
    kind: 'number',
  },
  {
    id: 'l19-health-loop',
    lesson,
    front: 'What did AWS’s October 2025 load balancer incident show about health checks?',
    back: 'Health checks on instances whose network state had not propagated flapped, overloaded the health check subsystem and triggered zone failovers that removed healthy capacity. Engineers disabled the automatic failovers; AWS is adding a cap on how much capacity checks can remove.',
    kind: 'concept',
  },
] satisfies Flashcard[];
