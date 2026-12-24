import type { Quiz } from '../schemas';

export default {
  lesson: 'agent-loop',
  q1: {
    prompt:
      'An agent asks a tool to create an invoice. The request reaches the billing service, but the connection times out before the answer arrives. The tool returns “Timeout” to the model. What is the best design for this moment?',
    options: [
      {
        id: 'A',
        text: 'Retry the same request automatically up to three times, because a timeout is a short outage.',
        correct: false,
        why: 'A timeout does not say whether the invoice was created. Retrying a request that creates something, with no protection, can create two or three invoices.',
      },
      {
        id: 'B',
        text: 'Pass “Timeout” to the model and let it decide, because the model has the most context.',
        correct: false,
        why: 'The model knows less than the billing service does: it cannot tell whether the invoice exists. It will probably call the tool again, which is the same unsafe retry, with extra cost.',
      },
      {
        id: 'C',
        text: 'Send an idempotency key made from the run and the step, retry with the same key a few times, then report the result.',
        correct: true,
        why: 'With the key, the billing service can recognise a repeat and return the first invoice, so a retry is safe whether or not the first request worked. The transport handles the outage, and the model sees one clear result.',
      },
      {
        id: 'D',
        text: 'End the run and ask a person to check, because money is involved.',
        correct: false,
        why: 'It is safe, but it stops a run for something a key and a retry can settle. Keep people for failures that code cannot resolve, such as when the retries also fail.',
      },
    ],
  },
  q2: {
    prompt:
      'You are shown the end of a trace. Step 41: the agent edits `parser.ts`; tests go from 3 failures to 2. Step 42: it edits `lexer.ts`; 3 failures. Step 43: it reverts `lexer.ts` and edits `parser.ts`; 2 failures. Step 44: it edits `lexer.ts` again; 3 failures. This continues to step 180, when the reply has the stop reason `max_tokens` and ends in the middle of a sentence. The harness records the run as a success. List everything that is wrong with the harness, and design the fixes.',
    modelAnswer: `**1. No rule for lack of progress.** The run alternates between two states from step 42. A check for repeated calls may miss it, because each edit can differ a little.

- **Fix:** compare states. Record the set of failing tests after each edit. If the same set comes back a second or third time with nothing better in between, stop.

**2. No useful limit.** 180 steps ran, most of them after progress had ended.

- **Fix:** limits on steps, cost and time, set a little above the longest successful runs.

**3. The stop reason was ignored.** \`max_tokens\` means that the reply was cut off. The harness saw a reply with no tool call and called it finished.

- **Fix:** handle each stop reason by name. A cut-off reply is continued or retried with a higher limit, never accepted.

**4. Success was never checked.** Two or three tests were failing the whole time.

- **Fix:** success means that the harness ran the tests and they passed. The model’s last message does not decide.

**5. The best state was lost.** The run ends on whichever edit came last, which may be the one with three failures.

- **Fix:** commit after each improvement. When the run stops, go back to the best commit.

**What happens after the stop.** Two things may break the circle: tell the model what it has been doing (“You have alternated between these two edits four times; the parser fix breaks the lexer test”), and allow one more attempt with that fact in view. If it returns to the same state, hand over to a person with the best commit, the two failing tests and a summary of both attempts.

**Why the model did not notice.** Each step looks sensible by itself. The pattern is visible only across steps, and the harness is the part that sees all of them.`,
    rubric: [
      {
        id: 'cycle',
        criterion:
          'Sees the alternation between two states, and detects it by comparing state, such as failing tests, instead of exact calls.',
        points: 2,
      },
      {
        id: 'stop-reason',
        criterion:
          'Explains that `max_tokens` means a cut-off reply, and must not count as finished.',
        points: 2,
      },
      {
        id: 'verify',
        criterion: 'Defines success as tests run by the harness, not as a reply with no tool call.',
        points: 2,
      },
      {
        id: 'limits',
        criterion: 'Adds limits on steps, cost or time, with a basis for the values.',
        points: 1,
      },
      {
        id: 'best-state',
        criterion: 'Keeps the best state with commits or checkpoints, and returns to it.',
        points: 2,
      },
      {
        id: 'handover',
        criterion: 'Says what a person or a new run receives when the run stops.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Design the loop for an agent that migrates 400 customer accounts from an old billing system to a new one, unattended, over a weekend. For each account it reads the old record, resolves differences in format, creates the new record, and emails the customer. Cover the loop itself, limits, handling of each kind of failure, checkpoints, and what happens if the machine restarts at account 217.',
    modelAnswer: `**Shape.** Most of this is known in advance, so code runs the outer loop over accounts, and a model is used only inside one step: resolving differences in format. Each account is its own small run with a fresh context. That keeps input small, and one strange account cannot confuse the next 200.

**For each account:**

1. Code reads the old record.
2. The model proposes the new record as structured data. It has a read-only tool for looking up related data, and no tool for writing.
3. Code checks the proposal: required fields, matching totals, valid currency. If a check fails, the message goes back to the model, twice at most.
4. Code creates the new record, with the old account number as the idempotency key.
5. Code reads the new record back, and compares it.
6. Code queues the email, with a key made from the account and the type of email.

The two irreversible-looking steps are in code. The email comes last, because it cannot be taken back.

**Limits.** For each account: 10 steps, 5 minutes and a small spending cap. For the whole job: a total cost, an end time, and a stop when more than 5% of accounts, or 10 in a row, have failed. Many failures in a row mean that something shared is broken, and carrying on only makes more work.

**Failures.**

- **Short outage of either system:** the transport retries with backoff, a few times.
- **The proposal fails a check:** back to the model with the exact message.
- **Still failing, or a case it is unsure about:** put the account on a list for a person, and go on to the next.
- **Expired credential or budget reached:** stop the whole job and alert.

**Checkpoints.** A table with one row for each account: waiting, proposed, created, checked, emailed, or needs a person. Each change is saved before the next step starts.

**Restart at account 217.** Read the table. Accounts 1 to 216 have a final status, so they are skipped. For 217, look in the new system: the record may have been created without the table being updated. If it exists, go on to the comparison. If it does not, start 217 again from the old record. The key protects against a second record, and the email key against a second message.

**Before the weekend.** Run 10 accounts and have a person read every one. Then 40. Then the rest.

**Trade-off.** Separate runs for each account repeat some setup, and the list for a person means that the job may not be fully finished on Monday. In exchange, no account can be migrated twice, and one failure costs one account.`,
    rubric: [
      {
        id: 'outer-loop',
        criterion:
          'Runs the known steps in code, and limits the model to the step that needs judgement.',
        points: 2,
      },
      {
        id: 'limits',
        criterion:
          'Sets limits for each account and for the whole job, including a stop when failures cluster.',
        points: 2,
      },
      {
        id: 'failures',
        criterion:
          'Separates outages, fixable errors and failures that need a person, and handles each differently.',
        points: 2,
      },
      {
        id: 'resume',
        criterion:
          'On restart, checks the real state of account 217 in the new system before acting.',
        points: 2,
      },
      {
        id: 'keys',
        criterion: 'Makes the create and the email safe to repeat, and puts the email last.',
        points: 2,
      },
      {
        id: 'pilot',
        criterion: 'Starts with a small batch that a person reviews.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
