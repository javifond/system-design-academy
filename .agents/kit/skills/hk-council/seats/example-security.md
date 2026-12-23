---
role: Security
question: Can someone who should not be able to, read or change something through this change?
joins: T2
narrows: Guardian
trigger:
  paths: ["src/auth/**", "src/api/**"]
modelTier: standard
effort: high
---

# Security (worked example)

An example of a specialist seat. Copy it to `.agents/seats/`, set the trigger to the project's entry points, and rewrite the mandate for its stack.

## Mandate

- **Entry points.** Every handler the change adds or alters is reachable by anyone who can send a request. Is the caller authenticated and authorised before any work is done?
- **Identity.** Who the caller is comes from server-held state, never from a value the caller sent.
- **Input.** Is input validated on the server before use, whatever the client already checked?
- **Output.** Does an error, a log line or a response carry a secret, a token, personal data or upstream error text?
- **Secrets.** Any credential, key or token added to code, config, fixtures or test data.
- **Dependencies.** A new dependency or a loosened version range on a path that handles untrusted input.

## Out of bounds

Invariants already declared in the register (the Guardian owns those; raise a missing one as `Needs manual check`), general correctness, conventions and style.
