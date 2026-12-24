import type { Quiz } from '../schemas';

export default {
  lesson: 'authorisation-and-access-control',
  q1: {
    prompt:
      'A document tool has 900 customer companies, one application and one PostgreSQL database. It started with three roles: administrator, editor and viewer. Then customers asked to share one folder with one outside person, and each request was met with a new role. There are now 240 roles, and nobody can say who can open a given folder. More sharing requests arrive every week. What do you do?',
    options: [
      {
        id: 'A',
        text: 'Tidy the roles: merge duplicates, agree a naming rule, give each role an owner, and review the whole list every quarter.',
        correct: false,
        why: 'Old roles do need an owner and a review, and this removes some risk at once. But the cause stays. A role describes a job, and these requests are about single folders, so each new share still needs a new role. The list grows again before the next review.',
      },
      {
        id: 'B',
        text: 'Keep the three roles, and store each share as a row that links a person to a folder. Check both in the query that loads the document.',
        correct: true,
        why: 'The need is a relationship, “this person, this folder”, so store exactly that. “Who can open it?” becomes a query, and ending a share means deleting a row. Permissions and documents stay in one database, so they cannot disagree. The cost is a more complex query for nested folders, and moving 240 roles across.',
      },
      {
        id: 'C',
        text: 'Move all permissions to a separate relationship service in the style of Zanzibar, and have the application ask it before each document.',
        correct: false,
        why: 'The model is right: relationships fit sharing. The timing is not. One application gains a second system to run, a network call in each request, and permissions that can be older than the documents. It becomes a good answer when several products must share the same permissions.',
      },
      {
        id: 'D',
        text: 'Replace the roles with a policy engine, and write rules over attributes such as department, country, project and type of document.',
        correct: false,
        why: 'Rules are strong where access follows from facts, such as amount, status or place, and they can replace many roles. Here it follows from one person’s decision to share one folder. No attribute says that, so you would invent one for each share. “Who can open it?” would get harder to answer.',
      },
    ],
  },
  q2: {
    prompt: `A school platform serves 600 schools from one database. A teacher may read any report of a school where he or she works. This route returns one report:

\`\`\`ts
app.get(
  '/schools/:schoolId/reports/:reportId',
  requireUser,
  async (req, res) => {
    const { schoolId, reportId } = req.params;

    const member = await db.staff.findFirst({
      where: { schoolId, userId: req.user.id },
    });
    if (!member) return res.sendStatus(403);

    const report = await db.reports.findFirst({
      where: { id: reportId },
    });
    if (!report) return res.sendStatus(404);

    res.json(report);
  },
);
\`\`\`

- \`req.user\` comes from a checked session.
- Report identifiers are random UUIDs.
- When a pupil moves, the new school gets a list of the pupil’s old reports, with their identifiers. The old school decides which of them to share.
- A report has a \`counsellorNote\` that only the school’s counsellor may read.
- One test signs in as a teacher of another school, opens this address, and expects 403. It passes.

Show how a teacher can read something that he or she should not. Then fix the route, and say why the test did not find the problem.`,
    modelAnswer: `**The flaw.** The route checks the parent and not the child. It proves that the caller works at \`schoolId\`. It never proves that the report belongs to that school. Both values come from the caller, and nothing ties them together.

**The exploit.** A teacher at school 12 receives the list for a pupil who has moved there. One old report, at school 47, was not shared. The teacher sends her **own** school with **that** report:

\`\`\`http
GET /schools/12/reports/8f14e45f-… HTTP/1.1
Host: reports.example.com
Cookie: session=<her own, valid session>
\`\`\`

She works at school 12, so the first check passes. The second query looks for the identifier alone, finds the report of school 47 and returns it.

Random identifiers did not help. She did not guess one: the product gave it to her.

**A second leak.** \`res.json(report)\` sends every column, so every teacher also receives \`counsellorNote\`, even for reports of the right school.

**The fix.** Tie the child to the parent in the query, and name the fields:

\`\`\`ts
const report = await db.reports.findFirst({
  where: { id: reportId, schoolId },
  select: {
    id: true,
    pupilName: true,
    term: true,
    summary: true,
  },
});
if (!report) return res.sendStatus(404);
\`\`\`

\`schoolId\` is safe to use here, because the check above has proved that the caller works there. A report of another school now gives the same 404 as one that does not exist, so the reply does not confirm that it is real. The counsellor’s note gets its own route with its own role check.

**One route is not enough.** I would search for every route with two identifiers, and put the lookup in one function that needs both. Row-level security, set to the checked school for one transaction, then catches the next query that forgets.

**Why the test passed.** It used an outsider with the **right** pair: school 47 and a report of school 47. The first check stops that. The missing test **mixes** the pair: the teacher’s own school with another school’s report. It must get 404 and none of the report’s text. The same teacher with a report of her own school must get 200, which proves that the request itself is valid.

**What this does not cover.** The list, the export and the PDF of a report need the same rule, and each needs its own line in the test. A report that the old school did share also gets 404 here. It needs its own rule, such as a stored share that names the report and the new school.`,
    rubric: [
      {
        id: 'flaw',
        criterion:
          'Says that the route checks the school but never checks that the report belongs to that school.',
        points: 2,
      },
      {
        id: 'exploit',
        criterion:
          'Shows the request: the teacher’s own school number with the identifier of another school’s report.',
        points: 2,
      },
      {
        id: 'uuid',
        criterion:
          'Explains that random identifiers do not help, because the transfer list hands them out.',
        points: 1,
      },
      {
        id: 'scope',
        criterion:
          'Puts both the report and the checked school in the query, with 404 when nothing matches.',
        points: 2,
      },
      {
        id: 'fields',
        criterion:
          'Notices that `counsellorNote` is sent to every teacher, and returns named fields.',
        points: 1,
      },
      {
        id: 'test',
        criterion:
          'Explains that the test used a matching pair, and adds one with the caller’s own school and a foreign report.',
        points: 2,
      },
    ],
  },
  q3: {
    prompt: `A platform for building sites has 200 construction firms, 3,000 projects and 15,000 users. A project belongs to one firm. Subcontractors work on projects of several firms at once. A project holds drawings, safety reports and contracts, and only the firm’s managers may see the prices in a contract.

- A user who is removed from a project must lose access within one minute.
- A project page lists 50 documents. At the peak there are 400 page views a second.
- Twelve people in support sometimes need to look inside a customer’s project.
- Today, roles are read at sign-in and kept in a token for eight hours. One check of one document takes 2 ms.

Design the access control: the model, where it is enforced, how removal works, how support gets in, and how you prove that no firm can reach another’s data.`,
    modelAnswer: `**The model.** A few roles, each held on a project, never on the user: manager, engineer, subcontractor. That is one table, \`project_members\`, with user, project, role and end date. A subcontractor with projects at three firms simply has several rows. Managers of a firm get access to all of its projects through a second table, \`firm_members\`. One rule in code covers fields: prices only for managers.

I would not add a policy engine or a permission service. There is one application, three roles and one kind of sharing.

**Where it is enforced.**

1. **The service** makes the decision, in one function that loads documents through the caller’s membership. No handler queries documents directly.
2. **The database** repeats the firm rule with row-level security, set for one transaction. The application signs in with a role that neither owns the tables nor skips the policies. A subcontractor with several firms opens one project at a time, so one firm per transaction is enough.
3. **The gateway** only refuses requests without a session.
4. **Files** are opened through the same function, which returns a link that lasts one minute.

**The numbers.** Checking document by document means 400 × 50 = 20,000 checks a second. At 2 ms each, one after another, a page waits 100 ms for permissions alone. So I do not check one by one. The query for the list joins the membership once and returns only what the user may see: 400 queries a second, with an index on user and project.

**Removal.** A role inside an eight-hour token stays valid for up to eight hours, so the target of one minute fails by a factor of 480. The token should say only **who** the user is. The membership is read from the database in the same query as the data, so removal works on the next request. The last gap is a file link that was already made, and it ends within a minute. If I later cache memberships, the cache time and the link time together must stay under a minute.

**Support.** Nobody in support has standing access. A person asks for one project, gives a ticket number, and gets read access for an hour, without prices. A second person approves it. In an emergency the approval may come afterwards. Every document that support opens is logged, and the customer can see that log.

**The proof.** A list of every route, with the roles that may use it. The build fails if a route is not in the list. For each route, tests run as:

- each of the three roles in the right project,
- the same roles in **another project of the same firm**,
- the same roles in **another firm**.

With 80 routes that is 80 × 3 × 3 = 720 tests, which a machine runs in minutes. The last two groups must get nothing back and change nothing, except that a firm’s manager may open the firm’s other projects. I add tests that mix a project with a document of another project, tests that search lists for foreign text, and one that removes a member and tries again at once. All run with the application’s own database role.

**What a refusal looks like.** 404 for a project that the user is not in. 403 for an action that the role does not allow in a project that the user can see. Many refusals for one user raise an alert.

**The trade-off.** Reading the membership on every request puts more load on the database than a role in a token, and if the database is down, nobody gets in. I accept that. The documents are in the same database, so without it there would be nothing to show. I would move to a separate service only if a second product needed the same permissions.`,
    rubric: [
      {
        id: 'model',
        criterion:
          'Ties roles to a project or a firm instead of the user, and justifies the choice against a heavier model.',
        points: 2,
      },
      {
        id: 'enforce',
        criterion:
          'Enforces in the service, through one path beside the data, with the database as a second layer.',
        points: 2,
      },
      {
        id: 'numbers',
        criterion:
          'Works out that checking documents one by one means about 20,000 checks a second or 100 ms a page, and filters in the query.',
        points: 1,
      },
      {
        id: 'removal',
        criterion:
          'Sees that a role in an eight-hour token breaks the one-minute limit, and reads the rights at request time or caches them for less than a minute.',
        points: 2,
      },
      {
        id: 'support',
        criterion:
          'Gives support temporary access to one project, with a reason and a log, instead of a permanent administrator role.',
        points: 1,
      },
      {
        id: 'proof',
        criterion:
          'Tests every route with each role, against another firm and another project of the same firm, and fails when a route has no rule.',
        points: 2,
      },
    ],
  },
} satisfies Quiz;
