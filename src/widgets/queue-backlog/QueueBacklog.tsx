import { useId, useState } from 'react';
import { COPY } from './copy';
import {
  BURST_WINDOW,
  LIMITS,
  PRESETS,
  assignPartitions,
  simulate,
  type Preset,
  type QueueInput,
  type QueueResult,
} from './model';

const VIEW_WIDTH = 1000;
const VIEW_HEIGHT = 200;

const DEFAULT_INPUT: QueueInput = PRESETS[0]?.input ?? {
  producerPerSec: LIMITS.producerPerSec.default,
  perConsumerPerSec: LIMITS.perConsumerPerSec.default,
  partitions: LIMITS.partitions.default,
  consumers: LIMITS.consumers.default,
  burst: null,
  durationSec: LIMITS.durationSec.default,
};

const count = (n: number): string => Math.round(n).toLocaleString('en-GB');
const rate = (n: number): string => `${count(n)} msg/s`;
const seconds = (s: number): string =>
  s < 10 ? `${String(Math.round(s * 10) / 10)} s` : `${count(s)} s`;

/** A round axis maximum at or above `value`: 1, 2, 2.5 or 5 times a power of ten. */
function niceCeil(value: number): number {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * power >= value) ?? 10;
  return step * power;
}

function Slider(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div className="lc-slider">
      <label htmlFor={id} className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{props.label}</span>
        <output htmlFor={id} className="text-muted tabular-nums">
          {props.format(props.value)}
        </output>
      </label>
      <input
        id={id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        disabled={props.disabled}
        onChange={(event) => {
          props.onChange(Number(event.target.value));
        }}
        className="w-full accent-[var(--accent)] disabled:opacity-50"
      />
    </div>
  );
}

function LagGraph({ input, result }: { input: QueueInput; result: QueueResult }) {
  const yMax = niceCeil(result.peakLag);
  const x = (t: number): number => (t / input.durationSec) * VIEW_WIDTH;
  const y = (lag: number): number => VIEW_HEIGHT - (lag / yMax) * (VIEW_HEIGHT - 4) - 2;
  const points = result.series.map((p) => `${String(x(p.t))},${String(y(p.lag))}`).join(' ');
  const { burst } = input;
  return (
    <div className="qb-graph" aria-hidden="true">
      <p className="qb-graph-y text-muted text-xs tabular-nums">
        <span>{count(yMax)} messages</span>
        <span>0</span>
      </p>
      <div className="qb-graph-plot">
        <svg
          viewBox={`0 0 ${String(VIEW_WIDTH)} ${String(VIEW_HEIGHT)}`}
          preserveAspectRatio="none"
        >
          {burst && (
            <rect
              x={x(burst.fromSec)}
              y={0}
              width={x(burst.toSec) - x(burst.fromSec)}
              height={VIEW_HEIGHT}
              fill="var(--line-3)"
              fillOpacity={0.14}
            />
          )}
          <line
            x1={0}
            x2={VIEW_WIDTH}
            y1={VIEW_HEIGHT - 1}
            y2={VIEW_HEIGHT - 1}
            stroke="var(--border)"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points={points}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2.5}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <p className="text-muted flex justify-between text-xs tabular-nums">
          <span>0 s</span>
          <span>{seconds(input.durationSec)}</span>
        </p>
      </div>
    </div>
  );
}

