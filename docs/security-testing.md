# Security testing: the nine-lesson course

How to find out whether a system's defences work, with permission, in a place where nothing can be hurt, and with proof. It starts with what each kind of test can show, breaks a staging system in several ways, and ends with an attack simulation whose findings stay fixed. It opens at its own Lesson 1 and does not depend on the other courses.

`docs/design.md` has the authoring workflow; the lesson format is the same as in the other courses.

The application security course teaches how to build a defence. This one teaches how to test it.

## Syllabus and milestones

Three weeks, three lessons each.

| Week | # | Slug | Milestone: after it you can |
|---|---|---|---|
| 1. Plan and scan | 1 | `security-testing-methods` | Say which kind of test can find a flaw, and what a clean result does not prove |
| | 2 | `rules-of-engagement` | Write rules that the network enforces, not the tester's goodwill |
| | 3 | `security-scanning` | Place scanners in the pipeline and turn 200 results into a short list |
| 2. Break it in staging | 4 | `access-and-logic-testing` | Test every role against every route, and find flaws that no scanner can know |
| | 5 | `fuzzing` | Write a rule that must always hold, and let random input look for the exception |
| | 6 | `monkey-testing` | Build a repeatable random user, slow a dependency, and shrink a failure to a few steps |
| 3. AI and proof | 7 | `ai-security-testers` | Split roles and tools so that a finding needs proof, and name what agents miss |
| | 8 | `testing-ai-features` | Measure how often an AI feature breaks its rules, and stop a release that made it worse |
| | 9 | `attack-simulation` | Prove that an attack is recorded, noticed, fixed and kept fixed |

## What each lesson owns

A topic is taught once. Other lessons may use it in a sentence and name the lesson that teaches it.

| # | Teaches | Leaves to another lesson |
|---|---|---|
| 1 | Manual, automated and autonomous testing, the oracle (how a test knows that something is wrong), false alarms and misses, coverage of a security test, what a clean report proves, what a penetration test is for and when to buy one, which decisions stay with people | Threat models (security 1); rules (2); how each method works (3 to 8); how agents are built (7) |
| 2 | Written permission, scope as a list of targets, forbidden actions, rate limits, proof without damage, invented data, cleaning up, the stop, the tester's own log, staging that is really separate, disclosure rules for outsiders | Blast radius of an agent and its sandbox (harness 6); experiment cards and stop conditions of a fault (testing 8); audit logs (security 9) |
| 3 | Static analysis, dynamic scanning, interactive testing, what each can see, signed-in scans, duplicates, a baseline for old results, which result blocks a merge, exceptions with an end date, measuring a scanner with a flaw put in on purpose | Pipeline stages and speed (testing 3); vulnerable dependencies, CVSS, EPSS, KEV and SBOM (security 7); leaked credentials (security 6) |
| 4 | The access matrix as a test, two accounts of each role, generating tests from the list of routes, unexpected success as the failure, flaws in business rules, abuse cases, limits, order and repetition | How IDOR, BOLA and access models work (security 3 and 5); random order (6) |
| 5 | Generators, properties as oracles, the common kinds of property, seeds, shrinking, coverage-guided fuzzing, the corpus, fuzzing an API from its schema, time budgets, keeping found inputs as tests | Unit, contract and mutation tests (testing 1 and 2); injection itself (security 4); sequences of actions (6) |
| 6 | Random users, a model of allowed states, invariants checked after each step, seeds and replay under concurrency, a slow dependency during a random run, races between check and use, sorting results into expected and unexpected, shrinking a sequence | Experiment cards, kinds of fault, game days (testing 8); idempotency keys (foundations 8); isolation levels (foundations 4); tracing the run (9) |
| 7 | A tester made of agents: planner, explorer, validator, reporter; tools with scope built in; scanner output and page content as untrusted input; proof that a separate step repeats; budgets; what published results do and do not show; what agents miss; what people sign | The agent loop, MCP, sandboxes and critics as such (harness 2, 4, 6 and 7); prompt injection (security 8) |
| 8 | Testing a product's AI feature: a threat list made into test cases, checks by code against a judge model, attack success rate, repeated trials and uncertainty, comparing two versions, useful refusals against harmful ones, a release gate, keeping cases fresh and private | The defences (security 8); evaluation sets for a coding agent (harness 9) |
| 9 | Categories of simulation (breach and attack simulation, team exercises, synthetic traffic), harmless markers, the chain from event to person, the run ID in a trace, access decisions as span attributes, refused requests and sampling, from a finding to a test, a gate and a detection rule, the capstone review | Trace context and spans (observability 4); sampling and the Collector (observability 5); writing alerts (observability 6); detection and base rates (security 9) |

