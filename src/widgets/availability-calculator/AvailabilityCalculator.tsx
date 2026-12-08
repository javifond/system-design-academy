import { useId, useState } from 'react';
import { COPY, EXAMPLE_PATH, PRESETS } from './copy';
import {
  MAX_REPLICAS,
  clampReplicas,
  composite,
  downtime,
  formatDuration,
  formatPercent,
  stageAvailability,
  toFraction,
  type Period,
} from './model';

const PERIODS: readonly { period: Period; label: string }[] = [
  { period: 'year', label: 'Per year' },
  { period: 'month', label: 'Per month' },
  { period: 'week', label: 'Per week' },
  { period: 'day', label: 'Per day' },
];

interface StageRow {
  key: number;
  name: string;
  /** As typed, so partial input such as "99." survives. */
  availability: string;
  replicas: number;
}

function examplePath(): StageRow[] {
  return EXAMPLE_PATH.map((stage, i) => ({
    key: i,
    name: stage.name,
    availability: String(stage.availability),
    replicas: stage.replicas,
  }));
}

function DowntimeTable({ fraction }: { fraction: number }) {
  return (
    <dl className="av-downtime">
      {PERIODS.map(({ period, label }) => (
        <div key={period}>
          <dt>{label}</dt>
          <dd data-period={period}>{formatDuration(downtime(fraction, period))}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function AvailabilityCalculator() {
  const id = useId();
  const [target, setTarget] = useState('99.9');
  const [stages, setStages] = useState<StageRow[]>(examplePath);
  const [nextKey, setNextKey] = useState(EXAMPLE_PATH.length);

  const targetFraction = toFraction(Number(target === '' ? Number.NaN : target));
  const numeric = stages.map((s) => ({
    availability: Number(s.availability === '' ? Number.NaN : s.availability),
    replicas: s.replicas,
  }));
  const overall = composite(numeric);

  function patch(key: number, change: Partial<StageRow>): void {
    setStages((rows) => rows.map((row) => (row.key === key ? { ...row, ...change } : row)));
  }

  return (
    <figure className="lc av not-prose" aria-labelledby={`${id}-title`}>
      <figcaption id={`${id}-title`} className="lc-caption">
        <span className="font-semibold">Availability calculator</span>
      </figcaption>

      <section className="av-part" aria-labelledby={`${id}-nines`}>
        <h3 id={`${id}-nines`} className="av-title">
          {COPY.downtimeTitle}
        </h3>
        <p className="text-muted">{COPY.downtimeIntro}</p>
        <div className="av-presets" role="group" aria-label="Common targets">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className="av-chip"
              aria-pressed={target === String(preset)}
              onClick={() => {
                setTarget(String(preset));
              }}
            >
              {preset}%
            </button>
          ))}
        </div>
        <label className="av-field">
          <span>Availability, %</span>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step="any"
            value={target}
            onChange={(event) => {
              setTarget(event.target.value);
            }}
          />
        </label>
        <div aria-live="polite">
          <p className="sr-only">Allowed downtime for {formatPercent(targetFraction)}:</p>
          <DowntimeTable fraction={targetFraction} />
        </div>
      </section>

      <section className="av-part" aria-labelledby={`${id}-path`}>
        <h3 id={`${id}-path`} className="av-title">
          {COPY.pathTitle}
          <span className="illustrative-pill" title="Illustrative numbers, not measurements">
            illustrative
          </span>
        </h3>
        <p className="text-muted">{COPY.pathIntro}</p>
        <ol className="av-stages">
          {stages.map((stage, i) => {
            const label = stage.name.trim() === '' ? `Stage ${String(i + 1)}` : stage.name;
            const effective = stageAvailability(
              numeric[i]?.availability ?? Number.NaN,
              stage.replicas,
            );
            return (
              <li key={stage.key} className="av-stage" data-stage={i}>
                <label className="av-field av-name">
                  <span className="sr-only">Stage {i + 1} name</span>
                  <input
                    type="text"
                    value={stage.name}
                    onChange={(event) => {
                      patch(stage.key, { name: event.target.value });
                    }}
                  />
                </label>
                <label className="av-field av-percent">
                  <span>
                    <span className="sr-only">{label} </span>Availability, %
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={100}
                    step="any"
                    value={stage.availability}
                    onChange={(event) => {
                      patch(stage.key, { availability: event.target.value });
                    }}
                  />
                </label>
                <div className="av-replicas">
                  <span id={`${id}-rep-${String(stage.key)}`}>Replicas</span>
                  <div className="av-stepper">
                    <button
                      type="button"
                      aria-label={`Fewer ${label} replicas`}
                      disabled={stage.replicas <= 1}
                      onClick={() => {
                        patch(stage.key, { replicas: clampReplicas(stage.replicas - 1) });
                      }}
                    >
                      −
                    </button>
                    <output aria-labelledby={`${id}-rep-${String(stage.key)}`}>
                      {stage.replicas}
                    </output>
                    <button
                      type="button"
                      aria-label={`More ${label} replicas`}
                      disabled={stage.replicas >= MAX_REPLICAS}
                      onClick={() => {
                        patch(stage.key, { replicas: clampReplicas(stage.replicas + 1) });
                      }}
                    >
                      +
                    </button>
                  </div>
                </div>
                <p className="av-effective">
                  <span className="sr-only">{label} stage: </span>
                  {formatPercent(effective)}
                </p>
                <button
                  type="button"
                  className="av-remove"
                  aria-label={`Remove ${label}`}
                  disabled={stages.length <= 1}
                  onClick={() => {
                    setStages((rows) => rows.filter((row) => row.key !== stage.key));
                  }}
                >
                  ×
                </button>
              </li>
            );
          })}
        </ol>
        <div className="av-actions">
          <button
            type="button"
            className="plan-button"
            onClick={() => {
              setStages((rows) => [
                ...rows,
                { key: nextKey, name: '', availability: '99.9', replicas: 1 },
              ]);
              setNextKey((k) => k + 1);
            }}
          >
            Add a stage
          </button>
          <button
            type="button"
            className="plan-button"
            onClick={() => {
              setStages(examplePath());
            }}
          >
            Reset example
          </button>
        </div>
        <div className="av-result" aria-live="polite">
          <p>
            Whole path: <strong data-overall>{formatPercent(overall)}</strong>
          </p>
          <DowntimeTable fraction={overall} />
        </div>
        <p className="av-note">{COPY.assumption}</p>
      </section>
    </figure>
  );
}
