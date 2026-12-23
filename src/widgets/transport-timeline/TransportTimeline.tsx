import { useId, useState } from 'react';
import { CLIENT_MESSAGES, COPY, LANES, PRESETS, type Preset } from './copy';
import {
  LIMITS,
  TRANSPORTS,
  simulate,
  type Mark,
  type TimelineInput,
  type TransportResult,
} from './model';

// Lanes stretch to the widget's width, so x is a percentage of it; y and every size are in
// pixels, which keeps marks round and square at any width (a stretched viewBox squashed them).
const LANE_HEIGHT = 34;
const MID = LANE_HEIGHT / 2;
const percent = (fraction: number): string =>
  `${String(Math.min(1, Math.max(0, fraction)) * 100)}%`;

const formatMs = (ms: number): string =>
  ms < 1000 ? `${String(Math.round(ms))} ms` : `${String(Math.round(ms / 100) / 10)} s`;

function Slider(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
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
        onChange={(event) => {
          props.onChange(Number(event.target.value));
        }}
        className="w-full accent-[var(--accent)]"
      />
    </div>
  );
}

function MarkShape({ mark, x }: { mark: Mark; x: string }) {
  switch (mark.kind) {
    case 'request':
      return (
        <line
          x1={x}
          x2={x}
          y1={MID + 3}
          y2={LANE_HEIGHT - 2}
          stroke="var(--muted)"
          strokeWidth={3}
        />
      );
    case 'open':
      return (
        <line x1={x} x2={x} y1={3} y2={LANE_HEIGHT - 3} stroke="var(--line-2)" strokeWidth={4} />
      );
    case 'empty':
      return (
        <circle cx={x} cy={MID} r={5} fill="var(--surface)" stroke="var(--muted)" strokeWidth={2} />
      );
    case 'send':
      return (
        <rect
          x={x}
          y={MID - 5}
          width={10}
          height={10}
          transform="translate(-5 0)"
          fill="var(--line-3)"
        />
      );
    case 'response':
    case 'push':
      return <circle cx={x} cy={MID} r={6} fill="var(--accent)" />;
  }
}

function Lane({ result, axisMs }: { result: TransportResult; axisMs: number }) {
  const lane = LANES[result.id];
  const x = (ms: number): string => percent(ms / axisMs);
  const visible = result.marks.filter((m) => m.atMs <= axisMs);
  return (
    <li className="tt-lane">
      <div className="tt-lane-head">
        <h4 className="font-semibold">{lane.name}</h4>
        <p className="text-muted text-sm">{lane.note}</p>
      </div>
      <svg aria-hidden="true">
        <line x1="0%" x2="100%" y1={MID} y2={MID} stroke="var(--border)" strokeWidth={2} />
        {result.deliveries.map((d, i) => (
          <line
            key={`wait-${String(i)}`}
            x1={x(d.eventMs)}
            x2={x(Math.min(d.deliveredMs, axisMs))}
            y1={MID}
            y2={MID}
            stroke="var(--accent)"
            strokeOpacity={0.35}
            strokeWidth={6}
          />
        ))}
        {visible.map((mark, i) => (
          <MarkShape key={`${mark.kind}-${String(i)}`} mark={mark} x={x(mark.atMs)} />
        ))}
      </svg>
      <dl className="tt-stats">
        <div>
          <dt>Requests</dt>
          <dd>{result.requests}</dd>
        </div>
        <div>
          <dt>Empty answers</dt>
          <dd>{result.emptyResponses}</dd>
        </div>
        <div>
          <dt>Average wait</dt>
          <dd>{formatMs(result.meanDelayMs)}</dd>
        </div>
        <div>
          <dt>Longest wait</dt>
          <dd>{formatMs(result.maxDelayMs)}</dd>
        </div>
      </dl>
    </li>
  );
}

