export type Matcher = (path: string) => boolean;

/** One pattern of the spec's grammar (SPEC.md, "Pattern grammar") as a regular expression. */
function toRegExp(pattern: string): RegExp {
  let source = '';
  let i = 0;
  while (i < pattern.length) {
    if (pattern.startsWith('**/', i) && (i === 0 || pattern[i - 1] === '/')) {
      source += '(?:.*/)?';
      i += 3;
    } else if (pattern.startsWith('**', i)) {
      source += '.*';
      i += 2;
    } else {
      const char = pattern.charAt(i);
      if (char === '*') source += '[^/]*';
      else if (char === '?') source += '[^/]';
      else source += char.replace(/[\\^$.+()[\]{}|/]/, '\\$&');
      i += 1;
    }
  }
  return new RegExp(`^${source}$`, 'su');
}

/** A pattern list: a later `!pattern` removes what earlier patterns matched. */
export function matcher(patterns: readonly string[]): Matcher {
  const rules = patterns.map((pattern) => {
    const negated = pattern.startsWith('!');
    return { negated, regExp: toRegExp(negated ? pattern.slice(1) : pattern) };
  });
  return (path) =>
    rules.reduce((matched, { negated, regExp }) => {
      if (matched !== negated) return matched;
      return regExp.test(path) ? !negated : matched;
    }, false);
}
