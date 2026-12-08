import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { COPY } from './copy';
import {
  KEYS,
  MAX_NODES,
  NODE_NAMES,
  buildRing,
  hash32,
  initialRingState,
  loads,
  maxOverMean,
  ringAssign,
  ringReducer,
  type RingAction,
  type RingState,
  type VirtualNodes,
} from './model';

const RADIUS = 140;
const TURN = 2 ** 32;

const point = (position: number, radius: number): { x: number; y: number } => {
  const angle = (position / TURN) * 2 * Math.PI - Math.PI / 2;
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
};
const colour = (node: string): string =>
  `var(--hr-${String(Math.max(0, NODE_NAMES.indexOf(node)))})`;
const share = (moved: number): string =>
  `${moved.toLocaleString('en-GB')} of ${KEYS.length.toLocaleString('en-GB')} (${String(Math.round((moved / KEYS.length) * 100))}%)`;

// Key positions never change, so they are computed once.
const KEY_POINTS = KEYS.map((key) => {
  const h = hash32(key);
  return { key, ...point(h, 92 + (h & 31)) };
});

/** Lesson 16 widget: consistent hashing with and without virtual nodes, against hash mod N. */
export default function HashRing() {
  const id = useId();
  const [state, setState] = useState<RingState>(initialRingState);
  const [previous, setPrevious] = useState<RingState | null>(null);

  // Remove deletes the focused button, and the last Add disables its own: say where focus goes next.
  const nodeList = useRef<HTMLUListElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<{ removedIndex: number } | { addedTo: readonly string[] } | null>(
    null,
  );

  const act = (action: RingAction): void => {
    const next = ringReducer(state, action);
    if (next === state) return;
    if (action.type === 'remove')
      pendingFocus.current = { removedIndex: state.nodes.indexOf(action.node) };
    if (action.type === 'add' && next.nodes.length >= MAX_NODES)
      pendingFocus.current = { addedTo: state.nodes };
    setPrevious(state);
    setState(next);
  };

  useEffect(() => {
    const pending = pendingFocus.current;
    pendingFocus.current = null;
    if (!pending) return;
    const removeButtons = [
      ...(nodeList.current?.querySelectorAll<HTMLButtonElement>('button.hr-remove') ?? []),
    ];
    if ('removedIndex' in pending) {
      const target = removeButtons[Math.min(pending.removedIndex, removeButtons.length - 1)];
      (target && !target.disabled ? target : addButton.current)?.focus();
      return;
    }
    const added = state.nodes.find((node) => !pending.addedTo.includes(node));
    removeButtons
      .find((button) => button.getAttribute('aria-label') === `Remove ${added ?? ''}`)
      ?.focus();
  }, [state.nodes]);

  const ring = useMemo(() => buildRing(state.nodes, state.vnodes), [state.nodes, state.vnodes]);
  const assignment = useMemo(
    () => ringAssign(state.nodes, state.vnodes, KEYS),
    [state.nodes, state.vnodes],
  );
  const before = useMemo(
    () => (previous ? ringAssign(previous.nodes, previous.vnodes, KEYS) : null),
    [previous],
  );
  const load = loads(assignment, state.nodes);
  const busiest = state.nodes.reduce(
    (top, node) => ((load[node] ?? 0) > (load[top] ?? 0) ? node : top),
    state.nodes[0] ?? '',
  );
  const mean = KEYS.length / state.nodes.length;
  const ratio = maxOverMean(load);

  return (
    <figure className="lc hr not-prose" aria-labelledby={`${id}-title`}>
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

      <div className="hr-body">
        <svg className="hr-ring" viewBox="-160 -160 320 320" aria-hidden="true">
          <circle r={RADIUS} fill="none" stroke="var(--border)" strokeWidth={2} />
          {KEY_POINTS.map(({ key, x, y }) => {
            const owner = assignment.get(key) ?? '';
            const moved = before !== null && before.get(key) !== owner;
            return (
              <circle
                key={key}
                className="hr-key"
                cx={x}
                cy={y}
                r={moved ? 3.4 : 1.9}
                style={{ fill: colour(owner) }}
                data-moved={moved || undefined}
              />
            );
          })}
          {ring.map(({ position, node }) => {
            const { x, y } = point(position, RADIUS);
            return (
              <circle
                key={`${node}-${String(position)}`}
                cx={x}
                cy={y}
                r={state.vnodes === 1 ? 7 : 5}
                style={{ fill: colour(node) }}
                stroke="var(--surface)"
                strokeWidth={2}
              />
            );
          })}
        </svg>

        <div className="grid content-start gap-4">
          <fieldset className="grid gap-1.5">
            <legend className="mb-1 text-sm font-medium">{COPY.vnodesLegend}</legend>
            {([1, 16] as const satisfies readonly VirtualNodes[]).map((vnodes) => (
              <label key={vnodes} className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="radio"
                  name={`${id}-vnodes`}
                  value={vnodes}
                  checked={state.vnodes === vnodes}
                  onChange={() => {
                    act({ type: 'vnodes', vnodes });
                  }}
                  className="accent-[var(--accent)]"
                />
                {vnodes === 1 ? COPY.vnodesOne : COPY.vnodesSixteen}
              </label>
            ))}
          </fieldset>

          <div className="grid gap-2">
            <p className="text-sm font-medium">
              Nodes ({state.nodes.length} of {MAX_NODES})
            </p>
            <ul ref={nodeList} className="hr-nodes" aria-label="Nodes and their keys">
              {state.nodes.map((node) => (
                <li key={node} className="hr-node">
                  <span
                    className="hr-swatch"
                    style={{ background: colour(node) }}
                    aria-hidden="true"
                  />
                  <span className="font-medium">{node}</span>
                  <span className="text-muted tabular-nums" data-load={node}>
                    {load[node] ?? 0} keys
                  </span>
                  <button
                    type="button"
                    className="hr-remove"
                    aria-label={`Remove ${node}`}
                    disabled={state.nodes.length <= 1}
                    onClick={() => {
                      act({ type: 'remove', node });
                    }}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
            <button
              ref={addButton}
              type="button"
              className="hr-add"
              disabled={state.nodes.length >= MAX_NODES}
              onClick={() => {
                act({ type: 'add' });
              }}
            >
              {COPY.add}
            </button>
          </div>
        </div>
      </div>

      <p role="status" className="sr-only">
        {state.last
          ? `Last change: ${state.last.change}. ${share(state.last.movedRing)} keys moved on the ring; ${share(state.last.movedMod)} with hash mod N.`
          : ''}
      </p>
      <dl className="hr-stats">
        <div className="hr-stats-wide">
          <dt>Last change</dt>
          <dd data-stat="change">{state.last ? state.last.change : COPY.noChange}</dd>
        </div>
        <div>
          <dt>Keys moved on the ring</dt>
          <dd data-stat="moved-ring">{state.last ? share(state.last.movedRing) : '–'}</dd>
        </div>
        <div>
          <dt>Keys moved with hash mod N</dt>
          <dd data-stat="moved-mod">{state.last ? share(state.last.movedMod) : '–'}</dd>
        </div>
        <div className="hr-stats-wide">
          <dt>Busiest node on the ring</dt>
          <dd data-stat="busiest">
            {busiest} with {load[busiest] ?? 0} keys: {ratio.toFixed(2)}× the mean of{' '}
            {Math.round(mean)}
          </dd>
        </div>
      </dl>
      <p className="text-muted text-xs">{COPY.assumption}</p>
    </figure>
  );
}