## The safety line

This course is for people who test their own systems with written permission.

- **Never include** a working exploit, a payload that attacks something, a command or configuration for attacking a target, a way round a detection, or a list of prompts that break a model.
- Describe a flaw by its cause, its sign and its fix. Every flaw is followed by its fix.
- Code that can be run covers the defender's side: a test, a property, a random user against the lesson's own small model in memory, instrumentation, a detection rule.
- Describe a tool by its category, its purpose and its limits, from its own documentation. A tool that defenders run on their own code may be named with its normal use. For anything else, no commands.
- A simulation uses harmless markers: an event that looks like the sign of an attack and does nothing.
- Use reserved names such as `example.com` and `staging.example.com`.
- Say in each lesson whose permission is needed. Laws differ by country, so a lesson says "ask your legal team" and gives no legal advice.

## Two threads

- **What a clean result proves.** Each lesson says what its method cannot see, and how you would notice that the method itself is broken: a scanner that was signed out, a random user that never left the first page, a simulation that nobody recorded.
- **Coding agents.** Each lesson says in a paragraph what its topic changes when an agent writes the code or runs the test, and no more. Lesson 7 is where agents as testers are taught.

## Current names

- Write "security test" for all of it, and "penetration test" for people who are hired or named to break in. Not "pentest" in prose.
- **Finding:** a flaw with proof. Before that it is a **result** (from a scanner) or a **candidate** (from an agent or a person).
- **Oracle:** the rule that tells a test that something is wrong. Not the company.
- **False alarm** and **miss**. Give "false positive" and "false negative" once.
- **Property:** a rule about one function, for every input. **Invariant:** a rule about the state of a system, after every step.
- **Fuzzing** varies input. **Monkey testing** varies actions and their order. Both keep a seed.
- **Staging** is the separate environment for tests. "Production" is where members are.
- Write "authorisation", "licence" (noun) and "behaviour". Keep the spelling of names and quotations.
- Statuses of standards and tools change quickly. Name the version and the month.

## Lesson format

- **Simile:** one everyday scene that is not about software, with a table that maps each part to the system and says what it teaches.
- **Deep dive:** how it works underneath, what it costs, its trade-offs and the usual mistakes. At least one `<Compare>` table, plus `### Failure modes` and `### When not to use it`.
- **Scenario:** an authorised test at the company below, step by step: what was allowed, what was seen, what was ruled out, the cause and the fix. It is marked `<Hypothetical />`. A real case belongs in the deep dive, told only from the affected company's or the project's own report.
- **Cheat sheet:** four to six rules worded for a test plan or a review, and one paragraph to say aloud.
- **Question 1:** a trade-off with four believable options of similar length. Every option is explained.
- **Question 2:** a gap to triage. The prompt shows the output of a test or its telemetry, and something in it does not fit. The facts must point to one main cause, and the model answer says how to confirm it and what else was possible.
- **Question 3:** an open design decision about a test.

Questions 2 and 3 use a different company from the scenario, so that the answer is not on the page.

Code is TypeScript, SQL or YAML. Every snippet that can be run has been run, and names the version that it was run with if the version matters.

## The car-sharing service

Hypothetical scenarios share one fictional company, so that the course adds up. Each lesson must still make sense alone, and describes the company again in a sentence.

It is a car-sharing service in 12 cities, built by 45 engineers. It has 300,000 members and 6,000 cars, and 80 partner companies lend some of the cars through a portal. Members book and unlock cars in an app, and an AI assistant answers questions about their own trips, moves a booking or cancels it. The services are `gateway`, `accounts`, `bookings`, `vehicles`, `payments` and `partners`, in TypeScript on Kubernetes, with PostgreSQL and a queue. Coding agents write much of the code, and people review it.

A booking goes `reserved → unlocked → driving → returned → paid`. It can become `cancelled` only from `reserved`. The roles are member, support, partner clerk, partner manager and administrator.

