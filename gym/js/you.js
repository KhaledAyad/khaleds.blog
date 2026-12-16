// The code, the settings, the data.
import { h, btn, iconBtn, row, segment, toggle, sheet, shut, icon, toast, toastBox, fill } from './dom.js';
import { go, back } from './route.js';
import { state, settings, save, wipe, context, noteSwap, now } from './store.js';
import { byId } from './data.js';
import { SWAP_LIMIT } from './plan.js';
import { EASY, labelOf, listWords, plural } from './words.js';
import { toCsv, dayKey } from './progress.js';
import { easySheet } from './settings.js';
import { unlock, beep } from './alerts.js';

const heading = t => h('h1', { tabindex: '-1' }, t);
export function you() {
  const code = h('span', { class: 'val' }, ''), easy = h('div', {}), st = state.set, n = Object.keys(context().swaps).filter(id => byId[id]).length;
  import('./code.js').then(c => c.signedIn()).then(on => { code.textContent = on ? 'On' : 'Not set up'; });
  const drawEasy = () => fill(easy, row('Go easy on', state.set.easy.length ? listWords(state.set.easy.map(e => labelOf(EASY, e).toLowerCase())) : 'Nothing', () => easySheet(drawEasy))); drawEasy();
  return { title: 'You', nav: 'you', el: h('main', { class: 'screen' }, heading('You'),
    h('div', { class: 'rows gap' }, h('button', { type: 'button', class: 'row', onclick: () => go('code') }, h('span', {}, h('b', {}, 'Your code'), h('small', {}, 'Opens all this on any phone')), code, icon('go', 'go'))),
    h('section', { class: 'block' }, segment([['kg', 'Kilograms'], ['lb', 'Pounds']], st.unit, v => settings({ unit: v }), 'Weights in')),
    h('div', { class: 'rows gap' }, toggle('Beep when the rest is over', 'Plays over your music. Quiet if your phone is on silent.', st.beep, v => { settings({ beep: v }); if (v) { unlock(); beep(); } }), toggle('Show videos', 'When an exercise has one. Off shows the moving drawing.', st.video !== false, v => settings({ video: v })), easy, row('Exercises you swapped away', n ? String(n) : 'None', () => go('away'))),
    h('div', { class: 'rows block' }, row('Download my data', '', dataSheet), row('Delete my data', '', deleteSheet)),
    h('p', { class: 'note' }, 'If you have a health condition or an injury, check with a doctor first. Stop if something hurts.')) };
}

export function away() {
  const list = h('div', { class: 'rows gap' }), say = toastBox(), draw = () => {
    const n = context().swaps, ids = Object.keys(n).filter(id => byId[id]).sort((a, b) => n[b] - n[a]);
    fill(list, ...(ids.length ? ids.map(id => h('div', { class: 'row' }, h('span', {}, h('b', {}, byId[id].name), h('small', {}, n[id] >= SWAP_LIMIT ? 'Not suggested any more' : `Swapped ${n[id] === 1 ? 'once' : n[id] === 2 ? 'twice' : n[id] + ' times'}`)), h('button', { type: 'button', class: 'link', 'aria-label': 'Bring back ' + byId[id].name, onclick: () => { noteSwap(id, 0); save(); draw(); toast(say, `${byId[id].name} is back.`); } }, 'Bring back'))) : [h('p', { class: 'soft' }, 'None yet.')]));
  };
  draw(); return { title: 'Swapped away', nav: 'you', el: h('main', { class: 'screen' }, h('div', { class: 'bar' }, iconBtn('back', 'Back', () => back('you'))), heading('Exercises you swapped away'), h('p', { class: 'gap soft' }, 'Each swap makes one come up less often. After seven it stops.'), list, say) };
}

async function give(name, type, text) {
  const file = new File([text], name, { type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = h('a', { href: URL.createObjectURL(file), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}
function dataSheet() {
  const day = dayKey(now());
  sheet('Download my data', h('div', { class: 'stack' }, h('p', { class: 'soft' }, `${plural(state.sessions.length, 'session')}. It's yours to keep.`), btn('main', 'Spreadsheet (CSV)', () => give(`this-set-${day}.csv`, 'text/csv', '﻿' + toCsv(state, byId))), btn('plain', 'Everything (JSON)', () => give(`this-set-${day}.json`, 'application/json', JSON.stringify(state, null, 1)))));
}
function deleteSheet() {
  sheet('Delete my data?', h('p', { class: 'soft' }, 'This removes every session, weight and setting in This Set, here and under your code if you have one. It can\'t be undone.'), { foot: h('div', { class: 'stack' }, btn('main', 'Delete it all', () => { wipe(); shut(); go('start/1', true); }), btn('plain', 'Keep it', shut)) });
}
