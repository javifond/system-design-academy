import type { GlossaryDraft } from './glossary';

/** Terms first taught in the performance and cloud FinOps course. */
export const GLOSSARY_PERFORMANCE_FINOPS: GlossaryDraft[] = [
  {
    id: 'finops',
    term: 'FinOps',
    short:
      'A way of working in which engineering, finance and business share responsibility for the value of cloud spending.',
    definition:
      'A way of working in which engineering, finance and business teams share responsibility for what technology costs and for the value that it returns. The word joins finance and DevOps. It is about decisions, and not only about spending less.',
    lesson: 'unit-economics',
  },
  {
    id: 'unit-cost',
    term: 'Unit cost',
    short:
      'Spending divided by something the business counts, such as a request, a customer or an order.',
    definition:
      'Spending divided by something that the business counts, such as a request, a customer or an order. It shows whether a bill grew because the business grew, or because each unit became dearer.',
    lesson: 'unit-economics',
    aliases: ['unit costs', 'unit economics'],
  },
  {
    id: 'marginal-cost',
    term: 'Marginal cost',
    short: 'What one more unit adds to the bill, as opposed to the average cost of all units.',
    definition:
      'What one more unit, such as one more customer, adds to the bill. It is lower than the average cost when part of the bill is fixed, and it decides whether growth pays.',
    lesson: 'unit-economics',
  },
  {
    id: 'amdahls-law',
    term: 'Amdahl’s law',
    short: 'Speeding up one part helps only as much as the share of the total that the part takes.',
    definition:
      'The limit on what improving one part can do for the whole: 1 ÷ ((1 − p) + p ÷ s), where p is the share of the total that the part takes and s is how many times faster it becomes. Even an infinitely fast part leaves the rest.',
    lesson: 'unit-economics',
    aliases: ['Amdahl’s Law'],
  },
  {
    id: 'roi',
    term: 'ROI',
    expansion: 'Return on investment',
    short: 'What a piece of work gives back compared with what it cost.',
    definition:
      'Return on investment: the gain from a piece of work compared with its cost. For a cost fix, that is the monthly saving against the hours of work and the risk.',
    lesson: 'unit-economics',
  },
  {
    id: 'flame-graph',
    term: 'Flame graph',
    short:
      'A picture of a profile: each box is a function, and its width is its share of the samples.',
    definition:
      'A picture of many stack samples from a profiler. Each box is a function, boxes sit on the function that called them, and the width of a box is its share of the samples. The order from left to right is not time.',
    lesson: 'application-profiling',
    aliases: ['flame graphs'],
  },
  {
    id: 'heap',
    term: 'Heap',
    short: 'The part of a process’s memory that holds objects created while it runs.',
    definition:
      'The part of a process’s memory that holds objects created while it runs. In languages with garbage collection, the runtime frees the ones that nothing can reach any more.',
    lesson: 'application-profiling',
    aliases: ['heap snapshot'],
  },
  {
    id: 'gc',
    term: 'GC',
    expansion: 'Garbage collection',
    short:
      'The runtime’s own work of finding objects that nothing uses any more and freeing their memory.',
    definition:
      'Garbage collection: the work a runtime does to find objects that nothing can reach any more, and to free their memory. Part of it can pause the program, and it costs more processor time the less spare memory there is.',
    lesson: 'application-profiling',
    aliases: ['garbage collection', 'garbage collector'],
  },
  {
    id: 'memory-leak',
    term: 'Memory leak',
    short:
      'Memory that the program no longer needs but still holds, so that use grows until something fails.',
    definition:
      'Memory that a program no longer needs but still holds. With a garbage collector the cause is a reference that somebody forgot, such as an entry in a cache without a limit.',
    lesson: 'application-profiling',
    aliases: ['memory leaks'],
  },
  {
    id: 'event-loop',
    term: 'Event loop',
    short: 'The single thread that takes turns running all callbacks in a Node.js process.',
    definition:
      'The loop, on one thread, that runs all JavaScript callbacks in a Node.js process one after another. A callback that computes for 200 ms makes every other request in that process wait for 200 ms.',
    lesson: 'application-profiling',
  },
  {
    id: 'io-bound',
    term: 'I/O-bound',
    short:
      'Work whose speed is set by waiting for a disk, a network or another service, not by the processor.',
    definition:
      'Work that spends most of its time waiting for a disk, a network or another service. A faster processor does not help it; fewer or parallel calls do. The opposite is CPU-bound work.',
    lesson: 'application-profiling',
    aliases: ['CPU-bound'],
  },
  {
    id: 'iops',
    term: 'IOPS',
    expansion: 'Input/output operations per second',
    short:
      'How many reads and writes a disk can do in a second; cloud disks are sold with a limit on it.',
    definition:
      'Input/output operations per second: how many separate reads and writes a disk performs. Cloud disks have a limit, and some are priced by it.',
    lesson: 'database-cost',
  },
  {
    id: 'egress',
    term: 'Egress',
    short: 'Data that leaves a network, which cloud providers usually charge for by the gigabyte.',
    definition:
      'Data that leaves a network. Cloud providers usually charge by the gigabyte for data that leaves to the internet or to another region, and some also charge between zones, while data coming in from the internet is usually free.',
    lesson: 'network-and-egress',
  },
  {
    id: 'nat',
    term: 'NAT',
    expansion: 'Network address translation',
    short: 'Lets machines without a public address reach the internet through one that has it.',
    definition:
      'Network address translation: a gateway rewrites addresses, so that machines with only private addresses can open connections to the internet. In a cloud it is often a managed service, priced by the hour and by each gigabyte that passes.',
    lesson: 'network-and-egress',
    aliases: ['NAT gateway'],
  },
  {
    id: 'vpc',
    term: 'VPC',
    expansion: 'Virtual private cloud',
    short: 'Your own isolated network inside a cloud provider.',
    definition:
      'Virtual private cloud: an isolated network of your own inside a cloud provider, with its own address ranges, subnets and routes.',
    lesson: 'network-and-egress',
  },
  {
    id: 'vpc-endpoint',
    term: 'VPC endpoint',
    short:
      'A private route from your cloud network to a provider’s service, without the internet or a NAT gateway.',
    definition:
      'A private route from your cloud network to a service of the provider, such as object storage, that needs no internet address and no NAT gateway. On Amazon, gateway endpoints are free, and interface endpoints are priced by the hour and the gigabyte.',
    lesson: 'network-and-egress',
    aliases: ['gateway endpoint', 'VPC endpoints'],
  },
  {
    id: 'ec2',
    term: 'EC2',
    expansion: 'Amazon Elastic Compute Cloud',
    short: 'Amazon’s service that rents virtual machines, called instances.',
    definition:
      'Amazon Elastic Compute Cloud: the service that rents virtual machines, called instances, by the second or by commitment.',
    lesson: 'compute-and-autoscaling',
  },
  {
    id: 'hpa',
    term: 'HPA',
    expansion: 'Horizontal Pod Autoscaler',
    short: 'The part of Kubernetes that changes how many copies of a workload run, from a metric.',
    definition:
      'Horizontal Pod Autoscaler: the part of Kubernetes that changes the number of copies of a workload so that a metric stays near a target.',
    lesson: 'compute-and-autoscaling',
  },
  {
    id: 'vpa',
    term: 'VPA',
    expansion: 'Vertical Pod Autoscaler',
    short:
      'A Kubernetes add-on that recommends or sets how much processor and memory each copy asks for.',
    definition:
      'Vertical Pod Autoscaler: a Kubernetes add-on that watches what containers really use, and recommends or sets how much processor and memory they ask for.',
    lesson: 'compute-and-autoscaling',
  },
  {
    id: 'keda',
    term: 'KEDA',
    expansion: 'Kubernetes Event-driven Autoscaling',
    short:
      'A Kubernetes add-on that scales workloads from outside events, such as the length of a queue.',
    definition:
      'Kubernetes Event-driven Autoscaling: an add-on that feeds outside signals, such as the length of a queue or a schedule, to the autoscaler of Kubernetes, and can scale a workload to zero.',
    lesson: 'compute-and-autoscaling',
  },
  {
    id: 'resource-request',
    term: 'Resource request',
    short:
      'The processor and memory that Kubernetes reserves for a container, whether it uses them or not.',
    definition:
      'The amount of processor and memory that Kubernetes reserves on a node for a container. The scheduler counts requests and not use, so a request that is too large pays for empty machines.',
    lesson: 'compute-and-autoscaling',
    aliases: ['resource requests'],
  },
  {
    id: 'right-sizing',
    term: 'Right-sizing',
    short: 'Matching the size of a machine or container to what it really uses, with a margin.',
    definition:
      'Matching the size of a machine, a container or a database to what it really uses at its peak, with a margin for growth and failure.',
    lesson: 'compute-and-autoscaling',
  },
  {
    id: 'on-demand',
    term: 'On-demand price',
    short: 'The list price of cloud capacity used without any promise, paid by the second or hour.',
    definition:
      'The list price of cloud capacity that you use without any promise, and can stop at any time. Discounts are measured against it.',
    lesson: 'compute-and-autoscaling',
    aliases: ['On-Demand'],
  },
  {
    id: 'spot',
    term: 'Spot Instance',
    short: 'Spare cloud capacity at a discount, which the provider can take back at short notice.',
    definition:
      'Spare cloud capacity sold at a discount, on the condition that the provider can take it back at short notice: two minutes on Amazon. It fits work that can stop and start again.',
    lesson: 'compute-and-autoscaling',
    aliases: ['Spot Instances', 'Spot'],
  },
  {
    id: 'commitment-discount',
    term: 'Commitment discount',
    short:
      'A lower price in return for a promise to spend or use a certain amount for one or three years.',
    definition:
      'A lower price in return for a promise to spend or use a certain amount, usually for one or three years. Amazon’s forms are Savings Plans and Reserved Instances. What you promised and do not use is lost.',
    lesson: 'compute-and-autoscaling',
    aliases: ['Savings Plan', 'Savings Plans', 'Reserved Instances'],
  },
  {
    id: 'storage-class',
    term: 'Storage class',
    short:
      'A price list for stored objects: cheaper to keep usually means dearer to read or to move.',
    definition:
      'One of several price lists for objects in the same store. The classes that are cheaper to keep charge more for reading, and often have a minimum time and a minimum size.',
    lesson: 'storage-and-retention',
    aliases: ['storage classes'],
  },
  {
    id: 'lifecycle-rule',
    term: 'Lifecycle rule',
    short: 'A rule that moves or deletes stored objects by itself after a certain age.',
    definition:
      'A rule on an object store that moves objects to another storage class, or deletes them, after a certain age. Each move can cost a request, so small objects may cost more to move than they save.',
    lesson: 'storage-and-retention',
    aliases: ['lifecycle rules'],
  },
  {
    id: 'ebs',
    term: 'EBS',
    expansion: 'Amazon Elastic Block Store',
    short:
      'Amazon’s network disks for virtual machines, paid for as long as they exist, used or not.',
    definition:
      'Amazon Elastic Block Store: disks that attach to virtual machines over the network. For most types you pay for the size that you created, not for what you filled, and also when no machine is attached.',
    lesson: 'storage-and-retention',
  },
  {
    id: 'ttft',
    term: 'TTFT',
    expansion: 'Time to first token',
    short: 'How long a user waits before a model’s answer begins to appear.',
    definition:
      'Time to first token: the time from sending a request to a model until the first piece of the answer arrives. It includes waiting in a queue and reading the prompt.',
    lesson: 'ai-and-gpu-cost',
    aliases: ['time to first token'],
  },
  {
    id: 'quantisation',
    term: 'Quantisation',
    short:
      'Storing a model’s numbers with fewer bits, so that it needs less memory and often runs faster.',
    definition:
      'Storing the numbers of a model with fewer bits, for example 8 or 4 instead of 16. The model needs less memory and often answers faster, with a loss of quality that has to be measured on your own task.',
    lesson: 'ai-and-gpu-cost',
    aliases: ['quantization', 'quantised'],
  },
  {
    id: 'continuous-batching',
    term: 'Continuous batching',
    short:
      'A model server adds and removes requests at every step, so that short answers do not wait for long ones.',
    definition:
      'A way for a model server to process many requests together: after each generated token, finished requests leave and waiting ones join. The GPU stays busy, and short answers do not wait for long ones.',
    lesson: 'ai-and-gpu-cost',
  },
  {
    id: 'batch-inference',
    term: 'Batch inference',
    short: 'Sending many model requests that can wait, in return for a lower price.',
    definition:
      'Sending many requests to a model as one job that may take hours, usually at a lower price than an immediate answer.',
    lesson: 'ai-and-gpu-cost',
  },
  {
    id: 'model-routing',
    term: 'Model routing',
    short: 'Sending each request to the cheapest model that is good enough for it.',
    definition:
      'Sending each request to the cheapest model that is good enough for it, and passing the hard ones on to a stronger model. It saves money only if the check that decides is cheap and usually right.',
    lesson: 'ai-and-gpu-cost',
  },
  {
    id: 'cost-allocation-tag',
    term: 'Cost allocation tag',
    short: 'A label on a cloud resource that appears on the bill, such as its team or service.',
    definition:
      'A label on a cloud resource, such as its team, service or environment, that the provider also puts on the bill, so that each line has an owner. On Amazon it must be switched on for billing, and as a rule it does not reach back in time.',
    lesson: 'finops-governance',
    aliases: ['cost allocation tags'],
  },
  {
    id: 'showback',
    term: 'Showback',
    short: 'Showing each team what it spends, without moving any budget.',
    definition:
      'Showing each team what it spends, without moving money between budgets. Chargeback goes one step further.',
    lesson: 'finops-governance',
  },
  {
    id: 'chargeback',
    term: 'Chargeback',
    short: 'Charging each team’s own budget for what it spends in the cloud.',
    definition:
      'Charging the budget of each team for what it spends in the cloud, in the company’s accounts. It needs numbers that the teams accept, or the arguments cost more than the waste.',
    lesson: 'finops-governance',
  },
  {
    id: 'cost-anomaly',
    term: 'Cost anomaly',
    short: 'Spending that is far from what is normal for that day and that service.',
    definition:
      'Spending that is far from what is normal for that day and that service. Finding one compares today with the past, while a budget compares spending with a plan.',
    lesson: 'finops-governance',
    aliases: ['cost anomalies', 'anomaly detection'],
  },
  {
    id: 'cost-avoidance',
    term: 'Cost avoidance',
    short: 'Spending that would have come and did not, which no bill will ever show.',
    definition:
      'Spending that would have come and did not, for example because a costly change was stopped in review. It is real, but unlike a saving it never appears as a lower bill, so it is reported separately.',
    lesson: 'finops-governance',
  },
  {
    id: 'focus',
    term: 'FOCUS',
    expansion: 'FinOps Open Cost and Usage Specification',
    short:
      'An open format for billing data, so that bills of different suppliers can be read together.',
    definition:
      'FinOps Open Cost and Usage Specification: an open format for cost and usage data, with the same column names for every supplier, so that bills of different clouds and services can be read together.',
    lesson: 'finops-governance',
  },
];
