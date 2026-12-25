import type { Quiz } from '../schemas';

export default {
  lesson: 'access-and-logic-testing',
  q1: {
    prompt:
      'A booking system for dental clinics has 150 routes and six roles. Its access matrix makes 1,800 tests. They run against staging over the network, and staging allows 10 requests a second. Each test needs four requests: prepare, look, ask, look again. So a run takes 12 minutes, and developers have started to merge without waiting for it. The run must take at most three minutes. What do you change?',
    options: [
      {
        id: 'A',
        text: 'Before each merge, run only the tests that expect a refusal, over the network as now. Run the ones that expect success at night.',
        correct: false,
        why: 'It is true that a leak shows itself in the tests that expect a refusal, so this keeps the part that seems to matter. But the successes are the control. If an account has expired or an address is wrong, everything is refused, and the run before the merge is green. Lists also leak inside a success. And if two thirds of the tests expect a refusal, the run still takes eight minutes.',
      },
      {
        id: 'B',
        text: 'Before each merge, run all the tests inside the service’s own process, with a small database. Run a few on staging at night.',
        correct: true,
        why: 'Nothing is left out of the check: status, body, data and messages for all 1,800 cells, without the limit of the network. A developer sees the failure while the change is fresh. The price is work on the test setup, and a blind spot: rules in the gateway or in staging’s settings are not part of the process. The few tests at night cover that.',
      },
      {
        id: 'C',
        text: 'Before each merge, run a random quarter of the tests over the network, another quarter each time. Run all the tests every night.',
        correct: false,
        why: 'Three minutes, no new setup, and after a few merges almost every cell has had its turn. For flaws that are already there, that is a fair deal. But a new flaw passes its own merge three times out of four, and then appears in the run of a colleague who changed something else. People learn to press “run again”.',
      },
      {
        id: 'D',
        text: 'Before each merge, run all the tests over the network, but send one request in each and compare only the status with the matrix.',
        correct: false,
        why: '1,800 requests at 10 a second are three minutes, and every route is asked as every role. That finds the most common flaw, a plain 200 for a stranger. It no longer finds a handler that writes first and refuses afterwards, or a list that is allowed and contains rows of another clinic. The matrix would look complete and be blind in two places.',
      },
    ],
  },
  q2: {
    prompt: `A learning platform serves 60 schools. Each school may see only its own pupils. Its access matrix has 112 routes and five roles, and runs every night against a test database with two invented schools, North and South. On 10 November a teacher writes: “I changed a digit in a link and opened a report about a pupil of another school.” The route is \`GET /reports/:id\`. Its code was changed on 5 November. It has a row in the matrix, and its cells are green.

\`\`\`text
access matrix, every night                      2 Nov     9 Nov
cells that ran                                  1,120     1,120
passed                                          1,118     1,104
failed, on the list “known, do not block”           2        16
failed, blocking                                    0         0

cells “a North account asks for a record of South”
  answer 200  (support may read all schools)       14         0
  answer 403                                      196       196
  answer 404                                      350       364
  median time of a 404                          21 ms      6 ms
\`\`\`

The note beside the 14 new entries on the list says: “Support permissions unstable since the test data was renewed on 3 November. Ticket opened.”

What does the green result say about \`GET /reports/:id\`? What is the most likely cause, how do you confirm it, and what else could it be? What do you do about the teacher’s message in the meantime?`,
    modelAnswer: `**The green cells say nothing about this route.** They expected a 404 and got one. But there are two kinds of 404: “this record is not yours” and “there is no such record”. I think that since 3 November we have been seeing the second kind.

**Most likely cause:** the records of the school South, which the tests ask for, no longer exist in the test database. The renewal removed them, or gave them new identifiers.

**What points to it:**

- Support may read all schools. All 14 cells where it asks for a record of South changed from 200 to 404 **together**. A 403 would mean a missing right. A 404 means that nothing was found.
- The 404s became faster, from 21 to 6 ms. Finding nothing is less work than finding a record and then refusing it.
- 350 + 14 = 364. Every cell that asked for a real record of South now ends in the same answer.
- It began with the renewal of the data, and not with a release.

**How I confirm it:** I ask for the same identifier as a teacher **of South**. If the owner also gets a 404, the record is gone. A look into the test database takes a minute as well. Then I restore the records and run again. I expect the 14 support cells to pass, and the cells of \`GET /reports/:id\` to turn red.

**What else it could be:**

| Idea | What speaks against it | How to rule it out |
| --- | --- | --- |
| Support really lost its right | It does not explain the faster 404s | Support asks for a record of North |
| The route is fine in the test, and a cache in production mixes the schools | Possible, and independent of the data | Repeat with the same version, as owner first, then as stranger |
| The teacher works at both schools | She says that it is another school | Look at her memberships |

**The teacher’s message cannot wait for the matrix.** A real pupil’s data may have been read. I treat it as an incident now: tell the person responsible for data protection, check the code of 5 November, and take the route back to the old version if the check is missing. Then I search the access log since 5 November for reports that were read from another school.

**Afterwards.** Each run creates its own records in both schools. Before a stranger asks, the owner must have opened the same record with a 200. The list “known” gets an owner and an end date for each entry, and more than a few new entries on one day block the merge. The 14 entries were not noise. They were the only test that told the truth.`,
    rubric: [
      {
        id: 'proves-nothing',
        criterion:
          'Says that the green cells prove nothing, because a missing record also answers 404.',
        points: 2,
      },
      {
        id: 'cause',
        criterion:
          'Names one main cause: the other school’s records are gone since the test data was renewed.',
        points: 2,
      },
      {
        id: 'signals',
        criterion:
          'Uses the support cells that all changed together, and the faster 404s, as evidence.',
        points: 2,
      },
      {
        id: 'confirm',
        criterion:
          'Confirms it by asking as the owner of the same record or in the database, and names one other possible cause.',
        points: 2,
      },
      {
        id: 'incident',
        criterion:
          'Treats the teacher’s message as a possible leak at once: the code, the way back, the access log.',
        points: 1,
      },
      {
        id: 'control',
        criterion:
          'Makes the owner’s success a condition of each refusal, or cleans up the list of known failures.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `An online shop for groceries wants to grow. This story is planned for the release in two weeks:

> As a customer, I invite a friend. When the friend has placed a first order of at least €20, we both get €10 credit.

Orders can be returned for a full refund within 14 days. An account needs an email address and a payment card. There are 400,000 customers. You have one day of a tester and two days of a developer.

How do you test this rule before the release? Say what you ask, what you automate, what you change in the story, what risk you accept and who accepts it, and what you watch after the release.`,
    modelAnswer: `**First I make the sentence testable.** “First order” of what: an account, a card, a household? Is “at least €20” before or after vouchers and delivery? When exactly is the credit paid? How many friends? I ask the product’s owner, and write the answers into the story.

**Then I try to break it on paper,** with the owner beside me. One hour.

| Question | Case | Expected answer |
| --- | --- | --- |
| Another order | The friend orders for €20, both get €10, the order is returned | No profit. Today it would be €20 for nothing |
| Two accounts | I invite myself, with a second email address | Same card or same address: no credit |
| Again | 200 friends in a month | A limit for each customer |
| At the limit | €19.99, €20.00, and €20.00 of which €10 is paid with credit | Only money that was really paid counts |
| Another door | Support adds a missed credit by hand | The same rule, and a record of who did it |

**The first case is the serious one.** It costs the customer nothing, and it can be repeated without end. So I change the story: **the credit is paid when the 14 days for a return are over.** Nothing has to be taken back then. The price is that the reward comes later, and fewer people may invite a friend. That is a decision for the product’s owner, not for me.

**The second change is a limit:** at most 10 friends a month. Then the worst case for one card is 10 × €20 = **€200 a month**, and not open-ended.

**What I automate, in two days.** The rule is one function in the service. It gets the order, the return and the earlier credits, and answers yes or no. Tests with plain values: €19.99 and €20.00, day 14 and day 15, the 10th and the 11th friend, a returned order, the same card. One more test goes through the interface and checks that the credit appears once in the account.

**What the tester does with the day.** Try the cases in staging, with invented accounts and a fake payment provider, and look for a sixth case that we did not think of. Not in production, and not with real customers.

**What I accept, in writing.** Two people in one household can invite each other. Someone with several cards gets through. I could ask for proof of identity, but that would put off honest customers for €10. The product’s owner signs that line, with the €200.

**What I watch afterwards.** Credits paid for each day and each card, the share of invited customers who order a second time, and addresses with more than three new accounts. If the share is far lower than for other new customers, we are paying for friends who do not exist. A switch turns the credit off without a release.

**What I do not claim.** Green tests show that the rule is kept. They do not show that it is a good rule. That is what the numbers after the release are for.`,
    rubric: [
      {
        id: 'sentence',
        criterion:
          'Makes the rule precise first: what “first order” and “at least €20” mean, when the credit is paid, and how many friends.',
        points: 2,
      },
      {
        id: 'return',
        criterion:
          'Finds that an order can be returned after the credit was paid, and changes when it is paid.',
        points: 2,
      },
      {
        id: 'questions',
        criterion:
          'Asks about repetition, second accounts, values at the limit and other ways to get the credit.',
        points: 2,
      },
      {
        id: 'automate',
        criterion:
          'Turns the answers into ordinary tests with plain values, and keeps the manual day for looking for new cases in staging.',
        points: 2,
      },
      {
        id: 'accept',
        criterion: 'Names a remaining risk with a largest loss, and the person who accepts it.',
        points: 1,
      },
      {
        id: 'watch',
        criterion: 'Watches real use after the release, and can turn the credit off.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
