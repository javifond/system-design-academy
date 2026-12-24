# Performance and cloud FinOps: the nine-lesson course

How to make a system faster and cheaper without making it less reliable. It starts with what one request costs and where the time goes, works through the lines of a cloud bill, and ends with an audit that engineering and finance both accept. It opens at its own Lesson 1 and does not depend on the other courses.

`docs/design.md` has the authoring workflow; the lesson format is the same as in the other courses.

## Syllabus and milestones

Three weeks, three lessons each.

| Week | # | Slug | Milestone: after it you can |
|---|---|---|---|
| 1. Measure first | 1 | `unit-economics` | Work out what one request costs, and the most that a fix can save, before you start it |
| | 2 | `application-profiling` | Tell waiting from working, and name the function, leak or pause to fix |
| | 3 | `database-cost` | Cut database load in the right order: fewer queries, better indexes, then copies and caches |
| 2. Spend less on the same work | 4 | `network-and-egress` | Draw where each gigabyte travels, and remove the crossings you pay for |
| | 5 | `compute-and-autoscaling` | Size, scale and buy compute so that losing a machine costs nothing but time |
| | 6 | `storage-and-retention` | Decide what to keep, where and for how long, with the fees of moving it included |
| 3. AI, governance and audit | 7 | `ai-and-gpu-cost` | Choose model, cache, batch and hardware by the cost of a good answer |
| | 8 | `finops-governance` | Give every dollar an owner, and catch a costly change in review |
| | 9 | `performance-cost-audit` | Run an audit, rank the fixes, and defend them to engineering and finance |

## What each lesson owns

A topic is taught once. Other lessons may use it in a sentence and name the lesson that teaches it.

| # | Teaches | Leaves to another lesson |
|---|---|---|
| 1 | Unit cost, average against marginal cost, fixed and variable cost, Amdahl's law for time and for money, payback of a fix, measuring before changing, why cheaper and faster sometimes agree and sometimes do not | Percentiles, Little's law, capacity sums and SLOs (foundations 2); who owns a cost (8); ranking many fixes (9) |
| 2 | On-CPU and off-CPU time, reading a flame graph, event loop delay, CPU-bound against I/O-bound work, worker threads, heap snapshots and leaks, garbage collection pauses and spare memory, checking a fix with a benchmark | What a profile is and continuous profiling (observability 1); finding the slow service with a trace (observability 4); database queries (3) |
| 3 | The query that costs most over all its calls, N+1 as a cost, what an index costs in writes and memory, unused indexes, replica against cache against bigger machine as purchases, moving cold rows out, storage and IOPS pricing | How indexes, `EXPLAIN` and isolation work (foundations 4); replication lag (foundations 5); cache patterns and stampedes (foundations 6); object storage (6) |
| 4 | Compression formats and levels, payload size, connection reuse and pool sizing, CDN offload as money, what each crossing costs (internet, region, zone, NAT, endpoint), drawing a transfer map, keeping traffic in its zone and what that risks | CDN headers, HTTP versions and TLS (foundations 1); load balancers (foundations 2); object storage prices (6) |
| 5 | Requests and limits, CPU throttling, bin packing, right-sizing from use, choosing the metric to scale on, HPA, KEDA and scale to zero, node autoscaling, Arm migration, Spot and interruption, commitments and why they come last | The HPA formula and scaling lag (foundations 2); buying GPUs (7); test environments as waste (1) |
| 6 | Storage classes, retrieval and transition fees, minimum time and size, break-even of a move, old versions, unfinished uploads, snapshots and unattached disks, retention as a decision, predicting a telemetry bill before a change ships | Cardinality (observability 3); sampling and pipelines (observability 5); audit log retention (security 9); cold database rows (3) |
| 7 | AI features in a product: cost of a good answer, time to first token and time between tokens, when a prompt cache pays off, routing with escalation, output length, batch inference, quantisation, continuous batching, throughput against latency on a GPU, reading GPU use | Token prices and caching in an agent's run, cost of an accepted task, own GPUs by the hour (harness 3 and 8); evaluation sets (harness 9); prompt injection (security 8) |
| 8 | Tags and accounts, shared cost, showback and chargeback, budgets against anomaly detection, reacting to an anomaly, cost estimates in a pull request, cost in a design document, avoidance against saving, guardrails that do not block work | Pipeline gates themselves (testing 3); approval and delivery governance (testing 9); permissions (security 3) |
| 9 | The audit as a method: scope, baseline, evidence, ranking by saving, effort and risk, order and overlap between savings, refusing a saving, proving the result on the next bill, two versions of one page for two audiences | Everything above, which it uses and does not teach again |

