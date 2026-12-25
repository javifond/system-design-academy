import type { Quiz } from '../schemas';

export default {
  lesson: 'attack-simulation',
  q1: {
    prompt:
      'A service for electronic signatures has 30 engineers. Two of them share the phone for security alerts. A program performs 12 harmless signs of an attack each week, at random times. All 12 raise an alert, and each alert rings the phone, by day or night. There are about three real alerts a week. After five weeks, both engineers close alerts within seconds, because “it is always the test”. What do you change?',
    options: [
      {
        id: 'A',
        text: 'Let the detection system recognise the ID of the test and stop these alerts there, so that the phone rings for real events only.',
        correct: false,
        why: 'The nights are quiet again at once, and it is a change of one line. But the way from the alerting system to the phone is then never tested, nor is the person. And whoever sends an event with such an ID is ignored, so the exception is a hole of its own.',
      },
      {
        id: 'B',
        text: 'Keep all 12 on the phone, but perform them on Tuesdays between 14:00 and 15:00, and tell both engineers about it beforehand.',
        correct: false,
        why: 'Every link is still used each week, nobody is woken up, and faults are found in working hours. But people who are waiting for an alert show nothing about how they react to one. And during that hour a real alert is taken for a test.',
      },
      {
        id: 'C',
        text: 'Let a program check all 12 up to the sent alert and close them. One of them, chosen at random, rings unannounced.',
        correct: true,
        why: 'All rules are still proven each week, up to the alerting system. The phone rings about four times, of which three are real, so it is worth looking. The price: the last link of each single sign is tested only about every twelve weeks, and the program that closes alerts needs a strict match by time, account and rule.',
      },
      {
        id: 'D',
        text: 'Perform the 12 signs once a quarter instead of once a week, and leave everything else as it is, including the way to the phone.',
        correct: false,
        why: 'It is honest: the full way is tested, with people, and the load falls from 12 a week to about one. If the rules hardly ever changed, this could be enough. But a rule that breaks the day after the test stays broken for up to three months, and nobody knows.',
      },
    ],
  },
  q2: {
    prompt: `A savings app performs ten harmless signs of an attack every Thursday at 03:10. For eleven weeks, all ten have raised their alerts. On Thursday afternoon, customers report transfers that they did not make. Somebody had tried stolen passwords between 12:38 and 12:52, from three addresses, and got into 14 accounts. There was a rule for exactly this, and the simulation had tested it that same night.

\`\`\`text
failed sign-ins                     simulation    attack
                                    Thu 03:10     Thu 12:38 to 12:52
written by the service              60            1,900
found in the store today            60            1,900
time from event to store            20 s          8 to 11 min
rule, run by hand today over
  that hour                         matches       matches
runs of the rule on that day        on time       on time
alerts                              1             0
\`\`\`

This is the rule. It runs every five minutes:

\`\`\`sql
SELECT address, count(*) FROM signin_events
WHERE result = 'failed'
  AND event_time > now() - interval '5 minutes'
GROUP BY address
HAVING count(*) >= 20;
\`\`\`

Why was there no alert, although the simulation was green? How do you confirm it, what else was possible, and what do you change?`,
    modelAnswer: `**First, the customers.** This is an incident. End all sessions of the 14 accounts, hold their transfers, and look for more accounts with a success from the three addresses. The question about the rule comes second.

**Which link broke?** Recorded: yes, 1,900. Stored: yes, 1,900. So the break is between the stored event and the alert.

**The cause: the events arrived after the rule had looked.** The rule asks for events whose \`event_time\` is within the last five minutes. At noon, an event needed at least eight minutes to reach the store. When it arrived, it was already three minutes too old, and each later run looked at an even later window. **No run could ever see one of the 1,900.** At 03:10 the delay was 20 seconds, so the rule saw nearly everything.

Run by hand today, over the whole hour, the rule matches, because by now all events are there. That is why it looks healthy.

**The simulation was right, and it tested another situation:** a quiet night. It proved the rule, and not the rule at peak load.

**How I confirm it.**

1. For the 1,900 events, compare the event’s time with the time of its arrival. Repeat each run of that Thursday with only the events that had arrived by then. I expect zero rows every time.
2. Perform the harmless sign at 12:30 on a normal day. I expect no alert.

**What else was possible.**

| Other explanation | What speaks against it |
| --- | --- |
| The limit of 20 was not reached | 1,900 from three addresses in 14 minutes is about 45 a minute for each, so over 200 in five minutes |
| The rule was off or failed | It ran on time all day |
| The alert was muted | The history would show a match without a message. I check that there was no match |
| Another field or format | The same rule matches the same events today |

**What I change.**

- **The rule** selects by time of arrival, or looks back 30 minutes and reports each address once. The second is simpler, and works as long as the delay stays below 30 minutes.
- **The delay** gets an alert of its own. A rule can be no better than the age of its data.
- **The path:** security events no longer wait behind the ordinary logs of the noon peak.
- **The simulation** runs at random times, also at the peak, and its report shows the delay.
- **The other rules.** They were probably written from the same template. I run each over the last 90 days as a whole, and compare the matches with the alerts that were sent. Each difference is something that we missed.`,
    rubric: [
      {
        id: 'link',
        criterion:
          'Uses the numbers to rule out recording and storing, and places the break between the store and the alert.',
        points: 2,
      },
      {
        id: 'late-events',
        criterion:
          'Explains that events arrived 8 to 11 minutes late, so a window of five minutes by event time never contained them.',
        points: 3,
      },
      {
        id: 'why-green',
        criterion:
          'Explains why the simulation at 03:10 and the run by hand both succeed: short delay, and all events present today.',
        points: 1,
      },
      {
        id: 'confirm',
        criterion:
          'Confirms it by comparing event time with arrival time, or by a harmless sign at the noon peak.',
        points: 1,
      },
      {
        id: 'alternatives',
        criterion:
          'Names another explanation, such as the limit, a muted alert or a stopped rule, and says what speaks against it.',
        points: 1,
      },
      {
        id: 'repair',
        criterion:
          'Repairs the window, watches the delay, and moves the simulation to random times that include the peak. Checks the other rules too.',
        points: 2,
      },
    ],
  },
  q3: {
    prompt: `A platform for dental appointments serves 900 practices. It has 60 engineers and no security team. Four engineers take turns with the phone. This is the situation:

| | |
| --- | --- |
| Rules in the SIEM | 22, from the supplier’s package, switched on two years ago |
| Alerts in those two years | 3, all false |
| Staging | Writes its logs to local files. It is not connected to the SIEM |
| Security events | Sign-ins and changes of rights. Reading a patient’s record is not recorded |
| Time | One engineer for six weeks |

A large customer asks: “Do you test whether you would notice an attack?” The head of sales proposes an unannounced red team exercise against production, so that the answer can be yes.

What do you do in the six weeks? Say which signs you would test and where, how you keep it harmless, what you tell the customer, and how you know in a year that it still works.`,
    modelAnswer: `**Not the red team exercise yet.** I can predict its result: reading records is not recorded, and nobody knows whether the 22 rules work. It would cost a lot and tell us what we know, in production, with real patients’ data. It becomes useful after the basics.

**Weeks 1 and 2: make the chain exist.**

- Staging gets the same path to the SIEM as production, with a field for the environment, and the same rules from the same repository. Otherwise a test there proves nothing about the rules that count.
- Reading a patient’s record becomes a security event. For this company it is the most important one, and it is missing.

**Weeks 3 and 4: five signs, taken from our own threats.**

| Harmless sign, invented practice and patients | Why this one |
| --- | --- |
| 40 failed sign-ins to 40 accounts from one address | The most common attack |
| One account opens 80 patient records in ten minutes | The worst loss |
| A practice asks for another practice’s patients, and is refused | A rule of our business. No package has it |
| A new administrator, made at night | How somebody stays |
| The log of a test service goes silent | How somebody hides |

For each I write down six facts: happened, recorded, stored, matched, alerted, seen. I expect most to fail, and the first link that failed is the task.

**Week 5: repair, and look at the 22 rules.** Each rule gets an example event from our own systems. If nobody can say what would trigger it, or what to do then, it is switched off. Eight rules with an owner are better than 22 without.

**Week 6: one event in production.** We create one practice that belongs to us, with invented patients. One sign, once, with written permission from the head of engineering and the owner of the data. The person on the phone knows that this can happen, and not when.

**Harmless means:** invented accounts and records, an ID on everything, a low rate, one person who can stop it, and a clean-up that is checked. We ask the legal team first, because this is health data.

**What I tell the customer:** “Until now, we did not. Since this quarter, we test five signs every week in a separate environment, and one in production each quarter. This is the result of the last run, with the two gaps that are still open and their dates.” That is a stronger answer than a yes.

**In a year:** the simulation runs weekly, at random times. Each rule shows when it was last seen to work, and counts as broken after 30 days. An alarm outside the SIEM fires if the weekly report does not come. Then I would buy the red team exercise.

**What this leaves open:** five signs are not all signs, four people cannot watch every night with full attention, and we still have to look for the flaws themselves.`,
    rubric: [
      {
        id: 'order',
        criterion:
          'Postpones the red team exercise with a reason: the basics are missing, so its result is known, and it would touch real patients’ data.',
        points: 2,
      },
      {
        id: 'same-path',
        criterion:
          'Connects staging to the same path and rules as production, and says that a test proves little otherwise.',
        points: 2,
      },
      {
        id: 'signs',
        criterion:
          'Chooses a few signs from the threats of this company, including the reading of records, which must first be recorded.',
        points: 2,
      },
      {
        id: 'harmless',
        criterion:
          'Keeps it harmless: invented data, permission, an ID, someone who can stop it, and a clean-up.',
        points: 1,
      },
      {
        id: 'customer',
        criterion: 'Gives the customer an honest answer, with open gaps and dates.',
        points: 1,
      },
      {
        id: 'year',
        criterion:
          'Keeps it alive: repeated runs, a date for each rule when it last worked, and an alarm if the simulation stops.',
        points: 2,
      },
    ],
  },
} satisfies Quiz;
