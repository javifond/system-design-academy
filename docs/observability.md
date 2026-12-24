# Debugging and observability: the nine-lesson course

How to see inside a running system, find a fault without guessing, and learn from it, including when a coding agent does part of the work. It starts with the signals, follows them across services, and ends with an incident and its review. It opens at its own Lesson 1 and does not depend on the other courses.

`docs/design.md` has the authoring workflow; the lesson format is the same as in the other courses.

## Syllabus and milestones

Three weeks, three lessons each.

| Week | # | Slug | Milestone: after it you can |
|---|---|---|---|
| 1. Signals | 1 | `observability-signals` | Say which signal answers a question, and which question your telemetry cannot answer yet |
| | 2 | `structured-logging` | Design a log event that can be searched, joined to a trace and shared safely |
| | 3 | `metrics-and-slos` | Choose the metric type, labels and buckets that make a p99 and an SLO true |
| 2. Across services | 4 | `distributed-tracing` | Follow one request through HTTP, gRPC and a queue, and find where its time went |
| | 5 | `telemetry-pipelines` | Decide what to keep, sample, clean or drop, and what each choice will hide |
| | 6 | `actionable-alerting` | Write alerts that wake a person only for user harm, each with a runbook |
| 3. Diagnosis and learning | 7 | `production-debugging` | Halve the search space with each check, and stop the harm before you know the cause |
| | 8 | `observability-driven-development` | Ship a change with its evidence, and give an agent what it needs to diagnose a fault |
| | 9 | `incident-reviews` | Rebuild a timeline from evidence, and turn it into guardrails that you can test |

## What each lesson owns

A topic is taught once. Other lessons may use it in a sentence and name the lesson that teaches it.

| # | Teaches | Leaves to another lesson |
|---|---|---|
| 1 | Monitoring against observability, known and unknown questions, what each of the four signals answers and costs, moving from one signal to the next, seeing from outside and from inside, profiling | How to write each signal (2 to 4); what to store (5); alerts (6) |
| 2 | Events instead of sentences, one wide event for each request, field names, log levels, trace and correlation IDs in logs, log volume, not recording personal data and removing it in the application | Audit logs (security 9); secrets in logs (security 6); sampling and removal in the pipeline (5); metric labels (3) |
| 3 | Counters, gauges and histograms, rates, buckets and their error, why percentiles cannot be averaged, cardinality, RED and USE, turning an SLO into a query | What a percentile, an SLO and an error budget are, and the tail that comes from fan-out (foundations 2); burn-rate alerts (6) |
| 4 | Spans and their attributes, trace context in HTTP and gRPC headers, context through a queue, span links, reading a trace, the critical path, gaps and clocks, automatic against manual instrumentation | Which traces to keep (5, with one paragraph here); queues, retries and idempotency (foundations 8); tracing an agent's own run (harness 8) |
| 5 | The Collector, agent and gateway, batching and back-pressure, head and tail sampling and their arithmetic, sampling and correct counts, removing fields as a safety net, retention, what drives the bill, telemetry that fails with the system | How to write the signals (2 to 4); retention of audit logs (security 9) |
| 6 | Symptoms against causes, page against ticket, multi-window burn-rate alerts and the short window, low traffic, missing data, grouping and silence, alert fatigue, runbooks, reviewing alerts | What an SLO is (foundations 2); security alerts and base rates (security 9); an empty budget as policy (testing 9) |
| 7 | Stop the harm first, state the problem, what changed, hypothesis and test, halving by layer, time, version, flag and customer, `git bisect`, coincidence, working under pressure, notes | Flags and rollouts themselves (testing 6 and 7); incident roles (security 9); causing faults on purpose (testing 8) |
| 8 | Deciding the question before the code, telemetry as part of "done", testing telemetry, checking a change in production, what evidence to give an agent, read-only access, log text as untrusted input, testing an agent's hypothesis | Limiting an agent (harness 6); checking its code (harness 7); prompt injection (security 8) |
| 9 | When to write a review, building a timeline from evidence, contributing causes, hindsight, questions for an interview, actions that change the system, following them up, patterns across incidents, the capstone | Containment, legal duties and the short review of a security incident (security 9); delivery metrics (testing 9) |

## Two threads

