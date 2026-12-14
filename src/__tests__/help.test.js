import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HELP } from '../lib/help.js';

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? (f === '__tests__' ? [] : walk(p)) : /\.jsx$/.test(f) ? [p] : [];
  });

describe('ⓘ help texts', () => {
  const sources = walk('src').map((p) => readFileSync(p, 'utf8'));
  const prefixes =
    '(?:app|auth|bar|token|tab|filter|select|group|card|vis|prot|wf|sec|feat|topics|collab|file|pr|audit|modal|progress|report|undo|log|about)';
  const used = new Set();
  for (const src of sources) {
    for (const m of src.matchAll(new RegExp(`['"\`](${prefixes}\\.[A-Za-z]+)['"\`]`, 'g'))) used.add(m[1]);
  }

  it('has an entry for every help id used in the UI', () => {
    const missing = [...used].filter((id) => !HELP[id]);
    expect(missing).toEqual([]);
  });

  it('has a tab help entry for every tab id', () => {
    const app = readFileSync('src/App.jsx', 'utf8');
    for (const m of app.matchAll(/\{ id: '(\w+)', label/g)) expect(HELP[`tab.${m[1]}`], `tab.${m[1]}`).toBeTruthy();
  });

  it('every entry has a title and text', () => {
    for (const [id, e] of Object.entries(HELP)) {
      expect(e.title, id).toBeTruthy();
      expect(e.text, id).toBeTruthy();
    }
  });

  it('has no unused entries', () => {
    const templated = new Set(); // ids built from a template string, e.g. `tab.${id}`
    const unused = Object.keys(HELP).filter((id) => !used.has(id) && !id.startsWith('tab.') && !templated.has(id));
    expect(unused).toEqual([]);
  });
});
