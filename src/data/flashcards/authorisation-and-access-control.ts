import type { Flashcard } from '../schemas';

const lesson = 'authorisation-and-access-control';

export default [
  {
    id: 's3-three-questions',
    lesson,
    front: 'Which three questions must every access check answer?',
    back: 'May this role do this action? On this record? Now? A role check answers only the first. The second is the one that usually goes missing.',
    kind: 'concept',
  },
  {
    id: 's3-idor',
    lesson,
    front: 'What is IDOR, and what is its other name?',
    back: 'A request names a record, and the server returns it without checking that this user may have it. OWASP’s list for APIs calls it BOLA, and puts it first.',
    kind: 'concept',
  },
  {
    id: 's3-random-ids',
    lesson,
    front: 'Why do random identifiers not fix IDOR?',
    back: 'They stop guessing, but identifiers are made to be shared: in links, exports, logs and other replies. The fix is to load the record through the caller’s membership.',
    kind: 'concept',
  },
  {
    id: 's3-models',
    lesson,
    front: 'RBAC vs ABAC vs ReBAC: when does each break down?',
    back: 'Roles: each exception becomes a new role. Attributes: nobody can review all the rules, or say who has access. Relationships: the stored connections and the real data disagree.',
    kind: 'trade-off',
  },
  {
    id: 's3-new-enemy',
    lesson,
    front: 'What is the “new enemy” problem in Google’s Zanzibar paper?',
    back: 'Bob is removed, then new content is added. A check that uses old permissions still lets Bob read it. The check must use permissions at least as new as the content.',
    kind: 'concept',
  },
  {
    id: 's3-row-security-bypass',
    lesson,
    front: 'Who skips PostgreSQL row-level security?',
    back: 'Superusers and roles with `BYPASSRLS`, always. The table’s owner too, unless the table has `FORCE ROW LEVEL SECURITY`. So the application needs a plain role of its own.',
    kind: 'concept',
  },
  {
    id: 's3-pooled-setting',
    lesson,
    front: 'How do you set the current company safely on a pooled database connection?',
    back: 'For one transaction only: `set_config(name, value, true)` after `BEGIN`, with every query on the same connection. A plain `SET` can pass to the next user.',
    kind: 'concept',
  },
  {
    id: 's3-403-404',
    lesson,
    front: '403 or 404 for a refused request?',
    back: '404 when the caller should not know that the record exists. 403 when the caller can see it, but may not do this to it. 401 means not signed in.',
    kind: 'trade-off',
  },
  {
    id: 's3-proof',
    lesson,
    front: 'How do you prove that no user can reach another company’s data?',
    back: 'List every route, and fail the build if one is missing. Run each as every role of two companies. The other company must get none of the first one’s data, and change none of it.',
    kind: 'concept',
  },
] satisfies Flashcard[];
