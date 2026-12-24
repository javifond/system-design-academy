import type { Quiz } from '../schemas';

export default {
  lesson: 'monitoring-and-incident-response',
  q1: {
    prompt:
      'At 14:00 an alert says that the key of a nightly report job is being used from an unknown address. It is downloading customer files, about 200 a minute. The job runs at 02:00. The key can read all customer files, and also a settings file that holds six other secrets. Copying the access log and the details of the key takes three minutes. What do you do first?',
    options: [
      {
        id: 'A',
        text: 'Watch the downloads for an hour, so that you know which customers are affected before the intruder notices you.',
        correct: false,
        why: 'Knowing the scope matters, and an intruder who is cut off does change behaviour. But the access log records the scope anyway, and an hour costs 12,000 more files. Watching suits specialists who control what the intruder can reach, with a yes from the lawyers.',
      },
      {
        id: 'B',
        text: 'Create a new key, move the report job to it and test the job, then revoke the old key so that nothing breaks.',
        correct: false,
        why: 'This is the right order for a planned rotation, or for a leaked key that nobody is using yet. Here somebody is using it now. The job does not need a key for another twelve hours, so the care protects nothing while files leave.',
      },
      {
        id: 'C',
        text: 'Rotate the six other secrets, since they open more systems than this key does, and then come back to the key.',
        correct: false,
        why: 'The six secrets must be rotated today, because the key could read them. But as long as the key works, the intruder can keep downloading, and may read the new secrets from the same file.',
      },
      {
        id: 'D',
        text: 'Copy the log and the details of the key, revoke it with everything made from it, then rotate the six secrets.',
        correct: true,
        why: 'Three minutes, about 600 files, buy a record that you cannot make again. Then the loss stops. The six secrets come next, because they could have been read. The cost is a report job that must get a new key before 02:00, which is easy. If the copy took an hour, you would revoke first.',
      },
    ],
  },
  q2: {
    prompt: `A support tool can export all of a customer’s invoices. \`requireSupport\` checks correctly that the user is signed in as support. The body parser accepts up to 100 KB. \`audit.append\` sends one line of text to the audit service, which stores it in a file that nobody can edit. The service refuses any line over 8 KB, and the call then throws an error. Investigators read the file line by line.

\`\`\`ts
app.post('/export', requireSupport, async (req, res) => {
  const { companyId, reason } = req.body;
  const file = await exporter.build(companyId);
  res.json({ url: file.url });

  const time = new Date().toISOString();
  audit
    .append(
      \`\${time} user=\${req.user.id} action=export \` +
        \`company=\${companyId} reason=\${reason}\`,
    )
    .catch(() => {});
});
\`\`\`

Somebody controls the session of one support colleague, sam. How could they export data and leave no trace, and how could they put the blame on another colleague, dana? Fix the code, and say what your fix does not cover.`,
    modelAnswer: `**The flaw.** The export happens first, and the record is an afterthought. If the record fails, \`catch(() => {})\` hides it. And \`reason\` is free text that goes into a line of plain text.

**Exploit 1: no trace.** Send a reason that is longer than 8 KB:

\`\`\`json
{ "companyId": "4471", "reason": "aaaa… 9,000 letters" }
\`\`\`

The parser accepts it. The file is built and the link is returned. Then the audit service refuses the line, and the error is swallowed. The thief can repeat this for every customer, and the audit log stays empty. A locked log does not help, because the entry never reached it. The same gap opens by itself whenever the audit service is down.

**Exploit 2: blame dana.** Put a line break in the reason:

\`\`\`json
{
  "companyId": "4471",
  "reason": "ticket 12\\n<time> user=dana action=export …"
}
\`\`\`

where \`<time>\` is any believable time, and the rest copies the format of a real line, with company 9002.

The file now holds two lines, and the second says that dana exported company 9002. This is **log injection**. Nobody can remove the false line, because the file cannot be edited.

**The fix.** Check the input, write a structured entry **before** the action, and stop if it cannot be written.

\`\`\`ts
const Body = z.object({
  companyId: z.string().regex(/^\\d{1,10}$/),
  reason: z.string().trim().min(5).max(200),
});

app.post('/export', requireSupport, async (req, res) => {
  const body = Body.safeParse(req.body);
  if (!body.success) return res.sendStatus(400);

  const entry = {
    actor: req.user.id,
    action: 'customer.export',
    company: body.data.companyId,
    reason: body.data.reason,
  };
  const log = (result: string) =>
    audit.append(
      JSON.stringify({
        time: new Date().toISOString(),
        ...entry,
        result,
      }),
    );

  try {
    await log('started');
  } catch {
    // No record, no export.
    return res.sendStatus(503);
  }

  try {
    const { companyId } = body.data;
    const file = await exporter.build(companyId);
    await log('ready');
    res.json({ url: file.url });
  } catch {
    // "started" without "ready" is a sign to look.
    res.sendStatus(500);
  }
});
\`\`\`

\`JSON.stringify\` turns a line break into \`\\n\` inside the value, so one entry is always one line. The limit of 200 characters keeps every entry far below 8 KB. Somebody is told when the audit service refuses a line or goes silent.

**Tests that play the attacker:** a reason of 9,000 letters gets 400 and no file. A reason with a line break makes one entry, by sam. With the audit service switched off, the export gets 503.

**The trade-off.** Support cannot export while the audit service is down. I accept that for an export of customer data. I would not do it for every page view: there, the entry can wait in a queue.

**What it does not cover.** The thief can still export with a believable reason. They now leave a trace, so the next layers are a limit on exports per hour, an alert, and a way to end the session quickly. The export link must also expire. And somebody who takes over the service itself can still write false entries.`,
    rubric: [
      {
        id: 'no-trace',
        criterion:
          'Shows that a reason over 8 KB makes the audit call fail after the export has been delivered, and that the error is swallowed.',
        points: 2,
      },
      {
        id: 'injection',
        criterion:
          'Shows a line break in `reason` that creates a false entry in the name of dana, and calls it log injection.',
        points: 2,
      },
      {
        id: 'order',
        criterion:
          'Writes the entry before the export, and refuses the export when the entry cannot be written.',
        points: 2,
      },
      {
        id: 'structured',
        criterion:
          'Uses structured entries from a real encoder, and limits the length of the reason.',
        points: 2,
      },
      {
        id: 'trade-off',
        criterion:
          'Names the price: no exports while the audit service is down, and why that is right here and not for every action.',
        points: 1,
      },
      {
        id: 'limits',
        criterion:
          'Says what is left, such as an export with a believable reason, and adds a limit, an alert or a quick way to end the session.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A learning platform serves 900 schools in the European Union, with 300,000 pupils and 25,000 teachers. Teachers sign in 40,000 times a day, and you expect about one of those to be somebody with a stolen password. Last year, a thief read the notes on 60 pupils over six weeks, and a parent noticed first. There are twelve engineers, two on call, and no security team. A supplier offers a detector that catches 95% of stolen sign-ins and wrongly flags 0.5% of honest ones. Would you use it, and how? Then design the logging, three alerts, and the response to one stolen teacher account, up to the review.',
    modelAnswer: `**The detector, in numbers.** 0.5% of 40,000 is 200 false flags a day, and about one is real. So roughly **1 flag in 200** is a thief. At ten minutes each, that is 33 hours of work a day for two people. If it pages somebody, it will be muted within a week.

**My position: I use it, and it never pages anybody.** A flagged sign-in must pass a second factor. For 200 of 40,000 sign-ins that is a small nuisance, and most thieves stop there. If the price is high, I would rather spend the money on a second factor for all teachers, which does not depend on a guess.

**Logging.**

- Each entry names the teacher, the pupil, the action, the time with its offset, the address, a hash of the session and the result. If support acts for a teacher, it names both.
- **Reads of pupil notes are logged.** Last year’s thief only read. The names of the records go in, and never the notes themselves, passwords or tokens.
- Entries go to a separate account that the application can add to and not change. They are kept for 13 months, since the last case ran for six weeks and was found late.
- An alarm fires if entries stop for ten minutes during school hours.

**Three alerts, from the threats.**

| What we see | First action |
|---|---|
| A teacher opens a false pupil that we planted in every school | End the sessions, phone the school |
| One session opens notes on 40 pupils outside the teacher’s classes in an hour | End the session, ask for a new sign-in |
| New mail address or second factor, then an export within a day | Hold the export, phone the school |

Each has a test that plays the attack. The first is almost free of false alarms, and I would build it first.

**The response to one stolen account.**

1. The person on call declares it and leads. The second person changes the system. Somebody from the school team talks to people. One of them writes the notes.
2. **Save** the session list and the log of this account. It takes minutes.
3. **Cut:** end all sessions and tokens, then reset the password and the second factor. The reset alone may leave the thief’s session alive.
4. **Look for new doors:** a changed mail address, a new token, a forwarding rule, a second account.
5. **Scope:** list each pupil whose notes were opened since the first strange sign-in, not since the alert. Where the log cannot tell, assume that it was read.
6. **Call the lawyer the same day.** The schools decide how pupils’ data is used, so we are probably their processor, and must tell them without undue delay. Under the GDPR, they then have 72 hours, where feasible, to tell the authority, unless a risk to people is unlikely. Notes on children may well mean a high risk, and then the families must be told too.
7. **Tell the school** what was read, what we do not know, what we did, and when we call again.
8. **Watch** for the old session and password for the next months.

**The review,** within two weeks: how did each step make sense at the time? The thief lasted six weeks last year because nobody could see reads. That is a gap in the system, not a mistake by a teacher. We leave with a few actions, each with an owner, a date and a test, and add the threat to the threat model.

**The trade-off.** A log of each read costs storage, and it records how teachers work. So few people may search it, each search is itself logged, and it is not used to judge teachers. I accept that cost, because without it, we could only tell 900 schools that we do not know.`,
    rubric: [
      {
        id: 'base-rate',
        criterion:
          'Works out about 200 false flags a day for one real one, and concludes that it must not page people.',
        points: 2,
      },
      {
        id: 'position',
        criterion:
          'Takes a clear position on the detector, such as using it to ask for a second factor.',
        points: 1,
      },
      {
        id: 'logging',
        criterion:
          'Logs reads of pupil data with the right fields, leaves out secrets, and keeps the log out of the reach of the application.',
        points: 2,
      },
      {
        id: 'alerts',
        criterion:
          'Gives three alerts that come from threats, each with a first action, and at least one with very few false alarms.',
        points: 1,
      },
      {
        id: 'contain',
        criterion:
          'Saves cheap evidence, ends sessions and not only the password, and looks for what the thief left behind.',
        points: 2,
      },
      {
        id: 'notify',
        criterion:
          'Calls the lawyers early, tells the schools without delay, and is honest about what the log cannot show.',
        points: 1,
      },
      {
        id: 'review',
        criterion:
          'Ends with a blameless review that has owned actions and updates the threat model.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