/** Lesson 24 widget: producer and consumer rates, partitions, consumer-group scaling and the lag they produce. */
export default function QueueBacklog() {
  const id = useId();
  const [input, setInput] = useState<QueueInput>(() => ({ ...DEFAULT_INPUT }));
  const [burstRate, setBurstRate] = useState<number>(LIMITS.burstPerSec.default);
  const [presetId, setPresetId] = useState<Preset['id'] | null>('steady');

  const update = (patch: Partial<QueueInput>): void => {
    setPresetId(null);
    setInput((current) => ({ ...current, ...patch }));
  };
  const result = simulate(input);
  const shares = assignPartitions(input.partitions, input.consumers);
  const perPartition = input.producerPerSec / input.partitions;

  const working = `${String(result.activeConsumers)} of ${String(input.consumers)}${result.idleConsumers > 0 ? `, ${String(result.idleConsumers)} idle` : ''}`;
  let peakText = 'none: the group keeps up';
  if (result.peakLag > 0) {
    const at = result.series.find((p) => p.lag === result.peakLag)?.t ?? 0;
    peakText = `${count(result.peakLag)} messages at ${seconds(at)}`;
  }
  let drainText = 'nothing to drain';
  if (result.peakLag > 0)
    drainText =
      result.drainSec === null
        ? `not within ${seconds(input.durationSec)}: the group cannot catch up`
        : `${seconds(result.drainSec)} after the peak`;
  let waitText = 'none';
  if (result.waitSecAtPeak === Number.POSITIVE_INFINITY)
    waitText = 'unbounded: nothing reads the topic';
  else if (result.waitSecAtPeak > 0) waitText = `about ${seconds(result.waitSecAtPeak)}`;

  return (
    <figure className="lc qb not-prose" aria-labelledby={`${id}-title`}>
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

      <fieldset className="grid gap-1.5">
        <legend className="mb-1 text-sm font-medium">Scenario</legend>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <label key={p.id} className="rl-choice">
              <input
                type="radio"
                name={`${id}-preset`}
                value={p.id}
                checked={p.id === presetId}
                onChange={() => {
                  setPresetId(p.id);
                  setInput({ ...p.input });
                  if (p.input.burst) setBurstRate(p.input.burst.producerPerSec);
                }}
                className="accent-[var(--accent)]"
              />
              {p.label}
            </label>
          ))}
        </div>
        <p className="text-muted text-xs">
          {PRESETS.find((p) => p.id === presetId)?.description ?? 'Your own settings.'}
        </p>
      </fieldset>

      <div className="lc-controls">
        <Slider
          label={COPY.producerLabel}
          value={input.producerPerSec}
          min={LIMITS.producerPerSec.min}
          max={LIMITS.producerPerSec.max}
          step={50}
          format={rate}
          onChange={(value) => {
            update({ producerPerSec: value });
          }}
        />
        <Slider
          label={COPY.perConsumerLabel}
          value={input.perConsumerPerSec}
          min={LIMITS.perConsumerPerSec.min}
          max={LIMITS.perConsumerPerSec.max}
          step={50}
          format={rate}
          onChange={(value) => {
            update({ perConsumerPerSec: value });
          }}
        />
        <Slider
          label={COPY.partitionsLabel}
          value={input.partitions}
          min={LIMITS.partitions.min}
          max={LIMITS.partitions.max}
          step={1}
          format={count}
          onChange={(value) => {
            update({ partitions: value });
          }}
        />
        <Slider
          label={COPY.consumersLabel}
          value={input.consumers}
          min={LIMITS.consumers.min}
          max={LIMITS.consumers.max}
          step={1}
          format={count}
          onChange={(value) => {
            update({ consumers: value });
          }}
        />
        <div className="grid gap-1.5">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={input.burst !== null}
              onChange={(event) => {
                update({
                  burst: event.target.checked
                    ? { ...BURST_WINDOW, producerPerSec: burstRate }
                    : null,
                });
              }}
              className="accent-[var(--accent)]"
            />
            {COPY.burstToggle}
          </label>
          <Slider
            label={COPY.burstLabel}
            value={burstRate}
            min={LIMITS.burstPerSec.min}
            max={LIMITS.burstPerSec.max}
            step={100}
            format={rate}
            disabled={input.burst === null}
            onChange={(value) => {
              setBurstRate(value);
              update({ burst: { ...BURST_WINDOW, producerPerSec: value } });
            }}
          />
        </div>
      </div>

      <div className="grid gap-1.5">
        <p className="text-sm font-medium">{COPY.graphLabel}</p>
        <LagGraph input={input} result={result} />
      </div>

      <div className="grid gap-1.5">
        <p className="text-sm font-medium">{COPY.consumersHeading}</p>
        {input.consumers === 0 ? (
          <p className="text-muted text-sm">No consumers: nothing reads the topic.</p>
        ) : (
          <ul className="qb-consumers" aria-label="Consumers and their partitions">
            {shares.map((partitions, index) => {
              const behind = partitions * perPartition > input.perConsumerPerSec;
              let state: 'idle' | 'behind' | 'ok' = 'ok';
              if (partitions === 0) state = 'idle';
              else if (behind) state = 'behind';
              const plural = partitions === 1 ? 'partition' : 'partitions';
              return (
                <li key={index} className="qb-consumer" data-state={state}>
                  <span className="font-medium">Consumer {index + 1}</span>
                  <span className="text-muted">
                    {state === 'idle' ? 'idle' : `${String(partitions)} ${plural}`}
                    {state === 'behind' ? ', falls behind' : ''}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <p role="status" className="sr-only">
        Peak lag: {peakText}. Drains: {drainText}. Consumers working: {working}.
      </p>
      <dl className="rl-stats">
        <div>
          <dt>Consumers working</dt>
          <dd data-stat="working">{working}</dd>
        </div>
        <div>
          <dt>The group can read</dt>
          <dd data-stat="capacity">
            {rate(result.consumePerSec)}
            {result.keepsUpToPerSec < result.consumePerSec
              ? `, but keeps up only to ${rate(result.keepsUpToPerSec)}: partitions are shared unevenly`
              : ''}
          </dd>
        </div>
        <div>
          <dt>Peak lag</dt>
          <dd data-stat="peak">{peakText}</dd>
        </div>
        <div>
          <dt>Back to zero</dt>
          <dd data-stat="drain">{drainText}</dd>
        </div>
        <div>
          <dt>Wait at the peak</dt>
          <dd data-stat="wait">{waitText}</dd>
        </div>
      </dl>

      <div className="grid gap-2">
        <ul className="rl-legend text-muted text-xs">
          <li>
            <span className="qb-key qb-key-lag" /> lag
          </li>
          <li>
            <span className="qb-key qb-key-burst" /> burst
          </li>
        </ul>
        <p className="text-muted text-xs">{COPY.assumption}</p>
        <p className="text-muted text-xs">{COPY.waitNote}</p>
      </div>
    </figure>
  );
}
