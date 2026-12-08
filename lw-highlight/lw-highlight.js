import { html } from 'https://cdn.jsdelivr.net/gh/lit/dist@3/all/lit-all.min.js';

// The search backend wraps matched query words in <mark>…</mark> inside
// hit.title and hit.matchedPassage. The backend does NOT escape anything
// else, so these helpers never use innerHTML: the string is split on the
// mark tags and rendered as text nodes with a real <mark> element around
// the matched pieces. Anything that is not <mark>/</mark> stays plain text,
// exactly as the field was shown before highlighting existed.

const MARK_RE = /<mark>([\s\S]*?)<\/mark>/gi;
const STRAY_MARK_RE = /<\/?mark>/gi;

/** Plain text: every <mark> / </mark> tag removed, nothing else touched. */
export function stripMarks(value) {
  return String(value ?? '').replace(STRAY_MARK_RE, '');
}

/**
 * Splits into [{ text, mark }] segments. Unbalanced or nested tags never
 * leave literal "<mark>" text behind: a mark whose body holds another tag
 * collapses to one highlight, and a lone tag is dropped.
 */
export function parseMarks(value) {
  const src = String(value ?? '');
  const out = [];
  let last = 0;
  const push = (text, mark) => {
    const t = stripMarks(text);
    if (t) out.push({ text: t, mark });
  };
  for (const m of src.matchAll(MARK_RE)) {
    push(src.slice(last, m.index), false);
    push(m[1], true);
    last = m.index + m[0].length;
  }
  push(src.slice(last), false);
  return out;
}

/** Lit template: text nodes plus <mark> elements. */
export function renderMarks(value) {
  return parseMarks(value).map(s => (s.mark ? html`<mark>${s.text}</mark>` : s.text));
}

/** Same thing as DOM nodes, for code that builds elements by hand. */
export function markNodes(value) {
  return parseMarks(value).map(s => {
    if (!s.mark) return document.createTextNode(s.text);
    const el = document.createElement('mark');
    el.textContent = s.text;
    return el;
  });
}
