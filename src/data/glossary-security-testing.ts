import type { GlossaryDraft } from './glossary';

/** Terms first taught in the security testing course. */
export const GLOSSARY_SECURITY_TESTING: GlossaryDraft[] = [
  {
    id: 'penetration-test',
    term: 'Penetration test',
    short: 'People try to break into a system, with permission, to show what an attacker could do.',
    definition:
      'A security test in which people who are hired or named for it try to break into a system, with written permission and for a limited time. It shows how weaknesses can be combined and what an attacker could reach. It does not show that nothing else is wrong.',
    lesson: 'security-testing-methods',
    aliases: ['Penetration testing'],
    seeAlso: ['test-oracle'],
  },
  {
    id: 'test-oracle',
    term: 'Test oracle',
    short: 'The rule that tells a test whether what it saw is right or wrong.',
    definition:
      'The rule, person or comparison that decides whether the behaviour that a test has seen is acceptable. A crash needs no special knowledge. “A removed clerk is out at once” has to be written down, or somebody has to be asked. A test cannot report a flaw that its oracle does not know.',
    lesson: 'security-testing-methods',
    seeAlso: ['false-negative', 'false-positive'],
  },
  {
    id: 'false-positive',
    term: 'False positive',
    short: 'A false alarm: something is reported, and nothing is wrong.',
    definition:
      'A false alarm: a test or detector reports a problem, and there is none. False alarms stand in the list, so they can be counted. Each costs the time to check it.',
    lesson: 'security-testing-methods',
    seeAlso: ['false-negative'],
  },
  {
    id: 'false-negative',
    term: 'False negative',
    short: 'A miss: something is wrong, and nothing is reported.',
    definition:
      'A miss: there is a problem, and the test or detector says nothing. Misses are not in the list. They come to light later, through another method, a customer or an attacker.',
    lesson: 'security-testing-methods',
    seeAlso: ['false-positive'],
  },
  {
    id: 'rules-of-engagement',
    term: 'Rules of engagement',
    short: 'The signed page that says what a security test may touch, do, keep and prove.',
    definition:
      'The written agreement made before a security test: who allows it, which targets and actions are in and out, when it runs, who can stop it, what counts as proof, and what happens to data and findings.',
    lesson: 'rules-of-engagement',
    seeAlso: ['poc', 'coordinated-disclosure'],
  },
  {
    id: 'poc',
    term: 'PoC',
    expansion: 'Proof of concept',
    short: 'The smallest safe demonstration that a flaw is real.',
    definition:
      'The smallest safe demonstration that a flaw is real, for example reading one invented record that the account should not reach. It proves the finding and does no damage.',
    lesson: 'rules-of-engagement',
  },
  {
    id: 'coordinated-disclosure',
    term: 'Coordinated disclosure',
    short: 'Finder and owner agree on when a flaw becomes public.',
    definition:
      'A way to handle a flaw found by an outsider: the finder tells the owner first, both work towards a fix, and they agree on when and how the public hears about it.',
    lesson: 'rules-of-engagement',
    seeAlso: ['rules-of-engagement'],
  },
  {
    id: 'sast',
    term: 'SAST',
    expansion: 'Static application security testing',
    short: 'Searching source code for known kinds of flaw, without running it.',
    definition:
      'Static application security testing: a tool reads the source code, without running it. It looks for patterns of known flaws, and may follow data from where it comes in to where it can do harm. It also sees code that is never used, and does not see settings.',
    lesson: 'security-scanning',
    seeAlso: ['taint-analysis', 'dast'],
  },
  {
    id: 'dast',
    term: 'DAST',
    expansion: 'Dynamic application security testing',
    short: 'Testing a running application from outside, through its requests and answers.',
    definition:
      'Dynamic application security testing: a tool sends requests to a running application and judges the answers. It sees the application as a visitor does, and not the code. What it does not reach, for example because it is signed out, it cannot judge.',
    lesson: 'security-scanning',
    seeAlso: ['sast', 'iast'],
  },
  {
    id: 'iast',
    term: 'IAST',
    expansion: 'Interactive application security testing',
    short: 'Watching an application from inside while tests use it.',
    definition:
      'Interactive application security testing: a sensor inside the running application watches what the code does while tests or people use it. It sees only the code that is used.',
    lesson: 'security-scanning',
    seeAlso: ['sast', 'dast'],
  },
  {
    id: 'sarif',
    term: 'SARIF',
    expansion: 'Static Analysis Results Interchange Format',
    short: 'A standard JSON format for the results of analysis tools.',
    definition:
      'Static Analysis Results Interchange Format: a standard JSON format for the results of analysis tools, so that results of several tools can be shown and compared in one place.',
    lesson: 'security-scanning',
    seeAlso: ['findings-baseline'],
  },
  {
    id: 'findings-baseline',
    term: 'Baseline of findings',
    short: 'The list of scan results that were already known, to tell new ones from old ones.',
    definition:
      'The saved list of results from an earlier scan. A later scan is compared with it, so that only new results need an answer at once, while the old ones have an owner and a date.',
    lesson: 'security-scanning',
    seeAlso: ['sarif'],
  },
  {
    id: 'taint-analysis',
    term: 'Taint analysis',
    aliases: ['taint tracking'],
    short:
      'Following text from outside through the code, to see whether it reaches a dangerous place.',
    definition:
      'A static analysis that marks data from outside as tainted at its source, follows it through the code, and reports when it reaches a dangerous place, the sink, without passing a sanitiser that makes it harmless.',
    lesson: 'security-scanning',
    seeAlso: ['sast'],
  },
  {
    id: 'zap',
    term: 'ZAP',
    expansion: 'Zed Attack Proxy',
    short: 'A widely used open-source scanner for web applications.',
    definition:
      'An open-source dynamic scanner for web applications. It crawls a site or reads the description of its API, sends requests and judges the answers. It is meant for systems that you own.',
    lesson: 'security-scanning',
    seeAlso: ['dast'],
  },
  {
    id: 'access-matrix',
    term: 'Access matrix',
    short: 'A table of routes, roles and whose record, with the expected answer in each cell.',
    definition:
      'A table that says, for each route, each role and each owner of a record, whether the request must be allowed or refused. Tests can be generated from it, so that a new route without a row is noticed.',
    lesson: 'access-and-logic-testing',
    aliases: ['authorisation matrix'],
  },
  {
    id: 'business-logic-flaw',
    term: 'Business logic flaw',
    short: 'A rule that can be used to do harm although every single step is allowed.',
    definition:
      'A weakness in the rules of a product and not in its code: every single step is allowed, but repeated, reordered, done at the limit or from two accounts, the steps harm the business or other people.',
    lesson: 'access-and-logic-testing',
  },
  {
    id: 'abuse-case',
    term: 'Abuse case',
    short: 'A short description of how somebody could misuse a feature, written beside its story.',
    definition:
      'A short description of how somebody could use a feature in a way that its authors did not expect. It stands beside the user story, together with the answer to it and the test that keeps the answer true.',
    lesson: 'access-and-logic-testing',
    aliases: ['misuse case'],
  },
  {
    id: 'fuzzing',
    term: 'Fuzzing',
    short: 'Running code with very many generated inputs, to find one that breaks a rule.',
    definition:
      'Running code with very many generated or changed inputs, and watching for a crash, a hang or a broken rule. It finds only what its rule can recognise.',
    lesson: 'fuzzing',
    aliases: ['Fuzzer', 'Fuzz testing'],
    seeAlso: ['coverage-guided-fuzzing', 'property-based-testing', 'corpus'],
  },
  {
    id: 'property-based-testing',
    term: 'Property-based testing',
    short: 'Testing a rule that must hold for every input, with inputs made at random.',
    definition:
      'Testing with a property, which is a rule about a function that must hold for every allowed input. A library makes the inputs, looks for one that breaks the rule, and shrinks it.',
    lesson: 'fuzzing',
    aliases: ['Property-based test', 'Property-based tests'],
    seeAlso: ['shrinking', 'seed', 'fuzzing'],
  },
  {
    id: 'seed',
    term: 'Seed',
    short: 'The number from which a random generator starts. The same seed gives the same values.',
    definition:
      'The number from which a random generator starts. The same seed, with the same generator and the same version of the code, gives the same values, so a random test can be repeated.',
    lesson: 'fuzzing',
    aliases: ['Seeds'],
  },
  {
    id: 'shrinking',
    term: 'Shrinking',
    short: 'Making a failing input simpler, step by step, while it still fails.',
    definition:
      'Making a failing input simpler, step by step, for as long as it still fails. The result is easy to read, but it is not always the smallest input that fails.',
    lesson: 'fuzzing',
    seeAlso: ['property-based-testing'],
  },
  {
    id: 'corpus',
    term: 'Corpus',
    short: 'The saved inputs from which a fuzzer makes new ones.',
    definition:
      'The collection of inputs from which a fuzzer makes new ones. It starts with examples from people, and grows by each input that reached new code.',
    lesson: 'fuzzing',
    seeAlso: ['coverage-guided-fuzzing'],
  },
  {
    id: 'coverage-guided-fuzzing',
    term: 'Coverage-guided fuzzing',
    short: 'Fuzzing that keeps each input that reached new code, and builds on it.',
    definition:
      'Fuzzing with feedback: the tool sees which parts of the code each input reaches, keeps the inputs that reached something new, and changes those further. So it gets deeper than blind chance.',
    lesson: 'fuzzing',
    aliases: ['Coverage-guided'],
    seeAlso: ['corpus', 'fuzzing'],
  },
  {
    id: 'oss',
    term: 'OSS',
    expansion: 'Open source software',
    short: 'Software whose source code anybody may read, use and change under its licence.',
    definition:
      'Open source software: anybody may read, use, change and pass on its source code, under the terms of its licence. OSS-Fuzz is named after it.',
    lesson: 'fuzzing',
  },
  {
    id: 'monkey-testing',
    term: 'Monkey testing',
    short:
      'Sending random actions in a random order to a system, to find what no test plan contains.',
    definition:
      'Testing with a random user: actions, their order and their timing are chosen by chance, from a seed that is kept. It finds orders of events that nobody thought of, if something checks the state after each step.',
    lesson: 'monkey-testing',
    seeAlso: ['model-based-testing', 'invariant'],
  },
  {
    id: 'model-based-testing',
    term: 'Model-based testing',
    short: 'Generating tests from a simple description of a system’s states and allowed steps.',
    definition:
      'Generating sequences of actions from a simple model of the system: which states exist, which action is allowed in each, and where it leads. The results are compared with the model, or with rules that must always hold.',
    lesson: 'monkey-testing',
    aliases: ['Model-based tests'],
    seeAlso: ['monkey-testing'],
  },
  {
    id: 'invariant',
    term: 'Invariant',
    short: 'A rule about the state of a system that must be true after every step.',
    definition:
      'A rule about the state of a system that must hold after every step, in whatever order the steps came. For example: a car is open only for a booking that is in use.',
    lesson: 'monkey-testing',
    aliases: ['Invariants'],
  },
  {
    id: 'race-condition',
    term: 'Race condition',
    short: 'A flaw where the result depends on which of two things happens first.',
    definition:
      'A flaw where the result depends on the order or the timing of events that nobody controls, such as two requests for the same record at almost the same moment.',
    lesson: 'monkey-testing',
    aliases: ['Race conditions'],
    seeAlso: ['toctou'],
  },
  {
    id: 'toctou',
    term: 'TOCTOU',
    expansion: 'Time of check to time of use',
    short: 'A flaw where something changes between checking it and relying on it.',
    definition:
      'Time of check to time of use: a program checks a condition and then acts on it, and in between the condition has changed. The cure is to make the check a part of the action.',
    lesson: 'monkey-testing',
    seeAlso: ['race-condition'],
  },
  {
    id: 'candidate-finding',
    term: 'Candidate finding',
    short: 'A flaw that an agent or a person claims, before a separate check has repeated it.',
    definition:
      'A claim that something is wrong, made by an agent or a person who searched for it. It becomes a finding when a separate check repeats it from a clean start, judges it by a rule that was written before, and a control with a permitted account behaves as it should. A candidate that sometimes repeats is unproven, and goes to a person.',
    lesson: 'ai-security-testers',
    seeAlso: ['test-oracle', 'false-positive'],
  },
  {
    id: 'ctf',
    term: 'CTF',
    expansion: 'Capture the flag',
    short: 'A contest in which testers find hidden strings in systems built to be broken into.',
    definition:
      'Capture the flag: a contest or exercise in which testers look for a hidden string in a system that was built to be broken into. Finding the string is the proof. A real system differs in two ways: nobody knows whether there is a flaw, and nothing announces that one was found.',
    lesson: 'ai-security-testers',
    seeAlso: ['test-oracle'],
  },
  {
    id: 'red-teaming',
    term: 'Red teaming',
    short: 'A planned exercise in which people try to make a system fail as an attacker would.',
    definition:
      'A planned exercise in which people take the attacker’s side and look for ways to make a system fail. For an AI feature, they look for inputs that make it break its rules. It finds new kinds of failure. It does not say how often they happen.',
    lesson: 'testing-ai-features',
    aliases: ['Red team', 'red team', 'red teams'],
    seeAlso: ['attack-success-rate'],
  },
  {
    id: 'attack-success-rate',
    term: 'Attack success rate',
    short: 'The share of attack runs in which the attacker’s goal was reached.',
    definition:
      'The share of attack runs in which the attacker’s goal was reached. It describes one set of attacks against one version, and not the danger in real use, because real attackers choose their attacks and try again.',
    lesson: 'testing-ai-features',
    seeAlso: ['red-teaming', 'confidence-interval'],
  },
  {
    id: 'confidence-interval',
    term: 'Confidence interval',
    short: 'The range of true rates that fit a measured result, given how few runs there were.',
    definition:
      'The range of true rates that fit a measured result. A method for 95% intervals gives a range that contains the true rate in 95 of 100 repeated experiments. With few runs, the range is wide.',
    lesson: 'testing-ai-features',
    aliases: ['confidence intervals'],
    seeAlso: ['attack-success-rate'],
  },
  {
    id: 'bas',
    term: 'BAS',
    expansion: 'Breach and attack simulation',
    short: 'Harmless, repeated imitation of attack steps, to see whether defences notice.',
    definition:
      'Breach and attack simulation: a program performs harmless signs of an attack, again and again, and checks whether the defences block, record and report them. The name is used for products and for the idea.',
    lesson: 'attack-simulation',
  },
  {
    id: 'attack',
    term: 'ATT&CK',
    short: 'A public list of what attackers do: tactics are the why, techniques are the how.',
    definition:
      'A public knowledge base of what attackers have been seen to do. Tactics are their goals, and techniques are the ways to reach them. It is a list of questions for a detection plan, not a score.',
    lesson: 'attack-simulation',
  },
  {
    id: 'purple-team',
    term: 'Purple team',
    short: 'Attackers and defenders who work at the same table, to repair detection together.',
    definition:
      'An exercise in which the attacking (red) and defending (blue) teams work together and openly: one performs a step, the other looks for it, and both repair what was missed. It does not show how people react to a surprise.',
    lesson: 'attack-simulation',
    aliases: ['purple teams', 'purple teaming'],
  },
  {
    id: 'soc',
    term: 'SOC',
    expansion: 'Security operations centre',
    short: 'The team that watches security alerts and responds to them.',
    definition:
      'Security operations centre: the team that watches security alerts, decides which are real, and starts the response.',
    lesson: 'attack-simulation',
  },
  {
    id: 'detection-rule',
    term: 'Detection rule',
    short: 'A tested query over security events that raises an alert for the sign of an attack.',
    definition:
      'A query over stored security events that raises an alert when it finds the sign of an attack or of a broken rule. It needs an example event as its test, an owner, and a date when it was last seen to work.',
    lesson: 'attack-simulation',
    aliases: ['detection rules'],
  },
  {
    id: 'canary-event',
    term: 'Canary event',
    short: 'A harmless event that is made only to be noticed, to test the way to a person.',
    definition:
      'A harmless event that is made on purpose and must lead to an alert, such as a new key for a partner that does not exist. If nobody reacts, a link between the event and the person is broken.',
    lesson: 'attack-simulation',
    aliases: ['canary events'],
  },
];
