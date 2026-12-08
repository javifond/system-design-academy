// Renders .mermaid-diagram containers (from remark-mermaid) lazily, themed from CSS tokens.
// Mermaid is only downloaded when a diagram nears the viewport; diagrams re-render on theme change.
import { THEME_EVENT } from '../layout/theme';

type Mermaid = (typeof import('mermaid'))['default'];

// Mermaid draws labels at 14–16 px at natural size; never shrink below 3/4 of it (12 px text).
const MIN_SCALE = 0.75;

const diagrams = [...document.querySelectorAll<HTMLElement>('.mermaid-diagram')];

if (diagrams.length > 0) {
  let loading: Promise<Mermaid> | null = null;
  let counter = 0;
  const load = (): Promise<Mermaid> => (loading ??= import('mermaid').then((m) => m.default));

  const token = (name: string): string =>
    getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  const render = async (el: HTMLElement): Promise<void> => {
    const mermaid = await load();
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'base',
      fontFamily: "'IBM Plex Sans', ui-sans-serif, sans-serif",
      // Narrower actor boxes and gaps (defaults 150 and 50) let a five-actor sequence fit the column.
      sequence: { width: 120, actorMargin: 30 },
      themeVariables: {
        background: token('--surface'),
        primaryColor: token('--surface-2'),
        primaryTextColor: token('--fg'),
        primaryBorderColor: token('--border'),
        secondaryColor: token('--accent-soft'),
        tertiaryColor: token('--surface'),
        lineColor: token('--muted'),
        textColor: token('--fg'),
        actorBkg: token('--surface-2'),
        actorBorder: token('--border'),
        actorTextColor: token('--fg'),
        signalColor: token('--fg'),
        signalTextColor: token('--fg'),
        noteBkgColor: token('--warn-soft'),
        noteTextColor: token('--fg'),
        noteBorderColor: token('--border'),
      },
    });
    counter += 1;
    try {
      const { svg } = await mermaid.render(
        `mermaid-${String(counter)}`,
        el.dataset['source'] ?? '',
      );
      el.innerHTML = `<div class="mermaid-scroll" role="region" aria-label="Diagram, scrollable" tabindex="0">${svg}</div>`;
      // Mermaid scales the SVG down to the box width, which shrinks wide diagrams until the labels are
      // unreadable. Stop at MIN_SCALE and let the box scroll instead.
      const graphic = el.querySelector<SVGSVGElement>('svg');
      const natural = Number.parseFloat(graphic?.style.maxWidth ?? '');
      if (graphic && Number.isFinite(natural))
        graphic.style.minWidth = `${String(Math.round(natural * MIN_SCALE))}px`;
      el.dataset['rendered'] = 'true';
    } catch {
      el.dataset['rendered'] = 'error';
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (entry.target instanceof HTMLElement) void render(entry.target);
      }
    },
    { rootMargin: '200px' },
  );
  for (const diagram of diagrams) observer.observe(diagram);

  document.addEventListener(THEME_EVENT, () => {
    for (const diagram of diagrams) {
      if (diagram.dataset['rendered'] === 'true') void render(diagram);
    }
  });
}
