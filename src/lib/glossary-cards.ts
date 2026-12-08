import type { GlossaryEntry } from '../data/schemas';

export interface CardSource {
  id: string;
  lesson: string;
  kind: 'term';
  /** Markdown. */
  front: string;
  /** Markdown. */
  back: string;
}

/** One review card per glossary entry: term on the front; expansion (if any) and definition on the back. */
export function glossaryCards(glossary: readonly GlossaryEntry[]): CardSource[] {
  return glossary.map((entry) => ({
    id: `g-${entry.id}`,
    lesson: entry.lesson,
    kind: 'term',
    front: entry.term,
    back: entry.expansion ? `**${entry.expansion}.** ${entry.definition}` : entry.definition,
  }));
}
