# Learning loop

A council that is never tuned keeps making the same mistakes at the same cost. Three things keep it honest: the ledger, the tune-up, the smoke test.

## Ledger

`.agents/ledger.md`, committed, edited by hand. It holds escapes, trials and the date of the last tune-up. A council run never writes to it, and seats never read it.

**Recording an escape.** When a defect is found in something the council passed, add a row: what escaped, the verdict line it passed under, the seat whose question should have caught it. Do it when the defect is found, not at the tune-up.

**Recording a trial.** Any experiment with the review process (a second reviewer in parallel, a new seat, a changed threshold) gets a row with a stop rule and a decide-by date before it starts.

## Tune-up notice

At close, count the run folders with a verdict created after the ledger's `Last tune-up` date. At `council.tuneUpEvery` or more, end every run with:

`Tune-up due: <n> runs since <date>.`

Also name any trial past its decide-by date. The notice repeats on every run until the tune-up is done.

## Tune-up

Reads the run folders since the last tune-up. Produces changes, not a report.

1. **Dismissals.** Collect every `dropped` and `demoted` line from the `verification.md` files, with its seat and reason. Group by pattern.
   - A pattern dismissed twice for the same reason becomes one line under "Not an issue here" in the scoped rulebook file for that area, or, if it is about a seat overreaching, an exclusion for that seat in the `seats` section of the council overlay.
   - A pattern a tool could catch becomes a tool rule, and the prose line is not added.
2. **Escapes.** For each ledger row decide: a sharper question or trigger for the named seat, a new invariant, a new automated check, or accepted. An automated check beats a seat change.
3. **Cost.** Read `phaseSeconds`, `counts` and `droppedBySeat` across the `meta.json` files. Name the slowest phase and the seat with the highest share of dropped findings. Propose at most one change for each.
4. **Trials.** Decide every trial past its date: keep, stop or extend once with a new date.
5. **Apply.** Show the proposed changes to the user. On a yes, make them, set `Last tune-up` to today, fill the escapes' outcome column and remove decided trials.

Done when every dismissal pattern, escape and overdue trial has an outcome, and the date is updated.

## Bug-replay smoke test

Run before and after any change to a seat, the roster or a tier threshold. Not needed for other changes. It is language-neutral because it uses the project's own history.

1. **Pick cases.** Five to ten past bug-fix commits whose fix is small and whose bug was a real behavioural defect. Add two or three ordinary clean commits as decoys.
2. **Recreate each bug.** Prefer the commit that introduced it, checked out on its own parent. Where history does not show one, apply the fix in reverse with its test hunks removed, so the answer is not sitting in the diff.
3. **Run the council** on each case at the tier under test, in a throwaway worktree.
4. **Score.** A hit is a blocker or major whose cited lines fall inside the lines the real fix changed. On a decoy, any blocker is a false alarm.
5. **Record** hits, false alarms, phase times and dropped counts beside the previous run's numbers.

Treat the result as a smoke test: it shows a change that broke the council or clearly helped it. With this few cases it is not a precision figure, and a difference of one case is noise.
