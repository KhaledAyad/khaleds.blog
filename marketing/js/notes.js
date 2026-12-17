// Notes on any lesson screen: a button at the top of every screen, a box that saves as you type, and one page with them all.
import { h, svg } from './dom.js'; import * as store from './store.js';
const KIND = { cover: 'Cover', say: 'Reading', evidence: 'Reading', recap: 'Recap', worked: 'Worked example', lab: 'Lab', decision: 'Decision', do: 'Your plan', recall: 'Warm-up' };
export const kindOf = type => KIND[type] || 'Question';
// Which screen, in words. "Question 3" is the third question in that lesson; a kind that appears once has no number.
export function screenName(slides, i) { if (i < 0) return 'Warm-up'; const k = kindOf(slides[i]?.type), same = slides.flatMap((s, j) => (kindOf(s.type) === k ? [j] : [])); return same.length > 1 ? `${k} ${same.indexOf(i) + 1}` : k; }
const low = s => s.charAt(0).toLowerCase() + s.slice(1);
export const place = (n, where) => `lesson ${n}, ${low(where)}`;
export const screenLink = x => `#/lesson/${x.n}/${x.i < 0 ? 'warm' : x.i}`;
const some = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
// A heading to remember the screen by, cut short at a word.
export const shortTitle = (t, max = 120) => { t = String(t || '').replace(/\*+/g, '').replace(/\s+/g, ' ').trim(); return t.length > max ? t.slice(0, t.lastIndexOf(' ', max - 3) > 40 ? t.lastIndexOf(' ', max - 3) : max - 3) + '...' : t; };

// Every note as plain text, lesson by lesson, for pasting anywhere.
export function plainText(list, all = store.notes(), when = new Date()) {
  const by = new Map(); for (const x of all) { if (!by.has(x.n)) by.set(x.n, []); by.get(x.n).push(x); }
  const head = `Your notes from Marketing, Properly, ${when.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`;
  return [head, ...[...by].map(([n, xs]) => [`Lesson ${n}. ${list.find(l => l.n === n)?.title || ''}`.trim(), ...xs.map(x => `${x.where}${x.title ? ': ' + x.title : ''}\n${x.text.trim()}`)].join('\n\n'))].join('\n\n\n') + '\n';
}

const icon = d => svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, svg('path', { d }));
const PEN = 'M4.5 19.5l1.2-4.6L15.4 5.2a2.1 2.1 0 0 1 3 0l.4.4a2.1 2.1 0 0 1 0 3L9.1 18.3z M13.4 7.2l3.4 3.4';
// Once opened, the box follows you from screen to screen, and through a reload, until you close it.
const OPEN = 'mp:notes-open', isOpen = () => { try { return sessionStorage.getItem(OPEN) === '1'; } catch { return false; } }, keep = on => { try { on ? sessionStorage.setItem(OPEN, '1') : sessionStorage.removeItem(OPEN); } catch { /* private mode */ } };

// The button for the top bar and the box it opens. show() is called with each new screen.
export function notesTool() {
  const id = 'notes-' + Math.random().toString(36).slice(2, 8), dot = h('i.dot', { hidden: true });
  const btn = h('button.icon.noteb', { type: 'button', 'aria-expanded': 'false', 'aria-controls': id, title: 'Note on this screen' }, icon(PEN), dot);
  const panel = h('section.notes', { id, hidden: true, 'aria-label': 'Your note on this screen' }); let at = null;
  const mark = () => { const k = at ? store.notesOn(at.n, at.i).length : 0; dot.hidden = !k; btn.setAttribute('aria-label', k ? `Note on this screen, ${k} saved` : 'Write a note on this screen'); };
  const state = open => { panel.hidden = !open; btn.setAttribute('aria-expanded', String(open)); };
  const close = () => { keep(false); state(false); btn.focus({ preventScroll: true }); };
  btn.onclick = () => { if (!panel.hidden) return close(); keep(true); state(true); draw(); panel.querySelector('textarea')?.focus(); };
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  function draw() {
    if (!at) return; const here = place(at.n, at.where), mine = store.notesOn(at.n, at.i), items = mine.length ? mine : [{ id: store.newNoteId(), text: '' }];
    const say = h('p.hint.notes-say', { role: 'status' }, mine.length ? 'Saved.' : '');
    panel.replaceChildren(h('div.notes-in', null, items.map((x, k) => block(x, k, items.length, here, say)), h('div.notes-foot', null, say, h('a', { href: '#/notes' }, 'All your notes'), h('button.btn.small.quiet', { type: 'button', onclick: close }, 'Close'))));
  }
  function block(x, k, of, here, say) {
    const tid = `${id}-${k}`, ta = h('textarea', { id: tid, rows: 3, placeholder: 'Type a note. It saves as you go.' }), del = h('button.btn.small.quiet', { type: 'button', hidden: !x.text.trim() }, 'Delete'); let gone = null; ta.value = x.text;
    ta.addEventListener('input', () => { gone = null; del.textContent = 'Delete'; store.writeNote(x.id, at, ta.value); del.hidden = !ta.value.trim(); say.textContent = ta.value.trim() ? 'Saved.' : ''; });
    del.onclick = () => { if (gone == null) { gone = ta.value; store.removeNote(x.id); ta.value = ''; del.textContent = 'Undo'; say.textContent = 'Note deleted.'; } else { store.writeNote(x.id, at, gone); ta.value = gone; gone = null; del.textContent = 'Delete'; say.textContent = 'Note put back.'; } };
    return h('div.notes-b', null, h('div.notes-top', null, h('label', { for: tid }, of > 1 ? `Note ${k + 1} of ${of} on ${here}` : `Note on ${here}`), del), ta);
  }
  const off = store.onChange(() => { mark(); if (!panel.hidden && !panel.contains(document.activeElement)) draw(); });
  return { btn, panel, show(next) { at = next; mark(); const o = isOpen(); state(o); if (o) draw(); }, stop: off };
}

