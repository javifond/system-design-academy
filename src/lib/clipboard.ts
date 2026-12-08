type ClipboardLike = Pick<Clipboard, 'writeText'>;

function defaultClipboard(): ClipboardLike | undefined {
  return typeof navigator === 'undefined' ? undefined : navigator.clipboard;
}

/** Copies text; 'manual' means the caller should show the text for the user to copy themselves. */
export async function copyText(
  text: string,
  clipboard: ClipboardLike | undefined = defaultClipboard(),
): Promise<'copied' | 'manual'> {
  if (!clipboard) return 'manual';
  try {
    await clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'manual';
  }
}
