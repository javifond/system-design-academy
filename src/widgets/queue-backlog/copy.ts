// Visible text for the queue backlog widget, kept out of the view so a test can check acronyms.

export const COPY = {
  title: 'One topic, one consumer group',
  intro:
    'Producers write to a topic split into partitions, and one consumer group reads it. Set the rates, the partitions and the consumers, add a burst, and watch the lag: messages written but not yet read.',
  assumption:
    'A simplified model. Within a consumer group each partition is read by exactly one consumer (Kafka’s documentation), so consumers beyond the partition count sit idle. That follows from the rule and holds for consumer groups only: Kafka 4.2’s share groups let more consumers than partitions share a topic. Keys are spread evenly across partitions, partitions are shared out as evenly as the counts allow, and lag changes each second by what was produced minus what was consumed.',
  waitNote:
    'Wait at the peak is lag ÷ the rate it is being consumed: a message arriving then waits behind everything ahead of it. That is drain arithmetic, exact while the rate holds. It is not Little’s law (L = λW), which uses the arrival rate and holds on average, in a steady state.',
  producerLabel: 'Producers send',
  perConsumerLabel: 'Each consumer reads',
  partitionsLabel: 'Partitions',
  consumersLabel: 'Consumers in the group',
  burstToggle: 'A burst from 10 s to 30 s',
  burstLabel: 'Burst rate',
  graphLabel: 'Lag in messages, over 3 minutes',
  consumersHeading: 'Who reads what',
} as const;
