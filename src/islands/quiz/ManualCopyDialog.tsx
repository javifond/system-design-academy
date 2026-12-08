import { useEffect, useId, useRef } from 'react';

interface Props {
  text: string;
  open: boolean;
  onClose: () => void;
}

/** Fallback when the clipboard is unavailable: show the Markdown pre-selected for manual copying. */
export default function ManualCopyDialog({ text, open, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Several islands on one page can each hold a dialog, so the heading id must be unique.
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      textareaRef.current?.select();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby={titleId}
      className="border-border bg-surface text-fg m-auto w-[min(40rem,calc(100vw-1.5rem))] rounded-lg border p-0 backdrop:bg-black/40"
    >
      <div className="grid gap-3 p-4">
        <h2 id={titleId} className="text-lg font-semibold">
          Copy your answers
        </h2>
        <p className="text-muted text-sm">
          This browser blocked clipboard access. The text below is selected: press Ctrl+C (or ⌘C) to
          copy it.
        </p>
        <textarea
          ref={textareaRef}
          readOnly
          value={text}
          aria-label="Review Markdown"
          className="border-border bg-surface-2 h-72 w-full resize-y rounded-md border p-3 font-mono text-xs"
          onFocus={(event) => {
            event.currentTarget.select();
          }}
        />
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="bg-accent text-accent-fg rounded-md px-4 py-2 text-sm font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}