/** Lesson 3 widget: the same server updates delivered by short polling, long polling, SSE and WebSocket. */
export default function TransportTimeline() {
  const [presetId, setPresetId] = useState<Preset['id']>('sparse');
  const [rttMs, setRttMs] = useState(LIMITS.rttMs.default);
  const [pollIntervalMs, setPollIntervalMs] = useState(LIMITS.pollIntervalMs.default);
  const [longPollTimeoutMs, setLongPollTimeoutMs] = useState(LIMITS.longPollTimeoutMs.default);
  const [clientSends, setClientSends] = useState(false);
  const id = useId();

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  if (!preset) return null;
  const input: TimelineInput = {
    windowMs: preset.windowMs,
    rttMs,
    pollIntervalMs,
    longPollTimeoutMs,
    serverEvents: preset.events,
    clientMessages: clientSends ? CLIENT_MESSAGES : [],
  };
  const results = TRANSPORTS.map((transport) => simulate(transport, input));
  // Shared axis: the window, stretched to the last delivery so no update falls off the end.
  const axisMs = Math.max(
    preset.windowMs,
    ...results.flatMap((r) => r.deliveries.map((d) => d.deliveredMs)),
  );
  const tick = (ms: number): string => percent(ms / axisMs);

  return (
    <figure className="lc tt not-prose" aria-labelledby={`${id}-title`}>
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
          <legend className="mb-1 text-sm font-medium">Update pattern</legend>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <label
                key={p.id}
                className="border-border has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-focus flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1 text-sm has-focus-visible:outline-2"
              >
                <input
                  type="radio"
                  name={`${id}-preset`}
                  value={p.id}
                  checked={p.id === presetId}
                  onChange={() => {
                    setPresetId(p.id);
                  }}
                  className="accent-[var(--accent)]"
                />
                {p.label}
              </label>
            ))}
          </div>
          <p className="text-muted text-xs">{preset.description}</p>
        </fieldset>
        <Slider
          label="Poll interval"
          value={pollIntervalMs}
          min={1000}
          max={15_000}
          step={500}
          format={formatMs}
          onChange={setPollIntervalMs}
        />
        <Slider
          label="Long-poll timeout"
          value={longPollTimeoutMs}
          min={5000}
          max={LIMITS.longPollTimeoutMs.max}
          step={5000}
          format={formatMs}
          onChange={setLongPollTimeoutMs}
        />
        <Slider
          label="Round trip time"
          value={rttMs}
          min={20}
          max={600}
          step={10}
          format={formatMs}
          onChange={setRttMs}
        />
        <label className="flex cursor-pointer items-center gap-2 self-center text-sm font-medium">
          <input
            type="checkbox"
            checked={clientSends}
            onChange={(event) => {
              setClientSends(event.target.checked);
            }}
            className="accent-[var(--accent)]"
          />
          {COPY.clientToggle}
        </label>
      </div>

      <div className="tt-axis" aria-hidden="true">
        <p className="text-muted text-xs">Server updates</p>
        <svg>
          {preset.events.map((ms, i) => (
            <rect
              key={i}
              x={tick(ms)}
              y={3}
              width={4}
              height={14}
              rx={1}
              transform="translate(-2 0)"
              fill="var(--fg)"
            />
          ))}
        </svg>
      </div>

      <ol className="tt-lanes">
        {results.map((result) => (
          <Lane key={result.id} result={result} axisMs={axisMs} />
        ))}
      </ol>

      <div className="tt-footer">
        <p className="text-muted flex justify-between text-xs tabular-nums" aria-hidden="true">
          <span>0 s</span>
          <span>{formatMs(axisMs)}</span>
        </p>
        <ul className="tt-legend text-muted text-xs">
          <li>
            <span className="tt-key tt-key-request" /> request sent
          </li>
          <li>
            <span className="tt-key tt-key-data" /> update arrives
          </li>
          <li>
            <span className="tt-key tt-key-empty" /> empty answer
          </li>
          <li>
            <span className="tt-key tt-key-open" /> stream or socket open
          </li>
          <li>
            <span className="tt-key tt-key-send" /> message sent on the socket
          </li>
          <li>
            <span className="tt-key tt-key-wait" /> time an update waited
          </li>
        </ul>
        <p className="text-muted text-xs">{COPY.assumption}</p>
      </div>
    </figure>
  );
}
