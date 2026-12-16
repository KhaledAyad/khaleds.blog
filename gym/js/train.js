// Every later visit: what are you training today? Everything else is remembered.
import { h, btn, row, segment, icon, fill } from './dom.js';
import { go } from './route.js';
import { state, settings, change, options, context, now, finish } from './store.js';
import { all, byId } from './data.js';
import { build } from './plan.js';
import { PARTS, GOALS, LEVELS, STYLES, CARDIO, labelOf, kitLabel, partName, listWords, plural } from './words.js';
import { askSheet, kitSheet } from './settings.js';
import { longest, dayWords } from './progress.js';
import { current, shown } from './live.js';

let picked = null;
const read = () => { try { return JSON.parse(sessionStorage.getItem('gym:parts')) || []; } catch { return []; } };
const keep = p => { picked = p; try { sessionStorage.setItem('gym:parts', JSON.stringify(p)); } catch { /* only for this visit */ } };
export const again = parts => { keep(parts); go('train'); };   // back to the choices, with the same parts still picked
export const partsWords = p => p.includes('full') ? 'Full body' : (w => w[0].toUpperCase() + w.slice(1))(listWords(p.map(q => partName(q).toLowerCase())) || 'session');

export function make(parts) {               // build a list and go to it
  const o = { ...options(), parts }, seed = Math.floor(Math.random() * 2 ** 31), s = build(all, o, context(), seed);
  change(st => { st.draft = { items: s.items, parts, notes: s.notes, seed, at: now() }; });
  return s;
}
export function train() {
  if (state.live) return midway();
  picked = (picked || read()).filter(p => PARTS.some(q => q[0] === p));
  const old = longest(state.sessions, byId, now()), tiles = h('div', { class: 'tiles', role: 'group', 'aria-label': 'Body parts' }), main = btn('main', '', () => { make(picked); keep([]); go('list'); });
  const paint = () => {
    for (const t of tiles.children) t.setAttribute('aria-pressed', String(picked.includes(t.dataset.part)));
    main.disabled = !picked.length; main.textContent = picked.length ? 'Build my session' : 'Choose what to train';
  };
  const flip = id => { keep(id === 'full' ? (picked.includes('full') ? [] : ['full']) : picked.includes(id) ? picked.filter(p => p !== id) : [...picked.filter(p => p !== 'full'), id]); paint(); };
  tiles.append(...PARTS.map(([id, name]) => h('button', { type: 'button', class: 'tile', 'data-part': id, onclick: () => flip(id) }, h('span', {}, name, old[id] && h('small', {}, 'Not since ' + dayWords(old[id], now()).replace(/^(\d+ ...).*$/, '$1'))), icon('check'))));
  const rows = h('div', { class: 'rows gap' }), setRows = () => {
    const s = state.set;
    fill(rows, row('How hard', labelOf(LEVELS, s.hard), () => askSheet('hard', setRows)), row('How long', s.minutes + ' minutes', () => askSheet('minutes', setRows)), row('Goal', labelOf(GOALS, s.goal), () => askSheet('goal', setRows)),
      row('Style and equipment', h('span', {}, labelOf(STYLES, s.style), h('br'), kitLabel(s.kit)), () => kitSheet(setRows)));
  };
  setRows(); paint();
  return { title: 'Train', nav: 'train', wide: true, foot: main, el: h('main', { class: 'screen' }, h('h1', { tabindex: '-1' }, 'What are you training today?'), tiles, h('h2', { class: 'block', id: 'cardio' }, 'Cardio'), h('div', { class: 'gap' }, segment(CARDIO, state.set.cardio, v => settings({ cardio: v }), 'Cardio')), rows) };
}
function midway() {
  const s = state.live, list = shown(s), n = list.findIndex(i => i.id === current(s).id) + 1, sets = s.items.reduce((k, i) => k + i.sets.filter(t => !t.x).length, 0);
  return { title: 'Train', nav: 'train', foot: btn('main', 'Carry on', () => go('session')), el: h('main', { class: 'screen' }, h('h1', { tabindex: '-1' }, 'You\'re part way through a session'),
    h('p', { class: 'gap soft' }, `${partsWords(s.parts)}. Exercise ${n} of ${list.length}, ${plural(sets, 'set')} done.`), h('div', { class: 'block' }, btn('plain', sets ? 'Finish it here' : 'Start a new one', () => { const d = finish(); go(d ? 'finish/' + d.id : 'train', true); }))) };
}
