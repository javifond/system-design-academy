# Testing and deployment: the nine-lesson course

How to ship changes often without breaking what already works, including changes that an AI wrote. It follows one change from the first test to production, and then asks what the team learned. It opens at its own Lesson 1 and does not depend on the other courses.

`docs/design.md` has the authoring workflow; the lesson format is the same as in the other courses.

## Syllabus and milestones

Three weeks, three lessons each.

| Week | # | Slug | Milestone: after it you can |
|---|---|---|---|
| 1. Confidence before merge | 1 | `testing-pyramid` | Choose the cheapest test that would catch a given failure, and defend the mix |
| | 2 | `deterministic-tests` | Find why a test is flaky and remove the cause instead of retrying it |
| | 3 | `ci-pipelines` | Design a gated pipeline that is fast enough for people to wait for |
| 2. From build to users | 4 | `immutable-artifacts` | Build once, promote the same digest, and say what is running and where it came from |
| | 5 | `zero-downtime-releases` | Change code and schema while both versions run, and still be able to go back |
| | 6 | `progressive-delivery` | Set rollout steps, the signals that stop them and an automatic way back |
| 3. Control, failure and feedback | 7 | `feature-flags` | Release without deploying, switch off in seconds, and retire each flag |
| | 8 | `chaos-engineering` | Run a safe experiment that proves, or disproves, a recovery objective |
| | 9 | `delivery-metrics` | Read the five metrics together and choose one improvement, without making them targets |

## What each lesson owns

A topic is taught once. Other lessons may use it in a sentence and name the lesson that teaches it.

| # | Teaches | Leaves to another lesson |
|---|---|---|
| 1 | Size and scope of a test, the pyramid and its rivals, SMURF, contract tests, end-to-end tests, coverage against mutation testing, tests for AI-written code | Why tests flake (2); where each test runs (3); an agent that checks itself (harness 7) |
| 2 | Causes of flakiness, clocks and time zones, random values, order, test data, waiting, mocking external APIs, quarantine, the arithmetic of flakes | Which test to write (1); splitting tests across machines (3) |
| 3 | Order of checks, required checks, static analysis, caching, parallel jobs, choosing tests by change, merge queues, the time budget, broken main | Pipeline permissions and unsafe workflows (security 7); what the build produces (4) |
| 4 | One build promoted everywhere, tags against digests, container layers, small images, pinned inputs, reproducible builds, configuration outside the artifact, saying what is running | How SLSA, provenance and lockfiles work (security 7); moving traffic (5, 6) |
| 5 | Rolling updates, blue-green, probes and shutdown, expand and contract, lock levels, backfills, old clients, when going back is impossible | Draining at the load balancer (foundations 2); percentage steps and automatic judgement (6) |
| 6 | Canary steps, what to compare, how much traffic a step needs, gates on errors and on the error budget, automatic way back, rings, configuration as a release | What an SLO and a burn rate are (foundations 2); flags for single users (7) |
| 7 | Deploy against release, kinds of flag, stable assignment, permissions against flags, kill switches, safe defaults, consistency between services, cost of combinations, removal | Judging a rollout by metrics (6); access control (security 3) |
| 8 | Steady state, hypothesis, blast radius, stopping, latency and error injection, lost dependencies, game days, testing RTO and RPO, restoring backups | What RTO, RPO and circuit breakers are (foundations 7); incident roles and reviews (security 9) |
| 9 | The five DORA metrics, how to measure them, reading them together, targets and gaming, change approval, freezes, using an error budget as policy, what AI does to delivery, the course in one picture | Each practice itself (1 to 8) |

## Two threads

- **Code written by AI.** More changes, larger changes, tests written by the author of the code, and review as the slowest step. Each lesson says in a paragraph what this changes for its topic, and no more. State what AI does to delivery only from DORA's own pages, with the year, and call it an association, because it is a survey.
- **Going back.** Each lesson from 4 to 8 says how its step is reversed and what cannot be reversed.

## Current names

- DORA has **five** metrics. Throughput: change lead time, deployment frequency, failed deployment recovery time. Instability: change fail rate, deployment rework rate. *Failed deployment recovery time* replaced "time to restore service", or MTTR, in 2023. Lesson 9 explains the old names; other lessons use the new ones.
- An experiment tests a recovery **objective**. An SLA is a contract with customers.
- 1%, 5%, 25%, 100% is an example of rollout steps, not a standard.
- Write "canary release" for a rollout. A "canary token" is something else (security 9).
- Write "artifact", as the specifications do.

## Lesson format

- **Simile:** one everyday scene, with a table that maps each part to the system and says what it teaches.
- **Deep dive:** how it works, its trade-offs and the usual mistakes. At least one `<Compare>` table, plus `### Failure modes` and `### When not to use it`.
- **Scenario:** one release told twice, first without the control and then with it. A real incident is told only from the affected company's own report or an official investigation. Anything else is marked `<Hypothetical />`.
- **Cheat sheet:** four to six rules worded for a design or code review, and one paragraph to say aloud.
- **Question 1:** a trade-off with four believable options of similar length. Every option is explained.
- **Question 2:** a pipeline or an outage to diagnose, from a short log, configuration, query or timeline.
- **Question 3:** an open decision about an architecture or a rollout.

## The grocery service

Hypothetical scenarios share one fictional company, so that the course adds up. Each lesson must still make sense alone, and describes the company again in a sentence.

It is an online grocery service with 40 engineers in six teams. Customers choose a delivery slot and order through a web shop or a mobile app, and old versions of the app stay in use for months. Behind them are services for catalogue, basket, orders, payments, stock and delivery slots, in TypeScript on Kubernetes, each with its own PostgreSQL database. It uses an outside payment provider. Friday evening is the peak, with 300 orders a minute. Coding agents write much of the code, and people review it.

| # | Scenario |
|---|---|
| 1 | A renamed field in the stock service empties baskets, although every test passed |
| 2 | A test of delivery slots fails only on some evenings, and the retry hides a real fault |
| 3 | The pipeline takes 48 minutes, so people go round it |
| 4 | Staging and production were built from the same commit, and differ |
| 5 | A renamed column in the orders table, during a rolling update |
| 6 | None if CrowdStrike's root cause analysis of July 2024 supports it; otherwise a slow checkout that averages hide |
| 7 | None if the SEC's order on Knight Capital supports it; otherwise a forgotten flag that is switched on again |
| 8 | A game day in which the payment provider becomes slow, not absent |
| 9 | Deployment frequency becomes a target, and the change fail rate follows |

## Sourcing

- Primary sources only: the specification, official documentation, the original paper, an official investigation, or a company writing about its own system. Books and other blogs are further reading. *Site Reliability Engineering* and *Software Engineering at Google* count, because there Google describes its own systems.
- State a product's behaviour or default only from its current documentation, with the version if it matters.
- Mark what could not be confirmed with `<Verify>`.
- Do not repeat well-known figures that have no traceable origin, such as how many times dearer a late bug is. A split such as 70/20/10 is only ever quoted as one company's guess.
