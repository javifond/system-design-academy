// One shared tooltip for glossary terms and any other [data-tip] element. Hover (mouse), focus and tap show it;
// Escape, blur or leaving hide it. Contract: data-tip-title + data-tip on the trigger element.
const TOOLTIP_ID = 'term-tooltip';
const GAP = 6;
const MARGIN = 8;

const tooltip = document.createElement('div');
tooltip.id = TOOLTIP_ID;
tooltip.setAttribute('role', 'tooltip');
tooltip.className = 'term-tooltip';
tooltip.hidden = true;
const titleEl = document.createElement('strong');
const textEl = document.createElement('span');
tooltip.append(titleEl, textEl);
document.body.append(tooltip);

let active: HTMLElement | null = null;

function termFrom(target: EventTarget | null): HTMLElement | null {
  return target instanceof Element
    ? target.closest<HTMLElement>('[data-tip]:not([data-tip=""])')
    : null;
}

function position(term: HTMLElement): void {
  const anchor = term.getBoundingClientRect();
  const box = tooltip.getBoundingClientRect();
  const maxLeft = window.innerWidth - box.width - MARGIN;
  const left = Math.max(MARGIN, Math.min(anchor.left + anchor.width / 2 - box.width / 2, maxLeft));
  let top = anchor.bottom + GAP;
  if (top + box.height > window.innerHeight - MARGIN) top = anchor.top - box.height - GAP;
  tooltip.style.left = `${String(left + window.scrollX)}px`;
  tooltip.style.top = `${String(top + window.scrollY)}px`;
}

function show(term: HTMLElement): void {
  if (active === term) return;
  hide();
  active = term;
  titleEl.textContent = term.dataset['tipTitle'] ?? '';
  textEl.textContent = term.dataset['tip'] ?? '';
  tooltip.hidden = false;
  term.setAttribute('aria-describedby', TOOLTIP_ID);
  position(term);
}

function hide(): void {
  if (!active) return;
  active.removeAttribute('aria-describedby');
  active = null;
  tooltip.hidden = true;
}

document.addEventListener('pointerover', (event) => {
  const term = termFrom(event.target);
  if (term && event.pointerType === 'mouse') show(term);
});
document.addEventListener('pointerout', (event) => {
  if (event.pointerType !== 'mouse' || !active) return;
  if (termFrom(event.target) === active && termFrom(event.relatedTarget) !== active) hide();
});
document.addEventListener('focusin', (event) => {
  const term = termFrom(event.target);
  if (term) show(term);
});
document.addEventListener('focusout', (event) => {
  if (termFrom(event.target) === active) hide();
});
document.addEventListener('pointerdown', (event) => {
  if (active && termFrom(event.target) !== active) hide();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') hide();
});
window.addEventListener('resize', () => {
  if (active) position(active);
});
