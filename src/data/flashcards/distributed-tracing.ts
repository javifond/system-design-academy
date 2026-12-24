import type { Flashcard } from '../schemas';

const lesson = 'distributed-tracing';

export default [
  {
    id: 'o4-traceparent',
    lesson,
    front: 'What are the four fields of `traceparent`?',
    back: 'Version, trace ID (32 hexadecimal characters), parent ID (16) and flags. The trace ID stays the same on every hop. Each service puts its own span ID in the parent field before it calls the next.',
    kind: 'concept',
  },
  {
    id: 'o4-broken-shape',
    lesson,
    front: 'What does a broken trace look like, and what error do you get?',
    back: 'One trace ends at a call, and another begins with a root span in the middle of the system. There is no error: the receiver simply starts a new trace.',
    kind: 'concept',
  },
  {
    id: 'o4-chain-breakers',
    lesson,
    front: 'Where does trace context usually get lost?',
    back: 'At a proxy that drops headers, a client library without instrumentation, jobs taken by a shared loop, worker threads, and retries that copy only the body of a message.',
    kind: 'concept',
  },
  {
    id: 'o4-parent-link',
    lesson,
    front: 'Parent or span link for the consumer of a queue?',
    back: 'One message, handled soon: the sender may be the parent. A batch or a long wait: a new trace with a link to each sender, because a span can have only one parent.',
    kind: 'trade-off',
  },
  {
    id: 'o4-wait',
    lesson,
    front: 'Why does no service report the time that a message waited?',
    back: 'The sender’s span ends when the queue accepts the message, and the receiver’s begins when work starts. Put the first send time in the message, and record the difference as an attribute.',
    kind: 'concept',
  },
  {
    id: 'o4-critical-path',
    lesson,
    front: 'What is the critical path of a trace?',
    back: 'The chain of steps that decides when the request ends. Only a shorter step on that chain makes the request faster. After each repair, find the path again.',
    kind: 'concept',
  },
  {
    id: 'o4-client-server',
    lesson,
    front: 'A client span takes 900 ms, and the server span inside it 20 ms. What now?',
    back: 'The time went on the way: a queue before the server’s code, a new connection, or hidden retries. Look at the caller and the path, not at the server’s code.',
    kind: 'concept',
  },
  {
    id: 'o4-baggage',
    lesson,
    front: 'What must you never do with baggage?',
    back: 'Put credentials or personal data in it, let it leave your network, or trust it for access decisions. Libraries send it on automatically, and nothing protects it against changes.',
    kind: 'concept',
  },
  {
    id: 'o4-link-limit',
    lesson,
    front: 'How many links does one span keep by default in OpenTelemetry?',
    back: '128. For a job over thousands of messages, record the count and give the run an ID, and write that ID on the event of each message.',
    kind: 'number',
  },
] satisfies Flashcard[];
