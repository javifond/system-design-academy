import { describe, expect, test } from 'vitest';
import { GLOSSARY } from '../../data/glossary';
import { buildTermIndex, findTerms } from '../../lib/acronyms';
import { DEFAULT_CONFIG, DOCUMENTED_DEFAULTS, PRESETS } from './model';
import { CONTROL_LABELS, COPY, PRESET_TEXT, STATE_NAMES } from './copy';

describe('circuit breaker copy', () => {
  test('uses only acronyms that have glossary entries', () => {
    const text = [
      ...Object.values(COPY),
      ...Object.values(PRESET_TEXT),
      ...Object.values(STATE_NAMES),
      ...Object.values(CONTROL_LABELS).flatMap((c) => [c.label, c.unit]),
    ].join('\n');
    const unknown = findTerms(text, buildTermIndex(GLOSSARY))
      .filter((hit) => !hit.entry)
      .map((hit) => hit.token);
    expect(unknown).toEqual([]);
  });

  test('says the widget’s numbers are illustrative and quotes the documented defaults', () => {
    expect(COPY.defaults).toMatch(/illustrative/);
    expect(COPY.defaults).toContain(
      `failureRateThreshold ${String(DOCUMENTED_DEFAULTS.failureRateThreshold)}%`,
    );
    expect(COPY.defaults).toContain(
      `slidingWindowSize ${String(DOCUMENTED_DEFAULTS.slidingWindowSize)} calls`,
    );
    expect(COPY.defaults).toContain(
      `minimumNumberOfCalls ${String(DOCUMENTED_DEFAULTS.minimumNumberOfCalls)}`,
    );
    expect(COPY.defaults).toContain('waitDurationInOpenState 60 s');
    expect(COPY.defaults).toContain(
      `permittedNumberOfCallsInHalfOpenState ${String(DOCUMENTED_DEFAULTS.permittedNumberOfCallsInHalfOpenState)}`,
    );
    expect(COPY.defaults).toContain(`${String(DEFAULT_CONFIG.slidingWindowSize)}-call window`);
  });

  test('says when open becomes half-open and that only failures are counted', () => {
    expect(COPY.assumption).toMatch(/only when a call arrives after the wait/);
    expect(COPY.assumption).toMatch(/slow calls/);
  });

  test('every preset has a description', () => {
    for (const preset of PRESETS) expect(PRESET_TEXT[preset.id]).toMatch(/\w/);
  });
});
