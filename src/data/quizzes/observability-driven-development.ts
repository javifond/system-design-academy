import type { Quiz } from '../schemas';

export default {
  lesson: 'observability-driven-development',
  q1: {
    prompt:
      'A team lets an agent explain its alerts. The agent receives the last 500 error lines of the service that raised the alert. In 24 incidents it always named one cause, and always sounded sure. In 10 of them it was wrong, and the engineer on call followed the wrong idea for 25 minutes on average. In 8 of those 10, the fault was in another service. Which change helps most?',
    options: [
      {
        id: 'A',
        text: 'Move to a model with a larger context window, and send the last 5,000 error lines of the service instead of 500.',
        correct: false,
        why: 'A better model does read evidence better, and more lines can show a rare error. But these are ten times as many lines from the same service. In 8 of the 10 wrong answers, the fault was in a service that the agent never saw. More of the same evidence can make the wrong story sound even better.',
      },
      {
        id: 'B',
        text: 'Improve the prompt: warn the agent about the ten mistakes, and tell it to check its reasoning and state how sure it is.',
        correct: false,
        why: 'It costs an hour, and an honest “I am not sure” would be useful. But the agent cannot check its reasoning against facts that it does not have. In one small test of 2026, warnings about common mistakes hardly changed them. And a confidence that the agent writes about itself is not evidence.',
      },
      {
        id: 'C',
        text: 'Send changes and grouped failures from all services on the path, a bad and a good trace, and demand a check that could refute it.',
        correct: true,
        why: 'It repairs both weaknesses. The agent can now see the other services, where most of the missed faults were. And the engineer receives a check that takes a minute, instead of an opinion that takes 25. The price is a script that collects the bundle and has to be maintained. The agent will still be wrong at times, but it will be found out sooner.',
      },
      {
        id: 'D',
        text: 'Let a second agent examine the same 500 lines on its own, and show the engineer a cause only when both of them agree.',
        correct: false,
        why: 'A second opinion does remove some careless answers. But both read the same lines from the same service, so they share the same gap, and can agree on the same wrong cause. Two answers from one piece of evidence are still one piece of evidence.',
      },
    ],
  },
  q2: {
    prompt: `Since about 10:45, a parcel service tells many shops “delivery date unknown” when they book. \`booking\` asks \`routing\` for the date over gRPC, with a deadline of 400 ms. If it gets no usable answer, it books the parcel anyway, without a date. This is what you can see:

\`\`\`text
                                 10:00      11:30
booking   bookings/s                 9          9
booking   errors                  0.1%       0.1%
booking   booked without a date   0.3%        21%
booking   p99                   310 ms     300 ms
routing   p99, measured itself   85 ms      80 ms
routing   processor                35%        33%
routing   copies                     8          8

10:45  routing  release c77e, on all copies
\`\`\`

An agent has read the error lines of \`booking\` and answers: “Release c77e made \`routing\` slower, so calls run into the deadline. Raise the deadline from 400 ms to 800 ms. Confidence: high.”

Every booking leaves one event, with the zone, size, versions, the copy of \`routing\` that answered, and the reason why the date is missing. You also have traces and profiles.

What do you think of the agent’s answer? Which signal do you open first, and why? Say what each possible result would mean, and what you would do about the harm.`,
    modelAnswer: `**The agent’s answer does not fit its own table.** If 21% of the bookings waited for the full deadline, each of them would need at least 400 ms. Then the p99 of \`booking\` could not be 300 ms. It even fell a little. So these calls end **quickly**, and without a usable date. A longer deadline would change nothing. The agent may still be right about the release: the time fits. The time alone is not proof, but it is a good reason to test it.

**The harm first.** Parcels are booked, but shops see no date. \`routing\` was released at the minute when it began, and going back is quick. I check that the release did not change stored data, keep one example of a bad trace, and roll back. My prediction: the share without a date falls to 0.3% within a few minutes. If it does not, the release is ruled out, and I have lost little.

**First signal: the events of \`booking\`,** grouped, for bookings without a date since 10:45. One query for each field, and always beside the number of all bookings in that group.

| Group by | If I see | It means |
| --- | --- | --- |
| Reason | “deadline” | The agent was right after all, and the p99 is measured wrongly |
| Reason | “no route”, or a similar answer | \`routing\` answers, and says no. The question becomes: for which parcels? |
| Reason | “cannot read the reply” | The new version changed the format, and \`booking\` does not understand it |
| Zone or size | One group at 100%, the others at 0.3% | The new version does not know this group: a rule or a table is missing |
| Copy of \`routing\` | One or two copies at 100% | Bad copies. With 8 copies that would give 12.5% or 25%, so 21% does not fit well |
| Nothing stands out | 21% everywhere | It depends on something that is not on the event. Then I compare traces |

**Why events first?** The open question is what the failing bookings have in common, and why they have no date. The events hold both for all of them, and a query takes seconds.

**Why not a trace first?** One trace shows one booking. I would see the reason, but not whether zone, size or copy matters. It is my second step: one bad and one good booking from the group that the events point to.

**Why not a profile?** Nothing is busy and nothing is slow. There is no time to explain.

**Then back to the agent,** with the groups, both traces and the diff of c77e. I ask for the claim, what speaks against it, and a test that fails for this reason before anybody repairs it.

**What I would add.** An alert on the share of bookings without a date. The error rate stayed at 0.1%, because a booking without a date counts as a success.`,
    rubric: [
      {
        id: 'refutes',
        criterion:
          'Shows that the agent’s cause does not fit: 21% of calls at a deadline of 400 ms would push the p99 of `booking` to 400 ms or more.',
        points: 2,
      },
      {
        id: 'events',
        criterion:
          'Opens the events of `booking` first, grouped by reason and by fields such as zone, size and copy.',
        points: 2,
      },
      {
        id: 'meaning',
        criterion:
          'Says what at least three possible results would mean, for example a refused group, an unreadable reply or a bad copy.',
        points: 2,
      },
      {
        id: 'harm',
        criterion:
          'Stops the harm with a rollback of `routing`, and writes a prediction that would confirm or rule out the release.',
        points: 2,
      },
      {
        id: 'second',
        criterion:
          'Explains why a trace comes second and a profile does not help, because nothing is slow or busy.',
        points: 1,
      },
      {
        id: 'gap',
        criterion:
          'Notices that a booking without a date counts as a success, and adds a signal for it.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `You review a pull request that a coding agent wrote for \`notifications\`. Today, a person who expects three parcels receives three messages. The new code waits up to 15 minutes, and then sends one message for all parcels of the same phone number. The change has unit tests for the grouping. For telemetry it has this:

\`\`\`text
14 new log lines, such as "entering groupMessages" and "group created for +44 7700 900123"
1 counter:  messages_sent_total, with the label "phone"
0 new fields on the existing event for each message
\`\`\`

The service sends 200,000 messages a day. Decide which telemetry must be in this pull request before you accept it, and what has to go. How do you test it? What do you check in the first hours after the release? And what will you hand to an agent if somebody writes “I never got my message”?`,
    modelAnswer: `**I start with the question that is missing.** How will we know that it works? Fewer messages for the same parcels. How will we know that it does not? A parcel that no message mentions, or a message that comes too late. The first is the dangerous one, because nothing fails: a parcel can wait in a group for ever, without any error.

**What has to go.**

- **The phone number,** in the log line and in the label. It is personal data. As a label it also creates one series for each customer, which makes the metric expensive.
- **The 14 lines.** “Entering groupMessages” answers no question. One event for each message replaces them.

**What must be added, in this pull request.**

- **Fields on the event for each message:** number of parcels, how long the oldest one waited, why the group was closed (time was up, or it was full), the version, and an internal ID of the group.
- **The parcel numbers** in that event, so that I can go from a complaint to the message. They are not the person’s name, but they lead to one, so access and retention stay limited.
- **Two counters without personal labels:** parcels that came in, and parcels that were sent. Over an hour the two must be equal, except for those that still wait.
- **The age of the oldest parcel that waits,** as a gauge. The limit is 15 minutes. At 20, somebody has to know.
- **Links to the traces** of the parcels, because one message now belongs to several requests.

**How I test it.** One test puts in three parcels, moves the clock by 15 minutes, and compares the whole event, so that a phone number in it would fail the test. A second one lets the provider fail, and expects the parcels to be counted as waiting, and not as sent. I remove one field once, to see the first test fail.

**The first hours.** I release to 10% of the phone numbers, and compare the two versions in the same hours: messages for each parcel, share of failures, and the waiting time. A look after ten minutes is useless here, since the first groups close after 15. I look after one hour, and once more during the evening peak. Then I ask for whom it is worse: people with one parcel now wait 15 minutes for nothing. That may be a reason to change the design.

**For the agent, if somebody complains:** the parcel number and not the phone number, the time window, all events for this parcel, one parcel from the same hour that worked, the changes of that day including settings of the provider, the code at the running version, and what we do not know: whether the phone received it. It reads from a view without personal data. Its answer is a hypothesis, and I ask what would prove it wrong.

**What I accept.** Two more counters, a gauge and larger events cost a little for 200,000 messages a day. In return I may delete 14 lines for each message.`,
    rubric: [
      {
        id: 'question',
        criterion:
          'Starts from how success and failure would look, and names the silent failure: a parcel that waits or is never mentioned.',
        points: 2,
      },
      {
        id: 'personal',
        criterion:
          'Removes the phone number from log and label, for privacy and for the number of series.',
        points: 2,
      },
      {
        id: 'fields',
        criterion:
          'Adds fields for each message that answer the question, such as number of parcels, waiting time and reason for closing.',
        points: 2,
      },
      {
        id: 'balance',
        criterion:
          'Has a check that no parcel is lost: parcels in against parcels sent, or the age of the oldest waiting parcel.',
        points: 1,
      },
      {
        id: 'verify',
        criterion:
          'Tests the telemetry, and compares versions in production after a time that is longer than the 15 minutes of waiting.',
        points: 2,
      },
      {
        id: 'agent',
        criterion:
          'Prepares evidence for an agent without personal data, with a case that worked and the changes, and treats its answer as a hypothesis.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
