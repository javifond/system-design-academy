import { useEffect, useId, useRef, useState } from 'react';
import { copyText } from '../../lib/clipboard';
import {
  MOCK_MINUTES,
  activeAttempt,
  finishedAttempts,
  formatClock,
  mockClock,
  otherNotes,
  usedMs,
  type MockAttempt,
} from '../../lib/mock-model';
import {
  discardMock,
  endMock,
  saveMockNotes,
  setMockSelfScore,
  startMock,
} from '../../lib/progress';
import type { RenderedMock } from '../../lib/render-mock';
import { mockReviewMarkdown } from '../../lib/review-markdown';
import ConfirmDialog from '../dashboard/ConfirmDialog';
import ManualCopyDialog from '../quiz/ManualCopyDialog';
import { rubricScore } from '../quiz/quiz-model';
import { useAppState, useHydrated } from '../use-app-state';

interface Props {
  mocks: RenderedMock[];
  /** Site-relative URL of this page, for the review Markdown. */
  pageUrl: string;
}

const NOTES_DELAY_MS = 400;
const KIND_LABEL = { hld: 'System design', lld: 'Code design' } as const;

const formatDate = (iso: string): string => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? 'Unknown date'
    : new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(
        date,
      );
};

function Html({ html, className }: { html: string; className?: string }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, intervalMs);
    return () => {
      window.clearInterval(timer);
    };
  }, [intervalMs]);
  return now;
}

