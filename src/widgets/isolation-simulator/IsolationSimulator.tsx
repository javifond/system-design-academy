import { useEffect, useId, useReducer, useRef } from 'react';
import {
  BASIS,
  COPY,
  ENGINE_LABELS,
  LEVEL_LABELS,
  OUTCOME_LABELS,
  SCENARIO_LABELS,
  SOURCE_LABELS,
} from './copy';
import {
  ENGINES,
  LEVELS,
  OUTCOMES,
  SCENARIOS,
  initialSimState,
  run,
  simReducer,
  type SimAction,
  type SimStep,
} from './model';

const STATE_LABEL: Record<SimStep['state'], string | undefined> = {
  runs: undefined,
  waits: 'waits',
  resumes: 'resumes',
  fails: 'fails',
};

function Choice<T extends string>(props: {
  legend: string;
  name: string;
  options: readonly T[];
  value: T;
  label: (option: T) => string;
  onChange: (option: T) => void;
  hint?: string;
}) {
  const hintId = `${props.name}-hint`;
  return (
    <fieldset className="grid gap-1.5" aria-describedby={props.hint ? hintId : undefined}>
      <legend className="mb-1 text-sm font-medium">{props.legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        {props.options.map((option) => (
          <label
            key={option}
            className="border-border has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-focus flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1 text-sm has-focus-visible:outline-2"
          >
            <input
              type="radio"
              name={props.name}
              value={option}
              checked={option === props.value}
              onChange={() => {
                props.onChange(option);
              }}
              className="accent-[var(--accent)]"
            />
            {props.label(option)}
          </label>
        ))}
      </div>
      {props.hint ? (
        <p id={hintId} className="text-muted text-xs">
          {props.hint}
        </p>
      ) : null}
    </fieldset>
  );
}

function StepRow({ step, index, latest }: { step: SimStep; index: number; latest: boolean }) {
  const state = STATE_LABEL[step.state];
  const classes = ['iso-step', step.tx === 'T1' ? 'iso-step-t1' : 'iso-step-t2'];
  if (latest) classes.push('iso-step-new');
  if (step.anomaly) classes.push('iso-step-anomaly');
  if (step.state === 'fails') classes.push('iso-step-fails');
  return (
    <li className="iso-row" data-state={step.state}>
      <div className={classes.join(' ')}>
        <p className="iso-step-head">
          <span className="iso-step-number">{index + 1}</span>
          <span className="font-semibold">{step.tx}</span>
          {state ? <span className={`iso-state iso-state-${step.state}`}>{state}</span> : null}
        </p>
        <code className="iso-sql">{step.statement}</code>
        <p className="iso-result">{step.result}</p>
      </div>
    </li>
  );
}

/** Lesson 11 widget: two interleaved transactions under each isolation level, one statement at a time. */
export default function IsolationSimulator() {
  const [state, dispatch] = useReducer(simReducer, initialSimState);
  const id = useId();
  const result = run(state.engine, state.level, state.scenario);
  const cell = OUTCOMES[state.engine][state.level][state.scenario];
  const shown = result.steps.slice(0, state.step);
  const done = state.step === result.steps.length;
  const current = shown.at(-1);
  const set = (action: Omit<Extract<SimAction, { type: 'set' }>, 'type'>) => {
    dispatch({ type: 'set', ...action });
  };

  // Step disables itself at the end, Back and Reset at the start: move focus to a live button.
  const stepButton = useRef<HTMLButtonElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const resetButton = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<'step' | 'back' | null>(null);
  useEffect(() => {
    const target = pendingFocus.current;
    pendingFocus.current = null;
    if (target === 'step') stepButton.current?.focus();
    if (target === 'back') backButton.current?.focus();
  }, [state.step]);
  const move = (type: 'step' | 'back' | 'reset'): void => {
    const next =
      type === 'reset'
        ? 0
        : Math.max(0, Math.min(result.steps.length, state.step + (type === 'step' ? 1 : -1)));
    const active = document.activeElement;
    const leaving = active === backButton.current || active === resetButton.current;
    if (next === 0 && leaving) pendingFocus.current = 'step';
    if (next === result.steps.length && active === stepButton.current)
      pendingFocus.current = 'back';
    dispatch({ type });
  };

  const announcement = current
    ? `Step ${String(state.step)} of ${String(result.steps.length)}. ${current.tx}: ${current.statement}. ${current.result}${
        done ? ` Outcome: ${OUTCOME_LABELS[result.outcome]}.` : ''
      }`
    : COPY.ready;

  return (
    <figure className="lc iso not-prose" aria-labelledby={`${id}-title`}>
      <figcaption className="grid gap-1">
        <span className="lc-caption">
          <span id={`${id}-title`} className="font-semibold">
            {COPY.title}
          </span>
          <span className="illustrative-pill" title={COPY.assumption}>
            simplified
          </span>
        </span>
        <span className="text-muted text-sm">{COPY.intro}</span>
      </figcaption>

      <div className="iso-controls">
        <Choice
          legend={COPY.engine}
          name={`${id}-engine`}
          options={ENGINES}
          value={state.engine}
          label={(engine) => ENGINE_LABELS[engine].label}
          onChange={(engine) => {
            set({ engine });
          }}
          hint={ENGINE_LABELS[state.engine].note}
        />
        <Choice
          legend={COPY.level}
          name={`${id}-level`}
          options={LEVELS}
          value={state.level}
          label={(level) => LEVEL_LABELS[level]}
          onChange={(level) => {
            set({ level });
          }}
        />
        <Choice
          legend={COPY.scenario}
          name={`${id}-scenario`}
          options={SCENARIOS}
          value={state.scenario}
          label={(scenario) => SCENARIO_LABELS[scenario].label}
          onChange={(scenario) => {
            set({ scenario });
          }}
          hint={SCENARIO_LABELS[state.scenario].description}
        />
      </div>

      <div className="iso-timeline">
        <div className="iso-columns" aria-hidden="true">
          <span>T1</span>
          <span>T2</span>
        </div>
        {shown.length === 0 ? (
          <p className="iso-empty text-muted text-sm">{COPY.ready}</p>
        ) : (
          <ol className="iso-steps" aria-label={COPY.timeline}>
            {shown.map((step, index) => (
              <StepRow key={index} step={step} index={index} latest={index === shown.length - 1} />
            ))}
          </ol>
        )}
      </div>

      <div className="lc-nav">
        <button
          ref={backButton}
          type="button"
          className="lc-nav-button"
          disabled={state.step === 0}
          onClick={() => {
            move('back');
          }}
        >
          {COPY.back}
        </button>
        <span className="text-muted self-center text-sm tabular-nums" aria-hidden="true">
          {state.step} / {result.steps.length}
        </span>
        <span className="flex gap-2">
          <button
            ref={resetButton}
            type="button"
            className="lc-nav-button"
            disabled={state.step === 0}
            onClick={() => {
              move('reset');
            }}
          >
            {COPY.reset}
          </button>
          <button
            ref={stepButton}
            type="button"
            className="lc-nav-button iso-step-button"
            disabled={done}
            onClick={() => {
              move('step');
            }}
          >
            {COPY.step}
          </button>
        </span>
      </div>

      <p className="sr-only" aria-live="polite" data-iso-live>
        {announcement}
      </p>

      {done ? (
        <div className={`iso-outcome iso-outcome-${result.outcome}`} data-outcome={result.outcome}>
          <p className="iso-outcome-head">
            <span className="iso-badge">{OUTCOME_LABELS[result.outcome]}</span>
            <span className="iso-basis" data-basis={cell.basis}>
              {BASIS[state.engine][cell.basis]}
            </span>
          </p>
          <p>{result.explanation}</p>
          <p className="text-muted text-xs">
            {COPY.source}: {SOURCE_LABELS[cell.sourceId]}
          </p>
        </div>
      ) : null}

      <p className="text-muted text-xs">{COPY.assumption}</p>
    </figure>
  );
}
