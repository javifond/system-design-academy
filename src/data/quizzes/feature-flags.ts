import type { Quiz } from '../schemas';

export default {
  lesson: 'feature-flags',
  q1: {
    prompt:
      'An airline releases a new way to calculate baggage fees behind a flag, at 10% of customers. The web layer, the booking service and the receipt service each ask the flag library with the same customer ID. Each one fetches the rules every 60 seconds. After every change of the percentage, support hears from a few customers whose receipt shows a different fee from the page. Which change helps most?',
    options: [
      {
        id: 'A',
        text: 'Let the web layer ask once for each booking, store the answer with the booking, and pass it to the other two services.',
        correct: true,
        why: 'One decision cannot disagree with itself, and the receipt stays right however long the booking takes. The cost is a field in the calls and in the booking. Switching the flag off no longer changes bookings that have begun, so you must decide what happens to those.',
      },
      {
        id: 'B',
        text: 'Put all three services on one shared cache of the rules, so that they always read the same version of the flag.',
        correct: false,
        why: 'At any one moment the services now agree, which removes the difference between copies. But the receipt is written later than the page, and the rules can change in between. The cache is also a new part that all three need.',
      },
      {
        id: 'C',
        text: 'Change the percentage only at night, in one step from 10% to 100%, so that very few customers are booking meanwhile.',
        correct: false,
        why: 'Fewer customers would meet a change, and there would be only one. But it gives up the gradual rollout, which was the reason for the flag, and the few bookings at night can still be wrong. It hides the fault and makes the release riskier.',
      },
      {
        id: 'D',
        text: 'Let all three services fetch the rules every two seconds, so that a change of the percentage reaches them almost together.',
        correct: false,
        why: 'It makes the window much shorter, and a kill switch gets faster too. But a window is left, and a booking that takes ten minutes still crosses a change of the rules. You would have fewer complaints of a kind that is harder to reproduce.',
      },
    ],
  },
  q2: {
    prompt: `A concert ticket shop takes payments through a bank. Its flag service is run by another team. Today at 15:00 a large sale begins, so traffic is rising. At 14:25 one payment in three fails.

\`\`\`ts
// pay.ts, running on every pay pod
const v2 = await flags.getBooleanValue(
  'payments.bank-v2',
  false,
  { targetingKey: order.id },
);
return v2 ? chargeV2(order) : chargeV1(order);
\`\`\`

\`\`\`text
flag      payments.bank-v2
created   4 March, by a person who left in May
rules     100% on, since 2 April
\`\`\`

\`\`\`text
14:02 pay-1..6 flags: fetch failed (timeout)
14:02 pay-1..6 flags: using rules from 14:01
14:20 autoscaler: pay 6 -> 9 pods
14:21 pay-7..9 flags: fetch failed (timeout)
14:21 pay-7..9 ready
14:22 pay-7 POST bank/v1/charge 410 Gone
14:22 pay-3 POST bank/v2/charge 200
14:23 pay-9 POST bank/v1/charge 410 Gone
\`\`\`

The bank’s documentation says that version 1 of its API was closed on 30 June. A colleague wants to restart all nine pods, “to get a clean state”.

Explain the cause, including why exactly one payment in three fails. What would the restart do? What do you do first, and what do you do before 15:00? Then give the lasting fix.`,
    modelAnswer: `**The cause.** The flag service has been unreachable since 14:02. Pods 1 to 6 still have the rules from 14:01 in memory, so they answer “on” and use version 2. Pods 7 to 9 started during the outage. They have no rules, so the library returns the default from the code, which is \`false\`. They call version 1, which the bank closed on 30 June, and get \`410 Gone\`.

Three of nine pods do this, and traffic is spread evenly, so 3 / 9 = one payment in three fails.

The outage only revealed the fault. The default \`false\` was right in March, when version 1 was the safe choice. It has been wrong since 30 June. Any new pod during any flag outage would have done this.

**The restart** would make it worse. The six healthy pods would lose the rules in their memory, start without any, and use version 1 as well. Every payment would fail.

**First action.** Take pods 7 to 9 out of traffic and stop the autoscaler from adding or replacing \`pay\` pods. Do not touch 1 to 6. I check that six pods can carry the present load. They did until 14:20. Payments work again within a minute or so.

**Before 15:00.** Six pods may not be enough for the sale, and I do not want to depend on the other team’s repair. So I release a version with the default \`true\`. It is one word, and a second person reviews it. New pods from this version work with or without the flag service. I start one, see a \`200\` from version 2, then replace the others gradually, and turn the autoscaler on again.

A \`410\` means that the bank refused the request, so those customers were not charged. They can be asked to pay again. I check a few against the bank’s records first.

**The lasting fix.**

1. **Finish the flag.** Delete \`chargeV1\`, the flag check and its tests, then archive the flag and never use the name again. It was finished in April.
2. **Give every flag an owner and an end date,** with a daily check that fails when the date has passed. This flag’s owner left in May, and nobody inherited it.
3. **Let a pod start without the flag service.** Ship a recent copy of the rules with each release, or keep one nearby.
4. **Alert on defaults.** Count evaluations that end in an error. An alert at 14:02 would have given us 19 minutes before the first bad pod was ready.
5. **Test the bad day.** One test run in which every flag has its fallback would have called version 1, and failed, any day since 30 June.

**What this does not cover.** With a copy of the rules, a pod can still act on old ones. For a kill switch that was used after the copy was made, that is a real risk, so an emergency needs a second way to switch off.`,
    rubric: [
      {
        id: 'default',
        criterion:
          'Finds that the new pods have no rules, so they get the default `false` and call the closed version 1.',
        points: 2,
      },
      {
        id: 'third',
        criterion:
          'Explains the share: pods 1 to 6 use rules in memory, and three of nine pods fail.',
        points: 1,
      },
      {
        id: 'restart',
        criterion: 'Says that restarting all pods would make every payment fail.',
        points: 1,
      },
      {
        id: 'first',
        criterion:
          'First removes the new pods from traffic and stops scaling, without touching the healthy ones.',
        points: 2,
      },
      {
        id: 'before-sale',
        criterion:
          'Releases a version with the right default, or without the old path, so that the service can grow before the sale.',
        points: 1,
      },
      {
        id: 'finish',
        criterion:
          'Removes the finished flag and the old path, and adds an owner and an end date that something checks.',
        points: 2,
      },
      {
        id: 'resilience',
        criterion:
          'Makes the next outage harmless: rules available at start, an alert on errors, or a test with all fallbacks.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A company runs appointment booking for 400 clinics and 1.2 million patients, through a web page and a mobile app. It wants to replace the engine that offers free times. The new engine writes bookings to a new table. If the old and the new engine work on the same clinic at the same time, two patients can get the same time. The flag service sends new rules to servers within 60 seconds. There are already 140 flags: 52 have been at 100% for more than three months, and 9 have no owner. Design the release of the new engine with flags: who gets it and in which steps, how you switch it off and what that does not undo, and what happens when the flag service is down. Then say what you do about the 140 flags.',
    modelAnswer: `**The unit is the clinic, not the patient.** This is the main decision. If I took 5% of patients, almost every clinic would have both engines at once, and they could sell the same time twice. So the hash uses the flag key and the clinic ID, and each clinic is wholly on one engine.

**The steps.** 4 clinics (1%), 20 (5%), 100 (25%), 400. The first four are not drawn by the hash. I ask clinics that agree to it and have a phone contact. Four clinics give little data, so a step lasts at least one full week, because clinics have weekly patterns. What to measure and when to stop is a rollout question: double bookings, failed bookings and time to answer, compared with clinics on the old engine.

**One decision.** The booking service decides, once for each request, on the server. The app and the web page do not ask. The app shows the times that it receives, so old versions work too, and nothing flickers.

**Changing a clinic is a short procedure, not only a flag.** Rules arrive within 60 seconds, not at one moment. For up to a minute some servers would use the old engine for a clinic and others the new one. That is exactly the dangerous case. So the engine for each clinic is a value in the booking database. Each booking reads it in the same transaction, with a lock that the change must also take. The flag only starts the change. The old table, where both engines write, also has a unique rule on clinic, practitioner and start time, so a mistake becomes an error, not two patients at the door. Before a clinic is switched on, and each time it is switched on again, its existing bookings are copied to the new table under the same lock. Otherwise the new engine would offer times that are already taken.

**Going back.** Switching off sends *new* bookings to the old engine. It does not move the bookings that are already in the new table. If the old engine cannot see them, it offers those times again. So during the whole rollout the new engine also writes each booking to the old table, in the same transaction. Then off is safe within a minute. What it does not undo: messages already sent to patients, and any double booking that has already happened. For those I need a report and a person who calls.

I practise it with the first four clinics: on, off, on, before the second step. The clinic support team may switch off without asking. Switching on needs two people.

**When the flag service is down.** Running servers keep their rules, and new servers start from a copy that is shipped with them. Because the engine for a clinic is in our own database, an outage changes nothing for the clinics. It only stops the rollout. If the clinic’s value cannot be read, we do not guess an engine. We show “please call”, because the wrong one is worse than a short delay.

**The end.** The flag gets an owner and a date when it is created: two weeks after the last clinic. Then the old engine, the double writing and the flag are removed, in that order.

**The 140 flags.** 52 + 9 is at most 61 flags, and some may be in both groups.

1. The 9 without an owner first. Each gets a team this week, because nobody can judge or switch them today.
2. The 52 at 100%: some may be kill switches, and those are renamed as such and tested. The others are removed, about 5 a week, so roughly one quarter. An agent can write each removal, and the owning team reviews it.
3. A rule from today: a flag needs a kind, an owner and a date, and a team with an overdue flag cannot add another.

I start with the flags inside booking. They share code with the new engine, and each on/off flag there doubles the number of states to test.

**The trade-off.** One engine for each clinic, and writing to two tables, make the release slower and add work that we later throw away. In return, going back is safe at every step. With a flag per patient I could be faster, and I could not go back without checking every booking.`,
    rubric: [
      {
        id: 'unit',
        criterion: 'Assigns by clinic, not by patient, and gives the double booking as the reason.',
        points: 2,
      },
      {
        id: 'steps',
        criterion:
          'Gives steps in numbers of clinics, and says how long a step lasts or why four clinics prove little.',
        points: 1,
      },
      {
        id: 'window',
        criterion:
          'Handles the 60 seconds in which servers disagree, with one source of truth or a lock, and not only the flag.',
        points: 2,
      },
      {
        id: 'undo',
        criterion:
          'Says what switching off does not undo, and keeps the bookings of the new engine visible to the old one.',
        points: 2,
      },
      {
        id: 'outage',
        criterion:
          'Decides what happens when the flag service is down, and does not let a default choose the engine.',
        points: 1,
      },
      {
        id: 'debt',
        criterion:
          'Sorts the existing flags: owners first, then removes finished ones at a stated pace, and keeps real kill switches.',
        points: 1,
      },
      {
        id: 'trade-off',
        criterion: 'Gives the new flag an end date, and names what the safer design costs.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
