import type { Quiz } from '../schemas';

export default {
  lesson: 'testing-pyramid',
  q1: {
    prompt:
      'Eight teams each own a service and release it separately, several times a day. Every service has good unit tests, with stubs for the services that it calls. In the last quarter, most outages began when one service changed a reply that another one relied on. Which change helps most?',
    options: [
      {
        id: 'A',
        text: 'Run a shared end-to-end suite over all eight services before each release, and block the release if anything is red.',
        correct: false,
        why: 'It would find many of these faults, because it runs the real services together. But every release of every team now waits for all eight to be healthy at once. It is slow, it fails for reasons outside the change, and a red result does not say which reply was wrong.',
      },
      {
        id: 'B',
        text: 'Raise the required unit test coverage in every service to 90%, and check in review that all replies are covered.',
        correct: false,
        why: 'Coverage is a fair way to find code that has no test. But these faults are between services. Each stub repeats what its author believes about the other side, so the suites would be larger and just as green.',
      },
      {
        id: 'C',
        text: 'Have each caller record the replies that it relies on, and check those records in the provider’s pipeline before a release.',
        correct: true,
        why: 'It tests exactly the joint that breaks, it needs no shared environment, and a failure names the field and the caller. The cost is work in both teams for every pair of services, and each deployment must be recorded. It does not check that the values are right.',
      },
      {
        id: 'D',
        text: 'Publish an API description for every service, and ask the teams to announce breaking changes one week in advance.',
        correct: false,
        why: 'Descriptions and announcements are good manners, and they help people to plan. But nothing goes red when somebody forgets, and the provider still does not know which fields are used. And nobody announces a change that they do not know is breaking.',
      },
    ],
  },
  q2: {
    prompt: `A shop’s rule says: “Orders of £40 or more are delivered free. Otherwise delivery costs £3, or £6 at peak times.” A coding agent wrote this code and its tests. Coverage is 100%, and everything is green.

\`\`\`ts
// delivery-fee.ts: amounts in pounds
export function deliveryFee(total: number, peak: boolean) {
  if (total > 40) return 0;
  return peak ? 6 : 3;
}

// delivery-fee.test.ts
test('large orders are free', () => {
  expect(deliveryFee(50, true)).toBe(0);
});
test('the fee depends on the time', () => {
  expect(deliveryFee(10, true)).toBe(6);
  expect(deliveryFee(10, false)).toBe(3);
});
\`\`\`

\`\`\`ts
// checkout.ts: amounts in pence
export function amountToCharge(basketPence: number, peak: boolean) {
  return basketPence + deliveryFee(basketPence / 100, peak);
}

// checkout.test.ts
vi.mock('./delivery-fee', () => ({ deliveryFee: () => 300 }));

test('adds the delivery fee', () => {
  expect(amountToCharge(1000, false)).toBe(1300);
});
\`\`\`

After the release, the accounts team sees that delivery income has almost disappeared. Support has a few complaints from customers who did pay for delivery and think that they should not have.

Find both faults. For each, explain why the tests stayed green, and give the smallest test that would have caught it. Then say what you would change in how the team accepts tests written by an agent.`,
    modelAnswer: `**Fault 1: the units.** \`deliveryFee\` returns pounds, and \`amountToCharge\` adds the result to pence. A £10.00 order off-peak is charged 1000 + 3 = 1003 pence, so delivery costs 3p in place of £3. That is where the income went.

*Why it was green.* The checkout test replaces the real function with a mock that returns \`300\`. The author of the mock assumed pence. The real function never worked that way, so the test proves only that checkout can add. Each file was tested against its own belief about the other.

*The smallest test.* The same checkout test without the mock:

\`\`\`ts
expect(amountToCharge(1000, false)).toBe(1300); // got 1003
\`\`\`

\`deliveryFee\` is a pure function in the same program. There is no reason to replace it. No end-to-end test is needed.

**Fault 2: the limit.** The rule says “£40 **or more**”, and the code says \`> 40\`. An order of exactly £40.00 is charged for delivery, although because of fault 1 the charge is only 3p or 6p. These are the complaints: few, because the total must be exact.

*Why it was green.* The tests use 50 and 10. Every line runs, so coverage is 100%, but no test goes near the limit.

*The smallest test.* Three values around the limit: 39.99, 40.00 and 40.01. Mutation testing would also have pointed here. If \`>\` is changed to \`>=\`, these tests stay green, so nothing checks the comparison.

**The repair.** Use pence everywhere, \`total >= 4000\`, and return 300 or 600. A name such as \`totalPence\`, or a separate type for money, makes the mistake harder to repeat. Then find the orders with a wrong delivery fee and decide what to refund.

**How the team accepts tests from now on.**

1. The cases come from the written rule, before the code: “or more” gives a test at exactly £40.
2. Every new test is seen to fail once, by breaking the line that it protects.
3. A mock of our own code needs a reason in the review. Mock what is slow or belongs to somebody else.
4. Reviewers read assertions and mocks before they read the code.
5. Run mutation testing on the changed lines, in place of a higher coverage target. Coverage was already 100%.`,
    rubric: [
      {
        id: 'units',
        criterion: 'Finds that pounds are added to pence, and that this explains the lost income.',
        points: 2,
      },
      {
        id: 'mock',
        criterion:
          'Explains that the mock returns what its author believed, so the real function was never tested together with checkout.',
        points: 2,
      },
      {
        id: 'limit',
        criterion:
          'Finds that `>` should be `>=`, and connects it with the complaints about orders of exactly £40.',
        points: 2,
      },
      {
        id: 'smallest',
        criterion:
          'Gives a small test for each: checkout with the real function, and a value at the limit. Does not ask for an end-to-end test.',
        points: 2,
      },
      {
        id: 'coverage',
        criterion: 'Says that 100% coverage shows that lines ran, not that results were checked.',
        points: 1,
      },
      {
        id: 'process',
        criterion:
          'Changes how tests are accepted, for example cases from the rule, seeing red once, or mutation testing.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A travel company has a web shop, a mobile app and nine services in five teams. Its tests: 2,400 unit tests that run in three minutes, 35 integration tests, and 650 end-to-end tests that need four hours. The end-to-end tests run at night in one shared environment, and on most mornings some of them are red. The last 40 production incidents have been sorted: 17 were a wrong rule inside one service, 14 were a change in one service that broke another, 6 were a wrong query or migration, and 3 were a journey that did not work as a whole. You have one quarter and two people. What do you change, in which order, what do you delete, and how do you show at the end that it worked?',
    modelAnswer: `**What the numbers say.** This is an hourglass: many unit tests, 650 end-to-end tests, and 35 between them. The incidents show where the gap is. 14 + 6 = 20 of 40 happened at joints, exactly where there are hardly any tests. Only 3 of 40 were faults that need the whole system, and that is where the company spends four hours a night.

The 17 wrong rules are the largest group, although there are 2,400 unit tests. So the problem there is not the number of tests but what they check.

**The order.**

1. **Weeks 1 and 2: make the end-to-end suite worth reading.** Choose about 15 journeys by what an hour of failure would cost: search, book, pay, change, cancel, sign in, on the web and in the app. Run these on every merge. Move the other 635 to a separate run that blocks nobody.
2. **Weeks 2 to 7: contract tests, for the 14.** Not for every pair of services. Start with the pairs that appear in the incidents, probably three or four. Two people cannot do this for five teams, so we build the first pair together with its two teams, then help the others. The check stops a release.
3. **Weeks 5 to 9: integration tests, for the 6.** One template that starts the real database in a container, with migrations applied. Each team adds tests for the queries that failed, and for every new migration.
4. **All quarter: the 17.** For each incident, write the unit test that was missing, and see it fail against the old code. Then use mutation testing on changed lines, in the two services with the most rule faults. No coverage target.

**What I delete.** Each of the 635 old end-to-end tests gets one question: which failure does it catch that a smaller test does not? If it checks a rule, move the rule down and delete it. If nobody can answer, delete it. At the end of the quarter the separate run is switched off, whether or not the list is finished. Without a date it would stay for ever.

**What I accept.** For some weeks we have fewer wide tests than before, and a strange fault between three services could pass. The 15 journeys and a quick way back to the old version limit that. Customers’ phones keep old app versions, so the app’s contracts must cover the versions still in use, not only the newest.

**How I show that it worked.**

- Sort incidents in the same four groups again. I expect the group of 14 to fall clearly. With only about 40 incidents, a small change proves nothing, so I would look at two quarters.
- Time from a push to a trustworthy answer: from the next morning to under ten minutes.
- The share of mornings, now merges, on which the end-to-end run is red without a real fault.
- I do **not** report the number of tests. It should fall.

**The trade-off.** I spend most of the quarter on 20 incidents at the joints, and not on the largest single group. The reason is cost: wrong rules can be improved a little in every pull request, while contracts need somebody to build the first ones.`,
    rubric: [
      {
        id: 'diagnose',
        criterion:
          'Sees that half of the incidents are at the joints, where there are almost no tests, and only 3 need the whole system.',
        points: 2,
      },
      {
        id: 'contract',
        criterion:
          'Uses contract tests for changes between services, and starts with the pairs that failed instead of all of them.',
        points: 2,
      },
      {
        id: 'e2e',
        criterion:
          'Cuts the end-to-end tests to a few journeys, chosen by business loss, and runs them on every merge.',
        points: 2,
      },
      {
        id: 'integration',
        criterion: 'Tests queries and migrations against a real database.',
        points: 1,
      },
      {
        id: 'rules',
        criterion:
          'Improves what the unit tests check, for example with cases from incidents or mutation testing, and not only their number.',
        points: 1,
      },
      {
        id: 'delete',
        criterion: 'Deletes tests, with a rule or a date, and says what risk that accepts.',
        points: 1,
      },
      {
        id: 'measure',
        criterion:
          'Measures incidents by kind and time to an answer, not the number of tests or the coverage.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
