import type { Quiz } from '../schemas';

export default {
  lesson: 'input-validation-and-injection',
  q1: {
    prompt:
      'A forum lets its users write formatted posts. The editor produces HTML, and two million posts are stored. A tester shows that one old post runs a script in the browser of everybody who opens it. The same posts also go out in a weekly email. The forum uses React. You can fund one change this month. Which one?',
    options: [
      {
        id: 'A',
        text: 'Sanitise every post when it is saved, run the same clean-up once over the two million old posts, and leave the pages as they are.',
        correct: false,
        why: 'It covers the web and the email together, and reading stays fast. But the result is only as good as the library was on that day. When a way round it is found next year, all posts must be cleaned again, and an import that writes to the table directly is never cleaned at all.',
      },
      {
        id: 'B',
        text: 'Send a strict Content Security Policy with a new nonce for each response, so that no script inside a post can run, old or new.',
        correct: false,
        why: 'It is quick, covers old posts, and also limits holes that nobody has found yet. Do it next. But it is a second layer: a post can still show a false sign-in form, which needs no script, and the policy does not travel with the email.',
      },
      {
        id: 'C',
        text: 'Stop using raw HTML, and let React show each post as ordinary text, so that nothing in a post can ever act as code.',
        correct: false,
        why: 'It closes the hole completely, and is the right answer for a field without formatting. Here it breaks the product: two million posts would show their tags instead of bold text and links, and the email needs its own fix anyway.',
      },
      {
        id: 'D',
        text: 'Keep posts as written, and pass each one through one shared function with a maintained sanitiser whenever a page or an email is built.',
        correct: true,
        why: 'It works where the HTML is used, so old posts, imports and both outputs are covered, and one library update protects everything. The cost is work on each read, which a cache with the library version in its key reduces, and a rule that nobody shows a post without the function.',
      },
    ],
  },
  q2: {
    prompt: `An online marketplace has 6,000 shops in one PostgreSQL database. Each shop’s staff can search and sort their orders. The \`shops\` table is in the same database, with the columns \`id\` and \`api_key\`. All \`id\` columns are integers. The service uses one database account that can read every table.

\`\`\`ts
app.get('/orders', requireStaff, async (req, res) => {
  const q = String(req.query.q ?? '');
  const sort = String(req.query.sort ?? 'created_at');
  if (sort.length > 200 || /;|--/.test(sort)) {
    return res.sendStatus(400);
  }
  const { rows } = await pool.query(
    \`SELECT id, customer, total FROM orders
     WHERE shop_id = $1 AND customer ILIKE $2
     ORDER BY \${sort} LIMIT 50\`,
    [req.user.shopId, \`%\${q}%\`],
  );
  res.json(rows);
});
\`\`\`

A colleague says: “The values are bound, the shop comes from the session, and the sort field is checked.” Show what a member of staff of one shop can learn about another shop, and how. Then fix the code, and say what else you would change.`,
    modelAnswer: `**The flaw.** \`q\` and the shop number are bound, so they are safe. \`sort\` is pasted into the SQL. The check removes two pieces of syntax, but an attacker needs neither: \`ORDER BY\` accepts any expression, and an expression may contain a query of its own.

**The exploit.** The attacker wants the API key of shop 7. She sends this as \`sort\` (encoded for a URL):

\`\`\`sql
(CASE WHEN (SELECT left(api_key, 1)
            FROM shops WHERE id = 7) = 'a'
      THEN id ELSE -id END)
\`\`\`

There is no semicolon and no comment, and it is under 200 characters. The response still holds only her own orders, so nothing looks wrong. But **the order of the rows is the answer**: lowest number first means that the key starts with “a”, highest first means that it does not. She tries each character, then moves to the next position. A short script reads the whole key in a few thousand requests, and it works for every table that the account can read.

**Why the check cannot be repaired.** Each forbidden word leaves another expression. The question is not “does this look dangerous?”, but “is this one of the columns that we offer?”

**The fix.** A column name cannot be a parameter. \`ORDER BY $2\` would sort every row by the same text, which does nothing. So choose from a list that we wrote:

\`\`\`ts
const SORTS = new Map([
  ['date', 'created_at'],
  ['total', 'total'],
  ['customer', 'customer'],
]);

const column = SORTS.get(String(req.query.sort ?? 'date'));
if (!column) return res.sendStatus(400);
const order = req.query.dir === 'desc' ? 'DESC' : 'ASC';
// then: ORDER BY \${column} \${order}, id LIMIT 50
\`\`\`

A \`Map\` is safer than a plain object here, because \`object['constructor']\` finds something that nobody put on the list.

**What else.**

1. **Fewer rights.** The account of this service cannot read \`shops.api_key\`. The next injection then costs less. This limits the harm. It is not the fix.
2. **Rotate the keys**, if the logs show such requests, or if there are no logs to look at.
3. **Search for the same pattern.** Every \`\${\` inside a query needs a reason, and a lint rule asks for it from now on.
4. **A test that plays the attacker.** The expression above must get 400, and so must \`constructor\`.

**What the fix does not cover.** Staff can still page through all orders of their own shop, which is allowed. Whether they should see each one is a question of access, not of injection.`,
    rubric: [
      {
        id: 'spot',
        criterion:
          'Finds that `sort` is pasted into the SQL, although the other values are bound correctly.',
        points: 2,
      },
      {
        id: 'exploit',
        criterion:
          'Shows a working expression in `ORDER BY` that passes the check and depends on another shop’s data.',
        points: 2,
      },
      {
        id: 'channel',
        criterion:
          'Explains that the order of the attacker’s own rows leaks the answer, step by step.',
        points: 1,
      },
      {
        id: 'not-param',
        criterion:
          'Says why neither a parameter nor a longer list of forbidden text solves the problem.',
        points: 1,
      },
      {
        id: 'allow-list',
        criterion:
          'Maps the column and the direction to fixed values in the code, and refuses anything else.',
        points: 2,
      },
      {
        id: 'rights',
        criterion: 'Limits what the database account can read, as a second layer.',
        points: 1,
      },
      {
        id: 'follow-up',
        criterion:
          'Adds a test that sends the attack, and looks for the same pattern or for past abuse.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A team chat product adds link previews. When somebody pastes a link, the server fetches the page and shows its title, description and picture to everybody in the channel. People paste 2 million links a day, and the peak is ten times the average. A preview must appear within three seconds, or not at all. The chat servers run in the cloud, next to internal services that trust the network. Design the feature so that a hostile link cannot hurt the company or the readers. Use the numbers, say what you accept, and name your main trade-off.',
    modelAnswer: `**Position.** I cannot use a list of allowed sites, because any link may be pasted. So I assume that the fetcher will be tricked one day, and I put it where that gains nothing.

**The two threats that matter.**

1. **SSRF.** A link, a redirect or a changing DNS answer leads our server to an internal service or to the cloud metadata service. The preview then shows the reply to the attacker.
2. **Hostile content.** The title, the description, the picture or the address carries something that runs in the browsers of the readers.

**The path of a link.** Chat server → queue → fetcher → outbound proxy → internet. The result comes back as four typed fields: title, description, picture number and address. The chat server never fetches anything, and never sees the page.

**The fetcher.**

- It runs in its own network and account, with **no cloud role and no route to internal services**. The metadata service is switched off, or requires version 2.
- Its only way out is the proxy. The proxy resolves the name, refuses internal addresses, and connects to the address that it checked. This closes DNS rebinding.
- It follows at most three redirects, and each goes through the proxy as a new request. I allow some, because short links are common.
- It sends no cookies and nothing about the user.

**The numbers.** 2 million a day is about 23 a second, and about 230 at the peak. If every fetch took the full three seconds, 230 × 3 ≈ 700 would be open at once. Ten small machines with 100 each are enough, with some to spare. I read at most 1 MB of a page and 1 MB of a picture, so the worst case is 460 MB a second. A preview is cached for an hour by address, so a popular link is fetched once. After three seconds we show the plain link.

**The content.**

- Title and description are **text**: cut to 300 characters, and shown by the framework as text, never as HTML.
- The picture is downloaded by the fetcher, made into a new image in a separate process, and served from our own separate domain. Readers never contact the hostile site, so it does not learn who is in the channel.
- The address must be \`http\` or \`https\`. The preview shows the host of the **final** page, so that a redirect cannot borrow a good name.
- A Content Security Policy is the second layer.

**What I accept.**

- We can be used to send requests to public sites. A limit per user and per host keeps that small.
- A page can show our fetcher something harmless and the reader something else. A preview is no promise that a link is safe.
- Links to a customer’s private pages get no preview. Fetching them would need the user’s rights, which is exactly what I want to avoid.

**How I know that it works.** Tests on every release: a redirect to \`169.254.169.254\`, a name that resolves to \`127.0.0.1\`, the same address written as a number, a page of 1 GB, a page that never ends, and a title with a script tag. An alert fires when the proxy refuses an internal address, because honest links do not do that.

**The main trade-off.** A separate fetcher and a proxy are two more things to run, and add perhaps 50 ms. I could put the check inside the chat server in a day. But then one mistake opens every internal service, and here the attacker may try 2 million times a day.`,
    rubric: [
      {
        id: 'threats',
        criterion:
          'Names both sides: the server that is tricked into a request, and content that attacks the readers.',
        points: 2,
      },
      {
        id: 'isolation',
        criterion:
          'Runs the fetcher apart, without credentials or a route to internal services, and not in the chat server.',
        points: 2,
      },
      {
        id: 'address',
        criterion:
          'Closes redirects and DNS rebinding by checking the address that is really used, for example in an outbound proxy.',
        points: 2,
      },
      {
        id: 'content',
        criterion:
          'Shows title and description as text, checks the scheme of the address, and makes a new image and serves it itself.',
        points: 1,
      },
      {
        id: 'numbers',
        criterion:
          'Works out the average and peak load, and sets limits on time and size that follow from them.',
        points: 1,
      },
      {
        id: 'accept',
        criterion: 'Says what is still possible, and names the main trade-off with a reason.',
        points: 1,
      },
      {
        id: 'verify',
        criterion: 'Tests with hostile links, and watches for refused internal addresses.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
