# Application security: the nine-lesson course

How to build security into a design and its code from the first day, instead of waiting for an audit before launch. It opens at its own Lesson 1 and does not depend on the other courses.

`docs/design.md` has the authoring workflow; the lesson format is the same as in foundations and harness engineering.

## Syllabus and milestones

Three weeks, three lessons each.

| Week | # | Slug | Milestone: after it you can |
|---|---|---|---|
| 1. Design and identity | 1 | `threat-modelling` | Draw trust boundaries and turn STRIDE into a ranked list of fixes in a design review |
| | 2 | `authentication-and-identity` | Choose how users sign in and stay signed in, and spot token and session flaws |
| | 3 | `authorisation-and-access-control` | Pick an access model and prove that no user can reach another's data |
| 2. Boundaries and secrets | 4 | `input-validation-and-injection` | Find where untrusted input becomes code or a request, and close it for good |
| | 5 | `api-and-service-security` | Secure calls from clients, partners and other services |
| | 6 | `secrets-and-encryption` | Say what each layer of encryption protects against, and rotate a key without an outage |
| 3. Supply chain, AI and response | 7 | `supply-chain-security` | Triage a vulnerability by real risk and limit what a malicious package can do |
| | 8 | `securing-ai-features` | Ship an AI feature that stays safe when its model is fooled |
| | 9 | `monitoring-and-incident-response` | Detect, contain and learn from an incident using logs you can trust |

## What each lesson owns

A topic is taught once. Other lessons may use it in a sentence and link to its lesson.

| # | Teaches | Leaves to another lesson |
|---|---|---|
| 1 | Trust boundaries, attack surface, STRIDE, ranking, the four responses, when to review | How each defence works |
| 2 | Password storage, MFA, passkeys, OAuth 2.0 with PKCE, OIDC, JWT mistakes, sessions, cookies, account recovery | What a signed-in user may do (3); CSRF (4) |
| 3 | RBAC, ABAC, ReBAC, IDOR (also called BOLA), least privilege, tenant isolation, testing access | Machine identities and API keys (5) |
| 4 | Validation against encoding, SQL injection, XSS, CSP; and CSRF and SSRF, taught as a trusted party being tricked into sending a request | Prompt injection (8) |
| 5 | API keys and their rotation, mTLS, service identity, webhook signatures and replay, rate limits as a security control, BOLA and mass assignment in APIs | How BOLA works (3); token bucket mechanics (foundations 3) |
| 6 | What TLS and encryption at rest each protect, envelope encryption, KMS, rotation, secrets in git and logs | The TLS handshake (foundations 1) |
| 7 | Lockfiles, install scripts, dependency confusion, CVE triage with CVSS, EPSS and KEV, SBOM, provenance, pipeline permissions | Detecting a breach (9) |
| 8 | AI features shipped to users: prompt injection, retrieval permissions, output handling, tool authorisation, data leakage | Limiting a coding agent (harness 6) |
| 9 | Audit logs, detection, alert quality, containment, evidence, communication, blameless review | The controls that should have stopped it (1 to 8) |

## Lesson format

- **Simile:** one everyday scene, with a table that maps each part to the system and says what it teaches.
- **Deep dive:** how the flaw works, then the defence, its trade-offs and the usual mistakes. At least one `<Compare>` table, plus `### Failure modes` and `### When not to use it`.
- **Scenario:** an attack or a near miss, step by step, then the layers that stop it. A real incident is told only from the affected company's own report or an official investigation. Anything else is marked `<Hypothetical />`.
- **Cheat sheet:** four to six rules worded for a design review or a code review, and one paragraph to say aloud.
- **Question 1:** a trade-off with four believable options of similar length. Every option is explained.
- **Question 2:** a short snippet or request with a flaw. The learner names the exploit and fixes it.
- **Question 3:** an open threat-modelling or defence design question.

## The invoicing service

Hypothetical scenarios share one fictional company, so that the course adds up. Each lesson must still make sense alone, and describes the company again in a sentence.

It is an invoicing service used by 4,000 small companies, built by 30 engineers. It has a web app and an API; one PostgreSQL database for all customers, with a company number on each row; a file store for PDF invoices; a payment provider that sends webhooks; an API for accounting partners; an AI assistant that answers questions about invoices; and a build pipeline that uses npm packages. It runs in one cloud provider.

| # | Scenario |
|---|---|
| 1 | Design review of "get paid by link" |
| 2 | Accounts taken over with passwords leaked from another site |
| 3 | An outside accountant opens another company's invoices |
| 4 | "Import your logo from an address" reaches the cloud metadata service |
| 5 | A forged "payment received" webhook |
| 6 | A database credential found in an old commit |
| 7 | None: it tells the real TanStack compromise of May 2026, from the project's own report |
| 8 | A supplier's PDF gives orders to the AI assistant |
| 9 | A stolen support session, from the first alert to the review |

A lesson may tell a real incident instead, if a good primary report exists.

## Sourcing

- Primary sources only: the specification, the standards body, official documentation, the original paper, or a company writing about its own system. Books and other blogs are further reading.
- Standards change. Cite the current version by number and date, and check whether an older one has been replaced.
- State a product's behaviour or default only from its current documentation.
- Mark what could not be confirmed with `<Verify>`.
- Do not repeat well-known figures that have no traceable origin, such as how many times dearer a late fix is.

## Attack examples

Show enough to recognise and test a flaw in your own code, and no more. Aim every example at the lesson's own sample code, use reserved names such as `example.com`, and always follow it with the fix. No working malware and no ready-to-run attack tools.
