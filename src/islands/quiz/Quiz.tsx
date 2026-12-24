import { useEffect, useId, useRef, useState } from 'react';
import type { RubricItem } from '../../data/schemas';
import { copyText } from '../../lib/clipboard';
import { saveDraft, setSelfScore, submitQuiz } from '../../lib/progress';
import { quizReviewMarkdown } from '../../lib/review-markdown';
import type { Answers } from '../../lib/state-schema';
import { useAppState, useHydrated } from '../use-app-state';
import ManualCopyDialog from './ManualCopyDialog';
import { canSubmit, gradeQ1, missingAnswers, rubricScore, type RenderedQuiz } from './quiz-model';

interface NextLesson {
  number: number;
  title: string;
  /** null when the lesson is not written yet. */
  href: string | null;
}

interface Props {
  slug: string;
  lessonTitle: string;
  lessonUrl: string;
  quiz: RenderedQuiz;
  next?: NextLesson | undefined;
}

const DRAFT_DELAY_MS = 400;

function Html({ html, className }: { html: string; className?: string }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function Quiz({ slug, lessonTitle, lessonUrl, quiz, next }: Props) {
  const state = useAppState();
  // Until React owns the form, input would be lost: keep controls disabled.
  const hydrated = useHydrated();
  const submitted = state.lessons[slug]?.submitted;
  // Local edits win; until the first edit, show the saved draft (loaded after hydration).
  const [edited, setEdited] = useState<Answers | null>(null);
  const answers: Answers = edited ?? state.lessons[slug]?.draft ?? {};
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  const [manualText, setManualText] = useState<string | null>(null);
  const draftTimer = useRef<number | undefined>(undefined);
  const pendingDraft = useRef<Answers | null>(null);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const id = useId();

  // Save a draft still waiting on the debounce when the page goes away (reload, close, app switch).
  useEffect(() => {
    const flush = (): void => {
      window.clearTimeout(draftTimer.current);
      const pending = pendingDraft.current;
      pendingDraft.current = null;
      if (pending) saveDraft(slug, pending);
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
  }, [slug]);

  function update(patch: Answers): void {
    const merged = { ...answers, ...patch };
    setEdited(merged);
    pendingDraft.current = merged;
    window.clearTimeout(draftTimer.current);
    draftTimer.current = window.setTimeout(() => {
      pendingDraft.current = null;
      saveDraft(slug, merged);
    }, DRAFT_DELAY_MS);
  }

  function submit(): void {
    if (!canSubmit(answers)) return;
    window.clearTimeout(draftTimer.current);
    pendingDraft.current = null;
    submitQuiz(slug, { q1: answers.q1, q2: answers.q2.trim(), q3: answers.q3.trim() });
    requestAnimationFrame(() => resultsHeading.current?.focus());
  }

  async function copyForReview(): Promise<void> {
    if (!submitted) return;
    const markdown = quizReviewMarkdown({
      lessonTitle,
      lessonUrl: new URL(lessonUrl, window.location.origin).href,
      quiz,
      answers: submitted.answers,
      selfScore: submitted.selfScore,
    });
    const result = await copyText(markdown);
    if (result === 'copied') setCopyStatus('copied');
    else setManualText(markdown);
  }

  if (submitted) {
    const grade = gradeQ1(quiz, submitted.answers.q1);
    return (
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8" data-quiz-state="submitted">
        <h3 ref={resultsHeading} tabIndex={-1} className="text-lg font-semibold focus:outline-none">
          Your results
        </h3>

        <section aria-labelledby={`${id}-q1`} className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <h4 id={`${id}-q1`} className="font-semibold">
            Q1 · Trade-offs
          </h4>
          <Html html={quiz.html.q1Prompt} className="prose prose-sda max-w-none font-serif" />
          <p className={grade.correct ? 'text-success font-semibold' : 'text-danger font-semibold'}>
            {grade.correct ? 'Correct' : `Not quite: the answer is ${grade.correctId}`}
          </p>
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
            {quiz.q1.options.map((option) => {
              const chosen = option.id === submitted.answers.q1;
              return (
                <li
                  key={option.id}
                  className={`rounded-md border p-3 ${option.correct ? 'border-success bg-success-soft' : chosen ? 'border-danger bg-danger-soft' : 'border-border'}`}
                >
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-semibold">{option.id})</span>
                    <span dangerouslySetInnerHTML={{ __html: quiz.html.options[option.id].text }} />
                    {chosen && <span className="text-muted text-sm">(your answer)</span>}
                    {option.correct && (
                      <span className="text-success text-sm font-medium">(correct)</span>
                    )}
                  </p>
                  <div
                    data-explanation
                    className="text-muted mt-1 text-sm"
                    dangerouslySetInnerHTML={{ __html: quiz.html.options[option.id].why }}
                  />
                </li>
              );
            })}
          </ul>
        </section>

        <OpenResult
          label="Q2 · Production troubleshooting"
          promptHtml={quiz.html.q2Prompt}
          answer={submitted.answers.q2}
          modelHtml={quiz.html.q2Model}
          rubric={quiz.q2.rubric}
          rubricHtml={quiz.html.q2Rubric}
          checked={submitted.selfScore.q2}
          onChange={(ids) => {
            setSelfScore(slug, 'q2', ids);
          }}
        />
        <OpenResult
          label="Q3 · Design decision"
          promptHtml={quiz.html.q3Prompt}
          answer={submitted.answers.q3}
          modelHtml={quiz.html.q3Model}
          rubric={quiz.q3.rubric}
          rubricHtml={quiz.html.q3Rubric}
          checked={submitted.selfScore.q3}
          onChange={(ids) => {
            setSelfScore(slug, 'q3', ids);
          }}
        />

        <div className="border-border flex flex-wrap items-center gap-3 border-t pt-5">
          <button
            type="button"
            onClick={() => void copyForReview()}
            className="bg-accent text-accent-fg rounded-md px-4 py-2 text-sm font-medium"
          >
            Copy for review
          </button>
          <p role="status" className="text-muted text-sm">
            {copyStatus === 'copied'
              ? 'Copied. Paste it into a chat with Claude for grading.'
              : 'Copies the questions, your answers and the rubric as Markdown.'}
          </p>
        </div>

        {next && (
          <p className="bg-accent-soft rounded-md p-4 text-sm" data-unlock-banner>
            {next.href ? (
              <a href={next.href} className="text-accent font-medium underline underline-offset-2">
                Lesson {next.number} unlocked: {next.title}
              </a>
            ) : (
              <>
                Lesson {next.number} unlocked: {next.title}. It arrives in a later phase.
              </>
            )}
          </p>
        )}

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

  const missing = missingAnswers(answers);
  return (
    <form
      className="grid grid-cols-[minmax(0,1fr)] gap-8"
      data-quiz-state="answering"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <p className="text-muted text-sm">
        Answer all three, then submit to see explanations, model answers and the rubric. Your drafts
        are saved as you type.
      </p>

      <fieldset
        className="grid grid-cols-[minmax(0,1fr)] gap-3"
        aria-describedby={`${id}-q1-prompt`}
      >
        <legend className="mb-1 font-semibold">Q1 · Trade-offs</legend>
        <div
          id={`${id}-q1-prompt`}
          className="prose prose-sda max-w-none font-serif"
          dangerouslySetInnerHTML={{ __html: quiz.html.q1Prompt }}
        />
        {quiz.q1.options.map((option) => (
          <label
            key={option.id}
            className="border-border has-checked:border-accent has-checked:bg-accent-soft flex cursor-pointer items-start gap-3 rounded-md border p-3"
          >
            <input
              type="radio"
              name={`${id}-q1`}
              value={option.id}
              checked={answers.q1 === option.id}
              disabled={!hydrated}
              onChange={() => {
                update({ q1: option.id });
              }}
              className="mt-1 accent-[var(--accent)]"
            />
            <span>
              <span className="font-semibold">{option.id}) </span>
              <span dangerouslySetInnerHTML={{ __html: quiz.html.options[option.id].text }} />
            </span>
          </label>
        ))}
      </fieldset>

      <OpenQuestion
        id={`${id}-q2`}
        label="Q2 · Production troubleshooting"
        promptHtml={quiz.html.q2Prompt}
        value={answers.q2 ?? ''}
        disabled={!hydrated}
        onChange={(value) => {
          update({ q2: value });
        }}
      />
      <OpenQuestion
        id={`${id}-q3`}
        label="Q3 · Design decision"
        promptHtml={quiz.html.q3Prompt}
        value={answers.q3 ?? ''}
        disabled={!hydrated}
        onChange={(value) => {
          update({ q3: value });
        }}
      />

      <div className="border-border flex flex-wrap items-center gap-3 border-t pt-5">
        <button
          type="submit"
          disabled={!hydrated || missing.length > 0}
          className="bg-accent text-accent-fg rounded-md px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
        >
          Submit answers
        </button>
        <p className="text-muted text-sm" aria-live="polite">
          {missing.length > 0 ? `Answer ${missing.join(', ')} to submit.` : 'Ready to submit.'}
        </p>
      </div>
    </form>
  );
}

function OpenQuestion(props: {
  id: string;
  label: string;
  promptHtml: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <h4 id={`${props.id}-label`} className="font-semibold">
        {props.label}
      </h4>
      <div
        id={`${props.id}-prompt`}
        className="prose prose-sda max-w-none font-serif"
        dangerouslySetInnerHTML={{ __html: props.promptHtml }}
      />
      <label htmlFor={`${props.id}-answer`} className="text-sm font-medium">
        Your answer
      </label>
      <textarea
        id={`${props.id}-answer`}
        aria-describedby={`${props.id}-prompt`}
        value={props.value}
        disabled={props.disabled}
        onChange={(event) => {
          props.onChange(event.target.value);
        }}
        rows={7}
        className="border-border bg-surface w-full resize-y rounded-md border p-3 text-sm leading-relaxed"
      />
    </div>
  );
}

function OpenResult(props: {
  label: string;
  promptHtml: string;
  answer: string;
  modelHtml: string;
  rubric: readonly RubricItem[];
  rubricHtml: Record<string, string>;
  checked: readonly string[];
  onChange: (ids: string[]) => void;
}) {
  const { earned, total } = rubricScore(props.rubric, props.checked);
  const checked = new Set(props.checked);
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <h4 className="font-semibold">{props.label}</h4>
      <Html html={props.promptHtml} className="prose prose-sda max-w-none font-serif" />
      <div className="border-border rounded-md border p-3">
        <p className="text-muted mb-1 text-sm font-medium">Your answer</p>
        <p className="text-sm whitespace-pre-wrap">{props.answer}</p>
      </div>
      <div className="bg-surface-2 rounded-md p-3" data-model-answer>
        <p className="text-muted mb-1 text-sm font-medium">Model answer</p>
        <Html html={props.modelHtml} className="prose prose-sda prose-sm max-w-none font-serif" />
      </div>
      <fieldset className="grid grid-cols-[minmax(0,1fr)] gap-2">
        <legend className="mb-1 text-sm font-medium">
          Rubric: tick what your answer covered{' '}
          <span className="text-muted" data-rubric-score>
            ({earned}/{total})
          </span>
        </legend>
        {props.rubric.map((item) => (
          <label key={item.id} className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={checked.has(item.id)}
              onChange={(event) => {
                const nextIds = props.rubric
                  .map((r) => r.id)
                  .filter((rid) => (rid === item.id ? event.target.checked : checked.has(rid)));
                props.onChange(nextIds);
              }}
              className="mt-1 accent-[var(--accent)]"
            />
            <span>
              <span
                dangerouslySetInnerHTML={{ __html: props.rubricHtml[item.id] ?? item.criterion }}
              />{' '}
              <span className="text-muted">({item.points} pt)</span>
            </span>
          </label>
        ))}
      </fieldset>
    </section>
  );
}
