import type { Quiz } from '../schemas';

export default {
  lesson: 'authentication-and-identity',
  q1: {
    prompt:
      'A tax-filing web app has one browser frontend, one backend on the same domain and 200,000 users. The fraud team must be able to end a user’s access within a minute of spotting a theft. Every page already makes four to six database queries. How should users stay signed in?',
    options: [
      {
        id: 'A',
        text: 'A signed token that lasts eight hours, in a cookie that scripts cannot read, checked by the backend without a lookup.',
        correct: false,
        why: 'The cookie is a good place: injected code cannot carry the token away. No lookup also means no shared store to run. But nobody is asked whether the token is still good, so after a theft it works for up to eight hours, and the fraud team can only wait.',
      },
      {
        id: 'B',
        text: 'A random session ID in a cookie that scripts cannot read, with the session kept in a store that all backend servers share.',
        correct: true,
        why: 'Deleting the record ends access on the next request, which meets the one-minute rule. One more fast lookup beside four to six queries is a small price. The costs are a store that must be highly available, and protection against forged cross-site requests, because the browser sends the cookie by itself.',
      },
      {
        id: 'C',
        text: 'An access token that lasts one minute, and a refresh token that lasts eight hours, both kept in `localStorage`.',
        correct: false,
        why: 'The short life is a real answer to the one-minute rule, if the refresh token can be cancelled. But any script on the page can read `localStorage`, so one injection hands over eight hours of access to tax records. 200,000 browsers also renew a token each minute that they are open.',
      },
      {
        id: 'D',
        text: 'A signed token that lasts eight hours, in a cookie that scripts cannot read, and a shared list of cancelled tokens checked each time.',
        correct: false,
        why: 'It works, and it is a fair way to repair a system that already uses signed tokens. For a new one, it has the lookup and the shared store of a session, plus keys to rotate and a list to clean. If the list cannot be reached, somebody must also choose between refusing all and accepting stolen tokens.',
      },
    ],
  },
  q2: {
    prompt: `A shop has a mobile app. Customers sign in with Example ID, an identity provider where any developer can register an app. The shop is registered there as \`shop-app\`. Example ID signs the tokens of all its apps with the same set of keys, and gives a user the same \`sub\` in every app.

After sign-in, the mobile app posts the ID token to the shop’s backend, which uses Express 5 and version 6 of the \`jose\` library:

\`\`\`ts
const keys = createRemoteJWKSet(
  new URL('https://id.example.com/jwks'),
);

app.post('/session', async (req, res) => {
  const { payload } = await jwtVerify(
    req.body.idToken,
    keys,
    {
      issuer: 'https://id.example.com',
      algorithms: ['RS256'],
    },
  );
  const user = await users.findBySub(payload.sub);
  if (!user) return res.sendStatus(401);
  const sid = await sessions.create(user.id);
  res.cookie('__Host-sid', sid, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
  });
  res.sendStatus(204);
});
\`\`\`

Show how an attacker could sign in as somebody else, and fix the code. Then say what your fix does not cover, and how you would test it.`,
    modelAnswer: `**The flaw.** The code checks who made the token (the signature and the issuer), and not **for whom** it was made. The audience, \`aud\`, is never compared with \`shop-app\`. Every app at Example ID gets tokens with the same issuer and keys, so a token for any of them is accepted.

**The exploit.**

1. The attacker registers a free quiz game with Example ID.
2. A shop customer signs in to the game. The attacker’s server receives a real ID token: \`iss\` is Example ID, \`sub\` is the customer, \`aud\` is \`quiz-game\`.
3. He sends it to the shop:

\`\`\`http
POST /session HTTP/1.1
Host: shop.example.com
Content-Type: application/json

{ "idToken": "<token made for quiz-game>" }
\`\`\`

The signature is good, the issuer is right, and the token has not expired. The shop finds the customer by \`sub\` and gives the attacker a session. No password was stolen and no signature was forged.

**The fix.**

\`\`\`ts
let payload;
try {
  ({ payload } = await jwtVerify(
    req.body.idToken,
    keys,
    {
      issuer: 'https://id.example.com',
      audience: 'shop-app',
      algorithms: ['RS256'],
      requiredClaims: ['exp', 'sub'],
    },
  ));
} catch {
  return res.sendStatus(401);
}
\`\`\`

- \`audience\` closes the hole. \`jose\` then refuses a token whose \`aud\` is missing or does not include \`shop-app\`.
- \`requiredClaims\` refuses a token without an expiry. The library checks \`exp\` only when it is there.
- The \`catch\` answers 401 for a bad token, and not a server error. Log the reason, because a failure to fetch the keys ends up here too.

**What it does not cover.** A thief who gets a token made for \`shop-app\` can still use it until it expires. Two ways to close that:

- **Better:** the app sends the authorisation **code**, and the backend exchanges it with PKCE and its own client secret. No ID token arrives from outside, and the provider refuses a code that was issued to another app. Keep the audience check all the same.
- **Smaller:** the backend gives the app a random \`nonce\` before sign-in, expects it in the token, and accepts it once. This stops a token from being used a second time.

It also does nothing about a stolen session cookie.

**What is already right.** The algorithm is fixed, so \`none\` and algorithm confusion fail. The user is found by \`sub\` at one fixed issuer, and not by email.

**Tests that play the attacker.** With a test key, sign tokens that are correct except for one thing: \`aud\` is \`quiz-game\`, there is no \`aud\`, the issuer is different, \`exp\` is past, there is no \`exp\`. Each must get 401 and no cookie. A correct token must get 204.`,
    rubric: [
      {
        id: 'flaw',
        criterion:
          'Says that the audience is not checked, so a real token made for another app is accepted.',
        points: 2,
      },
      {
        id: 'exploit',
        criterion:
          'Shows the full path: the victim signs in to the attacker’s app, and the attacker posts that token to the shop.',
        points: 2,
      },
      {
        id: 'fix',
        criterion: 'Requires `aud` to be `shop-app`, and refuses the token if it is missing.',
        points: 2,
      },
      {
        id: 'expiry',
        criterion: 'Requires an expiry instead of checking it only when it is there.',
        points: 1,
      },
      {
        id: 'limits',
        criterion:
          'Says that a stolen token made for the shop still works, and offers a remedy: the code flow in the backend, or a `nonce` used once.',
        points: 2,
      },
      {
        id: 'tests',
        criterion: 'Tests that tokens with a wrong or missing claim are refused.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A university has 40,000 students and 3,000 staff. All sign in with a password. Staff also type a code from an app. Last year a false sign-in page collected passwords **and** codes, and 25 staff accounts were used within seconds; in two of them, grades were changed. One staff member in ten has no suitable phone. A security key costs £25. The help desk has four people, handles 900 lost passwords and phones a month, and asks for a name and a date of birth. Students share 600 laboratory computers. Design how people sign in, stay signed in and get back in. Say what you do first, what it costs, and what you accept.',
    modelAnswer: `**What the attack tells me.** The codes worked as designed. The false site passed them on. So stronger passwords or a different code will not help: staff need a factor that is tied to the site. And if I fix only that, the attacker will phone the help desk, which asks for facts that many people know.

**Signing in.**

- **One identity provider for everything.** Each application signs in through OpenID Connect, with the code flow and PKCE. I then change the rules in one place. Any old system that takes a password directly is moved behind it or switched off, or it stays the open door.
- **Staff: passkeys, required.** For staff who have one, I remove password and code as a way in. A fallback that can be phished would undo the work.
- **Staff without a phone: two security keys each,** one as a spare. 300 people × 2 × £25 = **£15,000**.
- **Students: passkeys offered,** and passwords for the rest, with at least 15 characters, a check against leaked ones, and no monthly change. An alert watches the total rate of failures.

**Staying signed in.**

- Each application keeps a session on its server, and the browser has a random ID in a \`__Host-\` cookie that scripts cannot read. The ID is new at each sign-in.
- **Staff:** at most 12 hours, and one hour idle. **Changing grades asks for the passkey again,** and sends a message to the lecturer. This would have limited the harm in both cases last year.
- **Laboratory computers:** 15 minutes idle, and the browser profile is wiped at sign-out. Nobody saves a passkey on them. Students use the one on their phone, or a password.
- “Sign out everywhere” is on the account page, and recovery does it automatically.

**Getting back in.** 900 a month for four people is 225 each, or about 11 per working day. Nobody checks identity well at that speed, so I first make the queue shorter:

- Everybody registers **two** ways in, and saves recovery codes at registration.
- **Students** with one factor left help themselves: a link that works once, sent to an address checked earlier, and then all sessions end.
- **Staff who lost everything** show a staff card in person, or on a video call with their manager. A second person at the desk approves. A message goes to every known address.
- Date of birth is no longer proof of anything.

**In what order.**

1. **Week 1:** change the help desk script, ask for fresh proof before a grade is changed, and end all sessions of the 25 accounts. This needs almost no code.
2. **Months 1 to 3:** passkeys for the staff who can change grades or pay salaries, then for all 3,000.
3. **Next academic year:** students, starting with new ones when they arrive.

**What I accept.** Students with a password can still be phished. Their accounts expose their own data and not that of others, and 40,000 changes at once would drown the help desk. The head of technology signs this, with a review after a year.

**Trade-off.** A lecturer who loses both keys on a Sunday cannot enter grades until Monday. I prefer that to a desk that lets anybody in on a Sunday.

**How I know that it works.** I count staff who can still sign in without a passkey (the goal is zero), recoveries per week, and time to recover. Twice a year, somebody phones the help desk and pretends to be a professor.`,
    rubric: [
      {
        id: 'phishing',
        criterion:
          'Sees that a code can be passed on by a false site, and chooses a factor tied to the site for staff.',
        points: 2,
      },
      {
        id: 'fallback',
        criterion:
          'Removes the weaker ways in for staff, including old systems, instead of leaving them beside passkeys.',
        points: 1,
      },
      {
        id: 'recovery',
        criterion:
          'Treats the help desk as a way in: ends date of birth as proof, and asks for proof as strong as sign-in.',
        points: 2,
      },
      {
        id: 'numbers',
        criterion:
          'Uses the numbers, such as the cost of keys for staff without a phone or the load on each person at the desk.',
        points: 1,
      },
      {
        id: 'sessions',
        criterion:
          'Designs sessions that the server can end, with limits, and handles shared computers.',
        points: 2,
      },
      {
        id: 'step-up',
        criterion: 'Asks for fresh proof before a grade is changed.',
        points: 1,
      },
      {
        id: 'order-accept',
        criterion: 'Gives an order of work, and accepts a risk openly with a reason.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
