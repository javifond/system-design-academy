import type { Quiz } from '../schemas';

export default {
  lesson: 'api-and-service-security',
  q1: {
    prompt:
      'A payroll company opens an API to 140 accounting partners. Each partner’s server reads salaries for its own clients, and many partners run on hosting where they control neither the outgoing address nor the TLS settings. Today, all of them send an API key with each call. Twice this year, a partner’s proxy wrote full requests to a log that outsiders could read, and the key in it was used for weeks. The partners’ engineers have used OAuth with other suppliers. Which change is best?',
    options: [
      {
        id: 'A',
        text: 'Require mutual TLS from every partner, so that a copied request contains nothing that can be used again.',
        correct: false,
        why: 'It is the strongest answer to a leaked log, because the private key never travels. But many of these partners cannot set a client certificate where they run, and 140 of them would need certificates issued and renewed. It is a good choice for a few large partners who ask for it.',
      },
      {
        id: 'B',
        text: 'Move to OAuth client credentials, with tokens that last ten minutes and scopes for each partner.',
        correct: true,
        why: 'The secret now goes only to the token service. The calls that proxies log carry a token that is soon worthless and can do little. The partners know the flow, and their hosting allows it. The cost is a token service that must stay up, and a leaked token still works for up to ten minutes. A partner that logs its token request can still leak the secret, so rotation has to stay easy.',
      },
      {
        id: 'C',
        text: 'Keep the API keys, replace them every 30 days, and accept each key only from the partner’s own addresses.',
        correct: false,
        why: 'Regular replacement and a list of addresses both limit a stolen key, and nobody has to learn a new flow. But a key would still work for up to 30 days after a leak, and many partners cannot promise a fixed address, so the list would block honest calls or be left open.',
      },
      {
        id: 'D',
        text: 'Have partners sign each request with a private key, covering the path, the body and the time.',
        correct: false,
        why: 'The secret never travels, and a logged request is useless once its time has passed. It also needs nothing from the hosting. But 140 teams must each produce exactly the same bytes as you do, and every mistake looks like an attack. That effort pays off for payment orders, more than for reading data.',
      },
    ],
  },
  q2: {
    prompt: `A travel card company has two services. When a top-up is paid, **payments** sends an event to **cards**, which adds the credit. The same company runs both.

\`\`\`ts
// payments: sends the event
const body = JSON.stringify(event);
await fetch(CARDS_URL, {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    'x-sent-at': String(nowSeconds()),
    'x-signature': hmacHex(SECRET, body),
  },
  body,
});

// cards: receives it
app.post('/events', rawBody, async (req, res) => {
  const age = nowSeconds() - Number(req.get('x-sent-at'));
  if (!(Math.abs(age) <= 300)) return res.sendStatus(400);

  const given = req.get('x-signature') ?? '';
  if (!safeEqual(given, hmacHex(SECRET, req.body))) {
    return res.sendStatus(401);
  }

  const event = JSON.parse(req.body.toString('utf8'));
  // add() returns false if the id is already there
  const isNew = await seen.add(event.id, { ttl: 600 });
  if (isNew) {
    await cards.addCredit(event.cardId, event.amount);
  }
  res.sendStatus(200);
});
\`\`\`

- \`rawBody\` gives the body as bytes. \`safeEqual\` compares in constant time.
- \`ttl\` is in seconds. An event is a few minutes old at most, so ids are kept for ten minutes.
- The cards service answers to the whole company network.
- Both services log full requests for 30 days. 45 support agents can search the logs, and many have a travel card.

Who can get free credit here, and how? Fix it, and say in which order you would release the changes.`,
    modelAnswer: `**The flaw.** The signature covers the body only. \`x-sent-at\` is outside it, so whoever sends the request can write any time there. The time check looks right, and proves nothing.

The second defence leans on the first. Ids are kept for only ten minutes, because “an event is a few minutes old at most”. That is true only if the time can be trusted.

**The exploit.** A support agent tops up their own card once, with £50, and pays for it. They find that event in the log, then wait until its id has been forgotten. From inside the company network, they send the same body and signature, with the time of now:

\`\`\`http
POST /events HTTP/1.1
Host: cards.internal.example.com
Content-Type: application/json
x-sent-at: <the time now>
x-signature: <copied from the log>

<the same body, byte for byte>
\`\`\`

The time is fresh. The signature matches, because the body has not changed. The id is no longer in the store. The card gets another £50, and this works again every ten minutes. The agent never learns the secret, and does not need to.

An **unchanged** copy would fail, since its time is old. That is why a simple replay test passes and the flaw stays hidden.

**The fix.**

1. **Sign the time with the body.** The sender signs \`\${sentAt}.\${body}\`, and the receiver computes the same. A changed time then breaks the signature.
2. **Remember each event for good.** Put the event id in a database table with a unique constraint. Insert it and add the credit in **one transaction**. This also repairs a quieter fault: today, a crash after \`seen.add\` loses the customer’s credit, because the retry is taken for a copy.
3. **Keep signatures out of the logs,** and mask them in the old ones.
4. **Narrow the door.** Only the payments service may call \`/events\`, and it proves that with its own certificate.

**The order.** Release step 2 first. It needs no change in the sender, and it stops repeats of every event in the new table. Before it goes live, load the ids of past top-ups into the table, or the last 30 days of logs can still be used once each.

Then change the signature without losing events: the sender adds the new signature in a second header, with a new secret, and the receiver starts to **require** it. Only then does the sender stop sending the old one. While the receiver still accepts the old kind, an attacker will simply use that.

**Tests.** Send a copy with a new time after eleven minutes, and expect a refusal. Send the same event twice at the same moment, and expect one credit.

**What is left.** Somebody who steals the secret can still sign false events. If that worries us, the cards service asks payments for the top-up before adding the credit, or payments signs with a private key that cards does not hold.`,
    rubric: [
      {
        id: 'unsigned-time',
        criterion:
          'Sees that `x-sent-at` is not covered by the signature, so the sender can set it freely.',
        points: 2,
      },
      {
        id: 'exploit',
        criterion:
          'Describes a working attack: copy a logged event, wait until its id is forgotten, and send the same body and signature with a new time.',
        points: 2,
      },
      {
        id: 'who',
        criterion:
          'Says that a person with log and network access can do this without knowing the secret.',
        points: 1,
      },
      {
        id: 'sign-time',
        criterion: 'Puts the time inside the signed text.',
        points: 2,
      },
      {
        id: 'permanent-id',
        criterion:
          'Keeps event ids for good under a unique constraint, in the same transaction as the credit.',
        points: 2,
      },
      {
        id: 'order',
        criterion:
          'Gives a safe release order, and sees that the hole stays open while the old signature is still accepted.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A parcel company has an API for 2,500 online shops, which book deliveries and read their status. 40 local carriers send it events: 3 million a day, with a peak of ten times the average. About 600,000 of those events say “delivered”. Each of these pays the carrier £3 and closes the customer’s claim for a lost parcel. 2% of parcels are worth more than £200. A public tracking page asks only for a nine-digit parcel number and shows the receiver’s name and town. About 30 million numbers are in use. Inside, six services call each other, and any of them can ask the address service for any address. Two small carriers cannot sign messages. Design how each caller proves who it is, which limits you set, and what you check before money moves. Say what you build first, and what you accept.',
    modelAnswer: `**The callers and their proofs.**

| Caller | Proof | Why |
|---|---|---|
| 2,500 shops | A scoped API key per shop, stored as a hash | Small teams, server to server. OAuth client credentials for the large ones |
| 38 carriers | A signature over the time and the raw body, one secret each | A leak at one carrier does not let anybody speak for another |
| 2 carriers that cannot sign | We ask **them** for changes every ten minutes | No unsigned door is opened. They are paid a little later |
| Our six services | Mutual TLS with short-lived certificates | The network is not proof |
| The public | Nothing but the parcel number, so show almost nothing | See below |

**The events.** 3 million a day is about 35 a second, and 350 at the peak. Checking a signature is cheap at that rate. Saving the event id once and answering at once keeps the peak away from the slow work. A queue takes the rest.

**Before we pay the £3.** The event must come from **the carrier that has this parcel**. A valid signature from carrier A about carrier B’s parcel is refused. The parcel must be out for delivery, and it is paid once: a unique constraint on parcel and payment, not only on the event id, because a carrier can send a second event about the same parcel.

I cannot ask a carrier to confirm its own word, so a signature does not stop a dishonest carrier. For the 2% above £200, I also require proof of delivery, such as a code from the receiver. That is 12,000 parcels a day, which is enough to matter and small enough to handle. For the rest, I pay weekly and compare each carrier’s rate of claims with the others.

A “delivered” event should not close a claim on its own. The receiver gets a message, and has seven days to object.

**The tracking page.** 30 million numbers in use out of a billion means that about one guess in 33 finds a real parcel. A script with 10,000 guesses reads about 300 names and towns. A limit by address slows it, and an attacker with many addresses goes round it. So the main fix is in the design:

- With the number only, show the status and nothing about the person.
- Name and town need the postcode too, with a few wrong tries per **parcel**, whatever the address.
- New parcels get long random numbers in their links.

**Limits for shops.** By shop and not by address: a number of calls a minute, a separate budget for searches, and a largest page of 100. A shop sees only its own parcels, and the shop comes from the key, never from the request.

**The address service.** Today it is a confused deputy: any service gets any address. It should accept two callers by name, such as routing and labels, and the request must say for which parcel and which shop or user. It answers for that parcel only, and logs each read.

**First.**

1. Take names off the tracking page. It is a small change, and anybody can abuse it today.
2. Signatures, carrier ownership and pay once, because that is where the money goes.
3. The address service’s list of callers.
4. Shop scopes and key rotation, then certificates for all services.

**What I accept.** A carrier can still claim false deliveries of cheap parcels until the weekly comparison shows it. At £3 each, checking every one costs more than it saves. The head of operations signs this, with a limit per carrier above which payment stops.

**Trade-off.** The postcode makes tracking slower for a person who has only the number. I would put a link with the long random number in each message, so most people never type anything.

**How I know that it works.** Tests play the attacker: an event from the wrong carrier, the same delivery under two event ids, 50 wrong postcodes from 50 addresses, and the label service asking for an address without a parcel.`,
    rubric: [
      {
        id: 'proofs',
        criterion:
          'Gives each kind of caller a fitting proof, with a reason, and one secret for each shop and carrier.',
        points: 2,
      },
      {
        id: 'unsigned-carriers',
        criterion:
          'Handles the two carriers that cannot sign without opening an unprotected address.',
        points: 1,
      },
      {
        id: 'money',
        criterion:
          'Checks that the event comes from the carrier that has the parcel, and pays once per parcel, before the £3 moves.',
        points: 2,
      },
      {
        id: 'tracking',
        criterion:
          'Uses the numbers to show that parcel numbers can be guessed, and does not rely on a limit by address alone.',
        points: 2,
      },
      {
        id: 'internal',
        criterion:
          'Restricts who may call the address service and for which parcel, instead of trusting the network.',
        points: 1,
      },
      {
        id: 'limits',
        criterion: 'Sets limits by shop, including a largest page size.',
        points: 1,
      },
      {
        id: 'order-accept',
        criterion: 'Says what comes first and accepts one risk openly, with a reason.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
