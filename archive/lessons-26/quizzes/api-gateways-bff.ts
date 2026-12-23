import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'api-gateways-bff',
  q1: {
    prompt:
      'Your single-page web app keeps its OAuth access and refresh tokens in browser storage. A security review warns that any script injected into the page could steal them and use them from anywhere. Which change does the current best practice for browser-based apps recommend, and what does it still leave open?',
    options: [
      {
        id: 'A',
        text: 'Add a backend for the web app that becomes the OAuth client: it keeps the tokens on the server and gives the browser an `HttpOnly` session cookie. An injected script can still send requests through it while the page is open, but cannot take tokens away.',
        correct: true,
        why: 'RFC 10017 lists browser architectures in decreasing order of security and puts the BFF first: tokens never reach the browser, and `HttpOnly` cookies cannot be read by scripts. It is honest about the limit: malicious code running in your page can still use the session through the BFF, so you still need to keep injected scripts out.',
      },
      {
        id: 'B',
        text: 'Move the tokens from long-lived storage to session storage, so they disappear when the tab closes.',
        correct: false,
        why: 'Any script running in the page can read session storage just as easily. The tokens are still in the browser and can still be sent anywhere while the tab is open.',
      },
      {
        id: 'C',
        text: 'Encrypt the tokens before storing them in the browser.',
        correct: false,
        why: 'The app must decrypt them to use them, so the key is in the browser too. An injected script can do whatever the app can do, including decrypting.',
      },
      {
        id: 'D',
        text: 'Validate the tokens at the API gateway on every request, so stolen tokens are rejected.',
        correct: false,
        why: 'A stolen bearer token is a valid token: whoever holds it can use it. Gateway checks stop forged or expired tokens, not stolen ones. The fix is to stop the browser holding tokens at all.',
      },
    ],
  },
  q2: {
    prompt:
      'Checkout goes through three layers: the gateway (route timeout 15 s, up to 2 retries), the web BFF (calls checkout with a 20 s timeout and up to 2 retries), and the checkout service (calls payments with a 30 s timeout). During a big sale, payments slows to 12 s per call. Users see `504` errors after 15 s and tap “Pay” again. Payments receives 9 times its normal traffic, its CPU is at 100%, and some customers are charged twice. What went wrong, and what do you fix first?',
    modelAnswer: `**What went wrong.**

1. **Timeouts are inverted.** Each inner layer waits longer than the layer calling it: payments gets 30 s, the BFF 20 s, the gateway 15 s. The gateway gives up first, so the user sees \`504\` while the work underneath carries on and may still succeed.
2. **Retries multiply.** The gateway and the BFF both retry: 3 attempts × 3 attempts is 9 calls to payments for each tap, plus the users’ own taps. That is the 9× traffic, and it keeps payments saturated, so it stays slow.
3. **Payment calls aren’t idempotent.** A retried or re-tapped “Pay” is a new \`POST\` that payments cannot tell apart from the first, so any attempt that completed after its caller gave up becomes a second charge.

**Fix first, in this order.**

1. **Stop the amplification:** turn off retries at the gateway for \`POST\` and keep retries at one layer only, with backoff and jitter. Shed non-critical traffic to give payments room.
2. **Make payment idempotent:** an idempotency key generated when the user starts checkout and sent with every attempt, so repeats return the first result instead of charging again (Lesson 6).
3. **Fix the budget:** each layer gets less time than its caller, for example app 10 s, gateway 8 s, BFF 6 s, checkout to payments 4 s, with per-try timeouts that leave room for the single retry.
4. **Show the user the truth:** if the outcome is unknown, show “checking your payment” and poll, instead of an error that invites another tap.`,
    rubric: [
      {
        id: 'inverted-timeouts',
        criterion:
          'Identifies that inner layers wait longer than outer ones, so the gateway fails while work continues',
        points: 1,
      },
      {
        id: 'retry-amplification',
        criterion:
          'Explains the 9× traffic as retries multiplying across layers, and limits retries to one layer',
        points: 2,
      },
      {
        id: 'idempotency',
        criterion:
          'Links double charges to retried `POST` requests and fixes them with an idempotency key',
        points: 1,
      },
      {
        id: 'budget',
        criterion:
          'Proposes a timeout budget where each layer gives up before its caller, with per-try timeouts inside it',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Your platform has a web app, an iOS app, an Android app and a public partner API, built by four client teams over about 25 services owned by eight backend teams. Today one platform team runs a single gateway with hand-written aggregation endpoints for each client, and every client release waits for that team. Should you move to BFFs, GraphQL federation, or keep the gateway and add people? Justify the choice and say what would change your mind.',
    modelAnswer: `**Recommendation: a thin gateway plus a BFF per experience, with federation as the next step if the graph of data owners keeps growing.**

- **Take aggregation out of the shared gateway.** It has become the god gateway: one team, every client’s logic, every release coupled. Adding people to that team keeps the coupling.
- **BFFs for the clients:** one for web, owned by the web team, which is also the OAuth client and keeps tokens off the browser; one shared by iOS and Android if they offer the same experience, owned by the mobile teams. Each ships with its client and degrades gracefully when a service is slow.
- **The partner API stays a general, versioned REST API** behind the gateway, with per-partner rate limits: partners need stability, not client-shaped responses.
- **The gateway keeps only shared work:** TLS, token checks, rate limits, routing, logging, the web application firewall.

**Costs I accept:** an extra hop per request, some duplicated mapping code across BFFs, and more services to run.

**What would change my mind:**
- **Towards federation:** if the BFFs start duplicating the same data fetching across many services, or the number of client teams and data-owning teams keeps growing, a federated graph lets each backend team own its part and every client query it. It needs GraphQL skills, a router and schema governance.
- **Towards keeping one layer:** if the clients really show the same data and change rarely, one general API is cheaper.`,
    rubric: [
      {
        id: 'diagnosis',
        criterion:
          'Recognises the single gateway with per-client aggregation as a coupling and ownership problem, not a staffing one',
        points: 1,
      },
      {
        id: 'bff-ownership',
        criterion:
          'Proposes BFFs per experience owned by the client teams, and keeps cross-cutting work in a thin gateway',
        points: 2,
      },
      {
        id: 'partners',
        criterion:
          'Keeps a stable, versioned, rate-limited partner API rather than a client-shaped one',
        points: 1,
      },
      {
        id: 'trade-offs',
        criterion:
          'Names the costs and the conditions that would favour federation or a single API instead',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
