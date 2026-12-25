import type { AppState } from './state-schema';

export interface DeckCard {
  id: string;
  lesson: string;
  /** Rendered HTML. */
  front: string;
  /** Rendered HTML. */
  back: string;
  kind: 'concept' | 'number' | 'trade-off' | 'term';
}

type Records = AppState['cards'];

/** Cards from lessons whose quiz has been submitted. An open lesson does not add its cards. */
export function cardsForState(all: readonly DeckCard[], state: AppState): DeckCard[] {
  return all.filter((card) => state.lessons[card.lesson]?.submitted !== undefined);
}

/** Due cards (oldest first) and never-reviewed cards (content order). Unknown record ids are ignored. */
export function dueQueue(
  cards: readonly DeckCard[],
  records: Records,
  today: string,
): { due: DeckCard[]; fresh: DeckCard[] } {
  const due: { card: DeckCard; date: string }[] = [];
  const fresh: DeckCard[] = [];
  for (const card of cards) {
    const record = records[card.id];
    if (!record) fresh.push(card);
    else if (record.due <= today) due.push({ card, date: record.due });
  }
  due.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return { due: due.map((d) => d.card), fresh };
}

export function nextDueDate(
  cards: readonly DeckCard[],
  records: Records,
  today: string,
): string | undefined {
  let next: string | undefined;
  for (const card of cards) {
    const due = records[card.id]?.due;
    if (due !== undefined && due > today && (next === undefined || due < next)) next = due;
  }
  return next;
}
