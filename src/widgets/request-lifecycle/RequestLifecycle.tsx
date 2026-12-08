import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { DEFAULT_INPUT, lifecycle, type LifecycleInput, type SegmentId } from './model';
import { STEPS } from './steps';

const VIEW_WIDTH = 1000;
const BAR_Y = 8;
const BAR_HEIGHT = 28;

const COLOR: Record<SegmentId, string> = {
  dns: 'var(--line-3)',
  tcp: 'var(--line-2)',
  tls: 'var(--line-4)',
  request: 'var(--line-1)',
  server: 'var(--line-5)',
  response: 'var(--line-6)',
};

const formatMs = (ms: number): string => `${String(Math.round(ms * 10) / 10)} ms`;

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  hint?: string | undefined;
  onChange: (value: number) => void;
}

function Slider({ label, value, min, max, step, disabled = false, hint, onChange }: SliderProps) {
  const id = useId();
  return (
    <div className="lc-slider">
      <label htmlFor={id} className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <output htmlFor={id} className="text-muted tabular-nums">
          {formatMs(value)}
        </output>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(event) => {
          onChange(Number(event.target.value));
        }}
        className="w-full accent-[var(--accent)] disabled:opacity-40"
      />
      {hint && (
        <p id={`${id}-hint`} className="text-muted text-xs">
          {hint}
        </p>
      )}
    </div>
  );
}