export default function MockInterview({ mocks, pageUrl }: Props) {
  const state = useAppState();
  const hydrated = useHydrated();
  const [viewing, setViewing] = useState<string | null>(null);
  // Keyboard focus: into the interview after Start, back to the list's matching button after Discard or Back.
  const [focusRunning, setFocusRunning] = useState(false);
  const returnFocus = useRef<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const key = returnFocus.current;
    if (key === null) return;
    const target = listRef.current?.querySelector<HTMLElement>(`[data-focus-key="${key}"]`);
    if (target) {
      target.focus();
      returnFocus.current = null;
    }
  });
  const knownIds = new Set(mocks.map((m) => m.mock.id));
  const byId = new Map(mocks.map((m) => [m.mock.id, m]));

  const active = activeAttempt(state.mocks, knownIds);
  const activeMock = active ? byId.get(active.id) : undefined;
  if (active && activeMock) {
    return (
      <Running
        key={active.startedAt}
        rendered={activeMock}
        attempt={active}
        focusHeading={focusRunning}
        onEnded={(startedAt) => {
          setViewing(startedAt);
        }}
        onDiscarded={() => {
          returnFocus.current = `start:${active.id}`;
        }}
      />
    );
  }

  const finished = finishedAttempts(state.mocks, knownIds);
  const shown = viewing ? finished.find((a) => a.startedAt === viewing) : undefined;
  const shownMock = shown ? byId.get(shown.id) : undefined;
  if (shown && shownMock) {
    return (
      <Results
        key={shown.startedAt}
        rendered={shownMock}
        attempt={shown}
        pageUrl={pageUrl}
        onBack={() => {
          returnFocus.current = `review:${shown.startedAt}`;
          setViewing(null);
        }}
      />
    );
  }

  return (
    <div ref={listRef} className="grid gap-10">
      <ul className="grid gap-4" aria-label="Interview prompts">
        {mocks.map(({ mock, html }) => (
          <li key={mock.id}>
            <article
              id={mock.id}
              data-mock={mock.id}
              className="mock-card border-border grid scroll-mt-20 gap-3 rounded-lg border p-5"
            >
              <p className="text-muted text-sm">
                {KIND_LABEL[mock.kind]} interview, {MOCK_MINUTES} minutes. Best after Week{' '}
                {mock.bestAfterWeek}.
              </p>
              <h2 className="text-xl font-semibold tracking-tight">{mock.title}</h2>
              <Html html={html.prompt} className="prose prose-sda max-w-[44rem] font-serif" />
              <div>
                <button
                  type="button"
                  disabled={!hydrated}
                  data-focus-key={`start:${mock.id}`}
                  aria-label={`Start interview: ${mock.title}`}
                  onClick={() => {
                    setFocusRunning(true);
                    startMock(mock.id, new Date().toISOString(), knownIds);
                  }}
                  className="bg-accent text-accent-fg rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50"
                >
                  Start interview
                </button>
              </div>
              <p className="text-sm">
                <a
                  href={`${pageUrl}/${mock.id}`}
                  className="text-accent underline underline-offset-2"
                >
                  Read the phases, rubric and follow-up questions
                  <span className="sr-only"> of {mock.title}</span>
                </a>
              </p>
            </article>
          </li>
        ))}
      </ul>

      {finished.length > 0 && (
        <section data-mock-history aria-labelledby="mock-history" className="grid gap-3">
          <h2 id="mock-history" className="text-lg font-semibold">
            Past interviews
          </h2>
          <ul className="divide-border border-border divide-y rounded-lg border">
            {finished.map((attempt) => {
              const mock = byId.get(attempt.id)?.mock;
              if (!mock) return null;
              const { earned, total } = rubricScore(mock.rubric, attempt.selfScore ?? []);
              return (
                <li
                  key={attempt.startedAt}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="grid gap-0.5">
                    <p className="font-medium">{mock.title}</p>
                    <p className="text-muted text-sm">
                      {formatDate(attempt.startedAt)}, took{' '}
                      <span className="tabular-nums">{formatClock(usedMs(attempt))}</span>,
                      self-score {earned}/{total}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-focus-key={`review:${attempt.startedAt}`}
                    onClick={() => {
                      setViewing(attempt.startedAt);
                    }}
                    aria-label={`Review ${mock.title}, ${formatDate(attempt.startedAt)}`}
                    className="border-border rounded-md border px-3 py-1.5 text-sm font-medium"
                  >
                    Review
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function Running({
  rendered,
  attempt,
  focusHeading,
  onEnded,
  onDiscarded,
}: {
  rendered: RenderedMock;
  attempt: MockAttempt;
  /** Move keyboard focus to the interview heading on mount (after Start, not after a reload). */
  focusHeading: boolean;
  onEnded: (startedAt: string) => void;
  onDiscarded: () => void;
}) {
  const { mock, html } = rendered;
  const now = useNow(1000);
  const clock = mockClock(mock.phases, attempt.startedAt, now);
  const current = mock.phases[clock.phaseIndex] ?? mock.phases[0];
  const [chosen, setChosen] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const notesBox = useRef<HTMLTextAreaElement>(null);
  // When the clock moves to the next phase: keep the notes box on its phase while the learner is typing in it,
  // and go back to following the clock once a phase they had picked was the one that just ended.
  const [lastCurrent, setLastCurrent] = useState(current?.id);
  if (lastCurrent !== current?.id) {
    setLastCurrent(current?.id);
    if (editing && chosen === null) setChosen(lastCurrent ?? null);
    else if (!editing && chosen === lastCurrent) setChosen(null);
  }
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<'end' | 'discard' | null>(null);
  const pending = useRef(new Map<string, string>());
  const timer = useRef<number | undefined>(undefined);
  const id = useId();
  const startedAt = attempt.startedAt;

  useEffect(() => {
    if (focusHeading) heading.current?.focus();
  }, [focusHeading]);

  // Save notes still waiting on the debounce when the page goes away or the view closes.
  useEffect(() => {
    const flush = (): void => {
      window.clearTimeout(timer.current);
      for (const [phaseId, text] of pending.current) saveMockNotes(startedAt, phaseId, text);
      pending.current.clear();
    };
    const onHidden = (): void => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onHidden);
      flush();
    };
  }, [startedAt]);

  if (!current) return null;
  const selected = mock.phases.find((p) => p.id === chosen) ?? current;
  const timeUp = clock.totalRemainingMs === 0;
  const notes = edits[selected.id] ?? attempt.notes[selected.id] ?? '';

  function write(phaseId: string, text: string): void {
    setEdits((prev) => ({ ...prev, [phaseId]: text }));
    pending.current.set(phaseId, text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const saved = [...pending.current];
      for (const [p, t] of saved) saveMockNotes(startedAt, p, t);
      pending.current.clear();
      // Once saved, show the stored notes again, so a newer write from another tab replaces them
      // instead of being hidden (and later overwritten) by this tab's older copy.
      setEdits((prev) =>
        Object.fromEntries(
          Object.entries(prev).filter(([p, t]) => !saved.some(([sp, st]) => sp === p && st === t)),
        ),
      );
    }, NOTES_DELAY_MS);
  }

  function end(): void {
    window.clearTimeout(timer.current);
    for (const [p, t] of pending.current) saveMockNotes(startedAt, p, t);
    pending.current.clear();
    endMock(startedAt, new Date().toISOString());
    onEnded(startedAt);
  }

  const totalMs = MOCK_MINUTES * 60_000;
  const progress = Math.min(1, clock.elapsedMs / totalMs);

  return (
    <div data-mock-running className="grid gap-6">
      <section aria-labelledby={`${id}-title`} className="grid gap-3">
        <p className="text-muted text-sm">{KIND_LABEL[mock.kind]} interview in progress</p>
        <h2
          id={`${id}-title`}
          ref={heading}
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight focus:outline-none"
        >
          {mock.title}
        </h2>
        <Html html={html.prompt} className="prose prose-sda max-w-[44rem] font-serif" />
        {html.scale && (
          <Html
            html={html.scale}
            className="prose prose-sda prose-sm text-muted max-w-[44rem] font-serif"
          />
        )}
      </section>

      <section
        aria-label="Clock"
        className="mock-clock border-border grid gap-3 rounded-lg border p-4"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          {timeUp ? (
            <div className="grid">
              <p className="text-danger font-semibold">Time’s up</p>
              <p className="text-muted text-sm">
                Over by{' '}
                <span role="timer" aria-label="Overtime" className="tabular-nums">
                  {formatClock(clock.overtimeMs)}
                </span>
              </p>
            </div>
          ) : (
            <div className="grid">
              <p className="text-muted text-sm">Time left</p>
              <p role="timer" aria-label="Time left" className="mock-clock-time tabular-nums">
                {formatClock(clock.totalRemainingMs)}
              </p>
            </div>
          )}
          <p className="text-sm">
            {timeUp ? (
              'Wrap up and end the interview.'
            ) : (
              <>
                <span className="font-medium">{current.name}</span>:{' '}
                <span className="tabular-nums">{formatClock(clock.phaseRemainingMs)}</span> left
              </>
            )}
          </p>
        </div>
        <div className="mock-progress" aria-hidden="true">
          <div className="mock-progress-fill" style={{ width: `${String(progress * 100)}%` }} />
        </div>
        <p data-phase-announcer aria-live="polite" className="sr-only">
          {timeUp
            ? 'Time’s up. Wrap up and end the interview.'
            : `Phase ${String(clock.phaseIndex + 1)} of ${String(mock.phases.length)}: ${current.name}`}
        </p>
      </section>

      <div className="mock-workspace grid gap-6">
        <nav aria-label="Phases">
          <ol className="grid gap-1">
            {mock.phases.map((phase, index) => {
              const isCurrent = index === clock.phaseIndex;
              const done = index < clock.phaseIndex || timeUp;
              const isSelected = phase.id === selected.id;
              return (
                <li key={phase.id}>
                  <button
                    type="button"
                    aria-current={isCurrent ? 'step' : undefined}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setChosen(phase.id === current.id ? null : phase.id);
                    }}
                    className="mock-phase flex w-full items-baseline justify-between gap-3 rounded-md px-3 py-2 text-left text-sm"
                  >
                    <span>
                      <span className="font-medium">{phase.name}</span>
                      {isCurrent && !timeUp && <span className="text-accent"> (now)</span>}
                      {done && !isCurrent && <span className="text-muted"> (done)</span>}
                    </span>
                    <span className="text-muted tabular-nums">{phase.minutes} min</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="grid content-start gap-3">
          <Html
            html={html.guidance[selected.id] ?? ''}
            className="bg-surface-2 rounded-md p-3 text-sm leading-relaxed"
          />
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <label htmlFor={`${id}-notes`} className="text-sm font-medium">
              Notes for {selected.name}
            </label>
            {selected.id !== current.id && (
              <button
                type="button"
                onClick={() => {
                  setChosen(null);
                  notesBox.current?.focus();
                }}
                className="text-accent text-sm font-medium underline underline-offset-2"
              >
                Go to {current.name} notes
              </button>
            )}
          </div>
          <textarea
            id={`${id}-notes`}
            ref={notesBox}
            onFocus={() => {
              setEditing(true);
            }}
            onBlur={() => {
              setEditing(false);
            }}
            value={notes}
            onChange={(event) => {
              write(selected.id, event.target.value);
            }}
            rows={10}
            className="border-border bg-surface w-full resize-y rounded-md border p-3 text-sm leading-relaxed"
          />
          <p className="text-muted text-xs">
            Saved as you type. Talk through your answer out loud too.
          </p>
        </div>
      </div>

      <div className="border-border flex flex-wrap items-center gap-3 border-t pt-5">
        <button
          type="button"
          onClick={() => {
            if (timeUp) end();
            else setConfirm('end');
          }}
          className="bg-accent text-accent-fg rounded-md px-4 py-2 text-sm font-medium"
        >
          End interview
        </button>
        <button
          type="button"
          onClick={() => {
            setConfirm('discard');
          }}
          className="border-border text-danger rounded-md border px-4 py-2 text-sm font-medium"
        >
          Discard
        </button>
      </div>

      <ConfirmDialog
        open={confirm === 'end'}
        title="End the interview now?"
        confirmLabel="End interview"
        onConfirm={() => {
          setConfirm(null);
          end();
        }}
        onCancel={() => {
          setConfirm(null);
        }}
      >
        You have {formatClock(clock.totalRemainingMs)} left. Ending stops the clock and shows the
        rubric.
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === 'discard'}
        title="Discard this interview?"
        confirmLabel="Discard"
        tone="danger"
        onConfirm={() => {
          setConfirm(null);
          window.clearTimeout(timer.current);
          pending.current.clear();
          onDiscarded();
          discardMock(startedAt);
        }}
        onCancel={() => {
          setConfirm(null);
        }}
      >
        Your notes for this attempt will be deleted. This can’t be undone.
      </ConfirmDialog>
    </div>
  );
}

function Results({
  rendered,
  attempt,
  pageUrl,
  onBack,
}: {
  rendered: RenderedMock;
  attempt: MockAttempt;
  pageUrl: string;
  onBack: () => void;
}) {
  const { mock, html } = rendered;
  const heading = useRef<HTMLHeadingElement>(null);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  const [manualText, setManualText] = useState<string | null>(null);
  const checked = new Set(attempt.selfScore ?? []);
  const { earned, total } = rubricScore(mock.rubric, attempt.selfScore ?? []);
  const others = otherNotes(mock.phases, attempt.notes);
  const id = useId();

  useEffect(() => {
    heading.current?.focus();
  }, []);

  async function copyForReview(): Promise<void> {
    const markdown = mockReviewMarkdown({
      mock,
      attempt,
      url: new URL(pageUrl, window.location.origin).href,
    });
    const result = await copyText(markdown);
    if (result === 'copied') setCopyStatus('copied');
    else setManualText(markdown);
  }

  return (
    <div data-mock-results className="grid gap-8">
      <header className="grid gap-2">
        <h2
          ref={heading}
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight focus:outline-none"
        >
          How did it go?
        </h2>
        <p className="text-muted">
          {mock.title}, {formatDate(attempt.startedAt)}. You took{' '}
          <span className="tabular-nums">{formatClock(usedMs(attempt))}</span> of {MOCK_MINUTES}{' '}
          minutes.
        </p>
      </header>

      <details className="border-border rounded-md border p-4">
        <summary className="cursor-pointer font-medium">The prompt</summary>
        <Html html={html.prompt} className="prose prose-sda mt-3 max-w-none font-serif" />
        {html.scale && (
          <Html
            html={html.scale}
            className="prose prose-sda prose-sm text-muted max-w-[44rem] font-serif"
          />
        )}
      </details>

      <section aria-labelledby={`${id}-notes`} className="grid gap-3">
        <h3 id={`${id}-notes`} className="text-lg font-semibold">
          Your notes
        </h3>
        <dl className="grid gap-3">
          {mock.phases.map((phase) => {
            const text = attempt.notes[phase.id]?.trim();
            return (
              <div key={phase.id} className="border-border rounded-md border p-3">
                <dt className="text-muted text-sm font-medium">
                  {phase.name} ({phase.minutes} min)
                </dt>
                <dd
                  className={`mt-1 text-sm whitespace-pre-wrap ${text ? '' : 'text-muted italic'}`}
                >
                  {text || 'No notes'}
                </dd>
              </div>
            );
          })}
          {others.length > 0 && (
            <div data-other-notes className="border-border rounded-md border p-3">
              <dt className="text-muted text-sm font-medium">Other notes</dt>
              <dd className="mt-1 grid gap-2 text-sm">
                <p className="text-muted text-xs">
                  Saved under phases this interview no longer has.
                </p>
                {others.map(({ phaseId, text }) => (
                  <div key={phaseId}>
                    <p className="font-medium">{phaseId}</p>
                    <p className="whitespace-pre-wrap">{text}</p>
                  </div>
                ))}
              </dd>
            </div>
          )}
        </dl>
      </section>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-lg font-semibold">
          Rubric: tick what you covered{' '}
          <span className="text-muted text-base font-normal" data-rubric-score>
            ({earned}/{total})
          </span>
        </legend>
        {mock.rubric.map((item) => (
          <label key={item.id} className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={checked.has(item.id)}
              onChange={(event) => {
                const next = mock.rubric
                  .map((r) => r.id)
                  .filter((rid) => (rid === item.id ? event.target.checked : checked.has(rid)));
                setMockSelfScore(attempt.startedAt, next);
              }}
              className="mt-1 accent-[var(--accent)]"
            />
            <span>
              <span dangerouslySetInnerHTML={{ __html: html.rubric[item.id] ?? item.criterion }} />{' '}
              <span className="text-muted">({item.points} pt)</span>
            </span>
          </label>
        ))}
      </fieldset>

      <section aria-labelledby={`${id}-follow`} className="grid gap-3">
        <h3 id={`${id}-follow`} className="text-lg font-semibold">
          Questions an interviewer would ask next
        </h3>
        <ol className="grid list-decimal gap-2 pl-5 text-sm">
          {html.followUps.map((question, index) => (
            <li key={index} dangerouslySetInnerHTML={{ __html: question }} />
          ))}
        </ol>
      </section>

      <div className="border-border flex flex-wrap items-center gap-3 border-t pt-5">
        <button
          type="button"
          onClick={() => void copyForReview()}
          className="bg-accent text-accent-fg rounded-md px-4 py-2 text-sm font-medium"
        >
          Copy for review
        </button>
        <button
          type="button"
          onClick={onBack}
          className="border-border rounded-md border px-4 py-2 text-sm font-medium"
        >
          Back to mock interviews
        </button>
        <p role="status" className="text-muted basis-full text-sm">
          {copyStatus === 'copied'
            ? 'Copied. Paste it into a chat with Claude, who will grade it and ask the follow-ups.'
            : 'Copies the prompt, your notes, the rubric and the follow-up questions as Markdown.'}
        </p>
      </div>

      <ManualCopyDialog
        text={manualText ?? ''}
        open={manualText !== null}
        onClose={() => {
          setManualText(null);
        }}
      />
    </div>
  );
}
