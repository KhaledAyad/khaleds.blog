// Starts everything and draws whichever screen the address asks for.
import { h, icon, brand, btn, shut, fill } from './dom.js';
import { onGo, here, go } from './route.js';
import { load, state, onMerged, push, blocked } from './store.js';
import { loadData } from './data.js';
import { loadFigures } from './media.js';
import { start } from './start.js';
import { train } from './train.js';
import { list } from './list.js';
import { session } from './session.js';
import { finishScreen, progress, exercise, past, body, sizes } from './history.js';
import { you, away } from './you.js';
import { code } from './code.js';
import { one } from './exercise.js';

const SCREENS = { start, train, list, session, finish: finishScreen, progress, ex: exercise, past, body, sizes, you, away, code, exercise: one };
const OPEN = ['code', 'exercise'];            // the pages that work before anything has been set up
const app = document.getElementById('app'), nav = h('nav', { class: 'nav', 'aria-label': 'Main' }, brand(), [['train', 'Train'], ['progress', 'Progress'], ['you', 'You']].map(([id, name]) => h('a', { href: '#' + id, 'data-id': id, onclick: e => { e.preventDefault(); go(id); } }, icon(id), h('span', {}, name))));
let now = null, name = '';

function draw(y = 0) {
  let [at, ...rest] = here();
  if (!state.set.ready && !OPEN.includes(at)) at = 'start'; else if (!SCREENS[at]) at = state.live ? 'session' : 'train';
  if (at !== 'start' && here()[0] === at || at === 'start' && here()[0] === 'start') { /* as asked */ } else rest = [];
  let next = SCREENS[at](...rest); if (!next) { go(state.live && at !== 'session' ? 'session' : 'train', true); return; }
  shut(); if (now && now.end) now.end(); now = next; name = at;
  document.title = next.title === 'Train' ? 'This Set' : next.title + ', This Set';
  const wide = next.wide ? ' wide' : ''; app.className = wide.trim();
  fill(app, next.el, ...(next.foot ? [h('div', { class: 'foot' + (next.nav ? '' : ' bare') }, h('div', {}, next.foot))] : []));
  document.body.className = next.nav ? 'with-nav' : ''; nav.hidden = !next.nav; nav.style.display = next.nav ? '' : 'none';
  for (const a of nav.querySelectorAll('a')) if (a.dataset.id === next.nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  if (next.start) next.start(); scrollTo(0, y); if (moved) next.el.querySelector('h1')?.focus({ preventScroll: true }); moved = true;
}
let moved = false;

async function begin() {
  const put = load();
  try { await Promise.all([loadData(), loadFigures()]); } catch { fill(app, h('main', { class: 'screen' }, h('h1', {}, 'This Set couldn\'t load'), h('p', { class: 'gap soft' }, 'Check your signal and try again. Nothing you\'ve saved is lost.')), h('div', { class: 'foot bare' }, h('div', {}, btn('main', 'Try again', () => location.reload())))); return; }
  document.body.append(nav); onGo(draw);
  onMerged(() => { if (document.querySelector('dialog[open]') || document.activeElement?.tagName === 'INPUT') return; if (now?.merged) now.merged(); else if (['train', 'progress', 'you', 'body', 'sizes'].includes(name)) draw(scrollY); });
  if (here()[0] === 'exercise') { /* someone asked for one exercise: a session under way waits for them */ } else if (state.live) { if (here()[0] !== 'session') history.replaceState({ n: 0 }, '', '#session'); } else if (put && state.set.ready) history.replaceState({ n: 0 }, '', '#finish/' + put.id); else if (!location.hash || here()[0] === 'session') history.replaceState({ n: 0 }, '', '#train');
  draw(); push(); if (blocked) app.prepend(h('p', { class: 'screen note', role: 'alert' }, 'This browser isn\'t letting This Set keep anything, so it will forget when you close it. A normal window, not a private one, fixes that.'));
  if ('serviceWorker' in navigator && location.protocol !== 'file:') { navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.serviceWorker.ready.then(r => r.active?.postMessage({ keepAll: true })).catch(() => {}); } navigator.storage?.persist?.().catch(() => {}); // the worker keeps every clip, for no signal
}
begin();
