import { useEffect, useId, useRef, type ReactNode } from 'react';

interface Props {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  tone?: 'default' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

/** Modal confirmation built on <dialog>. Cancel has initial focus, so Enter never destroys data. */
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  tone = 'default',
  onConfirm,
  onCancel,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const confirmClass =
    tone === 'danger'
      ? 'rounded-md bg-danger px-4 py-2 text-sm font-medium text-danger-fg'
      : 'rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-fg';

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      className="border-border bg-surface text-fg m-auto w-[min(28rem,calc(100vw-1.5rem))] rounded-lg border p-0 backdrop:bg-black/40"
    >
      <div className="grid gap-3 p-5">
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        <div className="text-muted text-sm">{children}</div>
        <div className="mt-2 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="border-border rounded-md border px-4 py-2 text-sm font-medium"
          >
            Cancel
          </button>
          <button type="button" onClick={onConfirm} className={confirmClass}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
