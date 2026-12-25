import type { Quiz } from '../schemas';

export default {
  lesson: 'monkey-testing',
  q1: {
    prompt:
      'A company runs parcel lockers. At night, 25 random users work on its staging system for eight hours. Its rules, such as “no parcel is in two lockers”, are checked by reading all 400,000 rows, which takes 2 seconds. The team wants at least 200,000 steps a night. When a rule breaks, it wants to know which steps came just before. A parcel that is in two lockers for one minute is also a failure. What do you choose?',
    options: [
      {
        id: 'A',
        text: 'Run all the rules once, at the end of the night, on the final state, and keep the recorded steps for the search.',
        correct: false,
        why: 'It costs 2 seconds, and leaves the whole night for steps. It finds damage that stays, and the recorded steps would allow a search afterwards. But a parcel that was in two lockers for one minute is in one again by the morning. And if a rule is broken at the end, any of 200,000 steps may have done it.',
      },
      {
        id: 'B',
        text: 'Keep the full check after every single step, with one user, and do as many steps as fit into the eight hours.',
        correct: false,
        why: 'Every failure would be tied to exactly one step, which is the best possible report. But eight hours are 28,800 seconds, so at most 14,400 full checks fit, far below 200,000 steps. And with a single user, two people never reach for the same locker at once.',
      },
      {
        id: 'C',
        text: 'Check the status and the duration of each answer, and read the rows only when one of the answers looks strange.',
        correct: false,
        why: 'This is nearly free, and it finds crashes and slow routes at full speed. But two correct-looking answers can put one parcel into two lockers, and then no answer looks strange. The most expensive failures would be the ones that nobody reads about.',
      },
      {
        id: 'D',
        text: 'After each step, check the rules on the rows that it touched, and check everything after every 1,000 steps.',
        correct: true,
        why: 'The small check reads a few rows, so it fits after each step, and it catches short failures in the rows that a step was meant to change. The 200 full checks take 400 seconds in all. The price: damage to a row that the step should not have touched is noticed up to 1,000 steps late, and missed if it repairs itself before.',
      },
    ],
  },
  q2: {
    prompt: `A chain of gyms sells single classes in its app. Members book and pay in one step, and can cancel free of charge until an hour before the class. Last month three members wrote the same thing: “It was still loading, so I cancelled on my tablet. I was charged, and I am on the list of the class.”

The team suspects a race while the payment is open. It builds a random user and runs it on two nights in staging, with the same seed. On Tuesday the fake payment provider is slowed down.

\`\`\`text
                                       Monday     Tuesday
payment provider answers after          0.2 s       4.0 s
members at once                            40          40
minutes                                    30          30
requests                               72,000      40,900
  bookings with payment                14,400       8,180
  cancellations                         7,200       4,090
  refused, because the order was wrong  5,040       2,860
most requests open at the same time        40          40
rules checked after each step              all         all
rules broken                                0           0
\`\`\`

One rule says: “Nobody is charged for a class that they cancelled.” The core of the random user is this:

\`\`\`ts
await Promise.all(
  members.map(async (member) => {
    for (const step of stepsFor(member)) {
      await pause(member);
      const answer = await send(member, step);
      await checkRules(member, step, answer);
    }
  }),
);
\`\`\`

The report ends: “No race found, even with a slow provider. We suggest closing the three complaints.” Do you agree? Say what the two nights show and do not show, how you confirm your main suspicion, what else it could be, and what you change.`,
    modelAnswer: `**I do not agree.** The random user cannot produce the case in the complaints. Each member sends a step, **waits for its answer**, and only then takes the next step. So nobody ever cancels while their own payment is open. All three complaints describe exactly that, with a second device.

**What does not fit in the report.**

- Requests fell by 43%, from 72,000 to 40,900, with the same members and the same time. A user who does not wait would send about as many as before. The members spend Tuesday waiting for the provider.
- With 40 members, at most 40 requests were open. That is one for each member, on both nights. A second device would push it above 40.
- The slow provider made the window 20 times as wide. It did not help, because nothing was sent into it.

**How I confirm it, in this order.**

1. From the recorded steps, I count the cancellations that were sent between the start and the end of a payment **of the same member**. I expect exactly 0 of 11,290. This takes minutes, and needs no new run.
2. I write the three steps by hand: book, hold the provider’s answer back, cancel, let it answer. If the member is charged, the race is proven.

**What the two nights do show.** Something real, and I say so. Up to 40 members were active at once, so races **between** members were possible, such as two people and the last place. The order within one member was tested without overlap. The refusals show that wrong orders were tried and refused.

**What else it could be.**

| Other explanation | What speaks against it, or how I check |
| --- | --- |
| The delay was not active | The fall in requests shows that it was |
| The rule itself is broken and never fails | Possible. I charge a cancelled booking on purpose in staging, and the rule must fail |
| The real cause is another one, such as a retry of the charge | Possible. The hand-written steps decide, and I read the payment history of the three members |

**What I change.** Each member gets two independent streams of steps, for two devices, and neither waits for the other. The report gets a new line: cancellations during an open payment. **If it is 0, the run is invalid, not green.** Then I repeat Tuesday’s run.

**And the complaints stay open.** The three members get their money back now. That does not depend on the test.`,
    rubric: [
      {
        id: 'waits',
        criterion:
          'Finds the main cause: each member waits for its answer, so no step is sent while the member’s own payment is open.',
        points: 3,
      },
      {
        id: 'evidence',
        criterion:
          'Supports it with the numbers: 43% fewer requests, or never more than 40 open requests for 40 members.',
        points: 2,
      },
      {
        id: 'confirm',
        criterion:
          'Confirms it cheaply, by counting overlaps in the recorded steps or with a small test that holds the payment open.',
        points: 2,
      },
      {
        id: 'proves',
        criterion: 'Says what the clean nights do show, such as races between different members.',
        points: 1,
      },
      {
        id: 'others',
        criterion:
          'Names another possible explanation, such as a rule that can never fail, and how to check it.',
        points: 1,
      },
      {
        id: 'change',
        criterion:
          'Lets one member act from two devices, and makes the number of overlaps a condition for a valid run.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `A marketplace for used bicycles holds the buyer’s money until the bicycle has arrived. A sale goes through these states:

\`\`\`text
offered → reserved → paid → sent → received → closed
\`\`\`

A buyer or a seller can cancel until the bicycle is sent. After \`received\`, the buyer has two days to complain before the seller gets the money. A partner prints the shipping labels. It usually answers in half a second, and on some Mondays in 20 seconds. Buyers use a website, and sellers mostly a phone app that also works offline and sends its changes later.

Six engineers have two weeks to build a random user. Staging has fake versions of the bank and of the label partner, and the team shares it with nobody. Each change must pass the pipeline within ten minutes.

Design it. Say who the random users are, which rules you check, which fault you add, what you record, what runs when, and what happens with the results. What do you leave out?`,
    modelAnswer: `**The aim in one sentence:** find orders of events in which money or a bicycle ends up in the wrong place, and turn each into a small test.

**The random users.** They come in pairs, a buyer and a seller **for the same sale**, because the interesting orders lie between the two. The seller also has a second kind of device: a phone that collects its changes for a while and then sends them, late. The model is the list of states above, with who may do what. One step in ten ignores it. Time is under our control: the two days are two seconds, or else no sale ever reaches \`closed\`.

**The rules, checked after every step.**

1. Money held + money paid out + money returned = money received, for each sale.
2. The seller is paid at most once, and never before the two days are over, or while a complaint is open.
3. A cancelled sale has no valid shipping label.
4. A bicycle belongs to at most one open sale.
5. A state changes only along the allowed steps.

Rule 1 matters most. It needs no knowledge of the code, and whatever goes wrong with money touches it.

**The fault.** One: the label partner answers after 20 seconds. This has happened, and the wait lies between \`paid\` and \`sent\`, exactly where both sides may still cancel. The bank gets its own run later. Two faults at once could not be explained.

**What I record.** The seed, the version, the settings, and every step with start, end, user, device and answer. The fake label partner can also hold an answer until a signal comes, to repeat a failure exactly.

**What runs when.**

| When | What | Blocks |
| --- | --- | --- |
| Each change | All shrunk failures so far, plus two minutes of random steps in memory with a fixed seed | Yes |
| Each night | Two hours on staging, with the slow partner and a new seed | No. A broken rule becomes a finding with an owner in the morning |
| Before a release | The last night run must be clean, or its findings decided by a person | Yes |

A new seed does not block a change, because it would stop somebody whose change has nothing to do with it.

**The results.** Before the first run we write down what is expected: “label not ready yet” on that one route, while the fault is on. The rest is grouped. A broken rule about money comes first, even if it happened once. Each finding is shrunk, and stays as a test.

**How I know that it works.** The report counts sales in each state, and refusals. In the first week we remove one check in staging on purpose, and the run has to find it.

**What I leave out.** The website and the app’s screens: with two weeks I go through the API, and imitate the offline phone there. Load. The real partner, which is not ours to test. And the claim that no race is left: a clean month means that these users, with this fault, broke none of five rules.`,
    rubric: [
      {
        id: 'users',
        criterion:
          'Lets buyer and seller act on the same sale, includes the late changes of the offline app, and uses a model with some forbidden steps.',
        points: 2,
      },
      {
        id: 'rules',
        criterion:
          'Names at least three rules about money, labels or bicycles that hold after every step and are not taken from the code.',
        points: 3,
      },
      {
        id: 'fault',
        criterion:
          'Adds one fault, the slow label partner, and says why the wait matters while both sides can still cancel.',
        points: 1,
      },
      {
        id: 'record',
        criterion: 'Records more than the seed, and has a way to repeat a failure exactly.',
        points: 1,
      },
      {
        id: 'when',
        criterion:
          'Separates a short repeatable run for each change from a long nightly run, and says what blocks.',
        points: 2,
      },
      {
        id: 'limits',
        criterion:
          'Says what is left out, and how the team will notice that the random user itself does not work.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
