import type { Flashcard } from '../schemas';

const lesson = 'input-validation-and-injection';

export default [
  {
    id: 's4-one-cause',
    lesson,
    front: 'What is the one cause behind every injection?',
    back: 'Data and instructions travel in the same string, so the receiver obeys part of the data. The cure is to send them separately, or to encode the data for the place where it lands.',
    kind: 'concept',
  },
  {
    id: 's4-validate-vs-separate',
    lesson,
    front: 'Validation vs parameterising or encoding?',
    back: 'Validation asks: is this value acceptable? It happens on entry. Parameterising or encoding asks: can this value act? It happens at use. Only the second closes the injection. Do both.',
    kind: 'trade-off',
  },
  {
    id: 's4-order-by',
    lesson,
    front: 'What can’t be a query parameter, and what do you do instead?',
    back: 'Table names, column names and sort direction. Map the user’s choice to a fixed list in your code, and reject anything else. Checking it with a pattern is not enough.',
    kind: 'concept',
  },
  {
    id: 's4-react-gaps',
    lesson,
    front: 'React escapes text. What is left for you?',
    back: '`dangerouslySetInnerHTML`, `innerHTML` through a ref, the scheme and host of addresses, and data written into a script tag. React 19 blocks `javascript:` addresses, but does not check other schemes.',
    kind: 'concept',
  },
  {
    id: 's4-csp-nonce',
    lesson,
    front: 'What do a CSP nonce and `strict-dynamic` do, and what does the nonce cost?',
    back: 'Only script tags with this response’s random value run (at least 128 bits), and those scripts may load others. The cost: each page is made per response. A cached page needs hashes instead.',
    kind: 'number',
  },
  {
    id: 's4-samesite',
    lesson,
    front: 'Why is `SameSite=Lax` not enough against CSRF?',
    back: 'It still sends the cookie on a link that uses `GET`, and it trusts every subdomain of your site. Also refuse changes unless `Sec-Fetch-Site` is `same-origin`, or use a token.',
    kind: 'concept',
  },
  {
    id: 's4-cors',
    lesson,
    front: 'Does CORS protect a server from forged requests?',
    back: 'No. It decides whether a page from another origin may read the response. A form `POST` is sent without asking, and the change is made before the browser withholds the reply.',
    kind: 'concept',
  },
  {
    id: 's4-ssrf-blocklist',
    lesson,
    front: 'Name three ways round an SSRF check that blocks internal addresses.',
    back: 'Another spelling of the same address, a redirect after the check, and DNS rebinding: the name gives a harmless address to the check and an internal one to the connection.',
    kind: 'concept',
  },
  {
    id: 's4-ssrf-order',
    lesson,
    front: 'In which order do you try the defences against SSRF?',
    back: 'Do not fetch. Else choose from an allow-list of hosts. Else use an outbound proxy that connects to the address it checked. Always: no redirect that skips the check, no cloud role, and IMDSv2 required.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
