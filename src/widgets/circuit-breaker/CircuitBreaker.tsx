import { useId, useMemo, useState } from 'react';
import { CONTROL_LABELS, COPY, PRESET_TEXT, STATE_NAMES } from './copy';
import {
  DEFAULT_CONFIG,
  LIMITS,
  PRESETS,
  simulate,
  withoutBreaker,
  type BreakerConfig,
  type BreakerState,
  type Preset,
} from './model';

const VIEW_WIDTH = 1000;
const BAND_HEIGHT = 14;
const TICK_TOP = BAND_HEIGHT + 6;
const TICK_HEIGHT = 26;
const OUTAGE_TOP = TICK_TOP + TICK_HEIGHT + 6;
const VIEW_HEIGHT = OUTAGE_TOP + 8;

const DEFAULT_PRESET: Preset = PRESETS[1] ?? {
  id: 'outage',
  label: '',
  scenario: { callIntervalMs: 500, durationMs: 60_000, outages: [] },
};
const CONTROLS = Object.keys(CONTROL_LABELS) as (keyof BreakerConfig)[];

const seconds = (ms: number): string => `${String(Math.round(ms / 100) / 10)} s`;
const BAND_FILL: Record<BreakerState, string> = {
  closed: 'var(--success)',
  open: 'var(--danger)',
  'half-open': 'var(--warn)',
};

function display(name: keyof BreakerConfig, value: number, config: BreakerConfig): string {
  const { unit } = CONTROL_LABELS[name];
  if (name === 'waitDurationInOpenStateMs') return seconds(value);
  if (name === 'failureRateThreshold') return `${String(value)}${unit}`;
  if (name === 'minimumNumberOfCalls' && value > config.slidingWindowSize)
    return `${String(value)} (counts as ${String(config.slidingWindowSize)})`;
  return `${String(value)} ${unit}`;
}

