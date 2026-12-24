import type { Quiz } from '../schemas';

export default {
  lesson: 'threat-modelling',
  q1: {
    prompt:
      'A company has six product teams, one security engineer, and a release every week. An outside firm tests the product once a year. Its last report had four serious findings, and all four were flaws in the design: the code did what it was meant to do. Which change helps most?',
    options: [
      {
        id: 'A',
        text: 'Pay for the outside test every quarter, so that design flaws are found within three months.',
        correct: false,
        why: 'It finds them sooner, but still in a finished product that customers use. Each finding is a redesign. The test is worth keeping as a check on the rest, not as the way to learn that a control was never planned.',
      },
      {
        id: 'B',
        text: 'Have the security engineer review and approve every design before a team may start.',
        correct: false,
        why: 'It is early enough, but one person cannot keep up with six teams that release each week. The queue grows, reviews get shallow or teams go round them, and the teams never learn to see the flaws themselves.',
      },
      {
        id: 'C',
        text: 'Have each team hold a one-hour threat model when a change moves a trust boundary.',
        correct: true,
        why: 'It works on the design, where these flaws are, and at a time when the design can still change. The trigger keeps the number of sessions low, and the people who know the system do the work, so it grows with the teams. The cost is an hour per session and some coaching from the security engineer, and it does not find coding mistakes, so the other checks stay.',
      },
      {
        id: 'D',
        text: 'Add a code scanner to every pull request, and block the merge on any serious result.',
        correct: false,
        why: 'It is early, cheap and useful for known coding mistakes. But the four findings were not coding mistakes. A scanner cannot report a rule that nobody wrote down.',
      },
    ],
  },
  q2: {
    prompt: `A shop’s refund service sits behind a gateway. The gateway checks the user’s session. **For staff accounts only**, it then adds the header \`x-role: admin\`. It passes on every header that the browser sent, as it arrived. The service also answers directly to anything on the company network.

\`\`\`ts
// The gateway has already checked who this is.
app.post('/refunds', async (req, res) => {
  if (req.header('x-role') !== 'admin') {
    return res.sendStatus(403);
  }
  const { paymentId, amount } = req.body;
  await payments.refund(paymentId, amount);
  res.sendStatus(204);
});
\`\`\`

Name the trust boundary that this design gets wrong, show how an ordinary customer could exploit it, and fix it. Then name two other STRIDE threats in the same few lines.`,
    modelAnswer: `**The boundary.** The line runs between the caller and the refund service. The service treats \`x-role\` as a fact, but a header is only text that the sender chose. The comment “has already checked who this is” is true for the user, and false for the header.

**The exploit.** A customer signs in normally and adds one header:

\`\`\`http
POST /refunds HTTP/1.1
Host: shop.example.com
Cookie: session=<their own, valid session>
x-role: admin
Content-Type: application/json

{ "paymentId": "pay_123", "amount": 500 }
\`\`\`

The gateway accepts the session. The customer is not staff, so it adds nothing, and it passes the customer’s own \`x-role\` through. The service sees \`admin\`. This is **elevation of privilege**, by way of a spoofed header.

There is a second way in: anything on the company network, such as a weak test server, can call the service directly with the same header.

**The fix, in layers.**

1. **At the gateway:** remove \`x-role\`, and every other identity header, from each incoming request before adding its own. This closes the first hole today.
2. **At the service:** stop trusting plain text. The gateway sends a short-lived signed token that names the user, the role and this service as the audience, and the service checks it. A copied header is then worthless.
3. **On the network:** the service accepts connections only from the gateway, which proves its identity with a certificate.
4. **A test that plays the attacker:** a customer’s session with \`x-role: admin\` must get 403. So must a direct call without a token.

Step 1 alone is not enough. It depends on every future route and every new gateway doing the same.

**Two other threats in the same lines.**

- **Tampering:** \`amount\` comes from the request. Even an honest administrator could refund more than was paid, by mistake. The server should look up the payment, and refuse more than what is left to refund.
- **Repudiation:** nothing records who made the refund. Write the user, the payment, the amount and the time to an audit log.

Also acceptable: **denial of service**, or loss of money at speed, because nothing limits how many refunds one account can make.`,
    rubric: [
      {
        id: 'boundary',
        criterion:
          'Says that the service trusts a header that the caller can set, so the check is on the wrong side of the boundary.',
        points: 2,
      },
      {
        id: 'exploit',
        criterion:
          'Shows that a signed-in customer can send `x-role: admin`, and that the gateway passes it through.',
        points: 2,
      },
      {
        id: 'strip',
        criterion: 'Has the gateway remove identity headers that arrive from outside.',
        points: 1,
      },
      {
        id: 'verify',
        criterion:
          'Has the service check proof of identity itself, such as a signed token, instead of relying on the gateway alone.',
        points: 2,
      },
      {
        id: 'direct',
        criterion: 'Closes direct access from the company network.',
        points: 1,
      },
      {
        id: 'others',
        criterion:
          'Names two other threats with a fix, such as an unchecked amount and no audit log.',
        points: 2,
      },
    ],
  },
  q3: {
    prompt:
      'A group of clinics wants patients to upload photos and documents before an appointment. Staff open the files in their browser. An outside company scans each file for viruses. A doctor can share a file with another hospital through a link that expires. Threat-model the feature: describe the trust boundaries, give the five threats that worry you most as full sentences, rank them, choose an answer for each, and say what you accept and how you will know that the fixes work.',
    modelAnswer: `**What we are building.** Patient → upload API → file store → scanning company → staff browser, and file store → link → other hospital.

**Trust boundaries.**

1. Patient to API. We control neither the device nor the file.
2. Our system to the scanning company. Health data leaves our control.
3. **File to staff browser.** This one is easy to miss. A file from a stranger is opened by somebody with access to every patient.
4. Between patients, and between clinics, inside the same store.
5. Link to the other hospital. Whoever holds the link gets in.

**The threats, ranked.**

| Threat | STRIDE | Rank |
|---|---|---|
| **1.** A patient uploads a web page named as a photo. When a nurse opens it, its script runs with the nurse’s session and reads other patients’ records | Elevation, disclosure | High |
| **2.** A patient or a member of staff changes the file number in an address and reads somebody else’s documents | Disclosure | High |
| **3.** A share link is forwarded or appears in a log, and a stranger opens a medical file | Disclosure | High |
| **4.** The scanning company is broken into, or keeps copies, and our patients’ files leak from there | Disclosure | Medium |
| **5.** Somebody uploads thousands of huge files, and real patients cannot upload before their appointments | Denial of service | Medium |

**The answers.**

1. **Mitigate, in layers.** Allow a few types only, and check the content instead of the name. Make a new image from each photo. Serve files from a separate domain that has no session cookies, as downloads or in a viewer that cannot run scripts.
2. **Mitigate.** The server checks on every read that this person may see this patient. Long random file names are a second layer, not the check.
3. **Mitigate.** The link is long and random, lasts 48 hours, and also needs a code sent to the hospital’s registered address. Each opening is logged, and the doctor can cancel the link.
4. **Eliminate if possible.** Run the scanner inside our own system, so that no file leaves. If we cannot, transfer part of the risk by contract, and send files without names.
5. **Mitigate.** Limit size and number per appointment. Only a patient with a booking can upload.

**What I accept.** A patient may upload a photo of the wrong person or a misleading document. Staff already handle that with paper. The clinical lead signs this, with a review in six months.

**What I add for repudiation.** Every view, share and deletion is written to an audit log that staff cannot change. Health records need an answer to “who looked at this?”

**How I know that it works.** One test per fix, each playing the attacker: a script named \`photo.jpg\`, another patient’s file number, an expired link, a file over the limit. All must fail on every release. We review the model again when a new party or file type is added.

**Trade-off.** The code for the other hospital makes sharing slower, and a doctor in a hurry may send the file by email instead, which is worse. So I would measure how often sharing is abandoned, and make the safe way the quick one for hospitals we work with often.`,
    rubric: [
      {
        id: 'boundaries',
        criterion:
          'Finds the boundaries beyond the internet edge: the outside scanner, between patients, the staff browser and the link.',
        points: 2,
      },
      {
        id: 'sentences',
        criterion: 'Writes threats as sentences with an actor, an action and a cost.',
        points: 1,
      },
      {
        id: 'active-file',
        criterion:
          'Sees that an uploaded file can attack the member of staff who opens it, and limits what it can do.',
        points: 2,
      },
      {
        id: 'access',
        criterion:
          'Checks access to each file on the server, and does not rely on an address that is hard to guess.',
        points: 2,
      },
      {
        id: 'rank-answer',
        criterion:
          'Ranks the threats and chooses an answer for each, and considers removing a cause.',
        points: 1,
      },
      {
        id: 'accept',
        criterion: 'Accepts at least one risk openly, with a reason and an owner.',
        points: 1,
      },
      {
        id: 'verify',
        criterion: 'Tests each fix as an attacker would, and says when to review again.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
