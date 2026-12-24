import type { GlossaryDraft } from './glossary';

/** Terms first taught in the debugging and observability course. */
export const GLOSSARY_OBSERVABILITY: GlossaryDraft[] = [
  {
    id: 'telemetry',
    term: 'Telemetry',
    short:
      'The data that a running system sends out about itself: logs, metrics, traces and profiles.',
    definition:
      'The data that a running system sends out about itself, such as logs, metrics, traces and profiles, so that people can understand it from the outside.',
    lesson: 'observability-signals',
  },
  {
    id: 'observability',
    term: 'Observability',
    short: 'How well you can explain what happens inside a system from what it sends out.',
    definition:
      'How well you can explain what happens inside a system from what it sends out. In software, the practical test is whether you can answer a new question about production without shipping new code.',
    lesson: 'observability-signals',
  },
  {
    id: 'opentelemetry',
    term: 'OpenTelemetry',
    short: 'An open standard, with libraries, for creating and sending traces, metrics and logs.',
    definition:
      'An open standard with libraries and tools for creating, collecting and sending traces, metrics and logs, so that the code does not depend on the product that stores them. It is often shortened to OTel.',
    lesson: 'observability-signals',
    aliases: ['OTel'],
  },
  {
    id: 'continuous-profiling',
    term: 'Continuous profiling',
    short:
      'Regular samples of which code uses the processor or memory, taken in production all the time.',
    definition:
      'Taking regular samples, in production and all the time, of which functions use processor time or memory. It answers which line of code is expensive, a question that a trace stops short of.',
    lesson: 'observability-signals',
  },
  {
    id: 'ebpf',
    term: 'eBPF',
    short:
      'A way to run small, checked programs inside the Linux kernel, used to observe without changing code.',
    definition:
      'A technology that runs small, checked programs inside the Linux kernel. Observability tools use it to collect network data and profiles without a change to the application. The letters once stood for extended Berkeley Packet Filter; the project now treats eBPF as a name.',
    lesson: 'observability-signals',
  },
  {
    id: 'structured-log',
    term: 'Structured log',
    short: 'A log entry made of named fields, usually JSON, instead of a sentence.',
    definition:
      'A log entry made of named fields, usually JSON, instead of a sentence, so that a machine can filter, count and join entries without guessing at the text.',
    lesson: 'structured-logging',
    aliases: ['structured logs', 'structured logging'],
  },
  {
    id: 'correlation-id',
    term: 'Correlation ID',
    short:
      'One value that every log entry of the same request carries, so that they can be found together.',
    definition:
      'One value that every log entry of the same request or job carries, across services, so that they can be found together. Where tracing is in use, the trace ID does this work.',
    lesson: 'structured-logging',
    aliases: ['correlation IDs'],
  },
  {
    id: 'wide-event',
    term: 'Wide event',
    short: 'One log entry for each request in each service, with many fields.',
    definition:
      'One structured entry for each request in each service, written at the end, with everything that was learned on the way: who, what, how long, which version, which flags and the result.',
    lesson: 'structured-logging',
    aliases: ['canonical log line', 'wide events'],
  },
  {
    id: 'cardinality',
    term: 'Cardinality',
    short: 'How many different values a field has, or how many time series a metric creates.',
    definition:
      'How many different values a field can have. For a metric it means the number of time series, because each combination of label values is stored as a series of its own.',
    lesson: 'metrics-and-slos',
    aliases: ['high cardinality'],
  },
  {
    id: 'time-series',
    term: 'Time series',
    short: 'Values of one measurement over time, with one fixed set of labels.',
    definition:
      'The values of one measurement over time, identified by a name and one fixed set of labels.',
    lesson: 'metrics-and-slos',
  },
  {
    id: 'counter',
    term: 'Counter',
    short: 'A metric that only goes up, or starts again from zero when the process restarts.',
    definition:
      'A metric that only goes up, or starts again from zero when the process restarts, such as requests served. You read its rate, not its value.',
    lesson: 'metrics-and-slos',
  },
  {
    id: 'gauge',
    term: 'Gauge',
    short: 'A metric that can go up and down, such as the length of a queue.',
    definition:
      'A metric that can go up and down, such as the length of a queue or the memory in use. It shows only the moment when it was read, so short peaks can be missed.',
    lesson: 'metrics-and-slos',
  },
  {
    id: 'histogram',
    term: 'Histogram',
    short:
      'A metric that counts how many values fell into each range, so that percentiles can be estimated.',
    definition:
      'A metric that counts how many values fell into each range, or bucket. Counts from many servers can be added together, and a percentile can then be estimated from the sum.',
    lesson: 'metrics-and-slos',
    aliases: ['histograms'],
  },
  {
    id: 'percentile',
    term: 'Percentile',
    short:
      'The value that a given share of measurements does not exceed. p99: 99 in 100 are at or below it.',
    definition:
      'The value that a given share of measurements does not exceed. If the p99 is 800 ms, 99 requests in 100 took 800 ms or less. Percentiles of several servers cannot be averaged.',
    lesson: 'metrics-and-slos',
    aliases: ['percentiles'],
  },
  {
    id: 'red-method',
    term: 'RED',
    expansion: 'Rate, errors, duration',
    short:
      'Three measurements for every service: requests a second, failures, and how long requests take.',
    definition:
      'Rate, errors, duration: three measurements for every service that answers requests. They describe the work as its callers see it.',
    lesson: 'metrics-and-slos',
    aliases: ['RED method'],
  },
  {
    id: 'use-method',
    term: 'USE',
    expansion: 'Utilisation, saturation, errors',
    short:
      'Three questions for every resource: how busy it is, how much work waits, and what fails.',
    definition:
      'Utilisation, saturation, errors: three questions to ask of every resource, such as a processor, a disk or a pool of connections. They find the bottleneck behind a slow service.',
    lesson: 'metrics-and-slos',
    aliases: ['USE method'],
  },
  {
    id: 'promql',
    term: 'PromQL',
    expansion: 'Prometheus Query Language',
    short: 'The language for asking questions of metrics in Prometheus.',
    definition:
      'Prometheus Query Language: the language for selecting, adding up and comparing the time series that Prometheus stores.',
    lesson: 'metrics-and-slos',
  },
  {
    id: 'error-budget',
    term: 'Error budget',
    short: 'The failures that an SLO allows: 100% minus the target.',
    definition:
      'The failures that an SLO allows, which is 100% minus the target. A target of 99.9% allows 1 request in 1,000 to fail.',
    lesson: 'metrics-and-slos',
    aliases: ['error budgets'],
  },
  {
    id: 'trace',
    term: 'Trace',
    short: 'The record of one request on its way through all the services, made of spans.',
    definition:
      'The record of one request on its way through all the services that worked on it, as a tree of spans that share one trace ID.',
    lesson: 'distributed-tracing',
    aliases: ['traces', 'Distributed trace'],
  },
  {
    id: 'span',
    term: 'Span',
    short:
      'One timed step in a trace, such as a call or a query, with a start, an end and attributes.',
    definition:
      'One timed step in a trace, such as an incoming request, an outgoing call or a query. It has a name, a start, an end, attributes, and the ID of the span that caused it.',
    lesson: 'distributed-tracing',
    aliases: ['spans'],
  },
  {
    id: 'span-link',
    term: 'Span link',
    short: 'A reference from one span to another that is related, but is not its parent.',
    definition:
      'A reference from one span to another that is related without being its parent. It suits a batch job that handles messages from many different requests.',
    lesson: 'distributed-tracing',
    aliases: ['span links'],
  },
  {
    id: 'trace-context',
    term: 'Trace context',
    short:
      'The trace ID and span ID that travel with a request, so that the next service joins the same trace.',
    definition:
      'The trace ID, the span ID and the flags that travel with a request or a message, so that the next service can join the same trace. The World Wide Web Consortium defines the HTTP headers.',
    lesson: 'distributed-tracing',
    aliases: ['context propagation'],
  },
  {
    id: 'w3c',
    term: 'W3C',
    expansion: 'World Wide Web Consortium',
    short: 'The body that publishes web standards, including Trace Context.',
    definition:
      'World Wide Web Consortium: the body that publishes web standards, such as HTML, WebAuthn and Trace Context.',
    lesson: 'distributed-tracing',
  },
  {
    id: 'baggage',
    term: 'Baggage',
    short: 'Named values that travel with a request to every later service.',
    definition:
      'Named values that travel with a request to every later service, next to the trace context. Every receiver can read them, so they must not hold secrets.',
    lesson: 'distributed-tracing',
  },
  {
    id: 'otlp',
    term: 'OTLP',
    expansion: 'OpenTelemetry Protocol',
    short: 'The protocol that OpenTelemetry uses to send traces, metrics and logs.',
    definition:
      'OpenTelemetry Protocol: the format and rules for sending traces, metrics and logs from a program to a collector or a storage system.',
    lesson: 'telemetry-pipelines',
  },
  {
    id: 'collector',
    term: 'OpenTelemetry Collector',
    short: 'A separate program that receives telemetry, changes it and sends it on.',
    definition:
      'A separate program that receives telemetry, processes it, for example by batching, removing fields or sampling, and sends it to one or more storage systems.',
    lesson: 'telemetry-pipelines',
  },
  {
    id: 'head-sampling',
    term: 'Head sampling',
    short: 'Deciding whether to keep a trace at its start, before anybody knows how it ends.',
    definition:
      'Deciding whether to keep a trace at its start. It is cheap and simple, and it cannot prefer failures, because nobody knows yet how the request will end.',
    lesson: 'telemetry-pipelines',
  },
  {
    id: 'tail-sampling',
    term: 'Tail sampling',
    short:
      'Deciding whether to keep a trace after it has finished, for example all the failed ones.',
    definition:
      'Deciding whether to keep a trace after its spans have arrived, so that failed and slow ones can be kept. It needs memory, and all spans of a trace must reach the same place.',
    lesson: 'telemetry-pipelines',
  },
  {
    id: 'burn-rate',
    term: 'Burn rate',
    short: 'How fast the error budget is used. At 1, it lasts exactly for the period of the SLO.',
    definition:
      'How fast the error budget is used, compared with a pace that would use it up exactly at the end of the period. At a burn rate of 10, a budget for 30 days is gone in 3.',
    lesson: 'actionable-alerting',
    aliases: ['burn rates'],
  },
  {
    id: 'alert-fatigue',
    term: 'Alert fatigue',
    short: 'People stop reacting to alerts, because most of them needed no action.',
    definition:
      'The state in which people stop reacting to alerts, because most of them needed no action. The real one is then missed.',
    lesson: 'actionable-alerting',
  },
  {
    id: 'symptom-alert',
    term: 'Symptom-based alert',
    short: 'An alert on what users notice, not on a possible reason for it.',
    definition:
      'An alert on what users notice, such as failed or slow requests, and not on a possible reason, such as a busy processor.',
    lesson: 'actionable-alerting',
    aliases: ['symptom-based alerts'],
  },
  {
    id: 'runbook',
    term: 'Runbook',
    short:
      'Short instructions for one alert: what it means, what to check first, how to stop the harm.',
    definition:
      'Short instructions for one alert or task: what it means, who is affected, what to check first, how to stop the harm, and whom to call.',
    lesson: 'actionable-alerting',
    aliases: ['runbooks'],
  },
  {
    id: 'triage',
    term: 'Triage',
    short: 'Deciding quickly how bad a problem is, and what has to happen first.',
    definition:
      'Deciding quickly how bad a problem is, whom it affects and what has to happen first. In an incident, stopping the harm comes before finding the cause.',
    lesson: 'production-debugging',
  },
  {
    id: 'bisection',
    term: 'Bisection',
    short: 'Finding a fault by halving the possible places with each check.',
    definition:
      'Finding a fault by halving the possible places with each check. Ten checks are enough for about 1,000 commits.',
    lesson: 'production-debugging',
    aliases: ['bisect'],
  },
  {
    id: 'mitigation',
    term: 'Mitigation',
    short: 'An action that stops the harm to users, before the cause is known or repaired.',
    definition:
      'An action that stops or lowers the harm to users, such as a rollback or a switched-off feature, before the cause is known or repaired.',
    lesson: 'production-debugging',
  },
  {
    id: 'odd',
    term: 'ODD',
    expansion: 'Observability-driven development',
    short: 'Deciding, before the code is written, how you will see in production that it works.',
    definition:
      'Observability-driven development: deciding before the code is written which question you will ask of production, and adding the telemetry that answers it in the same change.',
    lesson: 'observability-driven-development',
  },
  {
    id: 'postmortem',
    term: 'Postmortem',
    short: 'A written review of an incident: what happened, why, and what will change.',
    definition:
      'A written review of an incident: its effect, its timeline, the causes that contributed, and the actions that will make it less likely or less harmful. Also called a post-incident review.',
    lesson: 'incident-reviews',
    aliases: ['Post-incident review', 'postmortems'],
  },
  {
    id: 'blameless',
    term: 'Blameless review',
    short: 'A review that asks how the system allowed a mistake, not who made it.',
    definition:
      'A review that assumes that people acted sensibly with what they knew, and asks how the system allowed the mistake. It leads to better facts, because nobody has to hide any.',
    lesson: 'incident-reviews',
    aliases: ['blameless reviews'],
  },
  {
    id: 'contributing-cause',
    term: 'Contributing cause',
    short: 'One of several conditions that together made an incident possible.',
    definition:
      'One of several conditions that together made an incident possible or worse. Most incidents have more than one, so a search for “the” root cause stops too early.',
    lesson: 'incident-reviews',
    aliases: ['contributing causes'],
  },
];
