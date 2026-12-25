import type { Quiz } from '../schemas';

export default {
  lesson: 'security-testing-methods',
  q1: {
    prompt:
      'A service for company invoices is built by 25 engineers. A scanner runs on every merge, and its list is empty. Colleagues or customers found the last 11 security flaws, and nine were of one kind: somebody could approve, change or pay something that was not theirs to decide. Each time, all answers of the service looked normal, and no document said what should have happened. In three weeks a new flow goes live: payments above a limit need two approvals. You have ten working days for testing it. What do you do?',
    options: [
      {
        id: 'A',
        text: 'Buy a ten-day penetration test of the whole product, without code or documents, as an attacker sees it.',
        correct: false,
        why: 'New eyes can find how small weaknesses combine, and a customer may like the report. But ten days are spread over the whole product, and part of them goes into finding out what the code would have told. And when the testers see one person approve twice, they cannot know whether that is allowed, because nobody has written it.',
      },
      {
        id: 'B',
        text: 'Add a second scanner that knows different patterns, and spend the ten days on sorting what it reports.',
        correct: false,
        why: 'Two scanners do find different things, and the second is cheap to repeat. If the last flaws had been known patterns, this would be the best use of the time. Nine of 11 were not: the answers looked normal. A second list of patterns is silent about them for the same reason as the first.',
      },
      {
        id: 'C',
        text: 'Write the approval rules with product first, then let a person test that flow with code and accounts.',
        correct: true,
        why: 'What was missing nine times was not a tool, but a rule that says what is wrong. Two days with product give one, and the other eight go where a mistake costs money. The rules then become automated tests, so the next run is almost free. The price: the rest of the product gets no new test, and you must say so.',
      },
      {
        id: 'D',
        text: 'Let an agent explore the whole product every night, and spend the ten days on checking its candidates.',
        correct: false,
        why: 'An agent reads far more code than a person, and it is good at places where the code and a text disagree. Here there is no text. So it guesses what the rule might be, and people spend their days on deciding whether each guess is right. After the rules are written, this becomes a good next step.',
      },
    ],
  },
  q2: {
    prompt: `An online pharmacy hired two testers for five days. They worked in staging with two customer accounts, A and B. The report arrives on Wednesday, and the release is planned for Thursday. The page about prescriptions says:

> “We made 312 attempts to read a prescription of the other customer. None succeeded. No findings.”

You look at the testers’ requests in the log of the staging gateway:

\`\`\`text
route                      requests    200    403    404   size of a 200, median
GET /orders                     840    840      0      0   6.2 KB
GET /orders/{id}                402     98    304      0   3.1 KB
GET /prescriptions              655    655      0      0   2 bytes
GET /prescriptions/{id}         312      0      0    312   -
\`\`\`

Both services use the same library to decide who may read what. The product manager asks: “So prescriptions are safe, and we can release?”

What do you think happened, and what does the report prove about prescriptions? Say how you would confirm it, what else is possible, and what you answer.`,
    modelAnswer: `**What I think happened: the test accounts had no prescriptions.** The list was answered 655 times with 2 bytes. That is \`[]\`, an empty list. So there was nothing of A that B could have read. The 312 attempts asked for prescriptions that did not exist.

**What does not fit “safe”.** For orders, the testers saw both sides: 98 were shown, and 304 were refused with \`403\`. That is a working rule. For prescriptions, **not one** request was ever answered with a prescription, not even for its owner. And the refusal is a different one: \`404\`, not \`403\`, although both services use the same library. The service did not say “not yours”. It said “there is no such thing”.

**What the report proves.** For orders: with these two accounts, the rule held in 304 attempts. For prescriptions: almost nothing. A service without any check would have given the same table.

**How I confirm it, in half an hour:**

1. I count the prescriptions of A and B in the staging database. I expect zero.
2. I create one for A and read it **as A**. That must give \`200\` with the content. If this fails, no refusal means anything.
3. I read the same one **as B**. Now a refusal is a result.

**What else is possible:**

| Possibility | What would show it |
| --- | --- |
| The service hides foreign prescriptions behind a \`404\` on purpose | The database has prescriptions for A, and A can see them. The empty lists speak against it |
| The service is broken in staging, or uses an empty database, and always answers \`[]\` | A has rows, and still gets an empty list |
| The testers were not really signed in | Unlikely: the same accounts got their orders |

**What I answer.** “For orders, yes. For prescriptions, we do not know yet: the test could not have found anything. I am asking the testers to repeat this part today with real test data. It is about an hour of work. If it cannot be done before Thursday, somebody has to decide whether prescriptions wait, and I recommend that they do, because this is health data.”

**Afterwards.** Every refusal test begins with a request that must succeed. The report shows for each area how many answers contained data. And the invented data for staging gets prescriptions, with a check that each test account has some.`,
    rubric: [
      {
        id: 'cause',
        criterion:
          'Names the main cause: the test accounts had no prescriptions, read from the 2 bytes of the list.',
        points: 3,
      },
      {
        id: 'compare',
        criterion:
          'Compares with orders: there, some requests succeeded and refusals were `403`; here nothing ever succeeded.',
        points: 2,
      },
      {
        id: 'proves',
        criterion:
          'Says that the clean result proves almost nothing about prescriptions, because a service without a check would look the same.',
        points: 1,
      },
      {
        id: 'confirm',
        criterion:
          'Confirms it with a request of the owner that must succeed, and then repeats the attempt with the other account.',
        points: 2,
      },
      {
        id: 'alternatives',
        criterion:
          'Names another possible explanation, such as an intended `404` or a broken service, and what would show it.',
        points: 1,
      },
      {
        id: 'answer',
        criterion:
          'Gives the product manager a clear answer: orders yes, prescriptions not yet, and who decides.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `A company sells payroll software. 30 engineers release three times a day, and coding agents write about half of the changes. A scanner runs on every merge. It gives about 30 results a week, and nobody owns them. One engineer works on security.

In May, the product will pay salaries directly for the first time. Until now it only calculated them. Payslips and bank accounts are already in it.

A customer with 4,000 employees will sign only if the contract contains this sentence: “The supplier has a penetration test every year, and the report shows no findings of high severity.”

You may buy 20 days of outside testers a year. Design the year: which kind of test looks at what, and when? What do you ask of the outside testers and their report? What do you answer the customer? And which decisions do you not leave to tools or testers?`,
    modelAnswer: `**First, what could hurt most.** A salary goes to the wrong account, one person can release a payment alone, or somebody reads a colleague’s payslip. None of the three looks wrong to a scanner. So the rules have to exist before the test.

**March: rules, five days of our own.** Product, finance and the security engineer write about 20 sentences, for example “who changes a bank account does not approve the next payment run”. Each becomes a requirement with a number, and a test where that is possible. These tests run on every merge.

**The plan for the year:**

| When | What | Looks at | Price |
| --- | --- | --- | --- |
| Every merge | Scanner, and our own tests for the rules | Known patterns, known rules | Minutes. An hour a week to sort, with a named owner |
| Every week | An agent, on what has changed, in staging | Where the code and the 20 sentences disagree | One to two hours for checking |
| April | Outside testers, 12 days | Direct payment, change of account, approval | Before the launch, with three weeks for repairs |
| May | The same testers, 3 days | The fixes | Included in the plan |
| October | Outside testers, 5 days | What is new since April, and payslips | |

That is 12 + 3 + 5 = 20 days. The large part comes before the first salary is paid, not at the end of the year. The scanner’s open results are cleared **before** April, so that nobody is paid to read them to us.

**What the testers get:** staging with invented employees, the source code, the 20 sentences, accounts for each role, and a person who answers questions.

**What the report must show:** what was not tested, on the first page. Build, dates, accounts and hours for each area. Which of the 20 rules were checked and held. For each finding: steps, cause, who could do it, effect. Who tested by hand.

**What I answer the customer.** I sign the first half of the sentence. The second half rewards the wrong thing: a supplier can reach “no findings” with a small scope, few days or friendly testers. And three releases a day make any report old within a week. I offer this instead: “A test every year and before each new kind of payment. The customer sees the scope, the summary and what was not tested. Findings of high severity are fixed within 14 days and tested again, or the customer is told.” I ask our legal team to check the text.

**What people decide:**

- **Scope and permission:** the head of engineering, in writing. The bank and the cloud provider are asked where they are concerned.
- **How bad a finding is:** the security engineer with product. A “medium” that shows salaries of colleagues is not medium for us.
- **Whether to pay salaries in May with an open finding:** the head of product, with a name, a reason and an end date.

**What this does not cover.** Between May and October, only the rules that we wrote are watched. A harm that nobody thought of can stay for months. So we keep a list of flaws that others found, and finance compares the payments with the calculation every month.`,
    rubric: [
      {
        id: 'rules-first',
        criterion:
          'Has rules for payments and rights written down before the test, and turns them into repeatable tests.',
        points: 2,
      },
      {
        id: 'timing',
        criterion:
          'Puts most of the outside days on direct payment before the launch, with time for repairs and a second look, within 20 days.',
        points: 2,
      },
      {
        id: 'mix',
        criterion:
          'Gives each method what it is good at, with a rhythm, and gives the scanner’s results an owner.',
        points: 2,
      },
      {
        id: 'report',
        criterion:
          'Asks the report for scope, untested parts, version, accounts, and what was checked and held, and gives the testers code and rules.',
        points: 2,
      },
      {
        id: 'customer',
        criterion:
          'Explains why “no findings” is a bad promise, and offers something that can be checked, such as scope and repair times.',
        points: 1,
      },
      {
        id: 'people',
        criterion:
          'Leaves scope, harm and accepted risk to named people, and says what the plan does not cover.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