// One page with every note, grouped by lesson in course order. Edit in place, delete with undo, jump to the screen, copy the lot.
export function notesPage(page, list) {
  const all = store.notes(), lessons = [...new Set(all.map(x => x.n))], info = n => list.find(l => l.n === n) || {};
  page.append(h('h1', null, 'Your notes'));
  if (!all.length) return page.append(h('p.lead', null, 'Notes you write in the lessons gather here, in course order.'), h('p', null, 'On any lesson screen, press the pencil at the top and type. It saves as you go, screen by screen.'), h('div.row', null, h('a.btn.main', { href: '#/' }, 'Pick a lesson')));
  const say = h('p.formmsg', { role: 'status' }), spare = h('div.nspare'), copy = h('button.btn.main', { type: 'button' }, 'Copy all notes');
  copy.onclick = async () => { const n = store.notes().length, t = plainText(list); spare.replaceChildren(); if (!n) { say.textContent = 'There are no notes to copy.'; return; } if (await toClipboard(t)) { say.textContent = `Copied ${some(n, 'note')}. Paste them anywhere.`; return; }
    const box = h('textarea', { readonly: true, rows: 8, 'aria-label': 'All your notes as plain text' }); box.value = t; spare.append(box); say.textContent = 'This browser didn\'t allow copying. All your notes are in the box below: select them and copy.'; box.focus(); box.select(); };
  const item = x => { const tid = 'nt-' + x.id, ta = h('textarea', { id: tid, rows: 2 }), del = h('button.btn.small.quiet', { type: 'button' }, 'Delete'); let gone = null; ta.value = x.text;
    ta.addEventListener('input', () => store.writeNote(x.id, x, ta.value));
    del.onclick = () => { if (gone == null) { gone = ta.value; store.removeNote(x.id); ta.value = ''; ta.disabled = true; del.textContent = 'Undo'; li.classList.add('gone'); say.textContent = 'Note deleted.'; } else { store.writeNote(x.id, x, gone); ta.value = gone; ta.disabled = false; gone = null; del.textContent = 'Delete'; li.classList.remove('gone'); say.textContent = 'Note put back.'; } };
    const li = h('li.nitem', null, h('label', { for: tid }, h('span.sr', null, `Your note on lesson ${x.n}, `), h('b', null, x.where), x.title ? h('span.nt', null, x.title) : ''), ta, h('div.row', null, h('a.btn.small', { href: screenLink(x) }, 'Go to this screen'), del)); return li; };
  page.append(h('p.lead', null, `${some(all.length, 'note')} from ${some(lessons.length, 'lesson')}, in course order. They stay on this device, and go with your save code if you use one.`), h('div.row', null, copy), say, spare,
    ...lessons.map(n => h('section.nles', { 'data-part': String(info(n).part || Math.ceil(n / 5)) }, h('h2', null, `Lesson ${n}. ${info(n).title || ''}`.trim()), h('ol.nlist', null, all.filter(x => x.n === n).map(item)))));
}
async function toClipboard(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* not allowed here: try the old way */ }
  try { const ta = h('textarea', { readonly: true, style: { position: 'fixed', top: '-200px', opacity: '0' } }); ta.value = t; document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch { return false; }
}