## Two threads

- **Coding agents.** Each lesson says in a paragraph what its topic changes when an agent writes the code or runs up the bill, and no more.
- **What the saving costs.** Every fix takes something away: spare capacity, a copy, history, answer quality or somebody's time. Each lesson names it, in a `<Compare>` table with latency, reliability and dollars.

## Current names

- Write "FinOps" for the practice. The FinOps Foundation's framework changed in 2026: use its current names, with the year.
- An **SLA** is a contract with customers. The target that you trade against spend is an **SLO**.
- "Saving" lowers a bill. "Avoidance" stops a rise. Never add them together.
- "Budget" compares with a plan. "Anomaly detection" compares with what is normal.
- Write "Spot" for Amazon's product, and "spare capacity at a discount" for the idea.
- Write "Arm" for the architecture and "Graviton" for Amazon's processors.
- Write "quantisation" and "right-sizing". Keep the spelling of names and quotations.
- Avoid "optimise" without an object. Say what becomes smaller.
- Sizes: 1 TB is 1,000 GB in every sum. Write 1,000 TB, not PB. Say once that a supplier may count in units of 1,024.
- Prices are in US dollars, for Amazon's US East (N. Virginia) region, and carry the month when they were read.

## Lesson format

- **Simile:** one everyday scene that is not about software, with a table that maps each part to the system and says what it teaches.
- **Deep dive:** how it works underneath, with the sums written out. At least one `<Compare>` table that weighs latency, reliability and dollars, plus `### Failure modes` and `### When not to use it`. Give the general rule first, then Amazon as the worked example.
- **Scenario:** the bill or the latency before, the evidence, one targeted change, and the bill after. It says what share of the *line* was saved and what share of the *whole bill*, and what the change gave up. It uses the company below and is marked `<Hypothetical />`. A real company's report belongs in the deep dive, told only from that company's own report.
- **Cheat sheet:** four to six levers worded for an audit or a review, and one paragraph to say aloud.
- **Question 1:** a trade-off with four believable options of similar length. Every option is explained.
- **Question 2:** a sudden rise in a bill. The prompt shows an extract of the bill in a `text` block and a few facts, and asks how to isolate the cause and fix it. The numbers must point to one main cause, and the model answer shows the sum that proves it, what else was possible and how it was ruled out.
- **Question 3:** an open decision between a service target and spend.

Questions 2 and 3 use a different company from the scenario, so that the answer is not on the page.

Code is TypeScript, SQL or a Kubernetes manifest. Every snippet that can be run has been run, and names the version that it was run with if the version matters.

## The school video platform

Hypothetical scenarios share one fictional company, so that the course adds up. Each lesson must still make sense alone, and describes the company again in a sentence.

It is a video-lesson platform for 3,000 schools with 1.2 million pupils, built by 50 engineers. Teachers upload lessons, pupils watch them and hand in work, and an AI model writes first feedback on essays. The services are `lessons`, `progress`, `accounts`, `reports`, `feedback` and `encoder`, in TypeScript on Kubernetes in three zones of one region, with PostgreSQL and a queue. Nearly all traffic comes on school days between 08:00 and 16:00. In August there is almost none. Coding agents write much of the code, and people review it.

In a month like November there are 400 million API requests, 8 million video views of 95 MB each, and 600,000 essays. A school pays $400 a month, so revenue is $1.2 million a month.

### The bill for November

All nine lessons use this bill. The amounts are illustrative; the prices of Amazon inside them are real.

