import type { Flashcard } from '../schemas';

const lesson = 'structured-logging';

export default [
  {
    id: 'o2-wide-event',
    lesson,
    front: 'What is a wide event, and when is it written?',
    back: 'One structured entry for each request in each service, written at the end, with who, what, the result, the time of each step, the version and the trace ID. Stripe calls it a canonical log line.',
    kind: 'concept',
  },
  {
    id: 'o2-ten-lines',
    lesson,
    front: 'One wide event or ten lines: what do you gain, and what do you lose?',
    back: 'You gain questions without a join, and less volume. You lose the order of the steps, and if the process is killed, everything about the running request.',
    kind: 'trade-off',
  },
  {
    id: 'o2-cardinality',
    lesson,
    front: 'Is an order number with millions of values a problem in a log field?',
    back: 'No. It is one more value in a row that you write anyway. It is a problem as a metric label, or as a label of a log store such as Loki. The problem of logs is volume.',
    kind: 'concept',
  },
  {
    id: 'o2-error-rule',
    lesson,
    front: 'When is `ERROR` the right level?',
    back: 'When you broke a promise and a person should look at it. A wrong password or an unknown postcode is a normal result: `INFO`, with an outcome of “refused”.',
    kind: 'concept',
  },
  {
    id: 'o2-log-once',
    lesson,
    front: 'Why not log an error in each layer and throw it again?',
    back: 'Three layers and three attempts make nine entries for one failure. Handle it and log it, or pass it on with the original as its cause. Never both.',
    kind: 'concept',
  },
  {
    id: 'o2-jobs',
    lesson,
    front: 'How does a background job get the trace ID into its log entries?',
    back: 'The sender puts it into the message, and the worker restores it before it starts to work. No incoming request does that for it.',
    kind: 'concept',
  },
  {
    id: 'o2-sync',
    lesson,
    front: 'Synchronous or buffered logging: what is the risk of each?',
    back: 'Synchronous: if the reader of the output is slow, the whole process waits. Buffered: a killed process loses the last entries, and unread ones fill the memory.',
    kind: 'trade-off',
  },
  {
    id: 'o2-redaction',
    lesson,
    front: 'What does redaction by field path miss?',
    back: 'The same value under another path, in an address, in an error message or in a sentence. Use a list of allowed fields first, and redaction as a safety net.',
    kind: 'concept',
  },
  {
    id: 'o2-volume',
    lesson,
    front:
      '1,000 requests a second: ten lines of 300 bytes against one event of 1 KB. How much a day?',
    back: '259 GB against 86 GB (illustrative). Each line repeats the time, the service, the version and the IDs.',
    kind: 'number',
  },
] satisfies Flashcard[];
