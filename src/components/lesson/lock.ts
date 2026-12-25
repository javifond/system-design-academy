// In strict order (a setting, off by default), locks the lesson article until the previous
// lesson's quiz is submitted.
// Client-side only: a study aid, not access control.
import { $state, initProgress, isUnlocked } from '../../lib/progress';

initProgress();

const article = document.querySelector<HTMLElement>('article[data-lesson-slug]');
const overlay = document.querySelector<HTMLElement>('[data-lock-overlay]');
const slug = article?.dataset['lessonSlug'];

if (article && overlay && slug) {
  $state.subscribe((state) => {
    const locked = !isUnlocked(state, slug);
    overlay.hidden = !locked;
    article.inert = locked;
    article.toggleAttribute('data-locked', locked);
  });
}
