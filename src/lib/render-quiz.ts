import type { OptionId, Quiz } from '../data/schemas';
import type { RenderedQuiz } from '../islands/quiz/quiz-model';
import { renderMarkdown } from './markdown';

async function renderRubric(
  quiz: Quiz,
  question: 'q2' | 'q3',
  source: string,
): Promise<Record<string, string>> {
  const entries = await Promise.all(
    quiz[question].rubric.map(async (item) => [
      item.id,
      await renderMarkdown(item.criterion, {
        source: `${source}.${question}.rubric.${item.id}`,
        inline: true,
      }),
    ]),
  );
  return Object.fromEntries(entries) as Record<string, string>;
}

/** Renders every quiz string through the glossary pipeline at build time. */
export async function renderQuiz(quiz: Quiz, source: string): Promise<RenderedQuiz> {
  const md = (text: string, part: string, inline = false) =>
    renderMarkdown(text, { source: `${source}.${part}`, inline });

  const options = Object.fromEntries(
    await Promise.all(
      quiz.q1.options.map(async (option) => [
        option.id,
        {
          text: await md(option.text, `q1.${option.id}.text`, true),
          why: await md(option.why, `q1.${option.id}.why`),
        },
      ]),
    ),
  ) as Record<OptionId, { text: string; why: string }>;

  return {
    ...quiz,
    html: {
      q1Prompt: await md(quiz.q1.prompt, 'q1.prompt'),
      options,
      q2Prompt: await md(quiz.q2.prompt, 'q2.prompt'),
      q2Model: await md(quiz.q2.modelAnswer, 'q2.modelAnswer'),
      q2Rubric: await renderRubric(quiz, 'q2', source),
      q3Prompt: await md(quiz.q3.prompt, 'q3.prompt'),
      q3Model: await md(quiz.q3.modelAnswer, 'q3.modelAnswer'),
      q3Rubric: await renderRubric(quiz, 'q3', source),
    },
  };
}
