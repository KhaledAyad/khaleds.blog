// Today's exercises, before starting. One tap swaps one for another.
import { h, btn, iconBtn, icon, toast, toastBox, sheet, shut, fill } from './dom.js';
import { go, back } from './route.js';
import { state, save, change, options, context, noteSwap, now } from './store.js';
import { all, byId } from './data.js';
import { swapFor, swapped, nothingLeft, describe, minutesOf, makeItem, choices, SWAP_LIMIT } from './plan.js';
import { PARTS, partName, plural } from './words.js';
import { picture } from './media.js';
import { kitSheet } from './settings.js';
import { make, partsWords, again } from './train.js';
import { start as startLive } from './live.js';
import { unlock, awake } from './alerts.js';

let left = null;                            // what was just left out on the exercise's own page, so the list can offer it back
export function leaveOut(i) { const n = state.draft.items.indexOf(i); if (n < 0) return; state.draft.items.splice(n, 1); save(); left = { i, n }; }

export function list() {
  const d = state.draft; if (!d || !d.items.length && !d.notes.length && !left) return null;
  const rows = h('ol', { class: 'rows gap' }), title = h('h1', { tabindex: '-1' }), say = toastBox(), o = () => ({ ...options(), parts: d.parts }), main = btn('main', 'Start', begin);
  const heading = () => { const n = d.items.length, m = Math.max(5, Math.round(minutesOf(d.items, byId) / 5) * 5); title.textContent = n ? `${plural(n, 'exercise')}, about ${m} minutes` : 'Nothing to train with that'; main.disabled = !n; };
  function begin() { unlock(); awake(true); change(s => { s.live = startLive(d, o(), now()); }); go('session', true); }
  function swap(i, li) {
    const x = swapFor(all, i, d.items, o(), context()); if (!x) { toast(say, nothingLeft(i, o())); return; }
    const n = d.items.indexOf(i), was = { ...i }, made = { ...swapped(i, x, o()) }; d.items[n] = made; noteSwap(i.ex, 1); save();
    const fresh = line(made); li.replaceWith(fresh); fresh.querySelector('.icon').focus({ preventScroll: true }); heading();
    const gone = context().swaps[was.ex] >= SWAP_LIMIT;
    toast(say, gone ? `${byId[was.ex].name} won't be suggested again.` : `Swapped out ${byId[was.ex].name}.`, () => { const at = d.items.findIndex(k => k.id === made.id); if (at < 0) return; d.items[at] = { ...was, offered: made.offered }; noteSwap(was.ex, -1); save(); const old = line(d.items[at]); fresh.replaceWith(old); heading(); });
  }
  function line(i) {
    const x = byId[i.ex], li = h('li', { class: 'ex' }, h('button', { type: 'button', class: 'open', 'aria-label': `${x.name}, ${describe(i, x)}. How it's done`, onclick: () => go(`exercise/${x.id}/today`) }, h('span', { class: 'thumb' }, picture(x, true)), h('span', {}, h('b', {}, x.name), h('small', {}, describe(i, x)), i.why && h('small', {}, i.why))),
      iconBtn('swap', 'Swap ' + x.name, () => swap(i, li)));
    return li;
  }
  function draw() { fill(rows, ...d.items.filter(i => byId[i.ex]).map(line)); heading(); }
  draw();
  const notes = h('div', {}), has = k => (d.notes || []).some(n => n[k]);
  const tell = () => fill(notes, (d.notes || []).filter(n => n.text).map(n => h('p', { class: 'note' }, n.text)), has('more') && btn('link', 'Back to the choices', () => again(d.parts)),
    has('kit') && btn('link', 'Change equipment', () => { const was = JSON.stringify(options()); kitSheet(() => { if (JSON.stringify(options()) !== was) { make(d.parts); go('list', true); } }); }));
  tell();
  const start = () => { if (!left) return; const { i, n } = left; left = null; toast(say, `Left out ${byId[i.ex].name}.`, () => { d.items.splice(n, 0, i); save(); draw(); }); };
  return { title: 'Today\'s list', foot: [say, main], start, el: h('main', { class: 'screen' }, h('div', { class: 'bar' }, iconBtn('back', 'Back', () => back('train'))), h('div', { class: 'head' }, title, h('p', { class: 'soft' }, partsWords(d.parts))), notes, rows, d.items.length > 0 && h('div', { class: 'rows' }, addButton(x => { const i = makeItem(x, x.kind === 'cardio' ? 'cardio' : x.parts[0], o()); if (x.style === 'warmup') d.items.unshift(i); else d.items.push(i); d.notes = (d.notes || []).filter(n => !n.more); save(); tell(); draw(); toast(say, `Added ${x.name}.`); }, () => d.items, o))) };
}

// "Add one": pick a part, then an exercise. Also used during a session.
export function addButton(add, items, o) { return h('button', { type: 'button', class: 'row add', onclick: () => addSheet(add, items(), o()) }, icon('plus'), h('b', {}, 'Add one')); }
function addSheet(add, items, o) {
  const groups = [...PARTS.filter(p => p[0] !== 'full').map(p => p[0]), 'cardio', 'warmup'], named = g => g === 'cardio' ? 'Cardio' : g === 'warmup' ? 'Warm-up' : partName(g), have = new Set(o.parts), list = h('ul', { class: 'rows gap' });
  const show = g => { for (const c of chips.children) c.setAttribute('aria-pressed', String(c.dataset.g === g)); const c = choices(all, g, items, o, context().swaps); fill(list, ...(c.length ? c.map(x => h('li', {}, h('button', { type: 'button', class: 'row', onclick: () => { shut(); add(x); } }, h('span', {}, h('b', {}, x.name)), icon('plus')))) : [h('li', { class: 'note' }, `Nothing more for ${named(g).toLowerCase()} with what you've ticked.`)])); };
  const chips = h('div', { class: 'chips' }, groups.map(g => h('button', { type: 'button', class: 'chip', 'data-g': g, 'aria-pressed': 'false', onclick: () => show(g) }, named(g))));
  sheet('Add one', h('div', {}, chips, list)); show(groups.find(g => have.has(g)) || 'chest');
}
