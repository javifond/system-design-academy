import type { Flashcard } from '../schemas';

const lesson = 'secrets-and-encryption';

export default [
  {
    id: 's6-at-rest',
    lesson,
    front: 'What does encryption at rest stop, and what does it not stop?',
    back: 'It stops somebody who takes the disk, or a backup without its key. It does not stop a query by an allowed user: a stolen password, an SQL injection or an administrator.',
    kind: 'concept',
  },
  {
    id: 's6-field-vs-disk',
    lesson,
    front: 'Field encryption in the application vs disk encryption?',
    back: 'Field encryption also hides values from the database and its administrators, but costs you search, sorting and constraints. Disk encryption costs almost nothing, and protects only lost hardware. Neither stops a taken-over application.',
    kind: 'trade-off',
  },
  {
    id: 's6-four-tools',
    lesson,
    front: 'Encoding, hashing, signing, encrypting: what does each one give you?',
    back: 'Encoding: a different format, no secrecy. Hashing: a one-way fingerprint. Signing: proof of who made it and that it has not changed. Encrypting: only a key holder can read it.',
    kind: 'concept',
  },
  {
    id: 's6-nonce',
    lesson,
    front: 'What happens if a GCM nonce repeats with the same key?',
    back: 'An attacker can compare the two texts, and can probably forge values that pass the check. Use 12 new random bytes for each message, and store them beside it.',
    kind: 'concept',
  },
  {
    id: 's6-associated-data',
    lesson,
    front: 'Why pass the row and the customer as associated data?',
    back: 'The tag then covers them. A sealed value copied into another row or another customer’s record fails to decrypt.',
    kind: 'concept',
  },
  {
    id: 's6-envelope',
    lesson,
    front: 'How does envelope encryption work?',
    back: 'A data key encrypts the data. A main key, which never leaves the KMS, encrypts the data key. The encrypted data key is stored beside the data.',
    kind: 'concept',
  },
  {
    id: 's6-kms-rotation',
    lesson,
    front: 'What does automatic rotation of an AWS KMS key not do?',
    back: 'It does not change the data keys, and does not encrypt any data again. So it does not help if a data key has leaked. By default it runs every 365 days.',
    kind: 'number',
  },
  {
    id: 's6-rotate-order',
    lesson,
    front: 'In which order do you rotate a key without an outage?',
    back: 'Teach every server to read the new version. Switch writing to it. Encrypt the old rows again. Retire the old version when no row, and no backup that you may restore, needs it.',
    kind: 'concept',
  },
  {
    id: 's6-leaked-secret',
    lesson,
    front: 'A password is found in an old commit. What do you do, in order?',
    back: 'Revoke it and end its open sessions. Look for use in the logs. Rotate everything else that it could reach. Then clean up. Rewriting history is rarely worth it once the secret is dead.',
    kind: 'concept',
  },
] satisfies Flashcard[];
