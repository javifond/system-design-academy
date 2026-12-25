import { useId, useState, type ChangeEvent } from 'react';
import { exportState, importState } from '../../lib/export-import';
import { $state, replaceState, resetState, updateSettings } from '../../lib/progress';
import type { AppState, Settings } from '../../lib/state-schema';
import { useAppState, useHydrated } from '../use-app-state';
import ConfirmDialog from './ConfirmDialog';

/** Progress exports are a few KB; anything this large is not one. */
const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

const THEMES: { value: Settings['theme']; label: string }[] = [
  { value: 'system', label: 'Match system' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const buttonClass =
  'rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium hover:border-accent';

export default function SettingsPanel() {
  const state = useAppState();
  // Controls stay disabled until React owns them, so early clicks are not silently lost.
  const hydrated = useHydrated();
  const id = useId();
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<AppState | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [status, setStatus] = useState('');

  function exportProgress(): void {
    const { filename, json } = exportState($state.get());
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
    setStatus(`Downloaded ${filename}.`);
  }

  async function chooseImport(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = ''; // let the same file be chosen again
    if (!file) return;
    setStatus('');
    if (file.size > MAX_IMPORT_BYTES) {
      setImportError('That file is too large to be a progress export.');
      return;
    }
    const result = importState(await file.text());
    if (!result.ok) {
      setImportError(result.error);
      return;
    }
    setImportError(null);
    setPendingImport(result.state);
  }

  return (
    <div className="grid gap-8">
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-4">
          <span id={`${id}-strict`} className="font-medium">
            Strict order
          </span>
          <button
            type="button"
            role="switch"
            disabled={!hydrated}
            aria-checked={state.settings.strictOrder ?? false}
            aria-labelledby={`${id}-strict`}
            aria-describedby={`${id}-strict-help`}
            onClick={() => {
              updateSettings({ strictOrder: !state.settings.strictOrder });
            }}
            className="switch"
          >
            <span className="switch-thumb" aria-hidden="true" />
          </button>
        </div>
        <p id={`${id}-strict-help`} className="text-muted text-sm">
          Lock each lesson until you have finished the quiz of the one before it.
        </p>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 font-medium">Theme</legend>
        <div className="flex flex-wrap gap-2">
          {THEMES.map((theme) => (
            <label
              key={theme.value}
              className="border-border has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-focus flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm has-focus-visible:outline-2"
            >
              <input
                type="radio"
                name={`${id}-theme`}
                value={theme.value}
                checked={state.settings.theme === theme.value}
                disabled={!hydrated}
                onChange={() => {
                  updateSettings({ theme: theme.value });
                }}
                className="accent-[var(--accent)]"
              />
              {theme.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-3">
        <h3 className="font-medium">Your data</h3>
        <p className="text-muted text-sm">
          Progress lives only in this browser. Export it to back it up or move it to another device.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={buttonClass}
            onClick={exportProgress}
            disabled={!hydrated}
          >
            Export progress
          </button>
          <label
            className={`${buttonClass} has-focus-visible:outline-focus cursor-pointer has-focus-visible:outline-2`}
          >
            Import progress
            <input
              type="file"
              accept="application/json,.json"
              disabled={!hydrated}
              className="sr-only"
              onChange={(event) => void chooseImport(event)}
            />
          </label>
          <button
            type="button"
            className="border-danger text-danger hover:bg-danger-soft rounded-md border px-4 py-2 text-sm font-medium"
            disabled={!hydrated}
            onClick={() => {
              setConfirmReset(true);
            }}
          >
            Reset progress
          </button>
        </div>
        {importError && (
          <p role="alert" className="bg-danger-soft text-danger rounded-md px-3 py-2 text-sm">
            {importError}
          </p>
        )}
        <p role="status" className="text-muted text-sm">
          {status}
        </p>
      </div>

      <ConfirmDialog
        open={pendingImport !== null}
        title="Replace your current progress?"
        confirmLabel="Replace progress"
        tone="danger"
        onCancel={() => {
          setPendingImport(null);
        }}
        onConfirm={() => {
          if (pendingImport) replaceState(pendingImport);
          setPendingImport(null);
          setStatus('Progress imported.');
        }}
      >
        Your quiz answers, settings and flashcard history in this browser will be overwritten by the
        file.
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmReset}
        title="Reset all progress?"
        confirmLabel="Reset progress"
        tone="danger"
        onCancel={() => {
          setConfirmReset(false);
        }}
        onConfirm={() => {
          resetState();
          setConfirmReset(false);
          setImportError(null);
          setStatus('Progress reset.');
        }}
      >
        This deletes your quiz answers, settings and flashcard history in this browser. Export first
        if you might want them back.
      </ConfirmDialog>
    </div>
  );
}
