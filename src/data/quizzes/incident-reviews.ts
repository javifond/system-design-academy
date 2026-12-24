import type { Quiz } from '../schemas';

export default {
  lesson: 'incident-reviews',
  q1: {
    prompt:
      'A company held 14 reviews in the last year. They are careful and free of blame, and they produced 96 actions, of which 21 are done. Nobody has time for the other 75. In five of the 14 incidents, a changed setting went to all servers at once without a check, but each review describes its own setting and its own repair. The next quarter has room for about four larger improvements. What do you do first?',
    options: [
      {
        id: 'A',
        text: 'Give each of the 75 open actions a new date, and send the overdue ones to the head of engineering every Monday.',
        correct: false,
        why: 'Following up is right, and someone with power over priorities should see what is late. But 75 actions do not fit into a quarter with room for four. The list would produce new dates and quick, easy closures, and the five incidents with the same weakness would still look like five different problems.',
      },
      {
        id: 'B',
        text: 'Read the 14 reviews side by side, choose the four changes that cover most of them, and openly close the rest.',
        correct: true,
        why: 'One review shows one evening, and 14 show the system. Read together, five of them point to one strong guardrail: every setting is checked and goes to a few servers first. The cost is honest: many actions are closed with a written “we accept this risk”, and one of them may be missed later. That is better than 75 promises that nobody believes.',
      },
      {
        id: 'C',
        text: 'Hold every review within 24 hours, with all the people involved in one room, while their memory is still fresh.',
        correct: false,
        why: 'Fresh memory gives better facts, so an early date is a good habit. But the facts are not the problem here, since the reviews are careful. They fail after the meeting. Faster reviews would add actions to a list that is not being worked on.',
      },
      {
        id: 'D',
        text: 'Ask “why?” five times in every review until one root cause is left, and give that cause the highest priority.',
        correct: false,
        why: 'It makes the list shorter, and one clear priority is attractive. But the chain follows one path and drops the other contributing causes. It also looks at each incident alone, so it would find five separate root causes and miss what they share.',
      },
    ],
  },
  q2: {
    prompt: `You lead the review of yesterday’s incident at a ticket shop. For half an hour, customers could not choose seats. \`checkout\` calls \`seats\`, which reads from \`seats-db\`. Each of the 20 copies of \`seats\` keeps a pool of database connections, and closes every connection when it is 30 minutes old.

The draft says: “**Root cause: release 8d2 of \`seats\`. Fixed by the rollback at 10:24.**” This is the evidence so far:

\`\`\`text
time      source              what it says
09:40     release tool        seats 8d2 on 10 of 20 copies, 7c9 stays on 10
10:00:48  checkout log        first failed call to seats
10:01:20  seats-db log        failover to the second server complete
10:02     metric, 1 minute    checkout errors 18%
10:09     alert               checkout errors above 5%
10:12     metric              checkout errors 12%
10:22     metric              checkout errors 6%
10:24     chat, release tool  rollback begins, all copies on 7c9
10:32     metric              checkout errors 0.1%
\`\`\`

\`seats\` writes one event for each request, with the version, the copy and the error. You also have traces and continuous profiles.

What in this evidence speaks against the draft? Which signal do you open first, and what would each possible result mean? What do you do with the first two lines after 10:00, and what do you write in the timeline before you know more?`,
    modelAnswer: `**Two things speak against the draft.**

- **The start.** 8d2 had been running on half of the copies for 20 minutes without errors. They began at the same time as the failover of the database.
- **The end.** Errors fell from 18% to 12% to 6% *before* the rollback began. A rollback at 10:24 cannot explain that. Another explanation fits the line well: old connections to the wrong server, which disappear one by one as they reach 30 minutes. The last ones would be gone soon after 10:31.

So the release may be innocent, or it may be one of two contributing causes. The table cannot decide, because both versions were running.

**First: the events of \`seats\`, from 09:40 to 10:35.** I count the share of failed requests for each version and each minute, and look at the kind of error. That separates the explanations, because each version had half of the copies at the same time.

| Result | What it would mean |
| --- | --- |
| Both versions fail equally | The failover alone was enough. The release has nothing to do with it. The rollback can only have shortened the end, because restarted copies open new connections |
| Only 8d2 fails, from the failover on | Two contributing causes. 8d2 handles a lost connection worse than 7c9, and the failover showed it |
| Only 8d2 fails, and already before the failover | The draft is right about the release, and I have to explain why the metric missed it |
| A few copies fail, of both versions | Neither. I look at what these copies share, such as a zone or a server |

The error text helps too. “Connection refused” or “read-only” points to the old database server, and an exception in our own code points to the release.

**Why not a trace or a profile first?** One failed trace would show that the call to the database failed. All explanations say that. I would open one afterwards, to see the connection being used again. A profile shows where processor time goes, and this is not about processor time.

**The two lines after 10:00.** The first failed call is 32 seconds *before* the end of the failover. That is no contradiction. The log line says “complete”, so the failover began earlier, and I look for its first line. The two times also come from two clocks. I do not move a line. I look for one clock that saw both, for example the errors that \`seats\` logged, and I note the difference.

**What I write for now.** The facts, each with its source. In the column for interpretation: “release 8d2, suspected by on-call”, and “failover, possible”. No root cause. And two findings that hold in any case: the alert came about eight minutes after the first error, and a planned or automatic failover of the database hurt customers for half an hour.`,
    rubric: [
      {
        id: 'before-rollback',
        criterion:
          'Notices that errors were already falling before the rollback, so the rollback cannot explain the recovery.',
        points: 2,
      },
      {
        id: 'start',
        criterion:
          'Notices that 8d2 ran for 20 minutes without errors, and that they began with the failover.',
        points: 1,
      },
      {
        id: 'events-first',
        criterion:
          'Opens the events of `seats` first and groups failures by version, because both versions ran at the same time.',
        points: 2,
      },
      {
        id: 'results',
        criterion:
          'Says what at least three results would mean, including that release and failover may both contribute.',
        points: 2,
      },
      {
        id: 'clocks',
        criterion:
          'Does not move the lines at 10:00:48 and 10:01:20. Names different clocks or the earlier start of the failover, and looks for one clock that saw both.',
        points: 2,
      },
      {
        id: 'no-cause',
        criterion:
          'Keeps suspicion apart from fact in the timeline, and names no root cause for now.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `An energy company reads its customers’ meters by radio. Every night, a job called \`import-readings\` loads the file with the readings, and bills are made from them once a month.

For nine nights, almost no readings were loaded, because a supplier had renamed a column in the file. The job skipped every row that it could not read, and ended with success. A customer noticed that her graph was flat. 48,000 customers were affected, and 2,100 got a bill that was estimated without saying so.

The review produced these proposals:

1. Send an alert when the job fails.
2. Send an alert when the number of loaded rows is unusual.
3. Stop the job if more than a small share of the rows cannot be read.
4. A person looks at the file every morning.
5. Ask the supplier to announce every change by email.
6. Write one log line for each skipped row, at level \`ERROR\`.
7. Measure for each customer how old the last reading is, and watch the share that is too old.
8. Rewrite the job in a streaming system.
9. Train the team in the supplier’s format.

You have two weeks and two engineers. Which do you choose, in which order, and why? How do you test each one? Say what you reject, and what your choice will still not see.`,
    modelAnswer: `**I choose three: 3, 7 and a sharper version of 2.** First the one that stops the harm at its source, then the one that sees what customers feel.

**First, number 3: the job refuses a bad file.** It counts the rows that it cannot read. If they are more than 1% of the file, it loads nothing and ends as failed. This is the strongest action, because nobody has to remember anything. The number is a guess to begin with. I look at the last 90 nights, take the worst normal one, and stay clearly above it.
*Test:* the real file of the first bad night, kept as test data. Today the job accepts it, so the test is red. After the change it is green.

**Second, number 7: the age of the last reading.** This is what the customer sees, and it does not care about the reason: an empty file, a job that never started, a broken radio. I store the share of customers whose last reading is older than two days, as one metric without a customer label. The customer number stays in an event, so that I can ask who. An alert opens a ticket when the share is clearly above normal. It does not wake anybody, because bills are monthly and the morning is early enough.
*Test:* in the test environment, I skip the import for three days, and the ticket must arrive.

**Third, number 2, but compared with what we expect.** “Unusual” is vague. We know how many meters there are, so the job reports loaded rows and expected rows. This finds a file that is short but correct, which number 3 lets through. It is a small addition once number 3 is there.
*Test:* a correct file with half of the meters.

Each has one owner and a date within the two weeks. There is also a repair that is not a guardrail: the 2,100 customers hear from us, and get a correct bill.

**What I reject, and why.**

- **1** alone would have been silent, because the job never failed. With number 3 it becomes useful, and I include it there.
- **4, 5 and 9** depend on people who remember, every day, for years. I would ask the supplier anyway, and not rely on it.
- **6** would write tens of thousands of \`ERROR\` lines a night that nobody reads. One line with the number of skipped rows and three examples is better.
- **8** is a project of months. A streaming system could skip rows just as silently.

**What I still do not see.** Readings that arrive on time and are wrong, for example in another unit. The rows are readable, their number is right and their age is fine. I write that down as an open risk, with a possible next step: compare each reading with the customer’s usual range.`,
    rubric: [
      {
        id: 'refuse',
        criterion:
          'Chooses the refusal of a bad file as a strong action, because it depends on nobody’s memory.',
        points: 2,
      },
      {
        id: 'age',
        criterion:
          'Measures what the customer sees, the age of the last reading, which works whatever the cause is.',
        points: 2,
      },
      {
        id: 'silent',
        criterion:
          'Explains that an alert on a failed job would have been silent, because the job ended with success.',
        points: 1,
      },
      {
        id: 'tests',
        criterion:
          'Gives a test for each chosen action, and uses the real bad file or an equivalent one that fails today.',
        points: 2,
      },
      {
        id: 'rejects',
        criterion:
          'Limits the list, and gives reasons for what is rejected, such as training, daily checks or the rewrite.',
        points: 2,
      },
      {
        id: 'blind-spot',
        criterion:
          'Names something that stays invisible, such as readings that are on time and wrong.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