- **Coding agents.** Each lesson says in a paragraph what its topic changes when an agent writes the code or reads the telemetry, and no more. Lesson 8 is where this is taught.
- **What you cannot see.** Each lesson says what its signal or method hides: a sampled trace, a bucket that is too wide, an alert that stays silent because there is no data.

## Current names

- The four signals in this course are logs, metrics, traces and profiles. OpenTelemetry's specification also counts baggage as a signal, and did not yet list profiles as supported in December 2026. "Three pillars" is a common phrase, not a standard.
- **High cardinality** is a problem of metric labels. In a log or a span, an order number is exactly what you want. The problem of logs is volume.
- Write "contributing causes", not "the root cause". An agent, or a person, offers a *hypothesis*.
- Write "postmortem" or "review". "Blameless" describes how it is held.
- Write "runbook" for the instructions of an alert. Security 9 says "playbook" for a leaked credential, and that is fine there.
- Write "trace ID". Use "correlation ID" only for systems without tracing.
- Log levels are code: `ERROR`, `WARN`, `INFO`, `DEBUG`. So are metric names, labels, header names and span attributes.
- MTTR and other averages of incidents are poor guides. Security 9 and testing 9 say why, so do not teach it again.

## Lesson format

- **Simile:** one everyday scene, with a table that maps each part to the system and says what it teaches.
- **Deep dive:** how it works underneath, what it costs, its trade-offs and the usual mistakes. At least one `<Compare>` table, plus `### Failure modes` and `### When not to use it`.
- **Scenario:** one outage, told as a series of questions: which signal was opened, what it ruled out, what was opened next. The fault is in a different service from the symptom. A real incident is told only from the affected company's own report. Anything else is marked `<Hypothetical />`.
- **Cheat sheet:** four to six rules worded for a code review or for the first minutes of an incident, and one paragraph to say aloud.
- **Question 1:** a trade-off with four believable options of similar length. Every option is explained.
- **Question 2:** an outage to triage. The prompt shows symptoms, and asks which signal to open first and why. That signal must really separate the likely causes, and the model answer says what each possible result would mean.
- **Question 3:** an open decision about instrumentation or alerting.

Code is TypeScript or a query in PromQL. Every snippet that can be run has been run, and names the version that it was run with if the version matters.

## The parcel service

Hypothetical scenarios share one fictional company, so that the course adds up. Each lesson must still make sense alone, and describes the company again in a sentence.

It is a parcel delivery service with 60 engineers in eight teams. Web shops book parcels through an API, and people follow them on a tracking page. The services are `booking`, `pricing`, `routing`, `tracking` and `notifications`, in TypeScript on Kubernetes. `booking` calls `pricing` and `routing` over gRPC; everything from outside comes in over HTTP. Scanners in 40 depots send an event for each parcel through a queue to `tracking`, which stores it in PostgreSQL. `notifications` reads the same events and sends messages through an outside provider. On a normal day it moves 400,000 parcels, with about six scans for each, and the evening sorting from 18:00 to 23:00 is the peak. Coding agents write much of the code, and people review it.

| # | Scenario |
|---|---|
| 1 | The tracking page is slow for a few shops only, and every dashboard is green |
| 2 | A shop says that 40 bookings vanished, and the logs of three services cannot be joined |
| 3 | The average and the p99 on the dashboard look fine, while one depot waits for seconds |
| 4 | Messages arrive an hour late, and each service says that it was fast |
| 5 | A failure that sampling threw away, in the week when the bill was cut |
| 6 | 70 alerts in a night, and the one about users was not among them |
| 7 | None if Cloudflare's report on 18 November 2025 supports it; otherwise bookings fail at random after three changes in one hour |
| 8 | An agent explains an outage convincingly, and is wrong until it gets the right evidence |
| 9 | The review of one incident, from the first draft that blames a person to a guardrail that is tested |

## Sourcing

- Primary sources only: the specification, official documentation, the original paper, the author of a method, or a company writing about its own system. Books by third parties and vendor explainers are further reading. *Site Reliability Engineering* and its workbook count, because there Google describes its own systems.
- State a product's behaviour or default only from its current documentation, with the version if it matters. OpenTelemetry changes quickly: say whether a part is stable.
- Mark what could not be confirmed with `<Verify>`.
- Do not repeat well-known figures that have no traceable origin, such as the cost of a minute of downtime or the share of incidents caused by change, unless the study is cited.
