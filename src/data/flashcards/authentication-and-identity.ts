import type { Flashcard } from '../schemas';

const lesson = 'authentication-and-identity';

export default [
  {
    id: 's2-password-storage',
    lesson,
    front: 'How do you store passwords, and why not with SHA-256?',
    back: 'With a salt and a slow hash that needs memory: Argon2id with at least 19 MiB, 2 iterations and parallelism of 1. SHA-256 is fast, so whoever steals the table can make huge numbers of guesses.',
    kind: 'number',
  },
  {
    id: 's2-password-rules',
    lesson,
    front: 'What does NIST SP 800-63B-4 say about password rules?',
    back: 'At least 15 characters as the only factor, or 8 with a second one. Check a blocklist. No composition rules, and no change on a schedule: only when there is evidence that the password is known.',
    kind: 'number',
  },
  {
    id: 's2-stuffing',
    lesson,
    front: 'Why do strong passwords and a limit per account not stop credential stuffing?',
    back: 'The attacker tries each leaked pair once, from many addresses, and the password is correct. Use passkeys or a second factor, check for leaked passwords, and alert on the total rate of failures.',
    kind: 'concept',
  },
  {
    id: 's2-phishing-resistant',
    lesson,
    front: 'Which second factors resist phishing, and why?',
    back: 'Passkeys and security keys. The browser uses them only on the site that they belong to. A code or an approval can be passed on by a false site.',
    kind: 'trade-off',
  },
  {
    id: 's2-pkce-state-nonce',
    lesson,
    front: 'PKCE, `state` and `nonce`: what does each one stop?',
    back: 'PKCE: use of a stolen code. `state`: a forged sign-in that puts you in the attacker’s account. `nonce`: an ID token or code from another sign-in.',
    kind: 'concept',
  },
  {
    id: 's2-id-vs-access',
    lesson,
    front: 'Why is an access token no proof of sign-in?',
    back: 'It says that its holder may call an API, not who is present or for which app it was made. A token that a user gave to another app could be sent to yours. Use the ID token, and check that its audience is you.',
    kind: 'concept',
  },
  {
    id: 's2-jwt-checks',
    lesson,
    front: 'What do you check in a JWT besides the signature?',
    back: 'That the algorithm is one you chose, the issuer is the one you expect, the audience is you, and the expiry is present and in the future. A sign-in also needs the right `nonce`.',
    kind: 'concept',
  },
  {
    id: 's2-session-vs-jwt',
    lesson,
    front: 'Server session or JWT for people in a web app?',
    back: 'A server session: one lookup per request, and you can end it at once. A JWT saves the lookup, but works until it expires, unless you keep a list of dead tokens, which is a lookup again.',
    kind: 'trade-off',
  },
  {
    id: 's2-session-life',
    lesson,
    front: 'What must happen to a session at sign-in, at sign-out and after recovery?',
    back: 'Sign-in: a new ID, which stops session fixation. Sign-out: delete the record on the server, not only the cookie. Recovery: end every old session. Recovery itself needs as much proof as sign-in.',
    kind: 'concept',
  },
] satisfies Flashcard[];
