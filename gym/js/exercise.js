// One exercise on its own, at #/exercise/<id>. Links from outside land here, so it has to make sense to someone who has never set anything up.
// From today's list the address ends in /today, and the way on is back to the list.
import { h, btn, iconBtn, icon, brand } from './dom.js';
import { go, back, deep } from './route.js';
import { state, perfs, now } from './store.js';
import { byId } from './data.js';
import { media, stopMedia } from './media.js';
import { about } from './howto.js';
import { leaveOut } from './list.js';
import { bestSet, setWords, dayWords } from './progress.js';

export function one(id, from) {
  const x = byId[id]; if (!x) return null;
  const item = from === 'today' && !state.live && state.draft ? state.draft.items.find(i => i.ex === id) : null, m = media(), list = x.style === 'warmup' ? [] : perfs(id), best = list.length ? bestSet(x, list) : null;
  const on = item ? btn('main', 'Back to the list', () => back('list')) : state.live ? btn('main', 'Back to your session', () => go('session')) : btn('main', 'Build a session', () => go(state.set.ready ? 'train' : 'start'));
  return { title: x.name, foot: on, start: () => m.show(x), end: stopMedia, el: h('main', { class: 'screen one' }, h('div', { class: 'bar' }, deep() || item ? iconBtn('back', 'Back', () => back(item ? 'list' : 'train')) : brand()),
    h('h1', { tabindex: '-1' }, x.name), m.el, m.pick, about(x),
    best && h('div', { class: 'rows block' }, h('button', { type: 'button', class: 'row', onclick: () => go('ex/' + id) }, h('span', {}, h('b', {}, 'Your best so far'), h('small', {}, `${setWords(x, best, state.set.unit)}, ${dayWords(best.on, now())}`)), icon('go', 'go'))),
    item && h('div', { class: 'block' }, btn('plain', 'Leave this one out today', () => { leaveOut(item); back('list'); }))) };
}
