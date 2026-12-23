import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { COPY as QUEUE_COPY } from '../widgets/queue-backlog/copy';
import { GLOSSARY } from './glossary';
import caseCards from './flashcards/topics/case-studies';
import queueCards from './flashcards/topics/event-driven-queues';
import monolithCards from './flashcards/topics/monolith-vs-microservices';
import patternCards from './flashcards/topics/structural-design-patterns';

const lesson = (file: string): string =>
  readFileSync(new URL(`../../archive/lessons-26/lessons/${file}`, import.meta.url), 'utf8');

const L23 = lesson('23-monolith-vs-microservices.mdx');
const L24 = lesson('24-event-driven-queues.mdx');
const L25 = lesson('25-structural-design-patterns.mdx');
const L26 = lesson('26-case-studies.mdx');
const WEEK_6 = [L23, L24, L25, L26];
const cards = (list: { front: string; back: string }[]): string =>
  list.map((c) => `${c.front}\n${c.back}`).join('\n');

/**
 * Every company or product figure a Week 6 lesson prints, next to the sentence it comes from and
 * that sentence's source.
 *
 * Each quote was copied from its source when the lesson was researched. The research notes are not
 * in this repository, so a quote here is a literal: these tests catch a lesson that drifts from its
 * quote, or a quote whose source the lesson no longer cites, but not a quote copied wrongly in the
 * first place. To recheck a figure, open its source URL and compare the sentence.
 */
