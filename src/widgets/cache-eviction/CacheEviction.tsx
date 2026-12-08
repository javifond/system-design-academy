import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { COPY, POLICY_NAMES, PRESET_TEXT } from './copy';
import {
  LIMITS,
  POLICIES,
  PRESETS,
  simulate,
  type Policy,
  type Preset,
  type SimResult,
} from './model';

const DEFAULT_PRESET: Preset = PRESETS[0] ?? { id: 'scan', label: '', capacity: 4, trace: [] };

const percent = (rate: number): string => `${String(Math.round(rate * 100))}%`;

type Announce = 'summary' | 'step';

function stepText(results: Record<Policy, SimResult>, position: number): string {
  return POLICIES.map((policy) => {
    const step = results[policy].steps[position - 1];
    if (!step) return '';
    const outcome = step.hit ? 'hit' : 'miss';
    return `${POLICY_NAMES[policy]}: ${outcome}${step.evicted ? `, evicted ${step.evicted}` : ''}.`;
  }).join(' ');
}

/** Lesson 20 widget: LRU, LFU and FIFO on the same trace, with hit rates and a step-through. */
export default function CacheEviction() {
  const id = useId();
  const [preset, setPreset] = useState<Preset>(DEFAULT_PRESET);
  const [capacity, setCapacity] = useState(DEFAULT_PRESET.capacity);
  const [position, setPosition] = useState(0);
  const [announce, setAnnounce] = useState<Announce>('summary');

  const trace = preset.trace;
  const results = useMemo(
    () =>
      Object.fromEntries(
        POLICIES.map((policy) => [policy, simulate(policy, capacity, trace)]),
      ) as Record<Policy, SimResult>,
    [capacity, trace],
  );

  // Step disables itself at the end, Back and Reset at the start: move focus to a live button.
  const stepButton = useRef<HTMLButtonElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<'step' | 'back' | null>(null);
  useEffect(() => {
    const target = pendingFocus.current;
    pendingFocus.current = null;
    if (target === 'step') stepButton.current?.focus();
    if (target === 'back') backButton.current?.focus();
  }, [position]);

  const goTo = (next: number): void => {
    const clamped = Math.max(0, Math.min(trace.length, next));
    if (clamped === trace.length) pendingFocus.current = 'back';
    if (clamped === 0) pendingFocus.current = 'step';
    setPosition(clamped);
    setAnnounce(clamped === 0 ? 'summary' : 'step');
  };

  const rates = POLICIES.map(
    (policy) => `${POLICY_NAMES[policy]} ${percent(results[policy].hitRate)}`,
  ).join(', ');
  const current = trace[position - 1];
  const status =
    announce === 'step' && current !== undefined
      ? `Request ${String(position)} of ${String(trace.length)}, key ${current}. ${stepText(results, position)}`
      : `${preset.label}, cache size ${String(capacity)}. Hit rates over all ${String(trace.length)} requests: ${rates}.`;

  return (
    <figure className="lc ce not-prose" aria-labelledby={`${id}-title`}>
      <figcaption className="grid gap-1">
        <span className="lc-caption">
          <span id={`${id}-title`} className="font-semibold">
            {COPY.title}
          </span>
          <span className="illustrative-pill" title="Illustrative model, not measurements">
            illustrative
          </span>
        </span>
        <span className="text-muted text-sm">{COPY.intro}</span>
      </figcaption>

      <div className="lc-controls">
        <fieldset className="grid gap-1.5">
          <legend className="mb-1 text-sm font-medium">{COPY.presetLegend}</legend>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <label key={p.id} className="ce-choice">
                <input
                  type="radio"
                  name={`${id}-preset`}
                  value={p.id}
                  checked={p.id === preset.id}
                  onChange={() => {
                    setPreset(p);
                    setCapacity(p.capacity);
                    setPosition(0);
                    setAnnounce('summary');
                  }}
                  className="accent-[var(--accent)]"
                />
                {p.label}
              </label>
            ))}
          </div>
          <p className="text-muted text-xs">{PRESET_TEXT[preset.id]}</p>
        </fieldset>
        <div className="lc-slider">
          <label
            htmlFor={`${id}-capacity`}
            className="flex items-baseline justify-between gap-3 text-sm"
          >
            <span className="font-medium">{COPY.capacity}</span>
            <output htmlFor={`${id}-capacity`} className="text-muted tabular-nums">
              {capacity} keys
            </output>
          </label>
          <input
            id={`${id}-capacity`}
            type="range"
            min={LIMITS.capacity.min}
            max={LIMITS.capacity.max}
            step={1}
            value={capacity}
            onChange={(event) => {
              setCapacity(Number(event.target.value));
              setAnnounce('summary');
            }}
            className="w-full accent-[var(--accent)]"
          />
        </div>
      </div>

      <dl className="ce-rates">
        {POLICIES.map((policy) => {
          const result = results[policy];
          return (
            <div key={policy} className="ce-rate">
              <dt className="font-semibold">{POLICY_NAMES[policy]}</dt>
              <dd data-rate={policy} className="tabular-nums">
                {percent(result.hitRate)} hits ({result.hits} of {trace.length})
              </dd>
              <span className="ce-bar" aria-hidden="true">
                <span style={{ width: percent(result.hitRate) }} />
              </span>
            </div>
          );
        })}
      </dl>

      <div className="grid gap-2">
        <p className="text-sm" data-stat="position">
          {current === undefined
            ? `Before the first of ${String(trace.length)} requests.`
            : `Request ${String(position)} of ${String(trace.length)}: key ${current}`}
        </p>
        <ol className="ce-trace" aria-hidden="true">
          {trace.map((key, i) => (
            <li
              key={i}
              className="ce-req"
              data-state={i < position - 1 ? 'done' : i === position - 1 ? 'current' : undefined}
            >
              {key}
            </li>
          ))}
        </ol>
        <div className="ce-nav">
          <button
            ref={backButton}
            type="button"
            className="lc-nav-button"
            disabled={position === 0}
            onClick={() => {
              goTo(position - 1);
            }}
          >
            {COPY.back}
          </button>
          <button
            ref={stepButton}
            type="button"
            className="lc-nav-button"
            disabled={position === trace.length}
            onClick={() => {
              goTo(position + 1);
            }}
          >
            {COPY.step}
          </button>
          <button
            type="button"
            className="lc-nav-button"
            disabled={position === 0}
            onClick={() => {
              goTo(0);
            }}
          >
            {COPY.reset}
          </button>
        </div>
      </div>

      <ul className="ce-caches" aria-label="Cache contents after this request">
        {POLICIES.map((policy) => {
          const step = results[policy].steps[position - 1];
          const hitsSoFar = results[policy].steps.slice(0, position).filter((s) => s.hit).length;
          let outcome = 'Empty';
          if (step)
            outcome = step.hit ? 'Hit' : step.evicted ? `Miss, evicted ${step.evicted}` : 'Miss';
          return (
            <li key={policy} className="ce-cache" data-policy={policy}>
              <p className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
                <span className="font-semibold">{POLICY_NAMES[policy]}</span>
                <span className="text-muted tabular-nums">
                  {hitsSoFar} of {position} so far
                </span>
              </p>
              <p className="text-sm" data-outcome={step ? (step.hit ? 'hit' : 'miss') : undefined}>
                {outcome}
              </p>
              <ol
                className="ce-slots"
                aria-label={`${POLICY_NAMES[policy]} contents, next to evict first`}
              >
                {Array.from({ length: capacity }, (_, slot) => {
                  const key = step?.contents[slot];
                  const count = step?.counts[slot];
                  return (
                    <li
                      key={slot}
                      className="ce-slot"
                      data-filled={key === undefined ? undefined : true}
                      data-current={key !== undefined && key === step?.key ? true : undefined}
                    >
                      {key === undefined ? (
                        <span className="sr-only">empty</span>
                      ) : (
                        <>
                          {key}
                          {policy === 'lfu' && count !== undefined && (
                            <span className="ce-count">
                              <span className="sr-only">, count </span>×{count}
                            </span>
                          )}
                        </>
                      )}
                    </li>
                  );
                })}
              </ol>
            </li>
          );
        })}
      </ul>

      <p role="status" className="sr-only">
        {status}
      </p>
      <p className="text-muted text-xs">{COPY.assumption}</p>
    </figure>
  );
}
