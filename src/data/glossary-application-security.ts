import type { GlossaryDraft } from './glossary';

/** Terms first taught in the application security course. */
export const GLOSSARY_APPLICATION_SECURITY: GlossaryDraft[] = [
  {
    id: 'stride',
    term: 'STRIDE',
    expansion:
      'Spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege',
    short:
      'Six kinds of threat to look for in a design, from false identity to gaining rights you should not have.',
    definition:
      'A list of six kinds of threat, created at Microsoft: spoofing, tampering, repudiation, information disclosure, denial of service and elevation of privilege. Each breaks one property that the system should have, such as integrity or availability.',
    lesson: 'threat-modelling',
  },
  {
    id: 'trust-boundary',
    term: 'Trust boundary',
    short:
      'A line in a design where data or control passes between parts that do not trust each other equally.',
    definition:
      'A line in a design where data or control passes between parts that do not trust each other equally, such as from a browser to a server. Whatever crosses it must be checked on the trusted side.',
    lesson: 'threat-modelling',
    aliases: ['trust boundaries'],
  },
  {
    id: 'attack-surface',
    term: 'Attack surface',
    short: 'Every point where somebody could try to get into a system, or get data out of it.',
    definition:
      'Every point where somebody could try to get into a system or get data out of it: endpoints, forms, files, queues, administration pages, dependencies and people. A smaller one is easier to defend.',
    lesson: 'threat-modelling',
    aliases: ['attack surfaces'],
  },
  {
    id: 'threat-model',
    term: 'Threat model',
    short:
      'A shared description of what a system is, what can go wrong with it and what will be done about that.',
    definition:
      'A structured description of what a system is, what can go wrong with it, what will be done about each threat, and how that was checked. It is updated when the design changes.',
    lesson: 'threat-modelling',
    aliases: ['threat models'],
  },
  {
    id: 'dfd',
    term: 'DFD',
    expansion: 'Data flow diagram',
    short:
      'A drawing of the people, processes and stores in a system and the data that moves between them.',
    definition:
      'Data flow diagram: a drawing of the outside parties, processes and data stores in a system, and the data that moves between them. For threat modelling, trust boundaries are added.',
    lesson: 'threat-modelling',
  },
  {
    id: 'nist',
    term: 'NIST',
    expansion: 'National Institute of Standards and Technology',
    short: 'The United States agency that publishes widely used security standards and guidance.',
    definition:
      'National Institute of Standards and Technology: a United States agency that publishes standards and guidance, including the Special Publication 800 series on security.',
    lesson: 'threat-modelling',
  },
  {
    id: 'sp',
    term: 'SP',
    expansion: 'Special Publication',
    short: 'The label NIST gives to its guidance documents, as in SP 800-63 on digital identity.',
    definition:
      'Special Publication: the label that NIST gives to a series of its guidance documents. The 800 series is about computer security.',
    lesson: 'threat-modelling',
  },
  {
    id: 'ssdf',
    term: 'SSDF',
    expansion: 'Secure Software Development Framework',
    short: 'A NIST list of practices for building software with fewer vulnerabilities.',
    definition:
      'Secure Software Development Framework: a set of high-level practices from NIST, published as SP 800-218, that a team can add to whatever development process it already has.',
    lesson: 'threat-modelling',
  },
  {
    id: 'cwe',
    term: 'CWE',
    expansion: 'Common Weakness Enumeration',
    short: 'A public list that gives each type of software weakness a number.',
    definition:
      'Common Weakness Enumeration: a public list of types of weakness in software and hardware, each with a number. A CWE names a kind of mistake; a CVE names one case of it in one product.',
    lesson: 'threat-modelling',
  },
  {
    id: 'mfa',
    term: 'MFA',
    expansion: 'Multi-factor authentication',
    short: 'Signing in with two or more different kinds of proof, such as a password and a device.',
    definition:
      'Multi-factor authentication: signing in with two or more different kinds of proof: something you know, something you have or something you are. Not all kinds resist phishing.',
    lesson: 'authentication-and-identity',
  },
  {
    id: 'otp',
    term: 'OTP',
    expansion: 'One-time password',
    short: 'A code that works once, usually sent to a phone or made by an app.',
    definition:
      'One-time password: a code that works for a single sign-in, usually sent in a message or made by an app. A false site can ask for it and use it at once, so it does not resist phishing.',
    lesson: 'authentication-and-identity',
  },
  {
    id: 'totp',
    term: 'TOTP',
    expansion: 'Time-based one-time password',
    short: 'A one-time code that an app works out from a shared secret and the current time.',
    definition:
      'Time-based one-time password: a one-time code that an app and a server each work out from a shared secret and the current time, as specified in RFC 6238.',
    lesson: 'authentication-and-identity',
  },
  {
    id: 'passkey',
    term: 'Passkey',
    short: 'A sign-in credential made of a key pair, tied to one site, that replaces a password.',
    definition:
      'A sign-in credential made of a key pair. The private key stays with the user’s device or password manager, and the site holds only the public key. It is tied to one site, so a false site cannot use it.',
    lesson: 'authentication-and-identity',
    aliases: ['passkeys'],
  },
  {
    id: 'webauthn',
    term: 'WebAuthn',
    expansion: 'Web Authentication',
    short: 'The browser standard that lets a site create and use passkeys.',
    definition:
      'Web Authentication: the World Wide Web Consortium’s standard for creating and using public-key credentials, such as passkeys, in a browser.',
    lesson: 'authentication-and-identity',
  },
  {
    id: 'fido',
    term: 'FIDO',
    expansion: 'Fast Identity Online',
    short: 'An industry alliance that writes standards for signing in without passwords.',
    definition:
      'Fast Identity Online: an industry alliance whose standards, together with WebAuthn, let people sign in with a key pair in place of a password.',
    lesson: 'authentication-and-identity',
  },
  {
    id: 'oidc',
    term: 'OIDC',
    expansion: 'OpenID Connect',
    short: 'A layer on top of OAuth that tells an app who the user is.',
    definition:
      'OpenID Connect: an identity layer on top of OAuth 2.0. It adds an ID token, a signed statement about who signed in, when, and for which application.',
    lesson: 'authentication-and-identity',
  },
  {
    id: 'pkce',
    term: 'PKCE',
    expansion: 'Proof Key for Code Exchange',
    short: 'An OAuth step that makes a stolen authorisation code useless to the thief.',
    definition:
      'Proof Key for Code Exchange, RFC 7636: the client sends a hash of a random secret when a sign-in starts and the secret itself when it swaps the code for tokens. A stolen code is useless without the secret.',
    lesson: 'authentication-and-identity',
  },
  {
    id: 'sso',
    term: 'SSO',
    expansion: 'Single sign-on',
    short: 'Signing in once, with one provider, to use many applications.',
    definition:
      'Single sign-on: signing in once, with one identity provider, to use many applications. It gives one place to require strong sign-in and to remove access.',
    lesson: 'authentication-and-identity',
  },
  {
    id: 'saml',
    term: 'SAML',
    expansion: 'Security Assertion Markup Language',
    short:
      'An older standard, common in large companies, for signing in through a central provider.',
    definition:
      'Security Assertion Markup Language: an older standard, based on signed documents, that lets an application accept a sign-in from a company’s identity provider.',
    lesson: 'authentication-and-identity',
  },
  {
    id: 'rbac',
    term: 'RBAC',
    expansion: 'Role-based access control',
    short: 'Giving permissions to roles, and roles to people.',
    definition:
      'Role-based access control: permissions belong to roles, such as accountant or viewer, and people receive roles. It is simple to review, and weak at rules about single records.',
    lesson: 'authorisation-and-access-control',
  },
  {
    id: 'abac',
    term: 'ABAC',
    expansion: 'Attribute-based access control',
    short: 'Deciding access by rules about the user, the resource, the action and the situation.',
    definition:
      'Attribute-based access control: access is decided by rules over attributes of the user, the resource, the action and the situation, such as department, status, amount or time.',
    lesson: 'authorisation-and-access-control',
  },
  {
    id: 'rebac',
    term: 'ReBAC',
    expansion: 'Relationship-based access control',
    short:
      'Deciding access by how the user is connected to the resource, such as owner or team member.',
    definition:
      'Relationship-based access control: access follows from connections between users and resources, such as owner of a document or member of a team that can see a folder. Google’s Zanzibar is the best-known system.',
    lesson: 'authorisation-and-access-control',
  },
  {
    id: 'idor',
    term: 'IDOR',
    expansion: 'Insecure direct object reference',
    short: 'A flaw where changing an identifier in a request shows somebody else’s data.',
    definition:
      'Insecure direct object reference: a flaw where a request names a record, and the server returns it without checking that this user may see it. Changing the identifier is the whole attack.',
    lesson: 'authorisation-and-access-control',
  },
  {
    id: 'bola',
    term: 'BOLA',
    expansion: 'Broken object level authorisation',
    short: 'The name for IDOR in APIs: the server does not check access to the object requested.',
    definition:
      'Broken object level authorisation: the name that OWASP’s API list gives to the flaw also known as IDOR. The server does not check that the caller may use the object named in the request.',
    lesson: 'authorisation-and-access-control',
  },
  {
    id: 'xss',
    term: 'XSS',
    expansion: 'Cross-site scripting',
    short: 'A flaw that lets an attacker’s script run in another user’s browser, inside your site.',
    definition:
      'Cross-site scripting: a flaw in which untrusted text becomes part of a page as code, so an attacker’s script runs in another user’s browser with that user’s access to your site.',
    lesson: 'input-validation-and-injection',
  },
  {
    id: 'csrf',
    term: 'CSRF',
    expansion: 'Cross-site request forgery',
    short: 'Another site makes a user’s browser send a request to yours, with the user’s cookies.',
    definition:
      'Cross-site request forgery: another site causes a signed-in user’s browser to send a request to yours. The browser adds the user’s cookies, so the request looks genuine.',
    lesson: 'input-validation-and-injection',
  },
  {
    id: 'ssrf',
    term: 'SSRF',
    expansion: 'Server-side request forgery',
    short:
      'An attacker makes your server send a request to a place that only the server can reach.',
    definition:
      'Server-side request forgery: an attacker supplies an address, and your server fetches it. The server can often reach internal services and credentials that the attacker cannot.',
    lesson: 'input-validation-and-injection',
  },
  {
    id: 'csp',
    term: 'CSP',
    expansion: 'Content Security Policy',
    short:
      'A response header that tells the browser which scripts and other content a page may load.',
    definition:
      'Content Security Policy: a response header that tells the browser which scripts and other content a page may load and run. It is a second layer against XSS, not a replacement for safe output.',
    lesson: 'input-validation-and-injection',
  },
  {
    id: 'cors',
    term: 'CORS',
    expansion: 'Cross-origin resource sharing',
    short: 'Rules by which a server lets pages from other origins read its responses.',
    definition:
      'Cross-origin resource sharing: response headers by which a server lets pages from other origins read its responses. It loosens the browser’s default rule; it does not protect a server from requests.',
    lesson: 'input-validation-and-injection',
  },
  {
    id: 'html',
    term: 'HTML',
    expansion: 'Hypertext Markup Language',
    short: 'The language that web pages are written in.',
    definition:
      'Hypertext Markup Language: the language that web pages are written in. A browser treats some of it as instructions to run, so untrusted text must be encoded before it is placed in a page.',
    lesson: 'input-validation-and-injection',
  },
  {
    id: 'imds',
    term: 'IMDS',
    expansion: 'Instance Metadata Service',
    short:
      'An address inside a cloud machine that hands out its settings and temporary credentials.',
    definition:
      'Instance Metadata Service: an address that can be reached only from inside a cloud machine, and that hands out its settings and temporary credentials. It is a common target of SSRF.',
    lesson: 'input-validation-and-injection',
  },
  {
    id: 'mtls',
    term: 'mTLS',
    expansion: 'Mutual TLS',
    short: 'TLS in which both sides, not only the server, prove who they are with a certificate.',
    definition:
      'Mutual TLS: a TLS connection in which both the client and the server prove their identity with a certificate. It is common between services.',
    lesson: 'api-and-service-security',
  },
  {
    id: 'hmac',
    term: 'HMAC',
    expansion: 'Hash-based message authentication code',
    short:
      'A code made from a message and a shared key, which shows that the message was not changed.',
    definition:
      'Hash-based message authentication code: a value computed from a message and a shared secret key. Whoever knows the key can check that the message is genuine and unchanged. Many webhooks are signed this way.',
    lesson: 'api-and-service-security',
  },
  {
    id: 'sha',
    term: 'SHA',
    expansion: 'Secure Hash Algorithm',
    short: 'A family of functions that turn any data into a short, fixed-length fingerprint.',
    definition:
      'Secure Hash Algorithm: a family of functions that turn any data into a fixed-length fingerprint, such as the 256 bits of SHA-256. They are fast, which makes them wrong for storing passwords.',
    lesson: 'api-and-service-security',
  },
  {
    id: 'webhook',
    term: 'Webhook',
    short: 'A request that another service sends to your address when something happens.',
    definition:
      'An HTTP request that another service sends to an address of yours when something happens. Anybody can send a request to that address, so the receiver must check its signature.',
    lesson: 'api-and-service-security',
    aliases: ['webhooks'],
  },
  {
    id: 'spiffe',
    term: 'SPIFFE',
    expansion: 'Secure Production Identity Framework for Everyone',
    short: 'A standard way to give each service its own short-lived identity.',
    definition:
      'Secure Production Identity Framework for Everyone: an open standard for giving each running service its own identity, in a short-lived certificate or token, without a stored secret.',
    lesson: 'api-and-service-security',
  },
  {
    id: 'kms',
    term: 'KMS',
    expansion: 'Key management service',
    short:
      'A service that keeps encryption keys and uses them for you, so that the key never leaves.',
    definition:
      'Key management service: a service that keeps encryption keys, uses them on request, and records each use. The main key does not leave it, so access can be given and removed centrally.',
    lesson: 'secrets-and-encryption',
  },
  {
    id: 'hsm',
    term: 'HSM',
    expansion: 'Hardware security module',
    short: 'A tamper-resistant device that keeps keys and uses them without revealing them.',
    definition:
      'Hardware security module: a tamper-resistant device that makes and keeps cryptographic keys, and uses them without letting them out.',
    lesson: 'secrets-and-encryption',
  },
  {
    id: 'dek',
    term: 'DEK',
    expansion: 'Data encryption key',
    short: 'The key that encrypts the data itself.',
    definition:
      'Data encryption key: in envelope encryption, the key that encrypts the data itself. It is stored beside the data, encrypted by another key.',
    lesson: 'secrets-and-encryption',
  },
  {
    id: 'kek',
    term: 'KEK',
    expansion: 'Key encryption key',
    short: 'A key that encrypts other keys, usually kept in a key management service.',
    definition:
      'Key encryption key: in envelope encryption, the key that encrypts data keys. It usually stays inside a KMS.',
    lesson: 'secrets-and-encryption',
  },
  {
    id: 'envelope-encryption',
    term: 'Envelope encryption',
    short: 'Encrypting data with one key, and that key with another that is kept somewhere safer.',
    definition:
      'Encrypting data with a data key, then encrypting that data key with a second key that is kept in a safer place. Rotating the second key does not require encrypting all the data again.',
    lesson: 'secrets-and-encryption',
  },
  {
    id: 'aes',
    term: 'AES',
    expansion: 'Advanced Encryption Standard',
    short: 'The most widely used standard for encrypting data with one shared key.',
    definition:
      'Advanced Encryption Standard: the most widely used cipher in which one key both encrypts and decrypts. Use it in a mode that also detects changes, such as GCM.',
    lesson: 'secrets-and-encryption',
  },
  {
    id: 'gcm',
    term: 'GCM',
    expansion: 'Galois/Counter Mode',
    short: 'A way to use AES that also detects changes to the encrypted data.',
    definition:
      'Galois/Counter Mode: a way to use a cipher such as AES that both hides the data and detects any change to it. The same key must never be used twice with the same nonce.',
    lesson: 'secrets-and-encryption',
  },
  {
    id: 'aead',
    term: 'AEAD',
    expansion: 'Authenticated encryption with associated data',
    short: 'Encryption that also detects any change to the data or to its labels.',
    definition:
      'Authenticated encryption with associated data: encryption that hides a message and also detects any change to it, or to unencrypted data tied to it, such as the customer number.',
    lesson: 'secrets-and-encryption',
  },
  {
    id: 'pii',
    term: 'PII',
    expansion: 'Personally identifiable information',
    short: 'Data that can identify a person, such as a name, an address or an account number.',
    definition:
      'Personally identifiable information: data that identifies a person, alone or combined with other data. Laws often limit how it is stored, shared and logged.',
    lesson: 'secrets-and-encryption',
  },
  {
    id: 'cve',
    term: 'CVE',
    expansion: 'Common Vulnerabilities and Exposures',
    short: 'A public list that gives each known vulnerability in a product a number.',
    definition:
      'Common Vulnerabilities and Exposures: a public list in which each known vulnerability in a product has its own number, so that everybody can speak about the same one.',
    lesson: 'supply-chain-security',
  },
  {
    id: 'cvss',
    term: 'CVSS',
    expansion: 'Common Vulnerability Scoring System',
    short:
      'A score from 0 to 10 for how severe a vulnerability is, not how likely it is to be used.',
    definition:
      'Common Vulnerability Scoring System: a standard score from 0 to 10 for how severe a vulnerability is. The base score says nothing about whether anybody uses it, or whether your system can be reached.',
    lesson: 'supply-chain-security',
  },
  {
    id: 'epss',
    term: 'EPSS',
    expansion: 'Exploit Prediction Scoring System',
    short: 'An estimate of how likely it is that a vulnerability will be used in the next 30 days.',
    definition:
      'Exploit Prediction Scoring System: a daily estimate of how likely it is that attackers will try to use a vulnerability in the next 30 days.',
    lesson: 'supply-chain-security',
  },
  {
    id: 'kev',
    term: 'KEV',
    expansion: 'Known Exploited Vulnerabilities',
    short: 'A public list of vulnerabilities that attackers are known to have used.',
    definition:
      'Known Exploited Vulnerabilities: a catalogue, kept by CISA, of vulnerabilities that attackers are known to have used in practice.',
    lesson: 'supply-chain-security',
  },
  {
    id: 'cisa',
    term: 'CISA',
    expansion: 'Cybersecurity and Infrastructure Security Agency',
    short: 'The United States agency that helps defend government and industry from attacks.',
    definition:
      'Cybersecurity and Infrastructure Security Agency: a United States agency that publishes alerts, guidance and the KEV catalogue.',
    lesson: 'threat-modelling',
  },
  {
    id: 'sbom',
    term: 'SBOM',
    expansion: 'Software bill of materials',
    short: 'A list of every component inside a piece of software, with versions.',
    definition:
      'Software bill of materials: a machine-readable list of the components inside a piece of software, with their versions, so that you can find where a vulnerable one is used.',
    lesson: 'supply-chain-security',
  },
  {
    id: 'slsa',
    term: 'SLSA',
    expansion: 'Supply-chain Levels for Software Artifacts',
    short: 'A set of levels that say how well a build is protected and how it can be proved.',
    definition:
      'Supply-chain Levels for Software Artifacts: a specification with levels for how trustworthy a build is. It centres on provenance: signed evidence of where, how and from what an artefact was built.',
    lesson: 'supply-chain-security',
  },
  {
    id: 'provenance',
    term: 'Provenance',
    short: 'Signed evidence of where, how and from which source a package was built.',
    definition:
      'Signed evidence that says from which source, by which build system and with which steps an artefact was made. It lets you check that a package came from the repository it names.',
    lesson: 'supply-chain-security',
  },
  {
    id: 'rag',
    term: 'RAG',
    expansion: 'Retrieval-augmented generation',
    short: 'Finding relevant documents first, then giving them to a model with the question.',
    definition:
      'Retrieval-augmented generation: a system searches for relevant documents, then gives them to a model together with the question. The search must respect what the user is allowed to see.',
    lesson: 'securing-ai-features',
  },
  {
    id: 'siem',
    term: 'SIEM',
    expansion: 'Security information and event management',
    short: 'A system that collects logs from many places, searches them and raises alerts.',
    definition:
      'Security information and event management: a system that collects security events from many places, lets people search them together, and raises alerts when rules match.',
    lesson: 'monitoring-and-incident-response',
  },
  {
    id: 'audit-log',
    term: 'Audit log',
    short: 'A protected record of who did what, to which thing, when, and whether it was allowed.',
    definition:
      'A record of who did what, to which resource, when, from where and with what result, kept so that it can be trusted later. It is separate from debugging logs, and those it records cannot change it.',
    lesson: 'monitoring-and-incident-response',
    aliases: ['audit logs'],
  },
  {
    id: 'gdpr',
    term: 'GDPR',
    expansion: 'General Data Protection Regulation',
    short: 'The European Union law on personal data.',
    definition:
      'General Data Protection Regulation: the European Union’s law on personal data. Among other duties, it sets a time limit for telling the authority about a personal data breach.',
    lesson: 'monitoring-and-incident-response',
  },
  {
    id: 'iam',
    term: 'IAM',
    expansion: 'Identity and access management',
    short: 'The part of a cloud platform that decides which identity may do what.',
    definition:
      'Identity and access management: the systems and rules that decide which person or program may do what. In a cloud platform it controls access to every resource.',
    lesson: 'authorisation-and-access-control',
  },
];
