import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { DOCUMENTED_DEFAULTS, simulate } from '../widgets/circuit-breaker/model';
import { COPY as QUEUE_COPY } from '../widgets/queue-backlog/copy';
import availabilityCards from './flashcards/topics/availability-patterns';
import queueCards from './flashcards/topics/event-driven-queues';
import resiliencyCards from './flashcards/topics/resiliency-circuit-breakers';
import { GLOSSARY } from './glossary';
import { LLD_EXERCISES } from './lld-exercises';
import { MOCKS_WEEK_6 } from './mocks-week-6';
import l21Quiz from '../../archive/lessons-26/quizzes/availability-patterns';
import l26Quiz from '../../archive/lessons-26/quizzes/case-studies';
import l24Quiz from '../../archive/lessons-26/quizzes/event-driven-queues';
import l22Quiz from '../../archive/lessons-26/quizzes/resiliency-circuit-breakers';
import l19Quiz from '../../archive/lessons-26/quizzes/scaling-load-balancers';

// Findings from the wave-2 review (Weeks 5 and 6): each pins a fact a lesson once taught wrongly.

const lesson = (file: string): string =>
  readFileSync(new URL(`../../archive/lessons-26/lessons/${file}`, import.meta.url), 'utf8');

const L19 = lesson('19-scaling-load-balancers.mdx');
const L20 = lesson('20-caching-strategies-eviction.mdx');
const L21 = lesson('21-availability-patterns.mdx');
const L22 = lesson('22-resiliency-circuit-breakers.mdx');
const L23 = lesson('23-monolith-vs-microservices.mdx');
const L24 = lesson('24-event-driven-queues.mdx');
const L25 = lesson('25-structural-design-patterns.mdx');
const L26 = lesson('26-case-studies.mdx');

const card = (list: { id: string; back: string }[], id: string): string =>
  list.find((c) => c.id === id)?.back ?? '';
const rubric = (items: { id: string; criterion: string }[], id: string): string =>
  items.find((item) => item.id === id)?.criterion ?? '';
const correct = (options: { correct: boolean; text: string; why: string }[]): string => {
  const option = options.find((o) => o.correct);
  return `${option?.text ?? ''} ${option?.why ?? ''}`;
};
/** The paragraph (text between blank lines) that contains `marker`. */
const paragraph = (text: string, marker: string): string => {
  const at = text.indexOf(marker);
  if (at < 0) return '';
  const start = text.lastIndexOf('\n\n', at);
  const end = text.indexOf('\n\n', at);
  return text.slice(start < 0 ? 0 : start, end < 0 ? undefined : end);
};

