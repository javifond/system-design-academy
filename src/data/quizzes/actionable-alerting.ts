import type { Quiz } from '../schemas';

export default {
  lesson: 'actionable-alerting',
  q1: {
    prompt:
      'A team of eight runs an orders API with an objective of 99.9% over 30 days. It has one alert: page if more than 1% of requests fail for 10 minutes. Last month it paged 31 times, and 27 of those problems had ended before anybody had opened a laptop. In the same month, a release made 0.5% of requests fail for two days. Nobody noticed until a customer wrote. Which change do you make?',
    options: [
      {
        id: 'A',
        text: 'Raise the limit to 3% and the waiting time to 20 minutes, so that only long and serious problems reach the person on call.',
        correct: false,
        why: 'It would remove most of the 27 pages, with a change of two numbers. But it makes the other problem worse. The release that failed 0.5% was already under the old limit, and a total outage now waits 20 minutes, which is 46% of the monthly budget.',
      },
      {
        id: 'B',
        text: 'Keep the rule, but send it to a team channel at night, and let the person on call read the channel first thing in the morning.',
        correct: false,
        why: 'It protects sleep at once, and most of those pages did not deserve anybody’s night. But the real outage at 2 in the morning now waits for breakfast too, because the rule cannot tell the two apart. The slow failure still appears nowhere.',
      },
      {
        id: 'C',
        text: 'Replace it with one page at a burn rate of 14.4 over the last hour, so that every alert means that 2% of the budget is gone.',
        correct: false,
        why: 'This measures harm and not time, so nearly all of the short problems go quiet. But one rule leaves a gap. A failure of 0.5% is a burn rate of 5, and never reaches 14.4. Without a short window, the page would also go on for most of an hour after the repair.',
      },
      {
        id: 'D',
        text: 'Page on fast burning over two pairs of a long and a short window, and open a ticket when a slow burn has used 10% of the budget.',
        correct: true,
        why: 'It solves both problems. Ten minutes at 1% use 0.23% of the budget, so nobody wakes up. A failure of 0.5% opens a ticket after about 14 hours, with 10% gone and not a third. The short window ends the page after the repair. The price is more rules and windows to maintain, so use the same set for every service.',
      },
    ],
  },
  q2: {
    prompt: `It is Tuesday, 05:40. You are on call for \`pickups\`, the service through which warehouses order a van. Their systems call it all night. This page wakes you:

\`\`\`text
PickupsTrafficMissing   severity: page   since 05:36
"No pickup requests are counted"

                         Tue 05:40    last Tue 05:40
pickups  requests/min            0                22
pickups  errors/min              0                 0
pickups  copies running        6/6               6/6
pickups  processor              4%                5%

Changes tonight
  05:10  pickups      new version, all copies by 05:31
  05:31  platform     automatic renewal of certificates
\`\`\`

The rule is:

\`\`\`yaml
expr: sum(rate(pickup_requests_total[2m])) == 0 or absent(pickup_requests_total)
for: 3m
\`\`\`

\`pickups\` counts a request when it has finished. You have metrics, logs and traces from inside the service. You also have a probe: every minute it orders a test pickup from two places outside your network, and stores the result, the error text and the time taken. Its requests are counted like all others.

Which signal do you open first, and why that one? Give at least three causes that fit, and say what each would look like in that signal. What do you do first in each case?`,
    modelAnswer: `**First: the results of the probe from outside,** for the last 40 minutes, from both places.

**Why.** The page says that nothing is counted. It does not say that nothing happens. The open question is whether warehouses can order a pickup, and everything inside the service is blind to a request that never arrives. The probe asks the same question as a user, and its error text separates the causes.

**One thing is certain already:** it is not simply a quiet night. The probe alone makes two requests a minute, and they are counted. So zero means that requests do not arrive, do not finish, or are not counted.

| The probe says | It means | What I do first |
| --- | --- | --- |
| A certificate error, since about 05:31 | Nobody can connect. The renewal went wrong | Put the previous certificate back, if it is still valid |
| The name is not found, or the connection is refused, from both places | The fault is in front of the service: DNS, the network or the load balancer | Undo the last change there, and call the platform team |
| A timeout | Requests arrive and never finish, so they are never counted. The new version is the first suspect | Go back to the version from before 05:10 |
| Success, in the normal time | Users are fine. The count is broken, probably because the new version renamed the metric or stopped exporting it | No emergency. Go back or repair the name, and watch the probe meanwhile |
| Success from one place only | Some users are cut off | Compare the two paths, and treat it as an outage |

**Why not the logs or traces of the service?** They are my second step. If there are new events for finished pickups, the count is broken. But if there are none, I cannot tell a certificate from a DNS fault or from requests that hang, because a request that did not arrive leaves no record. A processor at 4% does not help either. It looks almost the same in all cases.

**Two traps.** Zero errors is not good news here: with no requests, there can be none. And the two changes are only suspects. The time fits both, so I let the probe decide before I undo anything.

**Afterwards.** The page was right to wake me, because it could not know which case it was. I would add the last probe result to the message, so that the next person starts with the answer. And I would add a check to the pipeline that every metric in a rule is still exported.`,
    rubric: [
      {
        id: 'probe-first',
        criterion:
          'Opens the probe from outside first, because only it shows whether a user can reach the service.',
        points: 2,
      },
      {
        id: 'causes',
        criterion:
          'Names at least three causes that fit, such as a broken certificate or DNS, requests that hang, and a metric that was renamed.',
        points: 2,
      },
      {
        id: 'separates',
        criterion:
          'Says what each cause would look like in the probe: a connection or certificate error, a timeout, or success.',
        points: 2,
      },
      {
        id: 'not-quiet',
        criterion:
          'Rules out a quiet night, because the probe’s own requests should be counted, or because 22 a minute is normal.',
        points: 1,
      },
      {
        id: 'action',
        criterion:
          'Gives a first action for each case, and does not treat success of the probe as an outage.',
        points: 2,
      },
      {
        id: 'inside-blind',
        criterion:
          'Explains why logs and traces from inside are a worse start: a request that never arrived leaves no record.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `Your team of five takes over two services, and has to decide on their alerts:

- **Invoices.** A job starts at 02:00, takes 50 minutes, and creates the invoices of 900 shops. The shops expect them at 08:00.
- **Refunds.** An API with about 12 requests an hour, day and night. Each one pays money back to a person. The objective is 99.9% over 30 days.

Today every failure of either service sends a message to a chat channel. Nobody is on call yet. Decide what is a page, what is a ticket and what is nothing. Say how you treat missing data and the low traffic, what stands in one of the runbooks, and how you know that the alerts work. What do you choose not to notice?`,
    modelAnswer: `**First the people, because they limit everything else.** Google’s workbook asks for eight people to cover day and night from one place. We are five. So we offer 06:00 to 22:00 every day, in turns, with time off for it, and I tell the shops which hours we cover. Alerts have to fit that.

**Invoices: alert on the deadline, not on the failure.** At 02:10 a failed job hurts nobody.

- The job starts itself again after a failure, up to twice, without telling anybody. It must be safe to run twice, so that no shop gets two invoices.
- **Page at 06:30** if today’s invoices are not complete. The job needs 50 minutes, so that leaves 40 to find the fault and still be ready at 08:00.
- The rule reads the time of the last **complete** run, and not a count of errors. So it also fires when the job never started, or when the whole server is gone. If the metric itself is missing, it fires too.
- **Ticket** if a run took longer than 90 minutes, or needed a second attempt. That is tomorrow’s page.

**Refunds: burn rate does not fit.** 12 an hour are 8,640 in 30 days, so 99.9% allows 8 failures. One failure in an hour is 8.3%, a burn rate of 83, and would page. But each refund matters, so I do not simply wait for more of them.

- A refund that fails is stored and tried again, with a key that prevents paying twice.
- **Ticket** for each refund that has not succeeded after an hour, with its number. A person can solve it that day.
- **Page** if users are blocked now: the probe, which makes a test refund every minute, fails five times in a row, or no real request has arrived for three hours. With 12 an hour on average, three empty hours are not chance.
- I count the probe separately. Mixed together, 12 failed refunds and 60 good tests look like 17% failing, although every real refund fails. And the tests would hide that no real request arrives.

**Nothing:** processor, memory, single restarts, single errors that the next attempt solves. They are graphs. The chat channel is closed as a place for alerts, because nobody owns it.

**The alerting system** sends a heartbeat to a service outside, which calls us if it stops.

**The runbook for the 06:30 page:** *What it means:* 900 shops may not get invoices at 08:00. *First check:* did the job start, and at which shop did it stop? *Stop the harm:* start it again. If one shop breaks it, skip that shop and continue. *After 07:10* a full run can no longer be ready in time, so tell support, who inform the shops. *Whom to call:* the second person, then the lead of the billing team. *Last tested:* a date.

**How I know that they work.** Each rule has a unit test that fires and one that stays quiet. Once before the start, I stop the job in the test environment, and see whether the phone rings. New rules write tickets for a week before they may page. After that, we look at each page weekly, and delete what needed no action.

**What I choose not to notice.** A refund that fails at 23:00 waits until morning, and a fault that gives wrong amounts without an error is invisible to all of this. The first I accept and write down. For the second, I would add a daily comparison of refunds with the bank’s list.`,
    rubric: [
      {
        id: 'deadline',
        criterion:
          'Alerts on the invoices by the deadline, early enough to run the job again before 08:00, and not at the first failure.',
        points: 2,
      },
      {
        id: 'low-traffic',
        criterion:
          'Sees that one failed refund in an hour would already page with burn rate, and chooses another way, such as retries, a ticket for each, or a probe.',
        points: 2,
      },
      {
        id: 'three-levels',
        criterion:
          'Separates page, ticket and nothing with a reason, and does not keep a chat channel that nobody owns.',
        points: 2,
      },
      {
        id: 'missing-data',
        criterion:
          'Handles missing data: a job that never started, no requests at all, or a heartbeat for the alerting system.',
        points: 2,
      },
      {
        id: 'runbook-test',
        criterion:
          'Gives a runbook with meaning, first check, how to stop the harm and whom to call, and tests that an alert really arrives.',
        points: 1,
      },
      {
        id: 'limits',
        criterion:
          'Respects that five people cannot cover all hours, or names a failure that the alerts will not notice.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