function Choice<T extends string>(props: {
  legend: string;
  name: string;
  value: T;
  options: { value: T; label: string }[];
  disabled?: boolean;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="grid gap-1.5" disabled={props.disabled}>
      <legend className="mb-1 text-sm font-medium">{props.legend}</legend>
      <div className="flex flex-wrap items-start gap-1.5">
        {props.options.map((option) => (
          <label
            key={option.value}
            className="border-border has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-focus flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1 text-sm has-focus-visible:outline-2 has-disabled:cursor-not-allowed has-disabled:opacity-50"
          >
            <input
              type="radio"
              name={props.name}
              value={option.value}
              checked={props.value === option.value}
              onChange={() => {
                props.onChange(option.value);
              }}
              className="accent-[var(--accent)]"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Lesson 1 widget: where the time goes in one HTTPS request, step by step. */
export default function RequestLifecycle() {
  const [input, setInput] = useState<LifecycleInput>(DEFAULT_INPUT);
  const [currentId, setCurrentId] = useState<SegmentId>('dns');
  const reduceMotion = useReducedMotion() ?? false;
  const id = useId();
  // Previous disables itself on the first step and Next on the last: move focus to the live one.
  const previousButton = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<'previous' | 'next' | null>(null);
  useEffect(() => {
    const target = pendingFocus.current;
    pendingFocus.current = null;
    if (target === 'previous') previousButton.current?.focus();
    if (target === 'next') nextButton.current?.focus();
  }, [currentId]);

  const { segments, totalMs } = lifecycle(input);
  const index = Math.max(
    0,
    segments.findIndex((s) => s.id === currentId),
  );
  const current = segments[index] ?? segments[0];
  if (!current) return null;
  const copy = STEPS[current.id];
  const scale = (ms: number): number => (totalMs > 0 ? (ms / totalMs) * VIEW_WIDTH : 0);

  const set = (patch: Partial<LifecycleInput>) => {
    setInput((prev) => ({ ...prev, ...patch }));
  };
  const go = (to: number) => {
    const clamped = Math.min(Math.max(to, 0), segments.length - 1);
    const target = segments[clamped];
    if (!target) return;
    const active = document.activeElement;
    if (clamped === 0 && active === previousButton.current) pendingFocus.current = 'next';
    if (clamped === segments.length - 1 && active === nextButton.current) {
      pendingFocus.current = 'previous';
    }
    setCurrentId(target.id);
  };

  return (
    <figure className="lc not-prose" aria-labelledby={`${id}-title`}>
      <figcaption id={`${id}-title`} className="lc-caption">
        <span className="font-semibold">Where the time goes in one HTTPS request</span>
        <span className="illustrative-pill" title="Illustrative numbers, not measurements">
          illustrative
        </span>
      </figcaption>

      <div className="lc-controls">
        <Choice
          legend="Connection"
          name={`${id}-conn`}
          value={input.warm ? 'warm' : 'cold'}
          options={[
            { value: 'cold', label: 'New (cold)' },
            { value: 'warm', label: 'Reused (warm)' },
          ]}
          onChange={(value) => {
            set({ warm: value === 'warm' });
          }}
        />
        <Choice
          legend="TLS version"
          name={`${id}-tls`}
          value={input.tls}
          disabled={input.warm}
          options={[
            { value: '1.3', label: 'TLS 1.3' },
            { value: '1.2', label: 'TLS 1.2' },
          ]}
          onChange={(value) => {
            set({ tls: value });
          }}
        />
        <Slider
          label="DNS lookup"
          value={input.dnsMs}
          min={0}
          max={300}
          step={5}
          disabled={input.warm}
          hint={input.warm ? 'Cached on a reused connection.' : undefined}
          onChange={(dnsMs) => {
            set({ dnsMs });
          }}
        />
        <Slider
          label="Round trip time"
          value={input.rttMs}
          min={5}
          max={300}
          step={5}
          onChange={(rttMs) => {
            set({ rttMs });
          }}
        />
        <Slider
          label="Server time"
          value={input.serverMs}
          min={0}
          max={2000}
          step={10}
          onChange={(serverMs) => {
            set({ serverMs });
          }}
        />
      </div>

      <div className="lc-timeline">
        <svg
          viewBox={`0 0 ${String(VIEW_WIDTH)} 44`}
          width="100%"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {segments.map((segment) => (
            <rect
              key={segment.id}
              x={scale(segment.startMs)}
              y={BAR_Y}
              width={Math.max(scale(segment.endMs - segment.startMs) - 2, 0)}
              height={BAR_HEIGHT}
              rx={3}
              fill={COLOR[segment.id]}
              opacity={segment.id === current.id ? 1 : 0.35}
            />
          ))}
          <motion.rect
            key={`${current.id}-${String(totalMs)}`}
            y={2}
            width={4}
            height={40}
            rx={2}
            fill="var(--fg)"
            initial={{ x: reduceMotion ? scale(current.endMs) - 2 : scale(current.startMs) }}
            animate={{ x: scale(current.endMs) - 2 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.7, ease: 'easeInOut' }}
          />
        </svg>
        <p className="lc-total">
          <span className="text-muted">Total</span>{' '}
          <span className="lc-total-value">{formatMs(totalMs)}</span>
        </p>
      </div>

      <div className="lc-steps" role="group" aria-label="Steps">
        {segments.map((segment, i) => (
          <button
            key={segment.id}
            type="button"
            className="lc-step"
            aria-current={segment.id === current.id ? 'step' : undefined}
            style={{ '--seg': COLOR[segment.id] } as CSSProperties}
            onClick={() => {
              go(i);
            }}
          >
            <span className="lc-step-label">{STEPS[segment.id].label}</span>
            <span className="lc-step-ms">{formatMs(segment.endMs - segment.startMs)}</span>
          </button>
        ))}
      </div>

      <div className="lc-detail" aria-live="polite">
        <p className="lc-detail-title">
          Step {index + 1} of {segments.length}: {copy.title}{' '}
          <span className="text-muted">
            ({formatMs(current.startMs)} to {formatMs(current.endMs)})
          </span>
        </p>
        <p>
          <span className="font-medium">What happens: </span>
          {copy.happens}
        </p>
        <p>
          <span className="font-medium">What can break: </span>
          {copy.breaks}
        </p>
      </div>

      <div className="lc-nav">
        <button
          ref={previousButton}
          type="button"
          className="lc-nav-button"
          disabled={index === 0}
          onClick={() => {
            go(index - 1);
          }}
        >
          Previous step
        </button>
        <button
          ref={nextButton}
          type="button"
          className="lc-nav-button"
          disabled={index === segments.length - 1}
          onClick={() => {
            go(index + 1);
          }}
        >
          Next step
        </button>
      </div>
    </figure>
  );
}
