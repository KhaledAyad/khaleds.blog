// The questions asked on the first visit, and again as sheets from Train.
import { h, btn, options, sheet, shut, icon } from './dom.js';
import { STYLES, GOALS, LEVELS, LENGTHS, EASY, KIT, KIT_IDS, PRESETS, presetOf } from './words.js';
import { state, settings } from './store.js';

export const ASK = {
  style: ['How do you want to train?', STYLES], goal: ['What\'s your goal?', GOALS], hard: ['How hard?', LEVELS], minutes: ['How long have you got?', LENGTHS],
};
export const pick = (key, then) => options(ASK[key][1], state.set[key], v => { settings({ [key]: v }); then(v); }, ASK[key][0]);
export const kitPick = (then, own) => options([...PRESETS.map(p => p.slice(0, 3)), ['own', 'Tick my own', 'Choose each thing']], presetOf(state.set.kit), v => { if (v === 'own') own(); else { settings({ kit: [...PRESETS.find(p => p[0] === v)[3]] }); then(); } }, 'What have you got?');

export function kitChips() {
  const kit = new Set(state.set.kit);
  const keep = () => { for (const c of box.querySelectorAll('.chip')) c.setAttribute('aria-pressed', String(kit.has(c.dataset.k))); every.textContent = kit.size ? 'Untick everything' : 'Tick everything'; settings({ kit: [...kit] }); };
  const every = btn('link', '', () => { const on = !kit.size; kit.clear(); if (on) KIT_IDS.forEach(k => kit.add(k)); keep(); }), box = h('div', {}, every, KIT.map(([group, list], n) => h('section', { class: n ? 'block' : '', 'aria-label': group }, h('h2', {}, group), h('div', { class: 'chips' }, list.map(([id, name]) => h('button', { type: 'button', class: 'chip', 'data-k': id, onclick: () => { if (!kit.delete(id)) kit.add(id); keep(); } }, name))))), h('p', { class: 'note' }, 'A floor and a wall are always counted.'));
  keep(); return box;
}
export function easyPick() {
  const box = h('div', { class: 'opts', role: 'group', 'aria-label': 'Anything to go easy on?' });
  const paint = () => [...box.children].forEach((b, n) => b.setAttribute('aria-checked', String(n ? state.set.easy.includes(EASY[n - 1][0]) : !state.set.easy.length)));
  box.append(...[['', 'Nothing'], ...EASY].map(([id, name]) => h('button', { type: 'button', class: 'opt', role: 'checkbox', onclick: () => { const on = state.set.easy; settings({ easy: !id ? [] : on.includes(id) ? on.filter(e => e !== id) : [...on, id] }); paint(); } }, h('span', {}, h('b', {}, name)), icon('check'))));
  paint(); return box;
}

export function askSheet(key, then) { sheet(ASK[key][0], pick(key, () => { shut(); then(); })); }
export function kitSheet(then) {             // then runs once, when they've finished here
  let moving = false;
  const own = () => { moving = true; sheet('What have you got?', kitChips(), { foot: btn('main', 'Done', shut), closed: then }); };
  const style = options(STYLES, state.set.style, v => { settings({ style: v }); for (const b of style.children) b.setAttribute('aria-checked', String(STYLES[[...style.children].indexOf(b)][0] === v)); }, ASK.style[0]);
  sheet('Style and equipment', h('div', {}, style, h('h2', { class: 'block' }, 'What have you got?'), kitPick(shut, own)), { closed: () => { if (!moving) then(); } });
}
export function easySheet(then) { sheet('Anything to go easy on?', h('div', {}, easyPick(), h('p', { class: 'note' }, 'Exercises that lean on these are left out.')), { foot: btn('main', 'Done', shut), closed: then }); }
