import type { Quiz } from '../schemas';

export default {
  lesson: 'structured-logging',
  q1: {
    prompt:
      'An online shop runs eight services. Each request leaves about 14 log lines in each service that it passes. The lines are JSON, but every team chose its own field names. The log bill has doubled in a year. In the last two incidents, engineers needed over an hour to find out which customers were affected, because the customer is on one line and the failure is on another. Management wants a lower bill, and the engineers want faster answers. Which change serves both best?',
    options: [
      {
        id: 'A',
        text: 'Write only `WARN` and `ERROR` in production, and switch `INFO` on by configuration as soon as an incident begins.',
        correct: false,
        why: 'It is the largest saving of the four, and it takes one day. But the lines about the first minutes of an incident are gone, and those are the ones that explain it. Without the successful requests you also cannot say what the failed ones have in common that the others do not.',
      },
      {
        id: 'B',
        text: 'Keep all the lines, agree on shared field names and a trace ID in every service, and store them for 7 days and not for 30.',
        correct: false,
        why: 'Shared names and the trace ID are half of the answer, and fewer days do cut the storage. But the customer and the failure are still on different lines, so every question starts with a join over 14 lines for each request. The same volume is still written, sent and indexed.',
      },
      {
        id: 'C',
        text: 'Keep all the lines, but only for 1 request in 10, chosen by trace ID, so that the eight services keep the same requests.',
        correct: false,
        why: 'Choosing by trace ID is the right way to sample, because the requests that remain are complete. It cuts the volume by nine tenths. But it also throws away nine tenths of the failures, and the customer who calls is probably not in the sample. The questions stay as hard as before.',
      },
      {
        id: 'D',
        text: 'Replace the lines with one event for each request in each service, written at the end, with shared names and a trace ID.',
        correct: true,
        why: 'The customer, the result, the times and the version are in one record, so “who is affected?” is a filter and a count. One event of 1 to 2 KB is also smaller than 14 lines that each repeat the time, the service and the IDs. It costs the work of agreeing on names. If a process is killed, the event of the running request is lost, so long jobs still need a few entries on the way.',
      },
    ],
  },
  q2: {
    prompt: `A company sells concert tickets. \`checkout\` calls \`payments\`, and \`payments\` calls one of three outside providers. It is 10:32, and the number of \`ERROR\` lines has grown twentyfold:

\`\`\`text
                                   10:00     10:30
checkout  purchases / minute       3,000     3,000
ERROR lines / minute, all             27       540
checkout  p50                      240 ms    240 ms
checkout  p99                      610 ms  3,200 ms
payments  processor                  30%       30%
\`\`\`

One failed purchase looks like this in the logs. Every failure that you open has the same three lines:

\`\`\`text
10:31:58.100 ERROR payments  trace_id=4e1c… provider timeout after 3000 ms
10:31:58.101 ERROR payments  trace_id=4e1c… could not take payment
10:31:58.104 ERROR checkout  trace_id=4e1c… purchase failed
\`\`\`

What happened this morning:

- **10:05:** version \`5d20\` of \`payments\` went to 5 of its 20 copies.
- **10:15:** the flag \`saved_cards\` was opened to 10% of customers.
- The providers are North (60% of payments), East (30%) and South (10%).

\`payments\` also writes one event for each request, with \`provider\`, \`service.version\`, \`flag.saved_cards\`, \`country\`, \`outcome\`, \`error.type\`, \`provider_ms\` and \`trace_id\`. You have metrics, traces and profiles as well. The metrics have no label for the provider.

How many purchases fail? Which signal do you open first, and what do you ask it? Say what each possible result would mean, and what you would do next.`,
    modelAnswer: `**First, the real size.** One failure writes three \`ERROR\` lines, because each layer logs it and passes it on. So 540 lines are **180 failed purchases a minute, which is 6%**, up from 9 a minute, or 0.3%. That is serious, but it is not the 18% that the lines suggest.

**The signal that I open first: the events of \`payments\`.** I know already *what* fails: a call to a provider takes longer than 3 seconds. The question is **what the failed payments have in common**, and that is a question for many records with many fields. I group all payments since 10:20 by one field after another, and compare the **share of failures inside each group**. The number alone would mislead me: North will have many failures just because it has most payments.

**What each result would mean.**

| Result | Meaning | Next step |
| --- | --- | --- |
| Failures only on version \`5d20\`, about 24% of its payments, for all providers | The release. A quarter of the traffic makes 6% of the total | Put the old version back |
| Failures only for South, about 60% of its payments, on both versions | The provider, or the way to it | Send its payments to the others, if the contract allows it |
| Failures only with the flag on, about 60% of those | The flag | Switch it off. This is the fastest of the three |
| Only the *combination* fails, such as the new version with East | A change in the code for one provider. One field at a time shows it weakly, so I also group by two | Put the old version back |
| About 6% in every group | Something that all of them share, such as the connections of \`payments\` or its network | Open traces |

I also look at **when the first timeout happened**. A start at 10:05 or at 10:15 supports one of the two changes. A start at 10:22 supports neither.

**Why not the others first?**

- **A trace** of one failed purchase shows a wait of 3 seconds for the provider. The log line told me that. It is one example, and cannot say what 180 have in common. It is my second step, with one failed and one successful payment from the same group. If all groups suffer equally, it shows whether the time passes before the call leaves us or after it.
- **The metrics** told me that it is real and since when. Without a provider label they can go no further.
- **A profile** shows code that runs. These requests wait, and the processor has not moved.

**One caution.** A timeout is not a refusal. The provider may have taken the money. Before anybody retries, I check that the calls carry an idempotency key, and I keep the list of trace IDs with a timeout, to compare it with the provider’s records.

**Afterwards:** log each failure once, where it is handled, so that the number of \`ERROR\` entries is the number of failures.`,
    rubric: [
      {
        id: 'size',
        criterion:
          'Sees that one failure writes three lines, and calculates 180 failed purchases a minute, or 6%.',
        points: 2,
      },
      {
        id: 'events-first',
        criterion:
          'Opens the events of `payments` first, because the question is what the failures have in common.',
        points: 2,
      },
      {
        id: 'share',
        criterion:
          'Compares the share of failures inside each group with the other groups, not only the number of failures.',
        points: 1,
      },
      {
        id: 'results',
        criterion:
          'Says what a result by version, provider and flag would each mean, and names a different action for each.',
        points: 3,
      },
      {
        id: 'even',
        criterion:
          'Says what it means if no group stands out, and moves to a trace for the shared part.',
        points: 1,
      },
      {
        id: 'others',
        criterion:
          'Explains why a single trace, the metrics or a profile would be a worse start here.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `A company sends appointment reminders for medical clinics. Every evening a job reads the appointments of the next day and sends 30,000 text messages through an outside provider. The provider reports later, by an HTTP call to your service, whether each message was delivered. This is all the logging that exists:

\`\`\`ts
logger.info('Sending reminder to ' + patient.name + ' at ' + patient.phone + ': ' + text);
\`\`\`

A clinic complains about once a week that a patient got no reminder, or got two. Today nobody can answer. Design the logging. Say which entries you write and when, which fields they have, how the entries of one reminder are joined, which levels you use, what you do about personal data, and what your design still cannot tell you.`,
    modelAnswer: `**The questions come first.** What happened to the reminder for this appointment? Did tonight’s run finish? Which clinics or versions have more failures? Did somebody get two?

**Which entries.** The unit of work is not an HTTP request here, so I choose three:

1. **One event for each reminder**, when the call to the provider ends: \`reminder.send\`.
2. **One event for each report from the provider**: \`reminder.delivery\`.
3. **For the run:** one entry at the start, with the number of appointments found, and one at the end, with the numbers sent, failed and skipped. If the job dies in the middle, a start without an end is visible. One event at the end would not show it.

**Fields for each reminder:** \`clinic.id\`, \`appointment.id\`, \`reminder.id\`, \`run_id\`, \`trace_id\`, \`provider_message_id\`, \`attempt\`, \`outcome\` (\`accepted\`, \`refused\`, \`failed\`, \`skipped\`), \`error.type\`, \`provider_ms\`, \`template\`, and the version of the service.

**How they are joined.** The report comes hours later, in a new request with a new trace. So I need an ID that both have: the provider’s message ID. I store it with the reminder, and when the report arrives I look up \`reminder.id\` and write it on the second event too. To find a double message, I count accepted sends for each appointment and look for more than one.

**Levels.** \`INFO\` for each result, including a wrong number that the provider refuses: that is a normal result, and the clinic has to correct it. \`WARN\` when an attempt failed and a later one worked. \`ERROR\` when a reminder was not sent after the last attempt, or when the run did not finish, because then a person has something to do.

**Personal data.** The old line is the worst part. A name, a phone number and the text of a medical appointment say something about somebody’s health. I remove all three, today, before the rest is ready, and I delete the old entries or limit who can read them.

- The clinic knows the patient, and gives us the appointment number. That is enough to search with.
- The logger has a list of allowed fields, so \`patient\` cannot come back by accident.
- The provider’s error message may repeat the phone number. I log its code and not its text.
- If I ever need to count people, I use an HMAC of the number with a key that the log system does not have, and not a plain hash.

**Volume** is no problem: 60,000 events of 1 KB are 60 MB a night, so I sample nothing. A complaint may arrive after some weeks, so the retention has to cover that.

**What it still cannot tell me.** “Delivered” is what the provider says. I do not know if the patient read the message, or if the number belongs to somebody else now. And if an appointment was entered after the job had read the list, there is no event at all. For that, I compare each morning the appointments in the database with the reminders that were sent.`,
    rubric: [
      {
        id: 'units',
        criterion:
          'Writes one structured event for each reminder with its result, and another for the provider’s report.',
        points: 2,
      },
      {
        id: 'run',
        criterion:
          'Records the start and the end of the run, so that a job that died can be noticed.',
        points: 1,
      },
      {
        id: 'join',
        criterion:
          'Joins the send and the later report with a stored ID, such as the provider’s message ID.',
        points: 2,
      },
      {
        id: 'personal',
        criterion:
          'Removes the name, the phone number and the text, uses an appointment number, and allows only listed fields.',
        points: 2,
      },
      {
        id: 'levels',
        criterion:
          'Gives a rule for the levels, in which `ERROR` means that a person has something to do.',
        points: 1,
      },
      {
        id: 'gap',
        criterion:
          'Names what stays unknown, such as an appointment that was never read, and a way to notice missing reminders.',
        points: 2,
      },
    ],
  },
} satisfies Quiz;
