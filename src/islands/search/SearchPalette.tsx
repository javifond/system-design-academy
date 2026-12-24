import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { href } from '../../lib/url';
import type { PagefindApi } from './pagefind-types';
import { OPEN_SEARCH_EVENT, isSearchShortcut } from './shortcut';

const MAX_RESULTS = 8;

interface Result {
  id: string;
  url: string;
  title: string;
  type: string | undefined;
  /** The course a lesson or cheatsheet belongs to; shared pages have none. */
  course: string | undefined;
  heading: string | undefined;
  excerpt: string;
}

type Status = 'idle' | 'loading' | 'ready' | 'unavailable';

/** Opens a search result here, or in a new tab with Cmd or Ctrl held. */
function openResult(url: string, newTab: boolean): void {
  if (newTab) window.open(url, '_blank', 'noopener');
  else window.location.assign(url);
}

let pagefindPromise: Promise<PagefindApi> | null = null;

function loadPagefind(): Promise<PagefindApi> {
  pagefindPromise ??= (
    import(/* @vite-ignore */ href('/pagefind/pagefind.js')) as Promise<PagefindApi>
  ).then(async (api) => {
    await api.init();
    return api;
  });
  pagefindPromise.catch(() => {
    pagefindPromise = null; // allow a retry after a later build
  });
  return pagefindPromise;
}

export default function SearchPalette() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Result[]>([]);
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState<Status>('idle');
  const id = useId();

  useEffect(() => {
    const openSearch = () => {
      returnFocus.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setOpen(true);
      setStatus((current) => (current === 'ready' ? current : 'loading'));
      loadPagefind().then(
        () => {
          setStatus('ready');
        },
        () => {
          setStatus('unavailable');
        },
      );
    };
    const onKey = (event: KeyboardEvent) => {
      if (!isSearchShortcut(event)) return;
      event.preventDefault();
      openSearch();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener(OPEN_SEARCH_EVENT, openSearch);
    document.documentElement.dataset['searchReady'] = '';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener(OPEN_SEARCH_EVENT, openSearch);
      delete document.documentElement.dataset['searchReady'];
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      inputRef.current?.select();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const term = query.trim();

  useEffect(() => {
    if (status !== 'ready' || term === '') return;
    const controller = new AbortController();
    const stale = () => controller.signal.aborted;
    void (async () => {
      const api = await loadPagefind();
      const search = await api.debouncedSearch(term, {}, 200);
      if (!search || stale()) return;
      const data = await Promise.all(search.results.slice(0, MAX_RESULTS).map((r) => r.data()));
      if (stale()) return;
      setResults(
        data.map((d, i) => {
          const sub = d.sub_results.find((entry) => entry.title && entry.title !== d.meta.title);
          return {
            id: `${id}-r${String(i)}`,
            url: sub?.url ?? d.url,
            title: d.meta.title ?? d.url,
            type: d.meta.type,
            course: d.meta.course,
            heading: sub?.title,
            excerpt: sub?.excerpt ?? d.excerpt,
          };
        }),
      );
      setActive(0);
    })();
    return () => {
      controller.abort();
    };
  }, [term, status, id]);

  // Results for an emptied query are stale: hide them without a state update.
  const shown = term === '' ? [] : results;

  function onClosed(): void {
    setOpen(false);
    returnFocus.current?.focus();
  }

  function onInputKey(event: ReactKeyboardEvent<HTMLInputElement>): void {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (shown.length === 0) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => (i + step + shown.length) % shown.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = shown[active];
      if (target) openResult(target.url, event.metaKey || event.ctrlKey);
    }
  }

  const listId = `${id}-list`;
  const activeId = shown[active]?.id;

  return (
    // Esc already closes the dialog from the keyboard; a click on the backdrop (the dialog element
    // itself, outside the panel) is the pointer and touch equivalent.
    // eslint-disable-next-line jsx-a11y-x/click-events-have-key-events, jsx-a11y-x/no-noninteractive-element-interactions
    <dialog
      ref={dialogRef}
      aria-label="Search"
      className="search-dialog"
      onClose={onClosed}
      onClick={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <div className="search-panel">
        <div className="search-bar">
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-label="Search lessons and glossary"
            aria-expanded={shown.length > 0}
            aria-controls={listId}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
            placeholder="Search lessons and glossary"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
            }}
            onKeyDown={onInputKey}
            className="search-input"
          />
          <button
            type="button"
            className="search-close"
            aria-label="Close search"
            onClick={() => {
              setOpen(false);
            }}
          >
            Close
          </button>
        </div>
        <div id={listId} role="listbox" aria-label="Results" className="search-results">
          {shown.map((result, i) => (
            // Each option is the link itself (ARIA in HTML allows role="option" on <a href>), so
            // nothing is nested and clicks, middle-clicks, Shift-clicks and "Copy link" are the
            // browser's own. Focus stays in the input: its arrows move, its Enter opens.
            <a
              key={result.id}
              id={result.id}
              href={result.url}
              role="option"
              tabIndex={-1}
              aria-selected={i === active}
              className="search-result"
              onMouseEnter={() => {
                setActive(i);
              }}
            >
              <span className="search-result-body">
                <span className="search-result-title">
                  {result.title}
                  {result.type && (
                    <span className="search-result-type">
                      {[result.course, result.type].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </span>
                {result.heading && <span className="search-result-heading">{result.heading}</span>}
                <span
                  className="search-result-excerpt"
                  dangerouslySetInnerHTML={{ __html: result.excerpt }}
                />
              </span>
            </a>
          ))}
        </div>
        <p className="search-status" role="status">
          {status === 'unavailable' ? (
            <>
              Search index not built yet. Run <code>pnpm build</code>.
            </>
          ) : status === 'loading' ? (
            'Loading search…'
          ) : term === '' ? (
            'Type to search lessons and the glossary. ↑ ↓ to move, Enter to open, Esc to close.'
          ) : shown.length === 0 ? (
            `No matches for “${term}”.`
          ) : (
            `${String(shown.length)} result${shown.length === 1 ? '' : 's'}`
          )}
        </p>
      </div>
    </dialog>
  );
}