/** Lesson 22 widget: a count-based circuit breaker replayed over a minute of calls. */
export default function CircuitBreaker() {
  const id = useId();
  const [preset, setPreset] = useState<Preset>(DEFAULT_PRESET);
  const [config, setConfig] = useState<BreakerConfig>(DEFAULT_CONFIG);

  const result = useMemo(() => simulate(config, preset.scenario), [config, preset]);
  const bare = useMemo(() => withoutBreaker(preset.scenario), [preset]);
  const bareFailures = bare.filter((c) => c.outcome === 'failure').length;
  const { durationMs, callIntervalMs, outages } = preset.scenario;
  const x = (ms: number): number => (ms / durationMs) * VIEW_WIDTH;

  // State bands: from each transition to the next, starting closed at 0.
  const bands: { from: number; to: number; state: BreakerState }[] = [];
  let start = 0;
  let current: BreakerState = 'closed';
  for (const t of result.transitions) {
    bands.push({ from: start, to: t.atMs, state: current });
    start = t.atMs;
    current = t.to;
  }
  bands.push({ from: start, to: durationMs, state: current });

  const status = `${preset.label}: ${String(result.downstreamCalls)} of ${String(result.calls.length)} calls reached the dependency, ${String(result.failures)} failed there (${String(bareFailures)} without a breaker), ${String(result.rejected)} were turned away at once. The breaker changed state ${String(result.transitions.length)} times.`;

  return (
    <figure className="lc cb not-prose" aria-labelledby={`${id}-title`}>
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
                }}
                className="accent-[var(--accent)]"
              />
              {p.label}
            </label>
          ))}
        </div>
        <p className="text-muted text-xs">{PRESET_TEXT[preset.id]}</p>
      </fieldset>

      <div className="lc-controls">
        {CONTROLS.map((name) => {
          const limit = LIMITS[name];
          const inputId = `${id}-${name}`;
          return (
            <div key={name} className="lc-slider">
              <label
                htmlFor={inputId}
                className="flex items-baseline justify-between gap-3 text-sm"
              >
                <span className="font-medium">{CONTROL_LABELS[name].label}</span>
                <output htmlFor={inputId} className="text-muted tabular-nums" data-control={name}>
                  {display(name, config[name], config)}
                </output>
              </label>
              <input
                id={inputId}
                type="range"
                min={limit.min}
                max={limit.max}
                step={limit.step}
                value={config[name]}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setConfig((c) => ({ ...c, [name]: value }));
                }}
                className="w-full accent-[var(--accent)]"
              />
            </div>
          );
        })}
      </div>
      <p className="text-muted text-xs">{COPY.defaults}</p>

      <div className="cb-timeline" aria-hidden="true">
        <svg
          viewBox={`0 0 ${String(VIEW_WIDTH)} ${String(VIEW_HEIGHT)}`}
          preserveAspectRatio="none"
        >
          {bands.map((band) => (
            <rect
              key={`${String(band.from)}-${band.state}`}
              x={x(band.from)}
              y={0}
              width={Math.max(0, x(band.to) - x(band.from))}
              height={BAND_HEIGHT}
              fill={BAND_FILL[band.state]}
              fillOpacity={band.state === 'closed' ? 0.25 : 0.75}
            />
          ))}
          {result.calls.map((call) => {
            const w = Math.max(2, x(callIntervalMs) * 0.6);
            const fill =
              call.outcome === 'success'
                ? 'var(--success)'
                : call.outcome === 'failure'
                  ? 'var(--danger)'
                  : 'var(--muted)';
            return (
              <rect
                key={call.atMs}
                x={x(call.atMs)}
                y={call.outcome === 'rejected' ? TICK_TOP + TICK_HEIGHT / 2 : TICK_TOP}
                width={w}
                height={call.outcome === 'rejected' ? TICK_HEIGHT / 2 : TICK_HEIGHT}
                fill={fill}
                fillOpacity={call.outcome === 'rejected' ? 0.5 : 1}
              />
            );
          })}
          {outages.map((o) => (
            <rect
              key={o.fromMs}
              x={x(o.fromMs)}
              y={OUTAGE_TOP}
              width={x(o.toMs) - x(o.fromMs)}
              height={6}
              fill="var(--fg)"
              fillOpacity={0.6}
            />
          ))}
        </svg>
        <p className="text-muted flex justify-between text-xs tabular-nums">
          <span>0 s</span>
          <span>{seconds(durationMs)}</span>
        </p>
      </div>
      <ul className="cb-legend text-muted text-xs" aria-hidden="true">
        <li>
          <span className="cb-key" style={{ background: 'var(--success)' }} /> call succeeded
        </li>
        <li>
          <span className="cb-key" style={{ background: 'var(--danger)' }} /> call failed
        </li>
        <li>
          <span className="cb-key cb-key-short" style={{ background: 'var(--muted)' }} /> turned
          away by the breaker
        </li>
        <li>
          <span className="cb-key cb-key-wide" style={{ background: 'var(--danger)' }} /> top band:
          open
        </li>
        <li>
          <span className="cb-key cb-key-wide" style={{ background: 'var(--warn)' }} /> top band:
          half-open
        </li>
        <li>
          <span className="cb-key cb-key-wide cb-key-thin" style={{ background: 'var(--fg)' }} />{' '}
          dependency failing
        </li>
      </ul>

      <p role="status" className="sr-only">
        {status}
      </p>
      <dl className="cb-stats">
        <div>
          <dt>Calls that reached the dependency</dt>
          <dd data-stat="downstream">
            {result.downstreamCalls} of {result.calls.length} (all {bare.length} without a breaker)
          </dd>
        </div>
        <div>
          <dt>Failed at the dependency</dt>
          <dd data-stat="failures">
            {result.failures} ({bareFailures} without a breaker)
          </dd>
        </div>
        <div>
          <dt>Turned away at once</dt>
          <dd data-stat="rejected">{result.rejected}</dd>
        </div>
        <div className="cb-stats-wide">
          <dt>State changes</dt>
          <dd data-stat="transitions">
            {result.transitions.length === 0 ? (
              'none: it stayed closed'
            ) : (
              <ol className="cb-transitions">
                {result.transitions.map((t) => (
                  <li key={`${String(t.atMs)}-${t.to}`}>
                    {seconds(t.atMs)}: {STATE_NAMES[t.from]} → {STATE_NAMES[t.to]}
                  </li>
                ))}
              </ol>
            )}
          </dd>
        </div>
      </dl>
      <p className="text-muted text-xs">{COPY.assumption}</p>
    </figure>
  );
}
