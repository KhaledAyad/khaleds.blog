// The first visit: one question a screen, about twenty seconds.
import { h, btn, iconBtn, bars, brand } from './dom.js';
import { go, back } from './route.js';
import { settings } from './store.js';
import { ASK, pick, kitPick, kitChips, easyPick } from './settings.js';

const told = new Set();                     // nothing looks chosen until it has been
const STEPS = ['style', 'goal', 'hard', 'minutes', 'kit', 'easy'];
export function start(at = '1', own) {
  const n = Math.min(STEPS.length, Math.max(1, parseInt(at, 10) || 1)) - 1, key = STEPS[n], next = () => { told.add(key); return n + 1 < STEPS.length ? go('start/' + (n + 2)) : (settings({ ready: true }), go('train', true)); }, blank = el => { if (!told.has(key)) [...el.children].forEach((b, i) => { b.setAttribute('aria-checked', 'false'); b.tabIndex = i ? -1 : 0; }); return el; };
  const top = h('div', { class: 'bar' }, n || own ? iconBtn('back', 'Back', () => back('start/' + n)) : brand());
  const steps = h('div', { role: 'img', 'aria-label': `Question ${n + 1} of ${STEPS.length}` }, bars(STEPS.length, n, n));
  const page = (title, body, foot) => ({ title, el: h('main', { class: 'screen' }, top, steps, h('h1', { tabindex: '-1', vars: { 'margin-top': '28px' } }, title), body), foot });
  if (key === 'kit') return own ? page('Tick what you\'ve got', kitChips(), btn('main', 'Next', next)) : page('What have you got?', blank(kitPick(next, () => go(`start/${n + 1}/own`))));
  if (key === 'easy') return page('Anything to go easy on?', h('div', {}, easyPick(), h('p', { class: 'note' }, 'If you have a health condition or an injury, check with a doctor first. Stop if something hurts.')), btn('main', 'Next', next));
  return page(ASK[key][0], h('div', {}, blank(pick(key, next)), n === 0 && h('p', { class: 'note' }, 'Used This Set before? ', h('a', { class: 'link', href: '#code/open', onclick: e => { e.preventDefault(); go('code/open'); } }, 'Open it with your code'))));
}
