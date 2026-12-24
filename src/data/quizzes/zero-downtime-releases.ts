import type { Quiz } from '../schemas';

export default {
  lesson: 'zero-downtime-releases',
  q1: {
    prompt:
      'A hotel booking service stores a guest’s name in one column, `full_name`. It must become `first_name` and `last_name`. The table has 80 million rows, the service is released by rolling update, and it may not stop. The team wants to be able to return to the previous version for a week. Which plan fits best?',
    options: [
      {
        id: 'A',
        text: 'Go blue-green: copy the database, change the copy, start the new version on it, move all traffic at once, and keep the old set for a week.',
        correct: false,
        why: 'The new set can be tested in peace, and moving traffic back takes seconds. But the old database stops at the moment of the switch. After a day, going back would lose every booking of that day, unless you also copy new bookings back into the old form.',
      },
      {
        id: 'B',
        text: 'Write one migration that adds both columns, fills them and drops `full_name`, and give it a `lock_timeout` so that it can never block bookings for long.',
        correct: false,
        why: 'A `lock_timeout` is right for every schema change. But it limits only the wait for a lock, not the time for which the lock is held. Here that is as long as it takes to fill 80 million rows. And the old copies fail as soon as `full_name` is gone.',
      },
      {
        id: 'C',
        text: 'Add both columns, release code that writes old and new, fill the rest in batches, then read the new ones, and stop writing `full_name` after the week.',
        correct: true,
        why: 'Each version works beside the one before it, and `full_name` stays correct for as long as you may need it. The cost is several releases, and a week in which every write fills both forms. It also needs a rule for names that do not split into two parts.',
      },
      {
        id: 'D',
        text: 'Add both columns, fill them in small batches, then release code that reads and writes only them, and drop `full_name` a week after that.',
        correct: false,
        why: 'Adding, small batches and a late drop are all right, and nothing is lost for ever. But the new code does not fill `full_name`. After the first new booking the old version finds an empty name, so the way back is gone on the first day. Bookings that old copies write after the batches are missing in the new columns too.',
      },
    ],
  },
  q2: {
    prompt: `A cinema chain sells seats online. Sometimes a seat is sold twice, because the code first looks for a ticket and then inserts one. Release 812 adds a unique index, and new code that relies on it:

\`\`\`sql
INSERT INTO tickets (show_id, seat, customer_id)
VALUES ($1, $2, $3)
ON CONFLICT (show_id, seat) DO NOTHING;
\`\`\`

The log of the release, on PostgreSQL 19:

\`\`\`text
14:00:00 release 812, migrate
14:00:00 CREATE UNIQUE INDEX CONCURRENTLY
         IF NOT EXISTS tickets_seat_uq
         ON tickets (show_id, seat)
14:06:10 ERROR could not create unique index
14:06:10 DETAIL (show_id, seat)=(911, C12)
         is duplicated
14:06:11 release 812 failed
14:20:00 release 812, retry, migrate
14:20:00 NOTICE relation "tickets_seat_uq"
         already exists, skipping
14:20:01 migrate ok, rolling update starts
14:22:10 app: there is no unique or exclusion
         constraint matching the ON CONFLICT
         specification
14:22    3 of 10 copies new, 30% of sales fail
14:27    10 of 10 copies new, all sales fail
\`\`\`

All tests were green, and the readiness probe says yes on every copy. Somebody proposes to run the migration a third time.

What is the cause? What do you do first? What is the lasting fix, and what does it not cover?`,
    modelAnswer: `**The cause.** The first build failed because seat \`C12\` of show 911 had already been sold twice. A failed concurrent build leaves an **invalid index** behind, with the right name. On the retry, \`IF NOT EXISTS\` looks only at the name, finds the index and skips the work. The migration reports success, and there is still no valid unique index.

The new code needs one. Without a valid unique index on \`(show_id, seat)\`, PostgreSQL refuses \`ON CONFLICT (show_id, seat)\`, so every sale through a new copy fails. That is why the failures grow with the number of new copies: 3 of 10, then 10 of 10.

**First: go back to the previous version.** That is safe, because the migration removed nothing. The old code does not use the index. Sales work again as soon as the old copies are ready. The old fault comes back too: a seat can still be sold twice. I accept that for an hour, and not for a week.

A third run changes nothing. It would skip again.

**Then repair, in this order.**

1. Drop the broken index: \`DROP INDEX CONCURRENTLY tickets_seat_uq;\`
2. Find every double seat, not only \`C12\`, because the build stops at the first:

\`\`\`sql
SELECT show_id, seat, count(*)
FROM tickets
GROUP BY show_id, seat
HAVING count(*) > 1;
\`\`\`

3. Decide what happens to those customers. Another seat or a refund is a business decision. A script must not simply delete the younger ticket.
4. Build the index again, without \`IF NOT EXISTS\`. The old code is still selling, so a new double can appear and stop the build once more. Then repeat, at a quiet hour.
5. Check that it is valid, and only then release the code.

**The lasting fix.**

- A migration that builds an index concurrently starts by dropping a leftover of the same name, and never uses \`IF NOT EXISTS\`.
- After it, the pipeline reads \`indisvalid\` for this index from \`pg_index\`, and stops unless it is true.
- The index and the code that needs it are two releases.
- Before a unique index, a query for duplicates runs on production data. The tests were green because their table was empty.
- The rolling update stops itself when errors rise. The readiness probe could not see this: each copy was well, and only its sales failed.

**What it does not cover.** Until the index is valid, a seat can still be sold twice. The index also does nothing for tickets that were sold twice before today.`,
    rubric: [
      {
        id: 'invalid',
        criterion:
          'Finds that the failed concurrent build left an invalid index, because of duplicate rows.',
        points: 2,
      },
      {
        id: 'skipped',
        criterion:
          'Explains that `IF NOT EXISTS` saw only the name, so the retry reported success without doing anything.',
        points: 2,
      },
      {
        id: 'symptom',
        criterion:
          'Connects the failing sales with the missing valid index, and their growth with the share of new copies.',
        points: 1,
      },
      {
        id: 'first',
        criterion:
          'Goes back to the old code first, and says why that is safe here. Does not run the migration again.',
        points: 2,
      },
      {
        id: 'repair',
        criterion:
          'Drops the index, settles the double seats with the business, builds again, and checks that it is valid.',
        points: 1,
      },
      {
        id: 'lasting',
        criterion:
          'Makes the pipeline check validity, and separates the index from the code that needs it.',
        points: 1,
      },
      {
        id: 'limits',
        criterion:
          'Says what remains: seats can still be sold twice until the index is valid, or earlier doubles are not repaired.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A parcel company records each scan of a parcel as a row in the table `scans`, in PostgreSQL 19. The primary key `id` is an `integer`, so it ends at 2,147,483,647. The highest id today is 1,850,000,000, and 3 million are added each day. Old rows are archived, so the table holds 400 million. No other table refers to it. Scans arrive day and night, and may not stop for more than a few seconds. The courier app receives the id as a number and keeps it in 32 bits. It is on 12,000 phones, and 8% of them run a version more than two months old. You must move to `bigint`. How long do you have, what are your steps, where is the point of no return, and what do you do if you are late?',
    modelAnswer: `**How long.** 2,147,483,647 − 1,850,000,000 = 297,483,647 ids are left. At 3 million a day that is **99 days**. More parcels before a holiday would make it less, so I plan to have the database ready by day 30 and the app by day 75.

**The hard part is the app, not the table.** I control the database. I do not control 960 phones (8% of 12,000) with an old version. So the app starts first.

**The API and the app, from day 1.** The API sends a second field, \`scanId\`, as text, beside the old number \`id\`. A new version of the app uses only \`scanId\`, and goes out by day 14. The API records which version calls. From day 45 the app asks old versions to update, and from day 75 it insists.

**The database, days 1 to 30.** Changing the type in place would rewrite 400 million rows under a lock that blocks everything. So I expand and contract:

1. Add a column \`id_new bigint\`, empty, with a short \`lock_timeout\` and retries. A trigger copies \`id\` into it for each new or changed row. I use a trigger because then no writer can forget it.
2. Fill the old rows: 400,000,000 / 5,000 = 80,000 batches. One a second takes about 22 hours, so three nights of eight hours. The position is saved, and the job pauses when a replica falls behind.
3. Build a unique index on \`id_new\` with \`CONCURRENTLY\`, and a second one on the old \`id\`, because the way back will need it. Check that both are valid. Add the not-null rule as \`NOT VALID\`, then validate it.
4. The switch, in one short transaction: remove the trigger, drop the old primary key, rename \`id\` to \`id_old\`, rename \`id_new\` to \`id\`, make the prepared index the primary key, and give \`id\` a sequence that continues from the highest value. All of this changes descriptions and not rows, so it takes milliseconds once it has the lock. I practise it on a copy of full size.

Usually I would not rename in one step. Here the queries stay correct, because the name \`id\` exists before and after, with the same values. But the type changes. A statement that a connection has already prepared then fails with “cached plan must not change result type”. So right after the switch I make every copy open new connections, a few at a time, and the code retries the transaction once on this error. Some drivers also return \`bigint\` as text. I test the old and the new code against both forms.

After the switch, a second trigger keeps \`id_old\` filled, for as long as the numbers fit.

**Going back.** Up to the switch, I drop the new column. After it, I can swap the names again, because both columns are complete and both have a unique index. **The point of no return is, at the latest, the first id above 2,147,483,647,** on about day 99. The old column cannot hold it, and an old app cannot read it. The trigger itself would fail on it. So I choose the day myself: on about day 90, with the app finished, I remove the trigger and drop \`id_old\`. That is two months after the switch, and this distance is what I want.

**If I am late.** On day 75 I look at two facts: is the switch done, and how many phones still use the old number? If either is not good enough, I use a way out that I have tested before: let the sequence start again at −2,147,483,648 and count upwards. That gives another 2,147,483,648 ids, about 715 days, and they fit in 32 bits, on old phones too. The price is that the newest scans have the lowest ids. Anything that sorts by id must sort by time first, and I check that by day 60.

**The trade-off.** I keep two ids in the API and two columns in the table for about three months. In return, no single day carries the whole risk. I would not choose one night with a maintenance page: it could solve the table, but not one phone.`,
    rubric: [
      {
        id: 'time',
        criterion: 'Calculates about 99 days, and plans to be ready well before that.',
        points: 1,
      },
      {
        id: 'app',
        criterion:
          'Sees that old phones decide the schedule: a second field in the API, a new app version early, and a date for a forced update.',
        points: 2,
      },
      {
        id: 'expand',
        criterion:
          'Does not change the type in place, and says why. Adds a new column and keeps it filled for every write.',
        points: 2,
      },
      {
        id: 'backfill',
        criterion: 'Fills old rows in small batches that can resume, with an estimate of the time.',
        points: 1,
      },
      {
        id: 'locks',
        criterion:
          'Prepares index and not-null rule without long locks, so that the switch itself is short.',
        points: 1,
      },
      {
        id: 'return',
        criterion:
          'Names the first id above the limit as the point of no return, and explains how to go back before it.',
        points: 2,
      },
      {
        id: 'late',
        criterion:
          'Has a tested way out with a decision date, for example negative ids, and names its price.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
