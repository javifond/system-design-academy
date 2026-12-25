import type { Quiz } from '../schemas';

export default {
  lesson: 'rules-of-engagement',
  q1: {
    prompt:
      'A public library lets you test its production website, with two invented readers. Signed in as the first, you change a number in the address and see the loans of the second. You stop and report it. The head of the library answers: “Those are two test accounts. This says nothing about our 90,000 real readers.” The rules allow the two invented accounts, and forbid you to see real loans. What do you do next?',
    options: [
      {
        id: 'A',
        text: 'Ask a developer to show you the code that answers this address, and ask the owner of the logs who has used it.',
        correct: true,
        why: 'If the code never compares the reader with the loan, and does not treat test accounts differently, the question is answered for all 90,000 without opening one record. The logs answer the next question, whether somebody has done it already. The price: you need two people from the library, and it may take a day.',
      },
      {
        id: 'B',
        text: 'Get a signature for one exception, open the loans of a single real reader, and black out the name in your report.',
        correct: false,
        why: 'It would convince everybody, and a signed exception is an honest way to change the rules. But the reader whose loans you read has not agreed, and what somebody borrows can be very private. You would do the harm that you are reporting, to learn something that can be learned without it.',
      },
      {
        id: 'C',
        text: 'Request 1,000 numbers in a row, keep only status and size of each answer, and report how many of them succeed.',
        correct: false,
        why: 'It gives a number that managers understand, and nothing readable is stored. But the server still sends you the loans of real readers, which the rules forbid. In every log this looks like somebody copying the library. The number also adds little: the cause is one missing check, not 1,000.',
      },
      {
        id: 'D',
        text: 'Create a third invented reader at another branch, and show that the same request works from there as well as before.',
        correct: false,
        why: 'It is safe, quick and inside the rules, and it rules out that the branch matters. But the objection was that test accounts may be special, and a third one is a test account too. You would have the same proof twice, and the same answer from the head of the library.',
      },
    ],
  },
  q2: {
    prompt: `A company that prints photo books tests its staging system with a random user. After 20 minutes, the engineer on call for **production** writes: “Who is \`run-88\`? We have its label in our logs.”

\`\`\`text
tester’s log, run-88
  requests sent                                       18,000
  refused by the scope check                               0
  origins used
    https://shop.staging.example.com                  16,200
    https://images.staging.example.com                 1,800

staging gateway, requests with the label run-88       16,200

production image service, requests with run-88         1,800
  source address                    the tester’s own machine
  GET 1,740   PUT 60
\`\`\`

These are the rules of the test, and the way the tool applies them:

\`\`\`text
allowed: shop.staging.example.com, images.staging.example.com
before each request: is the host name on the list?
\`\`\`

What happened, and what do you do first? How do you confirm it, and what else could it have been? Which number in this output do you not trust?`,
    modelAnswer: `**First: stop the run,** before I explain anything. Then I tell the engineer on call that \`run-88\` is ours, since when, and that it has written 60 times. They should not have to hunt an attacker.

**What happened.** The name \`images.staging.example.com\` leads to the image service of production. Staging has a name of its own for images, but no service of its own behind it. The tester followed the rules word for word, and the rules looked at names only.

**Why I think so.**

- 16,200 + 1,800 = 18,000. Every request is accounted for, and the two groups are exactly the two host names.
- The 1,800 never passed the staging gateway.
- They come from the tester’s own machine. So the tester connected to production directly.

**How I confirm it.** I look up both names from the tester’s network and compare the addresses with the ranges of staging and production. Then I read the DNS entry, and ask who made it and when. I send no further request for this.

**What else was possible.**

| Idea | Why it fits less well |
| --- | --- |
| Staging’s shop calls production’s images, and passes the label on | Then the source would be a machine of staging, and the gateway would have seen all 18,000 |
| A redirect from staging to production | The first request of each pair would have reached the staging gateway, so it would show 18,000 |
| Somebody else uses our label | Anybody can send it. But the number matches our own log exactly, and so does the address |

**What I do not trust.** “Refused by the scope check: 0.” It sounds like good behaviour. It only says that the names were right. The check could not see an address, so it could not have refused this.

**The damage.** The 1,740 reads cost some traffic. The 60 \`PUT\` requests matter: they may have replaced pictures of real customers. From the tester’s log I take the 60 paths and give them to the owner of the image service. They compare each with the version before the run, and restore what changed. If real pictures were in the answers to the reads, the tester’s copies are deleted, and the person responsible for data protection hears about it.

**The repair.**

1. The scope check also compares the addresses with the networks of staging, and connects to the address that it checked.
2. The network of the test machine refuses production, whatever the tool believes.
3. Staging gets an image service of its own. Until then, \`images\` is not on the list.
4. Production refuses writes that carry a test label or come from the test machine. That is a last net, and not the control.`,
    rubric: [
      {
        id: 'stop-and-tell',
        criterion:
          'Stops the run first, and tells the engineer on call for production that it is ours.',
        points: 2,
      },
      {
        id: 'cause',
        criterion:
          'Names the cause: a staging name leads to a production service, so the check of names was passed.',
        points: 2,
      },
      {
        id: 'evidence',
        criterion:
          'Uses the numbers and the source address: the 1,800 never reached the staging gateway and came directly from the tester.',
        points: 2,
      },
      {
        id: 'alternatives',
        criterion:
          'Names another explanation, such as a redirect or a call from staging, and says what speaks against it or how to check.',
        points: 1,
      },
      {
        id: 'writes',
        criterion:
          'Treats the 60 writes as possible damage to real data, and has them compared and restored.',
        points: 2,
      },
      {
        id: 'distrust',
        criterion: 'Does not trust “refused: 0”, because the check never looked at addresses.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `A company runs school meals for 900 schools. Parents order and pay in a web shop, and a list with children’s allergies goes to the kitchens each morning at 05:30. You have hired a firm for a security test: two people, five working days, starting in two weeks. This is what you know about staging:

| Part | In staging |
| --- | --- |
| Web shop and its database | Separate. The database is a copy of production from January |
| Sign-in for parents and staff | One service, shared with production |
| Payments | The provider’s test mode, with a key of its own |
| Mail | The same supplier and the same key as production |
| Lists for the kitchens | A nightly job sends them to the printers of all 900 schools. In staging it is “switched off by a setting” |

The firm writes: “We are experienced and careful. Just send us the address and two accounts.”

Write the rules for this test. What has to change in staging first, what is in scope and what is not, and which control stands behind each important rule? How do you stop the test, and how do you know on the last evening that nothing is left?`,
    modelAnswer: `**I believe that they are careful. The rules are for the day when a tool is not.** We have two weeks, and I use them for staging first.

**Before the first day, in this order.**

1. **The database.** It holds real parents and children, with allergies, which is health data. It is replaced by invented families. If that is not finished, the test does not start.
2. **The kitchen lists.** A wrong list at 05:30 can hurt a child. “Switched off by a setting” is one line away from being on. The network of staging refuses the printers, and the job in staging has no address and no password for them.
3. **Mail.** A fake that stores messages, or a key of its own that only delivers to our mailboxes. The live key leaves staging and is replaced.
4. **Sign-in.** The best is a second instance. If two weeks are not enough, the shared service is **out of scope**. The testers get accounts that exist only for the shop in staging. Then I write down that sign-in was not tested, so that nobody reads the report as if it had been.

**In scope:** the web shop in staging by its exact host names, and the roles parent, school and office staff, with two invented accounts each. Two accounts in total, as the firm asked, could not show whether one parent sees another’s child.

**Out of scope:** production, sign-in, the payment provider’s own systems, the mail supplier, the printers, overload, and tricking our staff. The payment provider’s rules are read, and asked about if they are silent.

| Rule | What enforces it |
| --- | --- |
| Only these hosts | The firm works through our proxy. It refuses other names and addresses, and records that |
| Staging sends nothing out | A rule for the whole of staging, not only for the testers |
| At most 20 requests a second | A limit at the gateway for both testers together |
| Five days, 09:00 to 18:00 | Accounts that end on Friday at 18:00, and a proxy that closes at night |
| Smallest proof | One invented record. If a real name appears, stop and call |

**The stop.** One button for our engineers on call, for support and for the firm. It closes the proxy and pauses the queues of staging. It also fires when staging tries to reach something that is not on the list. We press it once on Monday morning, to see that it works. After that comes one request that must be refused.

**Papers.** Our management and the firm sign, and our legal team reads it first. The page has telephone numbers for both sides, says that serious findings are told on the same day, and when the firm deletes its notes.

**The last evening.** Before the test we count rows, files, sessions, accounts, stored mails and waiting jobs. On Friday we count again and explain each difference by run ID. Then staging is rebuilt from its invented data. The proxy’s log goes into the report, and so does a list of what was **not** tested.

**What it costs.** Perhaps one of the five days is lost to refusals and questions, and sign-in needs a second test. I accept that. A list of allergies that is wrong for one morning is worse than a report that comes a week later.`,
    rubric: [
      {
        id: 'real-data',
        criterion:
          'Replaces the copied database with invented families before the test, and does not start without it.',
        points: 2,
      },
      {
        id: 'threads',
        criterion:
          'Finds the threads to the real world (printers, mail key, shared sign-in) and cuts them or takes them out of scope.',
        points: 2,
      },
      {
        id: 'controls',
        criterion:
          'Puts a control outside the tester behind the important rules, such as a proxy, a limit at the gateway and accounts that end.',
        points: 2,
      },
      {
        id: 'scope',
        criterion:
          'Lists targets and exclusions exactly, with two accounts for each role, and says what therefore stays untested.',
        points: 2,
      },
      {
        id: 'stop',
        criterion: 'Defines a stop that several people can use, and tries it before the test.',
        points: 1,
      },
      {
        id: 'clean-up',
        criterion:
          'Counts all stores before and after, or rebuilds staging, instead of trusting a promise.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
