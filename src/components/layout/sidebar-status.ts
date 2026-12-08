// Marks each curriculum stop as done, open or locked from saved progress (both sidebars).
import { $state, initProgress, isSubmitted, isUnlocked } from '../../lib/progress';

type Status = 'done' | 'open' | 'locked';

const LABEL: Record<Status, string> = { done: 'completed', open: 'open', locked: 'locked' };

initProgress();

const stops = document.querySelectorAll<HTMLElement>('.route-stop[data-lesson-slug]');

$state.subscribe((state) => {
  for (const stop of stops) {
    const slug = stop.dataset['lessonSlug'];
    if (!slug) continue;
    const status: Status = isSubmitted(state, slug)
      ? 'done'
      : isUnlocked(state, slug)
        ? 'open'
        : 'locked';
    stop.dataset['status'] = status;
    const label = stop.querySelector<HTMLElement>('[data-status-label]');
    if (label) label.textContent = `, ${LABEL[status]}`;
  }
});