describe('wave-2 review fixes', () => {
  test('1. L22: the breaker minimum only delays the first judgement; with a full window the defaults open after 50 failures', () => {
    // At 30 calls a minute, after 100 healthy calls have filled the window, the 50th failure opens it.
    const outageFromMs = 200_000;
    const result = simulate(DOCUMENTED_DEFAULTS, {
      callIntervalMs: 2_000,
      durationMs: 400_000,
      outages: [{ fromMs: outageFromMs, toMs: 400_000, failureRate: 1 }],
    });
    expect(result.transitions[0]).toEqual({
      atMs: outageFromMs + 98_000,
      from: 'closed',
      to: 'open',
    });

    expect(L22).not.toMatch(/may never open at all/);
    expect(L22).not.toMatch(/minimum number of calls is higher than the dependency’s traffic/);
    expect(L22).toMatch(/only delays the first judgement/);
    expect(L22).toMatch(/98 seconds/);
    expect(L22).toMatch(/time-based window/);

    const answer = l22Quiz.q2.modelAnswer;
    expect(answer).not.toMatch(/over three minutes of failures/);
    expect(answer).not.toMatch(/Size the breaker for the traffic/);
    expect(answer).toMatch(/50 failures/);
    expect(answer).toMatch(/never recorded|not recorded/);
    expect(rubric(l22Quiz.q2.rubric, 'minimum')).not.toMatch(/delays any decision by minutes/);
    expect(rubric(l22Quiz.q2.rubric, 'minimum')).toMatch(/first judgement/);
  });

  test('2. L21: shuffle sharding spares customers on other shards, not every other customer', () => {
    const texts = [
      paragraph(L21, '**Shuffle sharding**'),
      card(availabilityCards, 'l21-shuffle'),
      l21Quiz.q3.modelAnswer,
    ];
    for (const text of texts) {
      expect(text).not.toMatch(/any other customer shares at most one/);
      expect(text).not.toMatch(/shares at most one with any other customer/);
      expect(text).toMatch(/same (shuffle )?(shard|pair)/);
      expect(text).toMatch(/different (shuffle )?(shard|pair)/);
    }
    expect(texts[0]).toMatch(/1\/28/);
    expect(texts[1]).toMatch(/1\/28/);
  });

  test('3. exactly once for an email or webhook needs the receiver to de-duplicate; the send–record window is named', () => {
    const window = /window between send(ing)? and record(ing)?|between sending [^.]* and recording/;

    const consumers = paragraph(L24, 'All three work because');
    expect(consumers).toMatch(/SMS/);
    expect(consumers).toMatch(/at most once/);
    expect(consumers).toMatch(/at least once/);
    expect(consumers).toMatch(/idempotency key derived from the message ID/);

    const q2 = l24Quiz.q2.modelAnswer;
    expect(q2).not.toMatch(/only idempotency removes them/);
    expect(q2).toMatch(window);
    expect(q2).toMatch(/at most once/);
    expect(q2).toMatch(/at least once/);
    expect(rubric(l24Quiz.q2.rubric, 'idempotent')).toMatch(window);

    const q3 = l24Quiz.q3.modelAnswer;
    expect(q3).not.toMatch(/de-duplicates by event ID before sending/);
    expect(q3).toMatch(window);
    expect(rubric(l24Quiz.q3.rubric, 'idempotency')).toMatch(/provider/);

    const mock = MOCKS_WEEK_6.find((m) => m.id === 'notification-service');
    const dedupe = rubric(mock?.rubric ?? [], 'dedupe');
    expect(dedupe).not.toMatch(/does not notify a user twice/);
    expect(dedupe).toMatch(/minimises duplicates/);
    expect(dedupe).toMatch(/window between send and record/);
    expect(mock?.phases.map((p) => p.guidance).join('\n')).not.toMatch(/never notifying twice/);

    const promises = paragraph(L26, '**What the providers promise, and its limits.**');
    expect(promises).not.toMatch(/\(the order, the ledger, the receipt email\)/);
    expect(promises).toMatch(window);

    const d = l26Quiz.q1.options.find((o) => o.id === 'D')?.why ?? '';
    expect(d).not.toMatch(
      /the receipt email, still happen twice unless you de-duplicate them yourself/,
    );
    expect(d).toMatch(window);
  });

  test('4. L24: the idempotent producer covers its own retries in one session, not repeats or restarts', () => {
    expect(L24).not.toMatch(/so a retried send does not write a duplicate into the log\./);
    expect(L24).toMatch(/within one producer session/);
    expect(L24).toMatch(/new producer ID/);
  });

  test('5. L24 teaches sagas and compensations from Azure’s pattern pages, as Lesson 23 promises', () => {
    expect(L24).toMatch(/^### Sagas/m);
    for (const id of ['azure-saga', 'azure-compensating']) {
      expect(L24).toMatch(new RegExp(`- id: ${id}\\n`));
      expect(L24).toMatch(new RegExp(`<Cite id="${id}" />`));
    }
    const sagas = L24.slice(L24.indexOf('### Sagas'), L24.indexOf('### Lag, back-pressure'));
    for (const idea of [/compensat/, /idempotent/, /choreography/, /orchestrat/, /outbox/, /pivot/])
      expect(sagas).toMatch(idea);
    expect(sagas).toMatch(/cannot be undone/);
    expect(queueCards.find((c) => c.id === 'l24-saga')?.back).toMatch(/compensat/);
    expect(L23).toMatch(/Lesson 24 covers the outbox and sagas/);
  });

  test('8. L22: retry a 503 after a short Retry-After; do not retry an explicit “don’t retry” signal', () => {
    const retryCard = card(resiliencyCards, 'l22-retry-what');
    expect(L22).not.toMatch(/a dependency that has told you it is overloaded/);
    expect(retryCard).not.toMatch(/a dependency that says it is overloaded/);
    expect(L22).toMatch(/"overloaded; don't retry"/);
    for (const text of [L22, retryCard]) {
      expect(text).toMatch(/Retry-After/);
      expect(text).toMatch(/deadline/);
    }
  });

  test('9. the retry exercise retries 408 as Lesson 6 says', () => {
    const exercise = LLD_EXERCISES.find((e) => e.id === 'timeout-retry-decorator');
    expect(exercise?.prompt).toMatch(/408, 429, 502, 503 and 504/);
  });

  test('7. the adapter exercise gives refunds an idempotency key, and the rubric checks it', () => {
    const exercise = LLD_EXERCISES.find((e) => e.id === 'payment-adapter');
    expect(exercise?.prompt).toMatch(/refund/i);
    expect(exercise?.rubric.some((r) => /refund/i.test(r.criterion))).toBe(true);
  });

  test('10. L22 quiz: bulkheads cap calls in flight, so the 2,000 a second limit needs rate × latency or a rate limiter', () => {
    const answer = l22Quiz.q3.modelAnswer;
    expect(answer).not.toMatch(/limits together stay under 2,000 requests a second/);
    expect(answer).toMatch(/rate × latency/);
    expect(answer).toMatch(/rate limiter/);
  });

  test('11. lag ÷ consumption rate is drain arithmetic; Little’s law uses the arrival rate in a steady state', () => {
    const lag = L24.slice(L24.indexOf('How long does a new message wait?'), L24.indexOf('Try it.'));
    const little = queueCards.find((c) => c.id === 'l24-littles-law');
    const littleCard = `${little?.front ?? ''}\n${little?.back ?? ''}`;
    const glossary = GLOSSARY.find((entry) => entry.id === 'littles-law')?.definition ?? '';
    for (const text of [lag, littleCard, glossary, QUEUE_COPY.waitNote]) {
      expect(text).not.toMatch(/Little’s law[^.]*rearranged/);
      expect(text).not.toMatch(/W = L ÷ λ/);
      expect(text).toMatch(/arrival rate/);
      expect(text).toMatch(/steady state/);
    }
    for (const text of [lag, littleCard, glossary]) expect(text).toMatch(/20,000/);
  });

  test('13. L20: the write-behind column is marked unverified, like its prose', () => {
    expect(L20).toMatch(/\| Write-behind <Verify note="[^"]+" \/>/);
  });

  test('14. L26: fence the failed region without its cooperation; the incident fix does not count on scaling', () => {
    const fence = paragraph(L26, '**Fence, then promote.**');
    expect(fence).not.toMatch(/Stop writes in the failed region/);
    expect(fence).toMatch(/cooperation/);
    expect(fence).toMatch(/credentials/);
    expect(fence).toMatch(/leadership term/);
    expect(l26Quiz.q2.modelAnswer).not.toMatch(/scale B up/);
    expect(l26Quiz.q2.modelAnswer).toMatch(/do not count on it/);
  });

  test('15. L21: pilot light and warm standby lean on the control plane the data-plane rule warns about', () => {
    const rule = paragraph(L21, 'pull against each other');
    expect(rule).toMatch(/pilot light/i);
    expect(rule).toMatch(/warm standby/i);
    expect(rule).toMatch(/control plane/);
    expect(rule).toMatch(/our inference/);
    expect(correct(l21Quiz.q1.options)).toMatch(/control plane/);
  });

  test('16. L25: the lazy proxy forgets a failed import, so the next query tries again', () => {
    const start = L25.indexOf('class LazySearch');
    const block = L25.slice(start, L25.indexOf('```', start));
    expect(block).toMatch(/this\.#real = undefined/);
  });

  test('17. glossary: H3’s reason is attributed as L26 does, and SMS links to a lesson that mentions it', () => {
    const h3 = GLOSSARY.find((entry) => entry.id === 'h3')?.definition ?? '';
    expect(h3).not.toMatch(/Uber chose hexagons partly because/);
    expect(h3).toMatch(/Lesson 9/); // the condensed lesson that replaces L26
    const sms = GLOSSARY.find((entry) => entry.id === 'sms');
    const lessons: Record<string, string> = {
      'services-and-events': L24,
      'lld-and-case-studies': L26,
    };
    expect(lessons[sms?.lesson ?? '']).toMatch(/\bSMS\b/);
  });

  test('18. wording: examples are examples, and “can” where a failure is possible, not certain', () => {
    expect(L19).not.toMatch(/when a server is added, the router moves a third of the connections/);
    expect(L19).toMatch(/third server to two/);
    expect(L24).not.toMatch(/is processed twice/);
    expect(L26).not.toMatch(/is a double charge/);
    expect(L26).toMatch(/can be a double charge/);
    const q2 = l19Quiz.q2.modelAnswer;
    expect(q2).not.toMatch(/Fourteen servers averaging around 50%/);
    expect(q2).toMatch(/twelve/);
    expect(q2).toMatch(/42%/);
  });
});
