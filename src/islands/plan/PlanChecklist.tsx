import { useId, type CSSProperties } from 'react';
import type { CourseSlug } from '../../data/curriculum';
import { formatDay, localDate } from '../../lib/dates';
import { buildPlan, type PlanItemInput, type PlanView } from '../../lib/plan-model';
import { setPlanStart, togglePlanTask } from '../../lib/progress';
import { planStart } from '../../lib/state-schema';
import { useAppState, useHydrated } from '../use-app-state';
import { useLocalDate } from '../use-local-date';

export interface PlanItemProps extends PlanItemInput {
  /** Rendered inline HTML. */
  html: string;
  href: string | undefined;
  /** Link text for tasks, e.g. "Flashcards". */
  linkLabel: string | undefined;
}

export interface PlanWeekProps {
  number: number;
  title: string;
  items: PlanItemProps[];
}

interface Props {
  course: CourseSlug;
  weeks: PlanWeekProps[];
}

function plural(n: number, word: string): string {
  return `${String(n)} ${word}${n === 1 ? '' : 's'}`;
}

function summary(view: PlanView, lastDay: string | undefined, today: string): string {
  const progress = `${String(view.done)} of ${String(view.total)} done`;
  const overdue = view.overdue > 0 ? `, ${String(view.overdue)} overdue` : '';
  if (!view.started) return 'Pick a start date to put a day on every lesson and task.';
  if (view.startsIn !== undefined) return `Starts in ${plural(view.startsIn, 'day')}. ${progress}.`;
  if (view.currentWeek !== undefined)
    return `Week ${String(view.currentWeek)} of ${String(view.weeks.length)}. ${progress}${overdue}.`;
  const ended =
    lastDay !== undefined && lastDay < today ? `The plan ended on ${formatDay(lastDay)}. ` : '';
  return `${ended}${progress}${overdue}.`;
}

export default function PlanChecklist({ course, weeks }: Props) {
  const state = useAppState();
  const hydrated = useHydrated();
  const today = useLocalDate();
  const startId = useId();
  const view = buildPlan(course, weeks, state, today);
  const start = planStart(state, course);
  const lastDay = view.weeks.at(-1)?.end;

  return (
    <div className="plan" data-plan data-ready={String(hydrated)}>
      <div className="plan-controls">
        <div className="plan-start">
          <label htmlFor={startId} className="font-medium">
            Start date
          </label>
          <input
            id={startId}
            type="date"
            className="plan-date-input"
            value={start ?? ''}
            disabled={!hydrated}
            onChange={(event) => {
              setPlanStart(course, event.target.value === '' ? undefined : event.target.value);
            }}
          />
          {hydrated && start === undefined && (
            <button
              type="button"
              className="plan-button"
              onClick={() => {
                setPlanStart(course, localDate());
              }}
            >
              Start today
            </button>
          )}
          {hydrated && start !== undefined && (
            <button
              type="button"
              className="plan-button"
              onClick={() => {
                setPlanStart(course, undefined);
              }}
            >
              Clear date
            </button>
          )}
        </div>
        <p className="plan-summary" data-plan-summary role="status">
          {hydrated ? summary(view, lastDay, today) : 'Loading your plan…'}
        </p>
      </div>

      {weeks.map((week, w) => {
        const weekView = view.weeks[w];
        const style = { '--line': `var(--line-${String(week.number)})` } as CSSProperties;
        return (
          <section
            key={week.number}
            className="plan-week"
            style={style}
            data-plan-week={week.number}
            data-current={String(weekView?.current ?? false)}
            aria-labelledby={`plan-week-${String(week.number)}`}
          >
            <header className="plan-week-head">
              <h2 id={`plan-week-${String(week.number)}`} className="plan-week-title">
                <span className="plan-week-number">Week {week.number}</span> {week.title}
              </h2>
              {weekView?.start && weekView.end && (
                <p className="plan-week-dates">
                  {formatDay(weekView.start)} – {formatDay(weekView.end)}
                  {weekView.current && <span className="plan-pill">This week</span>}
                </p>
              )}
            </header>
            <ul className="plan-items">
              {week.items.map((item, i) => {
                const itemView = weekView?.items[i];
                const done = hydrated && (itemView?.done ?? false);
                const overdue = hydrated && (itemView?.overdue ?? false);
                const date = itemView?.date;
                const checkboxId = `${startId}-${item.id}`;
                return (
                  <li
                    key={item.id}
                    className="plan-item"
                    data-plan-item={item.id}
                    data-kind={item.kind}
                    data-done={String(done)}
                    data-overdue={String(overdue)}
                  >
                    {item.kind === 'task' ? (
                      <>
                        <input
                          id={checkboxId}
                          type="checkbox"
                          className="plan-check"
                          checked={done}
                          disabled={!hydrated}
                          onChange={() => {
                            togglePlanTask(item.id);
                          }}
                        />
                        <div className="plan-item-body">
                          {/* eslint-disable-next-line jsx-a11y-x/label-has-associated-control -- the text is build-rendered HTML the rule cannot see */}
                          <label htmlFor={checkboxId}>
                            <span dangerouslySetInnerHTML={{ __html: item.html }} />
                          </label>
                          {item.href && (
                            <a className="plan-link" href={item.href}>
                              {item.linkLabel}
                            </a>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <span className="plan-auto" aria-hidden="true" />
                        <div className="plan-item-body">
                          {item.href ? (
                            <a href={item.href} dangerouslySetInnerHTML={{ __html: item.html }} />
                          ) : (
                            <span>
                              <span dangerouslySetInnerHTML={{ __html: item.html }} />{' '}
                              <span className="text-muted">(arrives in a later phase)</span>
                            </span>
                          )}
                          <span className="sr-only">{done ? ', done' : ', not done yet'}</span>
                        </div>
                      </>
                    )}
                    <p className="plan-when">
                      {date && <span>{formatDay(date)}</span>}
                      {hydrated && date === today && <span className="plan-pill">Today</span>}
                      {overdue && <span className="plan-overdue">Overdue</span>}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
