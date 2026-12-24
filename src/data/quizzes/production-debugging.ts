import type { Quiz } from '../schemas';

export default {
  lesson: 'production-debugging',
  q1: {
    prompt:
      'A shop for concert tickets takes 200 payments a minute. Since 20:05, 30% of the payments fail, on all servers and for all kinds of customer. Between 19:20 and 20:00, three changes reached every server: a release of `payments`, new settings for the connection pool, and a flag for a new fraud check, switched on for everybody. Each can be undone in about five minutes, and none of them changed stored data. A quick look at the errors shows only “timeout”. What do you do next?',
    options: [
      {
        id: 'A',
        text: 'Set one failing server aside with its logs, undo all three changes at once, and then bring them back one by one on 5% of the traffic.',
        correct: true,
        why: 'About 60 customers a minute are failing, and all three steps back are quick and safe. So the harm ends after one step, whichever change it was, even if two of them only fail together. The price is a harder search afterwards. The server that you kept, and the slow return on a small share, pay for that.',
      },
      {
        id: 'B',
        text: 'Undo one change, wait ten minutes for the numbers to settle, and go on with the next one until the change that caused it is known.',
        correct: false,
        why: 'One change at a time gives the clearest answer, and it is the right rule when nobody is suffering. Here each round takes 15 minutes, so the third one ends after 45 minutes, and costs up to 2,700 failed payments. Do this search after the harm has stopped.',
      },
      {
        id: 'C',
        text: 'Undo the release of `payments` only, because it is the largest of the three changes and it touches the code that is now failing.',
        correct: false,
        why: 'It is a sensible first suspect, and acting on the most likely cause can be right if the other steps are risky. But a timeout fits a small pool or a slow fraud check just as well. If the guess is wrong, customers pay for another round, and you had no reason to take that risk.',
      },
      {
        id: 'D',
        text: 'Leave all three changes in place until a trace shows where the time goes, because undoing them would destroy the evidence.',
        correct: false,
        why: 'The worry is right: a rollback does remove the running fault, and a trace is a good tool here. But one server and a few saved traces keep enough of it. Letting 30% of the payments fail to protect evidence puts the investigation before the customers.',
      },
    ],
  },
  q2: {
    prompt: `It is 20:25, in the evening peak of a parcel service. Since 20:05, some tracking pages answer with a \`500\`. The service \`tracking\` runs in 8 copies, and each gets the same share of the traffic. It reads from PostgreSQL. This is what you have:

\`\`\`text
tracking page, last 10 minutes
  requests   14,400
  500         1,790   (12.4%)
  p50        110 ms   (yesterday: 110 ms)
  database    38% processor, normal

changes today
  14:02   tracking   release 5c1e, on all 8 copies by 14:20
  19:50   tracking   flag eta-on-page: from 0% to 12% of visitors
  20:04   platform   one server replaced, one tracking copy moved to the new one
\`\`\`

Every request leaves one event with its result, the name of the copy, the flags, the shop, the version and the trace ID. You also have metrics without those fields, traces and profiles.

Write the problem in one line. Which signal do you open first, and why that one? Name at least three hypotheses, and say what each would look like in that signal, and what you would do next.`,
    modelAnswer: `**The problem.** Since 20:05, about 1 tracking page in 8 fails with a \`500\`. The other pages are as fast as yesterday, so the rest of the service and the database look healthy. I do not know yet who is affected.

**First: the events, grouped by copy and by flag.** The share is a clue, but it fits two suspects at once. One copy of 8 is 12.5%, and the flag is on for 12%. The measured 12.4% is too close to both to decide. The time does not decide either: 20:04 fits better, but a flag from 19:50 can need 15 minutes, for example until a cached value expires. So I need the signal that holds both fields for all failures. Only the events do.

**What each hypothesis would look like.**

| Hypothesis | In the events | Next step |
| --- | --- | --- |
| The copy on the new server is broken | Nearly all failures have one copy name, and that copy fails for visitors with and without the flag | Take it out of traffic, keep it running, look at its logs and its connections |
| The new flag breaks the page | All 8 copies fail equally, and nearly every failure has the flag on | Switch the flag off, keep some trace IDs |
| One part of the data is bad, for example a shop | Failures are spread over copies and flags, and share a shop or a depot | Read one trace, and ask who changed the data |
| The release from 14:02 | Spread over everything, as all copies have it | Less likely: it ran well for almost six hours. Then I look for what began at 20:05 |

**What the numbers already exclude.** The flag and the new server cannot be guilty *only together*. That would hit 12% of 12.5%, which is 1.5% of the pages, and not 12.4%.

**Why not the others first?** The metrics have no copy, flag or shop, so they can only repeat that it is 12%. A trace of one failed page shows which step fails, and that is my second step. But one failed page has *some* copy and perhaps the flag, and I cannot see from one example whether that matters. A profile shows busy code, and nothing here is slow or busy.

**The harm.** This check takes a minute, so I do it first. If it is not clear after five, I switch the flag off *and* take the new copy out. Seven copies must carry the peak, so I look at their load before that. Both steps are safe to undo, and I note the time of each.

**Then I test it.** If I took out one copy, I expect the failures to fall to about zero. If they fall only by half, there is a second fault.`,
    rubric: [
      {
        id: 'one-line',
        criterion:
          'States the problem in one line, with the start, the share and what is not affected.',
        points: 1,
      },
      {
        id: 'events-first',
        criterion:
          'Opens the events first, grouped by copy and by flag, because only they hold both fields for all failures.',
        points: 2,
      },
      {
        id: 'share',
        criterion:
          'Notices that 1 copy in 8 and a flag for 12% both fit the measured share, so the share cannot decide.',
        points: 2,
      },
      {
        id: 'predictions',
        criterion:
          'Gives at least three hypotheses, and says what the events would show for each, and what follows.',
        points: 3,
      },
      {
        id: 'other-signals',
        criterion: 'Explains why metrics, a single trace or a profile are a worse start here.',
        points: 1,
      },
      {
        id: 'harm',
        criterion:
          'Has a safe way to stop the harm if the check is not clear soon, such as the flag off and the copy out of traffic.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A company with eight teams has had an incident of 70 minutes. For 50 of them, people asked each other in chat: “Did anybody change something?” The answer was a setting of the load balancer, changed by hand by somebody who was in a meeting and did not read the chat. Releases are recorded today. Flags, settings, database permissions and changes by suppliers are not, or each in its own tool. You have one week. What do you record, where do people see it, and should any of it send an alert? Say what you leave out, and how you would know that it works.',
    modelAnswer: `**The question that I want to answer** is: what changed in the two hours before the incident, anywhere? It should take one minute and no conversation.

**One list for all changes.** Each entry is a small event with the same fields:

- the time when it began, and when it had reached everything, because a slow rollout has two times;
- the kind: release, flag, setting, permission, data job, supplier;
- the target: the same service names as in the telemetry;
- the old and the new value, or a link to them, without secrets;
- who or what did it, and how to undo it.

**The machines write it, not the people.** A form that people fill in is empty on the day when it matters. So this week I connect the places where changes happen: the release pipeline, the flag service, and the repository for settings and permissions. For the load balancer I take away the right to change it by hand. In an emergency it is still possible, and that access writes an entry itself.

**Where people see it.**

- As vertical lines on the graphs of each service, for its own changes and for those of the services that it calls.
- As one page, sorted by time, for everything. In this incident the change was outside the services, so a page for each team would have missed it.
- The version and the active flags are also on every event of the services. The list says what changed. Only the events can say whether the failures follow it.

**Alerts: no.** A change is not harm. With eight teams there may be 50 a day, and nobody would read the messages after a week. The alert stays on what users feel, and it carries a link to the list for the last two hours. One exception goes to a ticket and wakes nobody: a setting in production that differs from the repository.

**What I leave out.** Automatic guesses about which change is guilty. The list will always contain something shortly before the start, and a machine that points at it makes the first idea stronger. I also leave out most changes by suppliers. I subscribe to the status pages of the two that matter most, and accept the gap.

**How I know that it works.** In the second week a colleague changes a harmless setting in the test environment, and does not tell the engineer on duty. That person must find it from the list, in under two minutes. After each real incident I ask whether the change was in the list. If not, that source is the next to connect.

**The trade-off.** Taking away changes by hand makes some fixes a few minutes slower. I accept that, since it would have saved 50 minutes here.`,
    rubric: [
      {
        id: 'one-list',
        criterion:
          'Puts releases, flags, settings and permissions into one list with common fields, including time, target and author.',
        points: 2,
      },
      {
        id: 'automatic',
        criterion:
          'Lets the tools write the entries, and closes or records the way of changing things by hand.',
        points: 2,
      },
      {
        id: 'visible',
        criterion:
          'Shows changes on the graphs and on one page for the whole company, not only for each team.',
        points: 2,
      },
      {
        id: 'telemetry',
        criterion:
          'Puts version and flags on the events too, so that failures can be compared with and without a change.',
        points: 1,
      },
      {
        id: 'no-alert',
        criterion:
          'Does not wake people for changes, and gives a reason. The alert on user harm links to the list.',
        points: 2,
      },
      {
        id: 'limits',
        criterion:
          'Names what is left out, and tests the list with a change that nobody announced.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
