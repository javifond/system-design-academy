import type { Mock } from '../data/schemas';
import { renderMarkdown } from './markdown';

export interface RenderedMock {
  mock: Mock;
  html: {
    prompt: string;
    scale: string | null;
    guidance: Record<string, string>;
    rubric: Record<string, string>;
    followUps: string[];
  };
}

/** Renders a mock prompt's text through the glossary pipeline at build time. */
export async function renderMock(mock: Mock): Promise<RenderedMock> {
  const source = `mocks/${mock.id}`;
  const md = (text: string, part: string, inline = false) =>
    renderMarkdown(text, { source: `${source}.${part}`, inline });
  const record = async <T extends { id: string }>(
    items: readonly T[],
    pick: (item: T) => string,
    part: string,
  ) =>
    Object.fromEntries(
      await Promise.all(
        items.map(async (item) => [item.id, await md(pick(item), `${part}.${item.id}`, true)]),
      ),
    ) as Record<string, string>;

  return {
    mock,
    html: {
      prompt: await md(mock.prompt, 'prompt'),
      scale: mock.scale ? await md(mock.scale, 'scale') : null,
      guidance: await record(mock.phases, (phase) => phase.guidance, 'phases'),
      rubric: await record(mock.rubric, (item) => item.criterion, 'rubric'),
      followUps: await Promise.all(
        mock.followUps.map((q, i) => md(q, `followUps.${String(i)}`, true)),
      ),
    },
  };
}