const FIGURES: { text: string; printed: string; source: string; figure: string; quote: string }[] =
  [
    {
      text: L23,
      printed: 'About 2,200, grouped into 70 domains',
      source: 'https://www.uber.com/blog/microservice-architecture/',
      figure: '2,200',
      quote:
        'As Uber has grown to around 2,200 critical microservices, we experienced these tradeoffs first hand.',
    },
    {
      text: L23,
      printed: '70 domains',
      source: 'https://www.uber.com/blog/microservice-architecture/',
      figure: '70 domains',
      quote:
        'we were able to classify 2200 microservices into 70 domains. Roughly 50% of which have been implemented',
    },
    {
      text: L23,
      printed: 'consolidate the now over 140 services into a single service',
      source: 'https://www.twilio.com/en-us/blog/developers/best-practices/goodbye-microservices',
      figure: 'over 140 services',
      quote:
        'The first item on the list was to consolidate the now over 140 services into a single service.',
    },
    {
      text: L23,
      printed: '3 full-time engineers',
      source: 'https://www.twilio.com/en-us/blog/developers/best-practices/goodbye-microservices',
      figure: '3 full-time engineers',
      quote:
        'with 3 full-time engineers spending most of their time just keeping the system alive.',
    },
    {
      text: L23,
      printed: '32 improvements to its shared libraries; in the year after, 46',
      source: 'https://www.twilio.com/en-us/blog/developers/best-practices/goodbye-microservices',
      figure: '46 improvements',
      quote:
        'we made 32 improvements to our shared libraries. One year later, we’ve made 46 improvements.',
    },
    {
      text: L23,
      printed: 'reduced our infrastructure cost by over 90%',
      source:
        'https://web.archive.org/web/2023/https://www.primevideotech.com/video-streaming/scaling-up-the-prime-video-audio-video-monitoring-service-and-reducing-costs-by-90',
      figure: 'over 90%',
      quote: 'Moving our service to a monolith reduced our infrastructure cost by over 90%.',
    },
    {
      text: L23,
      printed: 'around 5% of the expected load',
      source:
        'https://web.archive.org/web/2023/https://www.primevideotech.com/video-streaming/scaling-up-the-prime-video-audio-video-monitoring-service-and-reducing-costs-by-90',
      figure: '5% of the expected load',
      quote: 'caused us to hit a hard scaling limit at around 5% of the expected load.',
    },
    {
      text: L23,
      printed: 'over 2.8 million lines of Ruby code and 500,000 commits',
      source: 'https://shopify.engineering/shopify-monolith',
      figure: '2.8 million lines',
      quote: 'Shopify’s core monolith has over 2.8 million lines of Ruby code and 500,000 commits.',
    },
    {
      text: L23,
      printed: '37 components',
      source: 'https://shopify.engineering/shopify-monolith',
      figure: '37 components',
      quote: 'We currently have 37 components in our main monolith',
    },
    {
      text: L24,
      printed: 'nearly 4.2 million extra producers per hour',
      source:
        'https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/',
      figure: '4.2 million extra producers per hour',
      quote:
        'Kafka ended up tracking nearly 4.2 million extra producers per hour at peak. This is 84 times higher than our typical number of new producers.',
    },
    {
      text: L24,
      printed: '84 times its usual rate',
      source:
        'https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/',
      figure: '84 times',
      quote: 'This is 84 times higher than our typical number of new producers.',
    },
    {
      text: L24,
      printed: 'The default visibility timeout for a queue is 30 seconds',
      source:
        'https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html',
      figure: '30 seconds',
      quote: 'The default visibility timeout for a queue is 30 seconds, but you can adjust this',
    },
    {
      text: L24,
      printed: 'enforce a default `delivery-limit` of 20',
      source: 'https://www.rabbitmq.com/docs/quorum-queues',
      figure: '`delivery-limit` of 20',
      quote:
        'Starting with RabbitMQ 4.0, quorum queues enforce a default `delivery-limit` of 20 based on `delivery-count`.',
    },
    {
      text: L25,
      printed: '20+ locally relevant payment methods worldwide in just 14 months',
      source: 'https://airbnb.tech/payments/pay-as-a-local/',
      figure: '20+ locally relevant payment methods worldwide in just 14 months',
      quote:
        'How Airbnb rolled out 20+ locally relevant payment methods worldwide in just 14 months',
    },
    {
      text: L26,
      printed: 'up to 255 characters',
      source: 'https://docs.stripe.com/api/idempotent_requests',
      figure: '255 characters',
      quote: 'Idempotency keys are up to 255 characters long.',
    },
    {
      text: L26,
      printed: 'at least 24 hours',
      source: 'https://docs.stripe.com/api/idempotent_requests',
      figure: 'at least 24 hours',
      quote:
        'For API v1, you can remove keys from the system automatically after they’re at least 24 hours old.',
    },
    {
      text: L26,
      printed: 'Up to 64 characters',
      source: 'https://docs.adyen.com/development-resources/api-idempotency/',
      figure: '64 characters',
      quote: 'The <key> is a unique identifier for the message with a maximum of 64 characters.',
    },
    {
      text: L26,
      printed: '7 to 14 days',
      source: 'https://docs.adyen.com/development-resources/api-idempotency/',
      figure: '7 to 14 days',
      quote: 'Idempotency keys are valid for a period of 7 to 14 days after first submission.',
    },
    {
      text: L26,
      printed: 'levels from 0 to 30 down to cells about 1 cm across',
      source: 'https://s2geometry.io/devguide/s2cell_hierarchy',
      figure: '1cm across',
      quote: 'each about 1cm across on the Earth’s surface.',
    },
  ];

describe('Week 6 printed figures match their first-party sources', () => {
  for (const { text, printed, source, figure, quote } of FIGURES) {
    test(`“${printed}”`, () => {
      expect(text).toContain(printed);
      expect(quote).toContain(figure);
      // The quote's source is one the lesson lists, so the figure is cited where it is printed.
      expect(text).toContain(`url: ${source}\n`);
    });
  }
});

describe('Week 6 dated facts carry their date', () => {
  test('company figures in the frontmatter numbers name a month and year', () => {
    for (const label of [
      'Uber critical microservices, July 2020',
      'Segment services merged back into one, July 2018',
      'Prime Video monitoring service moved into one process, March 2023',
      'Shopify core monolith, September 2020',
      'PagerDuty, August 2025, new Kafka producers per hour at peak',
      'Decorators proposal on the JavaScript committee’s list, December 2026',
      'Airbnb’s connector and plugin payments platform, per its February 2026 post',
    ])
      expect(WEEK_6.join('\n')).toContain(`label: ${label}`);
  });

  test('the decorators proposal is at Stage 2.7, never called stage 3, and TypeScript 5.0 is dated', () => {
    expect(L25).toMatch(/Stage 2\.7 as of December 2026/);
    expect(L25).toMatch(/TypeScript 5\.0 implemented the new decorators proposal in March 2023/);
    expect(cards(patternCards)).toMatch(/Stage 2\.7 on the TC39 list in December 2026/);
    for (const text of [L25, cards(patternCards)]) expect(text).not.toMatch(/stage 3/i);
    expect(GLOSSARY.find((entry) => entry.id === 'tc39')?.definition).toMatch(/December 2026/);
  });
});

