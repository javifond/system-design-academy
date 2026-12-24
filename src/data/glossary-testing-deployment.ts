import type { GlossaryDraft } from './glossary';

/** Terms first taught in the testing and deployment course. */
export const GLOSSARY_TESTING_DEPLOYMENT: GlossaryDraft[] = [
  {
    id: 'smurf',
    term: 'SMURF',
    expansion: 'Speed, maintainability, utilisation, reliability, fidelity',
    short:
      'Five things to weigh when choosing a test: speed, maintainability, utilisation, reliability, fidelity.',
    definition:
      'A memory aid from Google for balancing a test suite: speed, maintainability, utilisation, reliability and fidelity. Improving one often costs another, so it adds detail to the test pyramid instead of replacing it.',
    lesson: 'testing-pyramid',
  },
  {
    id: 'e2e',
    term: 'E2E',
    expansion: 'End-to-end',
    short: 'A test that drives the whole system the way a user does.',
    definition:
      'End-to-end: a test that drives the whole system the way a user does, through its real interface and with its parts running together. It is the most realistic kind of test, and the slowest and hardest to diagnose.',
    lesson: 'testing-pyramid',
  },
  {
    id: 'test-pyramid',
    term: 'Test pyramid',
    short:
      'Many small tests, fewer that join parts together, and only a few through the whole system.',
    definition:
      'A picture of a balanced test suite: many small tests at the bottom, fewer integration tests in the middle, and a few end-to-end tests at the top. The shape matters more than any exact split.',
    lesson: 'testing-pyramid',
    aliases: ['testing pyramid'],
  },
  {
    id: 'test-double',
    term: 'Test double',
    short: 'A stand-in for a real part of the system, used in a test.',
    definition:
      'A stand-in for a real part of the system in a test, such as a stub that returns fixed answers or a fake with a simple working version inside. It makes a test fast, and can drift away from the real thing.',
    lesson: 'testing-pyramid',
    aliases: ['test doubles'],
  },
  {
    id: 'contract-test',
    term: 'Contract test',
    short:
      'A test that checks one side of a connection against a shared record of what both sides expect.',
    definition:
      'A test that checks each side of a connection alone, against a shared record of the requests and replies that the caller relies on. It finds a broken agreement without running both systems together.',
    lesson: 'testing-pyramid',
    aliases: ['contract tests'],
  },
  {
    id: 'mutation-testing',
    term: 'Mutation testing',
    short: 'Making small faults in the code on purpose, to see whether a test notices.',
    definition:
      'Making small faults in the code on purpose, such as turning > into >=, and running the tests. A fault that no test notices shows a line that is executed but not checked.',
    lesson: 'testing-pyramid',
  },
  {
    id: 'flaky-test',
    term: 'Flaky test',
    short: 'A test that sometimes passes and sometimes fails on the same code.',
    definition:
      'A test that sometimes passes and sometimes fails although the code has not changed. The causes are usually time, order, shared data, concurrency or the network.',
    lesson: 'deterministic-tests',
    aliases: ['flaky tests'],
  },
  {
    id: 'hermetic-test',
    term: 'Hermetic test',
    short: 'A test that brings everything it needs, and depends on nothing outside itself.',
    definition:
      'A test that contains everything it needs to set up, run and clean up, and depends on nothing outside itself: no shared database, no real clock, no internet.',
    lesson: 'deterministic-tests',
    aliases: ['hermetic tests'],
  },
  {
    id: 'utc',
    term: 'UTC',
    expansion: 'Coordinated Universal Time',
    short: 'The world’s reference time, with no summer time.',
    definition:
      'Coordinated Universal Time: the reference from which local time zones are counted. It has no summer time, so it is the usual choice for storing times and for running tests.',
    lesson: 'deterministic-tests',
  },
  {
    id: 'cd',
    term: 'CD',
    expansion: 'Continuous delivery (or deployment)',
    short:
      'Keeping every change ready to release (delivery), or releasing each one automatically (deployment).',
    definition:
      'Continuous delivery keeps the main branch ready to release at any time, with a person choosing the moment. Continuous deployment goes further: every change that passes the pipeline goes to production.',
    lesson: 'ci-pipelines',
  },
  {
    id: 'yaml',
    term: 'YAML',
    expansion: 'YAML Ain’t Markup Language',
    short: 'A text format for configuration, common in pipelines and Kubernetes.',
    definition:
      'A text format for structured data that uses indentation, common for pipeline and Kubernetes configuration.',
    lesson: 'ci-pipelines',
  },
  {
    id: 'merge-queue',
    term: 'Merge queue',
    short:
      'A line in which each change is tested together with those ahead of it, before it is merged.',
    definition:
      'A line of approved changes. Each is tested on top of the latest main branch and the changes ahead of it, so that two changes that pass alone cannot break the branch together.',
    lesson: 'ci-pipelines',
    aliases: ['merge queues'],
  },
  {
    id: 'oci',
    term: 'OCI',
    expansion: 'Open Container Initiative',
    short: 'The body that writes the open standards for container images and registries.',
    definition:
      'Open Container Initiative: the body that maintains the open specifications for container images, for running them and for the registries that store them.',
    lesson: 'immutable-artifacts',
  },
  {
    id: 'digest',
    term: 'Digest',
    short: 'A fingerprint computed from content: change one byte, and it is different.',
    definition:
      'A fingerprint of some content, computed with a hash function such as SHA-256. An image referred to by its digest is always the same image, while a tag can be moved to another one.',
    lesson: 'immutable-artifacts',
    aliases: ['digests'],
  },
  {
    id: 'reproducible-build',
    term: 'Reproducible build',
    short: 'A build that gives exactly the same bytes from the same source and instructions.',
    definition:
      'A build that gives exactly the same bytes each time from the same source, environment and instructions, so that anybody can check that a file really came from that source.',
    lesson: 'immutable-artifacts',
    aliases: ['reproducible builds'],
  },
  {
    id: 'rolling-update',
    term: 'Rolling update',
    short: 'Replacing the running copies of a service a few at a time.',
    definition:
      'Replacing the running copies of a service a few at a time, so that some are always serving. Old and new versions run side by side while it lasts.',
    lesson: 'zero-downtime-releases',
    aliases: ['rolling updates'],
  },
  {
    id: 'blue-green',
    term: 'Blue-green deployment',
    short:
      'Two full environments: the new version starts in one, then all traffic moves to it at once.',
    definition:
      'Two full environments, one serving and one idle. The new version starts in the idle one and is checked, then all traffic moves at once. Going back is the same switch, as long as the data still fits the old version.',
    lesson: 'zero-downtime-releases',
    aliases: ['blue-green deployments'],
  },
  {
    id: 'expand-and-contract',
    term: 'Expand and contract',
    short:
      'Changing a schema by adding the new form, moving over, and only then removing the old form.',
    definition:
      'A way to change a schema or an interface without a stop: add the new form beside the old one, move data and code across, and remove the old form when nothing uses it. Also called parallel change.',
    lesson: 'zero-downtime-releases',
  },
  {
    id: 'ddl',
    term: 'DDL',
    expansion: 'Data definition language',
    short: 'The part of SQL that changes structure, such as adding a column or an index.',
    definition:
      'Data definition language: the part of SQL that creates and changes structure, such as tables, columns and indexes, as opposed to the part that reads and writes rows.',
    lesson: 'zero-downtime-releases',
  },
  {
    id: 'progressive-delivery',
    term: 'Progressive delivery',
    short:
      'Releasing to a growing share of users, and going on only while the measurements stay good.',
    definition:
      'Releasing a change to a growing share of users or servers, and measuring at each step, so that a fault reaches few people and is reversed early.',
    lesson: 'progressive-delivery',
  },
  {
    id: 'canary-release',
    term: 'Canary release',
    short:
      'Sending a small share of real traffic to a new version, and comparing it with the old one.',
    definition:
      'Sending a small share of real traffic to a new version and comparing it with the old one before sending more. Named after the birds that miners carried to warn them of gas.',
    lesson: 'progressive-delivery',
    aliases: ['canary releases'],
  },
  {
    id: 'feature-flag',
    term: 'Feature flag',
    short: 'A switch that decides at run time whether a piece of code is used, and for whom.',
    definition:
      'A switch read at run time that decides whether a piece of code is used, and for whom. It separates deploying code from releasing a feature.',
    lesson: 'feature-flags',
    aliases: ['feature flags'],
  },
  {
    id: 'kill-switch',
    term: 'Kill switch',
    short: 'A flag that turns one part of a system off quickly in an emergency.',
    definition:
      'A long-lived flag that turns one part of a system off quickly in an emergency, without a deploy, and leaves the rest working.',
    lesson: 'feature-flags',
    aliases: ['kill switches'],
  },
  {
    id: 'sec',
    term: 'SEC',
    expansion: 'Securities and Exchange Commission',
    short: 'The United States regulator of financial markets.',
    definition:
      'Securities and Exchange Commission: the United States government agency that regulates financial markets.',
    lesson: 'feature-flags',
  },
  {
    id: 'chaos-engineering',
    term: 'Chaos engineering',
    short: 'Experiments that cause a failure on purpose, to learn whether a system copes with it.',
    definition:
      'Running careful experiments that cause a failure on purpose, to learn whether a system copes as its designers believe. Each has a prediction, a limit on the harm and a way to stop.',
    lesson: 'chaos-engineering',
  },
  {
    id: 'blast-radius',
    term: 'Blast radius',
    short: 'How much is affected when something goes wrong.',
    definition:
      'How many users, servers or functions are affected when something goes wrong. Good releases and experiments start with a small one.',
    lesson: 'chaos-engineering',
  },
  {
    id: 'game-day',
    term: 'Game day',
    short: 'A planned exercise in which a team handles a failure that was caused on purpose.',
    definition:
      'A planned exercise in which a team handles a failure that was caused on purpose, to practise the people, the alerts and the instructions as well as the software.',
    lesson: 'chaos-engineering',
    aliases: ['game days'],
  },
  {
    id: 'dora',
    term: 'DORA',
    expansion: 'Originally DevOps Research and Assessment',
    short:
      'A research programme, now at Google Cloud, that studies what makes software delivery work well.',
    definition:
      'A long-running research programme, now part of Google Cloud, that studies software delivery and publishes a yearly report. The letters stood for DevOps Research and Assessment; the programme now uses DORA as its name. Its delivery metrics are the best known in the field.',
    lesson: 'delivery-metrics',
  },
  {
    id: 'change-lead-time',
    term: 'Change lead time',
    short: 'The time from a commit to that change running in production.',
    definition:
      'The time that a change takes from commit to running in production. One of DORA’s measures of throughput.',
    lesson: 'delivery-metrics',
  },
  {
    id: 'change-fail-rate',
    term: 'Change fail rate',
    short: 'The share of deployments that need a quick fix, such as a rollback or a hotfix.',
    definition:
      'The share of deployments to production that cause a problem needing immediate action, such as a rollback or a hotfix. One of DORA’s measures of instability.',
    lesson: 'delivery-metrics',
    aliases: ['change failure rate'],
  },
  {
    id: 'failed-deployment-recovery-time',
    term: 'Failed deployment recovery time',
    short: 'The time that it takes to recover from a deployment that failed.',
    definition:
      'The time that it takes to recover when a deployment fails and needs immediate action. DORA uses it in place of time to restore service since 2023, so that failures with other causes do not count.',
    lesson: 'delivery-metrics',
  },
  {
    id: 'deployment-rework-rate',
    term: 'Deployment rework rate',
    short: 'The share of deployments that were not planned, and happened because of an incident.',
    definition:
      'The share of deployments that were not planned and happened because of an incident in production. DORA added it in 2024.',
    lesson: 'delivery-metrics',
  },
];
