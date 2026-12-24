import type { Quiz } from '../schemas';

export default {
  lesson: 'secrets-and-encryption',
  q1: {
    prompt:
      'A payroll product keeps the bank account number of each employee in PostgreSQL. Disk, backups and connections are encrypted. A test found an SQL injection in a report page: it could read any table, but not write. The hole is closed. The report shows only the last four digits, and one payout job needs the full number once a month. The team wants the next injection of this kind to be worth less. Which change does that best?',
    options: [
      {
        id: 'A',
        text: 'Move the encryption of the database files to a key that the company controls in a KMS, with yearly rotation and a log of its use.',
        correct: false,
        why: 'It is a real gain: the company can cut access to the files, and see when the key is used. But the database still decrypts for every signed-in user, and an injection runs as one. The next attacker reads the same plain numbers.',
      },
      {
        id: 'B',
        text: 'Replace each number with a slow, salted hash, keep the last four digits beside it, and compare hashes when a number is entered.',
        correct: false,
        why: 'Nothing readable is left to steal, which is the right instinct, and the report would still work. But the payout job needs the full number back, and a hash cannot give it. This fits a value that you only ever compare.',
      },
      {
        id: 'C',
        text: 'Encrypt the column with the functions of the database, and have the web application send the key along with each query that needs it.',
        correct: false,
        why: 'The stored column is unreadable, and a plain injected query returns encrypted bytes. But the key passes through the database server with each query, where a log or an administrator can catch it. The web application, which has the injection problem, also holds a key that it does not need.',
      },
      {
        id: 'D',
        text: 'Encrypt the number in the application before it is stored, let only the payout job use the key, and keep the last four digits in their own column.',
        correct: true,
        why: 'An injected query now returns encrypted bytes and four digits, and the web application cannot decrypt the rest, because it has no right to the key. The cost is that nobody can search or check the full number in the database, and that a taken-over payout job could still read all of them. Limit and log its use of the key.',
      },
    ],
  },
  q2: {
    prompt: `A payroll service stores each monthly salary with this helper. It uses Node.js and its built-in \`node:crypto\` module. The key is 32 random bytes from a secret manager.

\`\`\`ts
import { createCipheriv, createHash } from 'node:crypto';

export function sealPay(
  key: Buffer, companyId: string, pay: number,
): Buffer {
  const nonce = createHash('sha256')
    .update(companyId).digest().subarray(0, 12);
  const c = createCipheriv('aes-256-gcm', key, nonce);
  const text = String(pay).padStart(8, '0');
  return Buffer.concat([
    c.update(text, 'utf8'), c.final(), c.getAuthTag(),
  ]);
}
\`\`\`

An analyst at company \`c_81\` can read the \`salaries\` table, and has no access to the key. She earns 3150. She sees this:

| employee | first 8 bytes of \`sealed_pay\` |
|---|---|
| e_12 (herself) | \`58 a9 ce ce 9b 26 ba 5a\` |
| e_40 (a director) | \`58 a9 ce cf 9c 25 bf 5a\` |

What is wrong, and what can she learn? Show how. Then fix the helper, and say what must happen to the rows that are already stored.`,
    modelAnswer: `**The flaw.** The nonce is made from the company number, so every salary in a company is encrypted with the same key and the same nonce. GCM needs a nonce that never repeats for a key. Hashing it changes nothing: the same input gives the same 12 bytes.

**What she learns.** GCM makes a stream of bytes from the key and the nonce, and combines it with the text by exclusive or. The same key and nonce give the same stream for everyone in the company. She knows one text, her own, so she can cancel the stream out:

\`\`\`text
hers       58 a9 ce ce 9b 26 ba 5a
director   58 a9 ce cf 9c 25 bf 5a
different  00 00 00 01 07 03 05 00

her text   30 30 30 30 33 31 35 30  "00003150"
combined   30 30 30 31 34 32 30 30  "00014200"
\`\`\`

The director earns 14200, and she never touched the key. The same step works for every row of the company. Even without her own salary, equal values look equal.

**It also breaks the tag.** With repeated nonces, an attacker can probably work out the value that protects the tags, and then forge salaries that decrypt without an error, if she can write to the table.

**The fix.**

\`\`\`ts
import { createCipheriv, randomBytes } from 'node:crypto';

type Key = { version: string; bytes: Buffer };

export function sealPay(
  key: Key, companyId: string,
  employeeId: string, month: string, pay: number,
) {
  const nonce = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key.bytes, nonce);
  c.setAAD(Buffer.from(
    JSON.stringify(['pay', companyId, employeeId, month]),
  ));
  const text = String(pay).padStart(8, '0');
  const data = Buffer.concat([
    c.update(text, 'utf8'), c.final(),
  ]);
  return {
    version: key.version, nonce, data, tag: c.getAuthTag(),
  };
}
\`\`\`

- **A new random nonce for each call**, stored beside the data. It is not a secret.
- **The company, the employee and the month as associated data**, so that a sealed salary copied into another row fails to decrypt. The reader must pass the same label, and check the tag.
- **The key version**, so that the key can be changed.

**The rows that exist.** The new code alone does not repair them. Make a **new key**, because forged tags are possible under the old one. Let all servers read both formats, write only the new one, encrypt every old row again, and then retire the old key. Copies that somebody already made, and old backups, stay readable with this trick. So limit access to those backups, delete them when you may, and treat the salaries as exposed to everyone who could read the table.

**What stays open.** Somebody who can write to the table can put an old salary back into the same row, and the service itself can still decrypt everything.

**A test that would have caught it:** seal the same salary twice, and expect two different results.`,
    rubric: [
      {
        id: 'nonce',
        criterion:
          'Says that key and nonce repeat for every row of a company, and that hashing the company number does not help.',
        points: 2,
      },
      {
        id: 'exploit',
        criterion:
          'Shows how a known salary and two stored values give another salary without the key (14200 here).',
        points: 2,
      },
      {
        id: 'forgery',
        criterion: 'Adds that repeated nonces also weaken the tag, so values could be forged.',
        points: 1,
      },
      {
        id: 'random',
        criterion: 'Uses a new random 12-byte nonce for each call and stores it with the data.',
        points: 2,
      },
      {
        id: 'label',
        criterion: 'Ties the value to its row with associated data.',
        points: 1,
      },
      {
        id: 'old-rows',
        criterion:
          'Encrypts the stored rows again with a new key, and says that old copies stay exposed.',
        points: 2,
      },
    ],
  },
  q3: {
    prompt: `A platform for schools stores the private notes of school counsellors. It has 1,200 schools, 6 million notes, and 40 application servers. At the busiest time, it shows 3,000 pages a second, each with 20 notes. Backups are kept for 90 days.

Three promises are in the contract:

1. Our own support staff and database administrators cannot read notes.
2. When a school leaves, its notes are unreadable everywhere within 30 days, backups included.
3. A counsellor can still open the calendar if encryption has a problem.

Assume that the KMS allows 10,000 operations a second, that a main key costs $1 a month, and that a deleted key is gone after a waiting period of at least 7 days. Design the encryption: layers, keys, caching, rotation and deletion. Use the numbers, and say what you give up.`,
    modelAnswer: `**Position.** Encrypt the notes in the application, with one main key in the KMS **for each school**, and data keys that are cached for five minutes. Keep TLS and disk encryption for everything, but neither can keep the first promise: an administrator’s query gets plain text through both.

**Who can decrypt.** Only a small notes service has the right to use the school keys. Database administrators see encrypted bytes. Support staff have no right to the keys, and their tools do not call the notes service. Administrators of the cloud account could give themselves the right, so changes to key permissions need two people and raise an alert.

**The keys, with numbers.**

- A call to the KMS for each note would be 3,000 × 20 = 60,000 a second, six times the limit.
- So each school has a current data key, stored encrypted by the school’s main key. A server asks the KMS once, then keeps the data key in memory for five minutes.
- The worst case is 1,200 schools × 40 servers = 48,000 calls in 300 seconds, about **160 a second**. That is under 2% of the limit. Old key versions add a few more.
- 6 million notes over 1,200 schools is about 5,000 for each key, far below the limit of 2^32 for random nonces.
- 1,200 main keys cost about **$1,200 a month**. One shared main key would cost $1. On AWS, each of the first two rotations adds another $1 a month for each key. The difference buys the second promise.

**Each note** is sealed with AES-GCM and a new random nonce. The school, the pupil and the note number are the associated data, so a note cannot be moved to another school. The key version is stored beside it.

**When a school leaves.** Schedule the deletion of its main key. During the wait of 7 days the key cannot be used, and after that it is gone. The backups hold the notes and the encrypted data keys, and nothing can open them. This fits in 30 days, although backups live for 90. With one shared main key, the data keys in those backups could still be opened, and the promise would be broken. I also delete the live rows, and check that no search index, export or log holds text from notes. Before the date, the school gets an export and confirms it, because this cannot be undone.

**Rotation.** The KMS rotates main keys each year, which changes no data. I replace the data keys every year as well: give all servers the new version, then switch writing, then encrypt old notes again in the background, then retire the old one. If a data key leaks, the same path runs at once, for one school only.

**When the KMS is down.** Cached keys carry on for up to five minutes. After that, notes show “not available now”. The calendar holds no notes and needs no key, so it stays up. I test this by blocking the KMS in a rehearsal.

**What I give up.**

- **Search in notes.** The database cannot do it. I would offer search by date and pupil, and say so before the sale.
- **Speed of cutting access.** After I disable a key, a server can use its cached copy for up to five minutes. Shorter would be safer, and would mean more calls.
- **Detail in the log.** The KMS sees one call per school and server, not each note. So the notes service writes its own audit log of who opened which note.
- **A taken-over notes service** can read notes. I limit how many one counsellor can open in an hour, and raise an alert above that.`,
    rubric: [
      {
        id: 'layer',
        criterion:
          'Encrypts notes in the application, and says why disk or database encryption does not stop an administrator.',
        points: 2,
      },
      {
        id: 'who',
        criterion: 'Limits who can use the keys, and keeps support and database staff out.',
        points: 1,
      },
      {
        id: 'numbers',
        criterion:
          'Sees that one call per note is far over the limit (60,000 a second), and caches data keys with a rough new figure.',
        points: 2,
      },
      {
        id: 'delete',
        criterion:
          'Uses a separate main key per school, or an equal design, so that notes and encrypted data keys in old backups cannot be opened.',
        points: 2,
      },
      {
        id: 'rotate',
        criterion: 'Rotates data keys by reading both versions before writing the new one.',
        points: 1,
      },
      {
        id: 'failure',
        criterion: 'Keeps the calendar working when the KMS is down.',
        points: 1,
      },
      {
        id: 'give-up',
        criterion:
          'Names real costs, such as lost search, a delay before access is cut, or the price of the keys.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
