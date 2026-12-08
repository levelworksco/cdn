// Run: node --test lw-highlight/
// lw-highlight.js imports Lit from a CDN, so the pure helpers are loaded
// with that import stubbed out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('./lw-highlight.js', import.meta.url), 'utf8')
  .replace(/^import .*$/m, 'const html = (s, ...v) => ({ s, v });');
const mod = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const { parseMarks, stripMarks } = mod;

test('plain text', () => {
  assert.deepEqual(parseMarks('hello'), [{ text: 'hello', mark: false }]);
});
test('single mark', () => {
  assert.deepEqual(parseMarks('<mark>Search</mark> tips'),
    [{ text: 'Search', mark: true }, { text: ' tips', mark: false }]);
});
test('multiple marks', () => {
  assert.deepEqual(parseMarks('a <mark>b</mark> c <mark>d</mark>'), [
    { text: 'a ', mark: false }, { text: 'b', mark: true },
    { text: ' c ', mark: false }, { text: 'd', mark: true }]);
});
test('mark at start and end', () => {
  assert.deepEqual(parseMarks('<mark>a</mark>b<mark>c</mark>'), [
    { text: 'a', mark: true }, { text: 'b', mark: false }, { text: 'c', mark: true }]);
});
test('unbalanced tags leave no literal mark text', () => {
  for (const s of ['<mark>a', 'a</mark>', '</mark><mark>']) {
    assert.ok(parseMarks(s).every(p => !/<\/?mark>/i.test(p.text)), s);
  }
  assert.deepEqual(parseMarks('<mark>a'), [{ text: 'a', mark: false }]);
});
test('nested marks collapse to one highlight', () => {
  assert.deepEqual(parseMarks('<mark>a<mark>b</mark>c</mark>'), [
    { text: 'ab', mark: true }, { text: 'c', mark: false }]);
});
test('malicious input stays inert text, only the mark is highlighted', () => {
  const parts = parseMarks('<img src=x onerror=alert(1)><mark>a</mark>');
  assert.deepEqual(parts, [
    { text: '<img src=x onerror=alert(1)>', mark: false }, { text: 'a', mark: true }]);
  // never an element: callers render `text` as a text node only
});
test('mark tags with attributes are not treated as marks', () => {
  const parts = parseMarks('<mark onclick=x>a</mark>');
  assert.ok(parts.every(p => !p.mark));
});
test('stripMarks', () => {
  assert.equal(stripMarks('<mark>Search</mark> tips'), 'Search tips');
  assert.equal(stripMarks(null), '');
});
