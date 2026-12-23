/** One file's part of a unified diff. */
export interface PatchFile {
  path: string;
  /** The section's own text, header included. */
  text: string;
  /** Mode, rename and binary content: what can differ without a changed line. */
  meta: string;
  /** Added and removed lines, sign included, with how often each occurs. */
  lines: Map<string, number>;
}

/** Undo git's C-style quoting. The patch is latin1 text, so a byte is a character. */
function unquote(text: string): string {
  if (!text.startsWith('"')) return text;
  const escapes: Record<string, string> = {
    a: '\x07',
    b: '\b',
    t: '\t',
    n: '\n',
    v: '\v',
    f: '\f',
    r: '\r',
  };
  return text
    .slice(1, -1)
    .replace(/\\([0-7]{3}|.)/g, (_, code: string) =>
      code.length === 3 ? String.fromCharCode(parseInt(code, 8)) : (escapes[code] ?? code),
    );
}

function pathOf(header: string, details: readonly string[]): string {
  const rename = details.find((line) => line.startsWith('rename to '));
  let path: string;
  if (rename !== undefined) path = unquote(rename.slice('rename to '.length));
  // Without a rename both names are the same: `a/X b/X`, or `"a/X" "b/X"`.
  else path = unquote(header.slice((header.length + 1) / 2)).slice(2);
  return Buffer.from(path, 'latin1').toString('utf8');
}

function parseSection(text: string): PatchFile {
  const all = text.split('\n');
  const firstHunk = all.findIndex((line) => line.startsWith('@@ '));
  const details = firstHunk === -1 ? all.slice(1) : all.slice(1, firstHunk);
  const changed: string[] = [];
  for (const line of firstHunk === -1 ? [] : all.slice(firstHunk)) {
    if (line.startsWith('+') || line.startsWith('-')) changed.push(line);
    // "\ No newline at end of file" belongs to the line before it.
    else if (line.startsWith('\\') && changed.length > 0)
      changed.push(`${changed.pop() ?? ''}\n\\`);
  }
  const lines = new Map<string, number>();
  for (const line of changed) lines.set(line, (lines.get(line) ?? 0) + 1);
  return {
    path: pathOf((all[0] ?? '').slice('diff --git '.length), details),
    text,
    meta: details
      .filter((line) => !/^(index |similarity index |--- |\+\+\+ )/.test(line))
      .join('\n'),
    lines,
  };
}

/** Splits `git diff --binary -M` output, read as latin1, into its files. */
export function parsePatch(patch: string): PatchFile[] {
  // Inside a section every line starts with a space, +, -, \, @@ or a header word of its own.
  const sections = patch.split(/^(?=diff --git )/m).filter((section) => section !== '');
  if (sections.some((section) => !section.startsWith('diff --git '))) {
    throw new Error('not a git patch');
  }
  return sections.map(parseSection);
}

/** Lines present in exactly one of the two versions. */
export function changedLines(a: PatchFile | undefined, b: PatchFile | undefined): number {
  const keys = new Set([...(a?.lines.keys() ?? []), ...(b?.lines.keys() ?? [])]);
  let total = 0;
  for (const key of keys) total += Math.abs((a?.lines.get(key) ?? 0) - (b?.lines.get(key) ?? 0));
  return total;
}
