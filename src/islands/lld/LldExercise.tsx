import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { LldExercise as Exercise } from '../../data/schemas';
import { copyText } from '../../lib/clipboard';
import { saveLldDraft, setLldSelfScore } from '../../lib/progress';
import { lldReviewMarkdown } from '../../lib/review-markdown';
import ManualCopyDialog from '../quiz/ManualCopyDialog';
import { rubricScore } from '../quiz/quiz-model';
import { useAppState, useHydrated } from '../use-app-state';

export interface RenderedLldExercise {
  /** Everything but the solution, which arrives already highlighted in the `solution` slot. */
  exercise: Omit<Exercise, 'solution'>;
  html: { rubric: Record<string, string>; followUps: string[] };
}

interface Props extends RenderedLldExercise {
  /** Site-relative URL of the lesson, for the review Markdown. */
  lessonUrl: string;
  /** The highlighted reference solution (an Astro slot). */
  solution?: ReactNode;
}

const DRAFT_DELAY_MS = 400;
const COPY_HINT =
  'Copies the prompt, your code, the rubric and the follow-up questions as Markdown.';

/** Lesson 25: the learner's answer, the reference solution, a self-scored rubric and Copy for review. */
export default function LldExercise({ exercise, html, lessonUrl, solution }: Props) {
  const state = useAppState();
  const hydrated = useHydrated();
  const saved = state.lld[exercise.id];
  // Local edits win; until the first edit, show the saved draft (loaded after hydration) or the starter.
  const [edited, setEdited] = useState<string | null>(null);
  const text = edited ?? saved?.draft ?? exercise.starter;
  const [status, setStatus] = useState(COPY_HINT);
  const [solutionOpen, setSolutionOpen] = useState(false);
  const [manualText, setManualText] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<string | null>(null);
  const copyButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  const id = useId();
  const exerciseId = exercise.id;

  // Save a draft still waiting on the debounce when the page goes away (reload, close, app switch).
  useEffect(() => {
    const flush = (): void => {
      window.clearTimeout(timer.current);
      const draft = pending.current;
      pending.current = null;
      if (draft !== null) saveLldDraft(exerciseId, draft, new Date().toISOString());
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
  }, [exerciseId]);

  // The manual-copy dialog unmounts when it closes, so hand focus back to the button that opened it.
  useEffect(() => {
    if (manualText === null && returnFocus.current) {
      returnFocus.current = false;
      copyButton.current?.focus();
    }
  }, [manualText]);

  function write(next: string): void {
    setEdited(next);
    pending.current = next;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      pending.current = null;
      saveLldDraft(exerciseId, next, new Date().toISOString());
    }, DRAFT_DELAY_MS);
  }

  const checkedIds = saved?.selfScore ?? [];
  const checked = new Set(checkedIds);
  const { earned, total } = rubricScore(exercise.rubric, checkedIds);

  async function copyForReview(): Promise<void> {
    const markdown = lldReviewMarkdown({
      exercise,
      progress: { draft: text, selfScore: checkedIds },
      url: new URL(`${lessonUrl}#${exerciseId}`, window.location.origin).href,
    });
    const result = await copyText(markdown);
    if (result === 'copied')
      setStatus(
        'Copied. Paste it into a chat with Claude, who will review it and ask the follow-ups.',
      );
    else setManualText(markdown);
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <label htmlFor={`${id}-answer`} className="text-sm font-medium">
          Your answer (TypeScript)
        </label>
        <textarea
          id={`${id}-answer`}
          value={text}
          disabled={!hydrated}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          wrap="off"
          rows={14}
          onChange={(event) => {
            write(event.target.value);
          }}
          className="lld-answer border-border bg-surface w-full resize-y rounded-md border p-3 font-mono text-xs leading-relaxed"
        />
        <p className="text-muted text-xs">
          Starts from the starter code. Saved in this browser as you type; nothing runs it.
        </p>
      </div>

      <details
        className="lld-solution border-border rounded-md border"
        onToggle={(event) => {
          setSolutionOpen(event.currentTarget.open);
        }}
      >
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
          {solutionOpen ? 'Hide reference solution' : 'Show reference solution'}
        </summary>
        <div className="grid gap-2 px-4 pb-4">
          <p className="text-muted text-xs">
            One good answer, not the only one. It type-checks and its behaviour is tested.
          </p>
          {solution}
        </div>
      </details>

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">
          Rubric: tick what your answer covers{' '}
          <span className="text-muted" data-lld-score>
            ({earned}/{total})
          </span>
        </legend>
        {exercise.rubric.map((item) => (
          <label key={item.id} className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={checked.has(item.id)}
              disabled={!hydrated}
              onChange={(event) => {
                const next = exercise.rubric
                  .map((r) => r.id)
                  .filter((rid) => (rid === item.id ? event.target.checked : checked.has(rid)));
                setLldSelfScore(exerciseId, next);
                setStatus(
                  `Self-score: ${String(rubricScore(exercise.rubric, next).earned)} of ${String(total)}.`,
                );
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

      <section aria-labelledby={`${id}-follow`} className="grid gap-2">
        <p id={`${id}-follow`} className="text-sm font-medium">
          Questions a reviewer would ask next
        </p>
        <ol className="grid list-decimal gap-1.5 pl-5 text-sm">
          {html.followUps.map((question, index) => (
            <li key={index} dangerouslySetInnerHTML={{ __html: question }} />
          ))}
        </ol>
      </section>

      <div className="border-border flex flex-wrap items-center gap-3 border-t pt-4">
        <button
          ref={copyButton}
          type="button"
          disabled={!hydrated}
          onClick={() => void copyForReview()}
          className="bg-accent text-accent-fg rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          Copy for review
        </button>
        <p role="status" className="text-muted basis-full text-sm">
          {status}
        </p>
      </div>

      {manualText !== null && (
        <ManualCopyDialog
          text={manualText}
          open
          onClose={() => {
            returnFocus.current = true;
            setManualText(null);
          }}
        />
      )}
    </div>
  );
}