describe('Week 6 says only what its sources say', () => {
  test('Prime Video’s move is one monitoring service, not the whole of Prime Video', () => {
    expect(L23).toMatch(/This is one monitoring service, not Prime Video’s architecture/);
    expect(cards(monolithCards)).toMatch(/Not Prime Video as a whole/);
    expect(L23).not.toMatch(/Prime Video (moved|went) (back )?to a monolith/i);
  });

  test('Conway is quoted in his 1968 wording, not the later paraphrase', () => {
    expect(L23).toMatch(
      /constrained to produce designs which are copies of the communication structures/,
    );
    expect(L23).not.toMatch(/Any organization that designs a system/);
  });

  test('one consumer per partition is scoped to consumer groups, with share groups as the exception', () => {
    expect(L24).toMatch(/It follows, though the documentation does not put it this way/);
    expect(L24).toMatch(/production-ready in 4\.2/);
    expect(QUEUE_COPY.assumption).toMatch(/Kafka 4\.2’s share groups/);
    expect(cards(queueCards)).toMatch(/Kafka 4\.2’s share groups are the exception/);
  });

  test('automatic offset commits lose records only when polling runs ahead of processing', () => {
    expect(L24).toMatch(
      /you must consume all data returned from each call to poll\(Duration\) before any subsequent calls/,
    );
    expect(cards(queueCards)).toMatch(/poll again before finishing the records from the last poll/);
    for (const text of [L24, cards(queueCards)])
      expect(text).not.toMatch(/possibly before your code finishes|can mark a message done before/);
  });

  test('the new rebalance protocol is described as opt-in for the Java consumer', () => {
    expect(L24).toMatch(/The group\.protocol configuration must be set to consumer to enable it/);
  });

  test('lag growth is stated as arithmetic, and PagerDuty as a broker failure, not consumer lag', () => {
    expect(L24).toMatch(/The arithmetic is simple, and it is ours rather than a quotation/);
    expect(L24).toMatch(/This is a broker failure, not consumer lag/);
  });

  test('Airbnb’s post is described in its own terms, and the adapter reading is marked as inference', () => {
    expect(L25).toMatch(/The post never uses the words adapter or facade/);
    expect(L25).toMatch(/is our inference from that description/);
  });

  test('Express middleware is only loosely a decorator, and the Liskov paraphrase is marked', () => {
    expect(L25).toMatch(/Calling middleware a decorator is only loosely right/);
    expect(L25).toMatch(/<Verify note="Our paraphrase of the subtype requirement/);
    expect(L25).not.toMatch(/SOLID/);
  });

  test('no Uber update frequency, and no case the research could not read', () => {
    expect(L26).toMatch(/Uber’s own posts do not give a driver update frequency/);
    for (const text of [L26, cards(caseCards)]) {
      expect(text).not.toMatch(/Uber[^.\n]*every \d+ seconds/);
      expect(text).not.toMatch(/Orpheus|Nimble|Lyft/);
    }
  });

  test('Uber claims fetched only through a summariser are marked unverified', () => {
    expect(L26.match(/<Verify note="[^"]*summarising fetch/g)).toHaveLength(2);
  });

  test('Stripe’s key pruning is “may”, not “always”, and Adyen’s keys are not checked across regions', () => {
    expect(L26).toMatch(/keys may be removed once at least 24 hours old/);
    expect(L26).not.toMatch(/keys (are|expire) (always )?(removed|deleted|expire) after 24 hours/i);
    expect(L26).toMatch(/idempotency keys will not be checked for duplication in other regions/);
  });
});
