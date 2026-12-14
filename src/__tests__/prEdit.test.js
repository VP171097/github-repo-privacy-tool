import { describe, expect, it } from 'vitest';
import { applyEdit, buildPattern, countMatches } from '../lib/prEdit.js';

const S = 'This PR was auto-generated - please ignore.';
const edit = (body, find, replace = '', opts = {}) => applyEdit(body, buildPattern({ find, ...opts }), replace, opts);

describe('PR description editing', () => {
  it('removes a sentence on its own line and keeps paragraphs tidy', () => {
    expect(edit(`Adds dark mode.\n\n${S}\n\nTested locally.`, S)).toBe('Adds dark mode.\n\nTested locally.');
  });

  it('removes an inline sentence without leaving a double space', () => {
    expect(edit(`Footer broken. ${S} Fixed now.`, S)).toBe('Footer broken. Fixed now.');
  });

  it('removes a sentence at the end of a line', () => {
    expect(edit(`Keep this. ${S}`, S)).toBe('Keep this.');
  });

  it('keeps indentation when the removed text starts a line', () => {
    expect(edit(`  ${S} Keep.`, S)).toBe('  Keep.');
  });

  it('handles CRLF bodies', () => {
    expect(edit(`Bumps packages.\r\n\r\n${S}\r\n\r\nSee changelog.`, S)).toBe('Bumps packages.\r\n\r\nSee changelog.');
  });

  it('removes the last line of the text', () => {
    expect(edit(`Adds the editor.\n\n${S}`, S)).toBe('Adds the editor.');
  });

  it('leaves text without a match untouched', () => {
    const body = 'Nothing to see.';
    expect(edit(body, S)).toBe(body);
  });

  it('matches a multi-line find across LF and CRLF', () => {
    expect(edit('a\r\nb\r\nc', 'a\nb', '', { tidy: false })).toBe('\r\nc');
  });

  it('is literal by default and supports $1 in regex mode', () => {
    expect(edit('cost $5', '$5', '$10')).toBe('cost $10');
    expect(edit('Issue #12', '#(\\d+)', 'GH-$1', { useRegex: true })).toBe('Issue GH-12');
  });

  it('honours case sensitivity', () => {
    expect(edit('Foo foo', 'foo', 'x', { caseSensitive: true })).toBe('Foo x');
    expect(edit('Foo foo', 'foo', 'x', { caseSensitive: false })).toBe('x x');
  });

  it('reports an invalid regex instead of throwing', () => {
    expect(buildPattern({ find: '(', useRegex: true }).error).toBeTruthy();
  });

  it('counts matches', () => {
    expect(countMatches('a a a', buildPattern({ find: 'a' }))).toBe(3);
  });

  it('does not tidy when replacing with text', () => {
    expect(edit('a  b', 'a', 'z')).toBe('z  b');
  });
});