**Staging** has its own cloud account, 2,000 invented members, 4 invented partners, 50 simulated cars and a fake payment provider. A network rule allows connections only to a short list of hosts. A tester may send at most 50 requests a second.

| # | Scenario |
|---|---|
| 1 | One release of the partner portal is tested by a scanner, a person and an agent. Each finds something else, and one flaw is found by none of them |
| 2 | A setting copied from production points staging at the real supplier of text messages. The network rule refuses 412 connections, and no member gets a message |
| 3 | The first scan gives 214 results. A week later, a short list has owners, and a flaw put in on purpose shows that half of the routes were never scanned |
| 4 | A new export route gives one partner the trips of another. A rule about free cancellation can be used again and again |
| 5 | A price property fails for a trip in the night when the clocks go back |
| 6 | `run-0412`, below: a car unlocks after its booking was cancelled |
| 7 | Agents report 23 candidates in one night. A separate step confirms four |
| 8 | A new model for the assistant is more helpful, and breaks its rules more often |
| 9 | The capstone: `run-0412` is traced, fixed and guarded, and a simulation shows which signs of an attack nobody would have seen |

### The run that lessons 6 and 9 share

Do not change a number in one lesson only.

- **When:** Wednesday 14 October 2026, 02:00 to 02:40, in staging. Run ID `run-0412`, seed `4127`.
- **What:** 50 simulated members at once, 100,000 requests in 40 minutes, which is 41.7 a second. `payments` answers after 3 seconds instead of 0.2. A request makes 8 spans on average, so 800,000 spans, or 0.8 GB at 1 KB each.
- **Seen:** 1,300 unexpected answers in three groups:

| Answer | How many | Seen in | Cause | Verdict |
|---|---|---|---|---|
| `503` | 1,180 | `bookings` | All connections to `payments` are waiting, because it is slow | Expected under this fault: the refusal is quick and honest |
| `500` | 96 | `bookings` | `vehicles` raises an error when a returned car has no position, as in an underground car park | A flaw. Members see an error, and the car stays blocked |
| `200` | 24 | `bookings` | A car unlocks after its booking was cancelled | The serious one, and the smallest group. Only an invariant finds it, because nothing failed |

- **The cause of the 24:** unlocking reads that the booking is `reserved`, asks `payments` to hold the deposit, waits, and then writes `unlocked` without looking again. While it waits, the member cancels. With an answer after 0.2 seconds this almost never happens.
- **Shrunk to three steps:** reserve, start to unlock, cancel before the deposit answers.
- **The fix:** the write is conditional: set `unlocked` only where the state is still `reserved`, and release the deposit if no row changed.

### Telemetry names

- `carshare.test.run_id` on every span of a test run, carried in `baggage` and copied to spans only in staging. It is never a metric label.
- `carshare.authz.decision` (`allow` or `deny`) and `carshare.authz.rule` (the name of the rule) on the span where access is decided.
- No name, telephone number, licence number or position of a car in a span.

## New glossary terms

Each term has one owner. Another lesson may use it, and does not define it.

| # | Terms |
|---|---|
| 1 | Penetration test, test oracle, false positive, false negative |
| 2 | Rules of engagement, proof of concept (PoC), coordinated disclosure |
| 3 | SAST, DAST, IAST, SARIF, baseline of findings, taint analysis |
| 4 | Access matrix, business logic flaw, abuse case |
| 5 | Fuzzing, property-based testing, seed, shrinking, corpus, coverage-guided fuzzing |
| 6 | Monkey testing, model-based testing, invariant, race condition, TOCTOU |
| 7 | Candidate finding, CTF |
| 8 | Red teaming, attack success rate, confidence interval |
| 9 | BAS, ATT&CK, purple team, SOC, detection rule, canary event |

## Sourcing

- Primary sources only: the specification, the standards body, official documentation, the original paper, the author of a method, or a company or project writing about its own system. OWASP and NIST guides count. Books and vendor explainers are further reading.
- Results of AI testers come mostly from their makers. Say who measured, on what, and what that leaves open.
- State a tool's behaviour or default only from its current documentation, with the version if it matters.
- Mark what could not be confirmed with `<Verify>`, and invented numbers with `<Illustrative>`.
- Do not repeat well-known figures that have no traceable origin, such as how many times dearer a late fix is, or the share of flaws that scanners find.
