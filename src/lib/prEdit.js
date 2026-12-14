// Pure helpers for find & replace inside pull request descriptions.

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Build the search pattern. Returns { regex } (null when nothing to find) or { error }.
 * In plain-text mode, line breaks in the search text match both \n and \r\n.
 */
export function buildPattern({ find, useRegex = false, caseSensitive = true }) {
  if (!find) return { regex: null };
  try {
    const source = useRegex ? find : find.split(/\r?\n/).map(escapeRegExp).join('\\r?\\n');
    return { regex: new RegExp(source, caseSensitive ? 'g' : 'gi') };
  } catch (e) {
    return { error: e.message };
  }
}

function collectMatches(body, regex) {
  const re = new RegExp(regex.source, regex.flags);
  const matches = [];
  let m;
  while ((m = re.exec(body)) !== null) {
    if (m[0].length === 0) {
      re.lastIndex++;
      continue;
    }
    matches.push({ start: m.index, end: m.index + m[0].length });
  }
  return matches;
}

/** Remove the matched ranges and tidy up the whitespace they leave behind. */
function removeTidy(body, matches) {
  let out = body;
  for (let i = matches.length - 1; i >= 0; i--) {
    let { start: s, end: e } = matches[i];
    const origS = s;
    const origE = e;
    while (s > 0 && (out[s - 1] === ' ' || out[s - 1] === '\t')) s--;
    while (e < out.length && (out[e] === ' ' || out[e] === '\t')) e++;

    const lineStart = s === 0 || out[s - 1] === '\n';
    const atCr = out[e] === '\r' && out[e + 1] === '\n';
    const lineEnd = e === out.length || out[e] === '\n' || atCr;

    if (lineStart && lineEnd) {
      // The whole line disappears (including its line break).
      let cut = e;
      if (atCr) cut = e + 2;
      else if (out[e] === '\n') cut = e + 1;
      else if (s > 0) {
        // last line of the text: also drop the preceding line break
        s = out[s - 2] === '\r' ? s - 2 : s - 1;
      }
      let prefix = out.slice(0, s);
      let suffix = out.slice(cut);
      if (suffix === '') {
        // Nothing follows any more: drop the blank lines the removed text left at the end.
        prefix = prefix.replace(/(?:\r?\n)+$/, '');
      } else {
        // Never leave more than one blank line where the removed line used to be.
        const eol = out.includes('\r\n') ? '\r\n' : '\n';
        const count = (text) => (text.match(/\n/g) || []).length;
        const trailing = count(prefix.match(/(?:\r?\n)*$/)[0]);
        const leading = count(suffix.match(/^(?:\r?\n)*/)[0]);
        if (trailing + leading > 2) {
          suffix = suffix.replace(/^(?:\r?\n)*/, eol.repeat(Math.max(0, 2 - trailing)));
        }
      }
      out = prefix + suffix;
    } else if (lineStart) {
      // Keep the indentation, drop the spaces after the removed text.
      out = out.slice(0, origS) + out.slice(e);
    } else if (lineEnd) {
      out = out.slice(0, s) + out.slice(origE);
    } else {
      const bothSides = s < origS && e > origE;
      out = out.slice(0, s) + (bothSides ? ' ' : '') + out.slice(e);
    }
  }
  return out;
}

/**
 * Apply find/replace to a PR description.
 * - Removing (empty replacement) with tidy=true also fixes leftover spaces / empty lines.
 * - In regex mode the replacement may use $1, $& etc.; in plain mode it is literal.
 */
export function applyEdit(body, pattern, replacement = '', { useRegex = false, tidy = true } = {}) {
  if (!pattern || !pattern.regex) return body;
  if (replacement === '' && tidy) {
    return removeTidy(body, collectMatches(body, pattern.regex));
  }
  const withEol = body.includes('\r\n') ? replacement.replace(/\r?\n/g, '\r\n') : replacement;
  return body.replace(pattern.regex, useRegex ? withEol : () => withEol);
}

/** Count how many places in the text match. */
export function countMatches(body, pattern) {
  if (!pattern || !pattern.regex) return 0;
  return collectMatches(body, pattern.regex).length;
}
