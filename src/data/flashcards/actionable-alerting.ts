import type { Flashcard } from '../schemas';

const lesson = 'actionable-alerting';

export default [
  {
    id: 'o6-page-ticket',
    lesson,
    front: 'Page, ticket or nothing: what is the test?',
    back: 'Page: users are hurt now, or certainly will be before morning, and a person can act. Ticket: a person must act, but morning is soon enough. Nothing: nobody would act, or a program can.',
    kind: 'trade-off',
  },
  {
    id: 'o6-causes',
    lesson,
    front: 'Which causes deserve an alert, although no user is hurt yet?',
    back: 'Those where the harm is certain and still ahead: a certificate that expires, a disk that will be full in hours, a queue that will overflow. Ask for a deadline, not a state.',
    kind: 'concept',
  },
  {
    id: 'o6-duration',
    lesson,
    front: 'Why is “more than 0.1% failing for an hour” a poor alert for 99.9%?',
    back: 'A total outage waits as long as a tiny one: after an hour, 140% of the monthly budget is gone. And one good minute starts the clock again.',
    kind: 'number',
  },
  {
    id: 'o6-burn',
    lesson,
    front: 'What is a burn rate of 10 at an objective of 99.9% over 30 days?',
    back: '1% of requests fail, ten times what the objective allows. The budget for 30 days is gone in 3.',
    kind: 'number',
  },
  {
    id: 'o6-table',
    lesson,
    front: 'Which three burn-rate alerts does the SRE Workbook recommend for 99.9%?',
    back: 'Page: 14.4 over 1 hour and 5 minutes (2% of the budget). Page: 6 over 6 hours and 30 minutes (5%). Ticket: 1 over 3 days and 6 hours (10%).',
    kind: 'number',
  },
  {
    id: 'o6-short-window',
    lesson,
    front: 'What are the long and the short window of a burn-rate alert for?',
    back: 'The long window says that enough budget has gone to matter. The short one says that it is still happening, so the alert stops soon after the repair.',
    kind: 'concept',
  },
  {
    id: 'o6-no-data',
    lesson,
    front: 'A metric is renamed. What does the alert on it do, and what protects you?',
    back: 'Nothing: an empty result never fires. Add an alert with `absent()`, one on missing traffic, and a check in the pipeline that every metric in a rule is still exported.',
    kind: 'concept',
  },
  {
    id: 'o6-heartbeat',
    lesson,
    front: 'How do you learn that the alerting system itself has failed?',
    back: 'One alert fires all the time and reports to a service in another place. That service calls you when the messages stop, by a different way to the phone.',
    kind: 'concept',
  },
  {
    id: 'o6-shift',
    lesson,
    front: 'How many incidents does Google’s SRE book allow in a 12-hour shift, and why?',
    back: 'At most two, because one takes 6 hours on average with its follow-up. The usual number should be zero.',
    kind: 'number',
  },
] satisfies Flashcard[];
