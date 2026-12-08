// Visible text for the availability calculator, kept out of the view so a test can check acronyms.

export const PRESETS: readonly number[] = [99, 99.5, 99.9, 99.95, 99.99, 99.999];

export interface ExampleStage {
  name: string;
  availability: number;
  replicas: number;
}

/** Illustrative figures, not any provider's commitment. */
export const EXAMPLE_PATH: readonly ExampleStage[] = [
  { name: 'Load balancer', availability: 99.99, replicas: 1 },
  { name: 'App server', availability: 99.9, replicas: 1 },
  { name: 'Database', availability: 99.95, replicas: 1 },
  { name: 'Payment provider', availability: 99.9, replicas: 1 },
];

export const COPY = {
  downtimeTitle: 'Nines to downtime',
  downtimeIntro: 'Pick or type an availability to see how much downtime it allows.',
  pathTitle: 'A request path',
  pathIntro:
    'Each stage must work for the request to succeed, so stages multiply. Replicas inside a stage fail only if all of them fail at once.',
  assumption:
    'The arithmetic assumes failures are independent. Replicas that share a zone, a deploy or a configuration tend to fail together, so real results are worse.',
} as const;
