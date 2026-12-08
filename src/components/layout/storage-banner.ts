import { $notice, $persistent, dismissNotice, initProgress } from '../../lib/progress';

initProgress();

const banner = document.querySelector<HTMLElement>('#storage-banner');
const persistMessage = banner?.querySelector<HTMLElement>('[data-persist-message]');
const notice = banner?.querySelector<HTMLElement>('[data-notice]');
const noticeText = notice?.querySelector<HTMLElement>('[data-notice-text]');

function render(): void {
  if (!banner || !persistMessage || !notice || !noticeText) return;
  const persistent = $persistent.get();
  const message = $notice.get();
  persistMessage.hidden = persistent;
  notice.hidden = message === null;
  noticeText.textContent = message ?? '';
  banner.hidden = persistent && message === null;
}

$persistent.subscribe(render);
$notice.subscribe(render);
notice?.querySelector('button')?.addEventListener('click', () => {
  dismissNotice();
});
