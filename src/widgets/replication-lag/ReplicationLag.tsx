import { useId, useState } from 'react';
import { COPY, NODE_LABELS } from './copy';
import {
  FOLLOWERS,
  LIMITS,
  PRESETS,
  simulate,
  type NodeId,
  type Preset,
  type ReplicationInput,
  type ReplicationResult,
} from './model';

const VIEW_WIDTH = 1000;
const LANE_HEIGHT = 30;
const MID = LANE_HEIGHT / 2;
const AXIS_MS = LIMITS.readAtMs.max;
const NODES: readonly NodeId[] = ['leader', ...FOLLOWERS];

const DEFAULT_INPUT: ReplicationInput = PRESETS[0]?.input ?? {
  lagMs: [LIMITS.lagMs.default, LIMITS.lagMs.default],
  ack: 'async',
  readAtMs: LIMITS.readAtMs.default,
  readFrom: 'follower-1',
  readYourWrites: false,
  leaderCrashAtMs: null,
};

const formatMs = (ms: number): string =>
  ms < 1000 ? `${String(Math.round(ms))} ms` : `${String(Math.round(ms / 10) / 100)} s`;
const x = (ms: number): number => (Math.min(ms, AXIS_MS) / AXIS_MS) * VIEW_WIDTH;

function Slider(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div className="lc-slider">
      <label htmlFor={id} className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{props.label}</span>
        <output htmlFor={id} className="text-muted tabular-nums">
          {formatMs(props.value)}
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

function Lane({
  node,
  input,
  result,
}: {
  node: NodeId;
  input: ReplicationInput;
  result: ReplicationResult;
}) {
  const crash = input.leaderCrashAtMs;
  const at = node === 'leader' ? result.commitMs : result.appliedMs[node === 'follower-1' ? 0 : 1];
  const arrives = crash === null || at <= crash;
  const serves = result.read.servedBy === node;
  const down = node === 'leader' && crash !== null;
  const promoted = result.failover?.promoted === node;
  let note: string;
  if (node === 'leader')
    note = down ? `crashes at ${formatMs(crash)}` : `commits at ${formatMs(at)}`;
  else if (!arrives) note = 'never gets the change';
  else note = `applies at ${formatMs(at)}`;

  return (
    <li className="rl-lane" data-serves={serves || undefined}>
      <p className="rl-lane-head text-sm">
        <span className="font-semibold">{NODE_LABELS[node]}</span>
        <span className="text-muted">
          {note}
          {promoted ? ', promoted to leader' : ''}
          {serves ? ', serves the read' : ''}
        </span>
      </p>
      <div className="rl-strip" aria-hidden="true">
        <svg
          viewBox={`0 0 ${String(VIEW_WIDTH)} ${String(LANE_HEIGHT)}`}
          preserveAspectRatio="none"
        >
          <line x1={0} x2={VIEW_WIDTH} y1={MID} y2={MID} stroke="var(--border)" strokeWidth={2} />
          {arrives && (
            <line
              x1={x(at)}
              x2={down ? x(crash) : VIEW_WIDTH}
              y1={MID}
              y2={MID}
              stroke="var(--accent)"
              strokeOpacity={0.35}
              strokeWidth={8}
            />
          )}
          {down && (
            <rect
              x={x(crash)}
              y={0}
              width={VIEW_WIDTH - x(crash)}
              height={LANE_HEIGHT}
              fill="var(--danger)"
              fillOpacity={0.12}
            />
          )}
          {node === 'leader' && result.acknowledged && (
            <rect
              x={x(result.ackMs) - 3}
              y={2}
              width={6}
              height={LANE_HEIGHT - 4}
              fill="var(--success)"
            />
          )}
          <line
            x1={x(input.readAtMs)}
            x2={x(input.readAtMs)}
            y1={0}
            y2={LANE_HEIGHT}
            stroke={serves ? 'var(--line-4)' : 'var(--muted)'}
            strokeWidth={serves ? 4 : 1.5}
            strokeDasharray={serves ? undefined : '4 4'}
          />
        </svg>
        {/* Dots are HTML so they stay round however wide the strip is. */}
        <span
          className="rl-dot"
          data-kind={arrives ? 'has' : 'missing'}
          style={{ left: `${String((x(at) / VIEW_WIDTH) * 100)}%` }}
        />
      </div>
    </li>
  );
}

/** Lesson 14 widget: replication lag, stale reads, read-your-writes, and what an async failover loses. */
export default function ReplicationLag() {
  const id = useId();
  const [input, setInput] = useState<ReplicationInput>(() => ({ ...DEFAULT_INPUT }));
  const [crashAtMs, setCrashAtMs] = useState(LIMITS.crashAtMs.default);
  const [presetId, setPresetId] = useState<Preset['id'] | null>('healthy');

  const update = (patch: Partial<ReplicationInput>): void => {
    setPresetId(null);
    setInput((current) => ({ ...current, ...patch }));
  };
  const result = simulate(input);
  const crashed = input.leaderCrashAtMs !== null;

  let ackText = `at ${formatMs(result.ackMs)}`;
  if (!result.acknowledged)
    ackText = `never: the leader crashed at ${formatMs(input.leaderCrashAtMs ?? 0)}, before it could acknowledge, so the client sees an error`;
  const readTexts: Record<ReplicationResult['readVerdict'], string> = {
    new: 'the new value',
    stale: 'the old value (stale)',
    'not-acknowledged': result.acknowledged
      ? 'the old value, which is correct: the write was not acknowledged yet'
      : 'the old value, which is correct: the write never completed',
  };
  const readText = readTexts[result.readVerdict];
  let failoverText = 'none';
  if (result.failover) {
    const name = NODE_LABELS[result.failover.promoted];
    failoverText = result.failover.lostAcknowledgedWrite
      ? `${name} promoted. An acknowledged write is lost.`
      : `${name} promoted. No acknowledged write is lost.`;
  }

  return (
    <figure className="lc rl not-prose" aria-labelledby={`${id}-title`}>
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
                  if (p.input.leaderCrashAtMs !== null) setCrashAtMs(p.input.leaderCrashAtMs);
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
          label="Follower 1 lag"
          value={input.lagMs[0]}
          min={LIMITS.lagMs.min}
          max={LIMITS.lagMs.max}
          step={50}
          onChange={(value) => {
            update({ lagMs: [value, input.lagMs[1]] });
          }}
        />
        <Slider
          label="Follower 2 lag"
          value={input.lagMs[1]}
          min={LIMITS.lagMs.min}
          max={LIMITS.lagMs.max}
          step={50}
          onChange={(value) => {
            update({ lagMs: [input.lagMs[0], value] });
          }}
        />
        <Slider
          label="Read at"
          value={input.readAtMs}
          min={LIMITS.readAtMs.min}
          max={LIMITS.readAtMs.max}
          step={50}
          onChange={(value) => {
            update({ readAtMs: value });
          }}
        />
        <fieldset className="grid gap-1.5">
          <legend className="mb-1 text-sm font-medium">{COPY.ackLegend}</legend>
          {(['async', 'sync'] as const).map((mode) => (
            <label key={mode} className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="radio"
                name={`${id}-ack`}
                value={mode}
                checked={input.ack === mode}
                onChange={() => {
                  update({ ack: mode });
                }}
                className="accent-[var(--accent)]"
              />
              {mode === 'async' ? COPY.ackAsync : COPY.ackSync}
            </label>
          ))}
        </fieldset>
        <fieldset className="grid gap-1.5">
          <legend className="mb-1 text-sm font-medium">{COPY.readLegend}</legend>
          <div className="flex flex-wrap gap-1.5">
            {NODES.map((node) => (
              <label key={node} className="rl-choice">
                <input
                  type="radio"
                  name={`${id}-read-from`}
                  value={node}
                  checked={input.readFrom === node}
                  onChange={() => {
                    update({ readFrom: node });
                  }}
                  className="accent-[var(--accent)]"
                />
                {NODE_LABELS[node]}
              </label>
            ))}
          </div>
          <label className="mt-1 flex cursor-pointer items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={input.readYourWrites}
              onChange={(event) => {
                update({ readYourWrites: event.target.checked });
              }}
              className="mt-1 accent-[var(--accent)]"
            />
            {COPY.readYourWrites}
          </label>
        </fieldset>
        <div className="grid gap-1.5">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={crashed}
              onChange={(event) => {
                update({ leaderCrashAtMs: event.target.checked ? crashAtMs : null });
              }}
              className="accent-[var(--accent)]"
            />
            {COPY.crash}
          </label>
          <Slider
            label="Crash at"
            value={crashAtMs}
            min={LIMITS.crashAtMs.min}
            max={LIMITS.crashAtMs.max}
            step={50}
            disabled={!crashed}
            onChange={(value) => {
              setCrashAtMs(value);
              update({ leaderCrashAtMs: value });
            }}
          />
        </div>
      </div>

      <ol className="rl-lanes">
        {NODES.map((node) => (
          <Lane key={node} node={node} input={input} result={result} />
        ))}
      </ol>
      <p className="text-muted flex justify-between text-xs tabular-nums" aria-hidden="true">
        <span>0 s</span>
        <span>{formatMs(AXIS_MS)}</span>
      </p>

      <p role="status" className="sr-only">
        The read saw {readText}. Client acknowledged {ackText}. Failover: {failoverText}
      </p>
      <dl className="rl-stats">
        <div>
          <dt>Client acknowledged</dt>
          <dd data-stat="ack">{ackText}</dd>
        </div>
        <div>
          <dt>Read served by</dt>
          <dd data-stat="served">{NODE_LABELS[result.read.servedBy]}</dd>
        </div>
        <div>
          <dt>The read saw</dt>
          <dd data-stat="read" data-sees={result.read.sees} data-verdict={result.readVerdict}>
            {readText}
          </dd>
        </div>
        <div>
          <dt>Failover</dt>
          <dd data-stat="failover">{failoverText}</dd>
        </div>
      </dl>

      <div className="grid gap-2">
        <ul className="rl-legend text-muted text-xs">
          <li>
            <span className="rl-key rl-key-write" /> node has the change
          </li>
          <li>
            <span className="rl-key rl-key-missing" /> change never arrives
          </li>
          <li>
            <span className="rl-key rl-key-ack" /> client acknowledged
          </li>
          <li>
            <span className="rl-key rl-key-read" /> the read
          </li>
          <li>
            <span className="rl-key rl-key-down" /> leader down
          </li>
        </ul>
        <p className="text-muted text-xs">{COPY.assumption}</p>
      </div>
    </figure>
  );
}