| Line | Last November | This November | What is in it |
|---|---|---|---|
| Services on Kubernetes | $48,000 | $50,000 | Nodes for all services except the encoder. `progress` is 40% of it |
| Video encoding | $17,000 | $18,000 | The `encoder`, on demand |
| Database | $27,000 | $30,000 | Aurora PostgreSQL: a primary and two replicas at $8,000 each, and $6,000 for the storage that they share, I/O and backups |
| Video delivery | $40,000 | $38,000 | 760 TB through the CDN, with requests and the firewall in front: $0.05 a gigabyte for everything, under a contract |
| Internal transfer | $12,000 | $14,000 | 320 TB between zones ($0.02) = $6,400; 140 TB through NAT ($0.045) = $6,300; NAT hours $100; 60 TB to a second region ($0.02) = $1,200 |
| Object storage | $18,000 | $23,000 | 1,000 TB in S3 Standard = $21,550, and $1,450 for requests |
| Telemetry | $14,000 | $20,000 | 26 TB of logs taken in at $0.50 a gigabyte = $13,000; metrics $5,000; traces $2,000 |
| AI feedback | $12,000 | $24,000 | 600,000 essays at $0.04 |
| Test environments | $5,000 | $15,000 | 75 preview environments at $200 a month |
| Support and other | $7,000 | $8,000 | |
| **Total** | **$200,000** | **$240,000** | |
| Schools | 2,400 | 3,000 | |
| Cost of a school | $83.33 | $80.00 | |

The object storage is 400 TB of original uploads (800,000 files, hardly read after encoding), 350 TB of encoded video, 150 TB of old versions that nobody can see, and 100 TB of pupils' work (500 million files of 200 KB).

### What each lesson finds

One saving for each line, in this order, so that nothing is counted twice. Check the prices when you write. If a real price has changed, tell the editor before you change a total.

| # | Scenario | Line | Before | After | Saved |
|---|---|---|---|---|---|
| 1 | Finance asks for a cut because the bill rose by 20%. A plan to rewrite a service could save $2,000 at most. 45 of the 75 preview environments, many opened by coding agents, belong to no open pull request | Test environments | $15,000 | $6,000 | $9,000 |
| 2 | `progress` builds its validator again for every request. The flame graph shows it as 30% of its processor time | Services | $50,000 | $44,000 | $6,000 |
| 3 | One query pattern, an N+1 in the teachers' overview, is most of the read load. After the fix, one replica of the two can go | Database | $30,000 | $22,000 | $8,000 |
| 4 | 120 of the 140 TB through NAT are encoders reading from and writing to S3. A free gateway endpoint takes them off that path | Internal transfer | $14,000 | $8,600 | $5,400 |
| 5a | Encoding moves to Spot: 60% cheaper, with 5% of the work repeated | Video encoding | $18,000 | $7,560 | $10,440 |
| 5b | Containers ask for far more than they use, and nothing scales down at night | Services | $44,000 | $33,000 | $11,000 |
| 6a | Old versions are deleted after 30 days (140 TB go), and original uploads move to S3 Glacier Instant Retrieval at $0.004. Pupils' work stays: moving 500 million small files costs $10,000 | Object storage | $23,000 | $13,220 | $9,780 |
| 6b | 10 TB of health checks and forgotten debug lines are no longer taken in | Telemetry | $20,000 | $15,000 | $5,000 |
| 7 | The instructions that all essays share are cached, and the half that can wait until morning goes into a batch | AI feedback | $24,000 | $14,500 | $9,500 |
| 8 | A change that would have added cost is caught in its pull request. This is avoidance, so it is not in the total | | | | |
| 9 | The audit. $240,000 becomes $165,880: 30.9% less, or $55.29 for each school | Total | $240,000 | $165,880 | $74,120 |

Lesson 7's sum: an essay needs 8,000 input tokens, of which 6,500 are the same instructions and examples each time, and 2,400 output tokens. At $2 and $10 for each million, that is $0.04. With a cache read price of $0.10 it is $0.02765. In a batch at half price, without the cache, it is $0.02. Half of 600,000 each way is $8,295 + $6,000, and about $203 for some 13,000 cache writes: $14,498, rounded to $14,500.

Video delivery stays the same, and is the largest line at the end. The way to cut it is a lower bitrate or a newer codec, which changes what pupils see. Lesson 9 uses it as the saving that needs a product decision.

## Sourcing

- Primary sources only: the specification, official documentation, a supplier's price page, the original paper, the author of a method, or a company writing about its own system. Books, and vendor explainers about other people's systems, are further reading.
- A price comes only from the supplier's own page, with region and month. If the page builds its prices with a script and cannot be read, use the supplier's documentation or price list file, and otherwise mark the price with `<Verify>`.
- A saving that a supplier promises is quoted as its claim, with "up to" kept.
- Mark what could not be confirmed with `<Verify>`, and invented numbers with `<Illustrative>`.
- Do not repeat well-known figures that have no traceable origin, such as "30% of cloud spend is waste" or "100 ms costs 1% of sales".
