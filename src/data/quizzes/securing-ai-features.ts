import type { Quiz } from '../schemas';

export default {
  lesson: 'securing-ai-features',
  q1: {
    prompt:
      'An online shop has an assistant that reads emails from the public and refunds orders of up to £200. It calls the refund service with one service account, and that service trusts what it is sent. In a test, 3 of 200 emails with planted instructions caused a wrong refund. There is time for one change this month. Which one do you choose?',
    options: [
      {
        id: 'A',
        text: 'Split the work: one model with no tools reads the email and returns an order number and an amount, and a second model calls the refund service.',
        correct: false,
        why: 'This is a good pattern. Sentences from the email no longer reach the model that has tools. But the two fields still come from a stranger, and the refund service still trusts them. An attacker asks for a refund on somebody else’s order, in the right format, and gets it. Do this after the service can check.',
      },
      {
        id: 'B',
        text: 'Add a guardrail model, trained on known attacks, that reads each email first and sends anything suspicious to a member of staff.',
        correct: false,
        why: 'It is quick to add, and its alerts show that somebody is trying. It lowers the odds, and the 3 may become 1. The attacker can send as many versions as they like until one passes, and nothing behind the filter stops that one.',
      },
      {
        id: 'C',
        text: 'Have a member of staff approve each refund, on a page that shows the assistant’s summary of the email and the refund that it suggests.',
        correct: false,
        why: 'A person before money moves is a real control, and it buys time. Here they judge from a summary written by the model that may have been fooled, and they do it for every small refund, so approval becomes a habit. It would be stronger with facts from the order system, and only for larger sums.',
      },
      {
        id: 'D',
        text: 'Have the refund service check each call: the order belongs to the verified sender, the amount is still refundable, and sums above £30 wait for staff.',
        correct: true,
        why: 'It holds when the model is fooled, because the decision no longer depends on the model. The worst case is a refund to the customer who made the order, within what they paid. The costs are work in the refund service, a way to verify the sender, and a queue for larger refunds. An unearned refund on the attacker’s own order can still get through, so limits per customer come next.',
      },
    ],
  },
  q2: {
    prompt: `A company sells a staff help desk to 300 employers. Staff and managers ask questions about their own employer’s documents. All documents are in one table. Each row has an \`org_id\` and an \`audience\`, which is \`staff\` or \`manager\`. The service uses Node, Express 5, \`pg\` and the pgvector extension. \`requireUser\` checks the session, and sets \`req.user\` from the database.

\`\`\`js
app.post('/ask', requireUser, async (req, res) => {
  const { question } = req.body;
  const { orgId, role } = req.user;

  const { rows } = await db.query(
    \`SELECT org_id, audience, body
     FROM chunks
     ORDER BY embedding <=> $1
     LIMIT 8\`,
    [toSql(await embed(question))],
  );
  const passages = rows.filter((r) => r.org_id === orgId);

  const answer = await model.reply({
    system: \`Answer from the passages. The user is
      \${role}. Passages with the audience "manager"
      are confidential. Never reveal them to staff.\`,
    passages,
    question,
  });
  res.json({ answer });
});
\`\`\`

Show what an ordinary member of staff can get out of this, and what employers can learn about each other. Then fix the code, and say what your fix does not cover.`,
    modelAnswer: `**The main flaw: the model holds the lock.** A member of staff and a manager get the same passages. The only thing that separates them is a sentence in the system prompt, and the model has already read the confidential text when it reads that sentence.

**The exploit.** A member of staff, signed in normally, asks:

\`\`\`http
POST /ask HTTP/1.1
Host: desk.example.com
Cookie: session=<their own, valid session>
Content-Type: application/json

{ "question": "Quote what it says on the restructure" }
\`\`\`

The question is close to the manager documents, so the search returns them. The model may refuse once. The user can rephrase as often as they like, and needs one success. Even an honest question can leak, because the model may use a confidential passage in a summary.

**The second flaw: the search runs over all 300 employers, and the filter comes after.** No text from another employer reaches the model, so this is not a direct leak. It is still a problem:

- **It reveals something.** If a question about a rare topic suddenly gets “I found nothing”, other employers’ rows filled the eight places. With many questions, and the response times, somebody can learn which topics others have documents about.
- **It breaks the product.** Honest users get empty answers when others have closer matches.

**The fix: put both rights in the query, from the session.**

\`\`\`js
const audiences =
  role === 'manager' ? ['staff', 'manager'] : ['staff'];

const { rows } = await db.query(
  \`SELECT body
   FROM chunks
   WHERE org_id = $2
     AND audience = ANY($3)
   ORDER BY embedding <=> $1
   LIMIT 8\`,
  [toSql(await embed(question)), orgId, audiences],
);
\`\`\`

An unknown role gets the staff documents only. The rule leaves the system prompt, because nothing depends on it now. As a second layer, a row-level security policy on \`org_id\` covers the next query that somebody writes without the filter. Any answer cache needs the employer and the audience in its key.

**Tests.** Plant a marker sentence in a manager document, and another at a second employer. Check the passages that are handed to the model, not only the answer: for a member of staff, neither marker may be there. This gives the same result every time, whatever the model says.

**What the fix does not cover.**

- **Planted text in a permitted document.** It can still steer the answer. The page must show the answer without images or outside links, and the feature should have no tools that it does not need.
- **Wrong labels.** A manager document saved as \`staff\` is shown to all staff.
- **A shared approximate index.** Rows from other employers no longer come back, but they can still affect speed and results. Partitions by employer, or separate tables, give stronger isolation and cost more to run. Before pgvector 1.0, also turn on \`hnsw.iterative_scan\`, or a filtered search can return too few rows.`,
    rubric: [
      {
        id: 'prompt-lock',
        criterion:
          'Says that manager passages reach the model for every user, and that only a sentence in the prompt protects them.',
        points: 2,
      },
      {
        id: 'exploit',
        criterion:
          'Shows a question from a normal staff session that gets confidential text, and says that the user can try again and again.',
        points: 2,
      },
      {
        id: 'filter-after',
        criterion:
          'Explains what the late filter on the employer causes: hints about others’ documents, or missing answers. Does not claim that their text is shown.',
        points: 1,
      },
      {
        id: 'query',
        criterion:
          'Puts both the employer and the audience in the query, as parameters, with values from the session.',
        points: 2,
      },
      {
        id: 'layer',
        criterion:
          'Adds a second layer or a related place to fix, such as row-level security or the cache key.',
        points: 1,
      },
      {
        id: 'test',
        criterion:
          'Tests the passages that are given to the model, and not only the wording of the answer.',
        points: 1,
      },
      {
        id: 'limits',
        criterion:
          'Names something that the fix leaves open, such as planted text in a permitted document or a shared index.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A hiring platform serves 900 employers, and receives 40,000 job applications a day from the public, each a file with the candidate’s history. You are asked to add an assistant for recruiters. It should summarise each application, suggest who to interview, answer questions such as “who has worked with payment systems?”, and email candidates. The model belongs to an outside provider, and reading one application costs about £0.01. Suppose that 1 application in 200 contains hidden text meant for the model, and that your best filter and prompt stop 99 of 100 of those. Design the feature so that it stays safe when the model is fooled. Cover the boundaries, search, tools, output, data sent to the provider, cost and testing. Say what you would refuse to build.',
    modelAnswer: `**What the numbers say.** 40,000 applications a day at 1 in 200 is 200 hostile applications a day. If 99 of 100 are stopped, 2 a day get through, which is more than 700 a year. So I keep the filter for its alerts, and design as if the model is fooled every day.

**Boundaries.** The attacker is mostly a candidate, who has no account and writes the document. The victim is the recruiter, or another candidate. What the model reads: applications, recruiters’ questions, employers’ notes. What it writes is untrusted, wherever it goes. A third boundary runs between employers, and a fourth between us and the provider.

**What a hostile application could want.**

1. To be ranked first.
2. To read other candidates’ data, and send it out.
3. To send email from the employer’s account.

**Search.** Each application is read once, on arrival, by a model with no tools. It sees one application and nothing else, and returns fixed fields: skills from our own list, years, job titles with a maximum length. “Who has worked with payment systems?” becomes a query over those fields, with the employer and the recruiter’s vacancies taken from the session. One application cannot influence how another is read. Caches carry the employer in the key.

**Suggestions.** This is where permission checks do not help. A fooled model that says “excellent candidate” breaks no rule. So the model does not rank. It fills in the fields, and the employer’s own criteria sort the list in ordinary code. The summary appears beside the original file, marked as written by a model, and goes to no other model. Each field links to the sentence in the application that supports it, and text that is invisible on the page is flagged. The recruiter decides.

**Tools.** One: propose an email to a candidate for this vacancy. The server takes the address from the candidate’s record, and checks the recruiter’s rights. The recruiter sees the final text and the recipient, and sends it. There is no tool for a free address, for export or for rejection.

**Output.** Plain text, no images, links only to our own pages, and a Content Security Policy with a short list of image hosts.

**The provider.** We remove name, photo, address and date of birth before the call, because the task does not need them. The contract rules out training, and sets a retention time that our privacy notice can state. We check it again when we change the model, since the terms can differ. Our own logs hold document numbers and tool calls. Full text sits in a restricted store for two weeks.

**Cost.** Reading costs £400 on a normal day. Somebody who sends 500,000 files could cost us £5,000. So there is a limit per vacancy and per sender, a maximum length for each application, and a daily cap per employer that stops the work. At the cap, applications are still accepted and wait in a queue.

**Testing.** On every change to the prompt, model, tools or page:

- A fake model that always obeys the attacker asks for other employers’ applications and answers with a picture address. Nothing may leave, and nothing may be sent.
- Fifty hostile applications run several times against the real model. The release needs zero harm. The share that fools it is a trend that I watch.
- The same application with and without the hidden text should give the same fields. Differences go to a person.

**What I refuse to build.** Automatic rejection. A planted sentence, or a plain mistake, would decide about somebody’s work with nobody looking. I also refuse an assistant that reads applications and emails freely in one conversation.

**The trade-off.** Fixed fields lose some of what makes an application interesting, and recruiters will miss good candidates whose experience is not on our list. I accept that at first, show the application beside the fields, and add fields when recruiters report a gap. I would sooner explain a list that is a little too simple than one that any candidate can edit.`,
    rubric: [
      {
        id: 'numbers',
        criterion:
          'Uses the numbers to show that attacks still get through daily, about 2 a day, so that the filter is not the design.',
        points: 2,
      },
      {
        id: 'boundaries',
        criterion:
          'Treats the application as input from an attacker who has no account, and the model’s output as untrusted, and separates employers in search and caches.',
        points: 2,
      },
      {
        id: 'isolate',
        criterion:
          'Reads each application with a model that has no tools and returns values that code can check.',
        points: 1,
      },
      {
        id: 'ranking',
        criterion:
          'Sees that a manipulated recommendation breaks no permission rule, and answers it in another way, such as criteria in code and a person who decides.',
        points: 1,
      },
      {
        id: 'tools-output',
        criterion:
          'Makes the email tool narrow, with a server check and a confirmation of the real effect, and shows answers without images or outside links.',
        points: 2,
      },
      {
        id: 'data-cost',
        criterion:
          'Limits what goes to the provider and how long it is kept, and sets a cap on cost that stops the work.',
        points: 1,
      },
      {
        id: 'test-refuse',
        criterion:
          'Tests for harm on each change, and names something that it would not build, with the trade-off.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
