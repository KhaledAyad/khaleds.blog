// The picture area of an exercise: the moving drawing, and the video when there is one. Everything the screens need to know about pictures is here.
import { h, icon, fill, segment } from './dom.js';
import { state, settings } from './store.js';
import { playClip, playTube, stopVideo, kindOf, saving, barred } from './video.js';

// ---- the drawing. If it can't be had, the exercise's name stands in ----------
let draw = null, poses = {}, moving = null;
export async function loadFigures() {
  try {
    const [f, p] = await Promise.all([import('./figure.js'), fetch('data/poses.json').then(r => r.ok ? r.json() : {})]);
    const sheet = new CSSStyleSheet(); sheet.replaceSync(f.figureCss); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    document.head.append(h('meta', { id: 'tsf-css' }));   // tells figure.js its styles are in, as the page allows no inline ones
    draw = f; poses = p;
  } catch { /* names only */ }
}
const settle = () => { if (moving) moving.destroy(); moving = null; };
export const stopMedia = () => { stopVideo(); settle(); };
export function picture(x, small) {
  const box = h('div', { class: 'pic' + (small ? ' small' : ''), role: small ? null : 'img', 'aria-label': small ? null : x.name + ', drawing', 'aria-hidden': small ? 'true' : null }), pose = draw && poses[x.id], on = { parts: x.parts, also: x.also };
  if (pose) try { if (small) box.append(draw.stillFigure(pose, pose.tempo === 'hold' ? 0 : pose.tempo === 'cycle' ? .25 : 1, on)); else { settle(); moving = draw.mountFigure(box, pose, on); } return box; } catch { /* the name, then */ }
  fill(box, h('span', { class: 'name' }, small ? '' : x.name)); return box;
}

// ---- the two together --------------------------------------------------------
// The drawing is always there at once. A video plays underneath it, and the drawing is lifted off only while the video is really playing.
// Our own clips play by themselves. YouTube waits for its first tap, and after that plays by itself too. What was last chosen, Video or Drawing,
// is kept and holds for every exercise. With the phone's data saver on, or when it won't let videos start, the drawing stays until somebody asks.
// button: one small button, for the session. pick: the two names side by side, for How to. big(): where to play YouTube when there isn't the room here.
const asked = new Set(), calm = matchMedia('(prefers-reduced-motion: reduce)'); // asked: pressed for on this visit, whatever the phone would rather
export function media({ big } = {}) {
  const host = h('div', { class: 'media', onclick: e => { if (x && !e.target.closest('iframe') && (kindOf(x) === 'clip' || on || state.set.video)) choose(!on); } });
  const button = h('button', { type: 'button', class: 'play', hidden: true, onclick: () => choose(!on) }), pick = segment([['film', 'Video'], ['drawing', 'Drawing']], 'drawing', v => choose(v === 'film'), 'Video or drawing'); pick.hidden = true;
  let x = null, on = false, coming = false, rest = 0;
  const room = () => kindOf(x) === 'clip' || host.clientHeight >= 200 && host.clientWidth >= 200;
  const wanted = () => asked.has(x.id) || !saving() && !(barred && kindOf(x) === 'tube') && (state.set.video ?? (kindOf(x) === 'clip' && !calm.matches));
  function label() {
    const any = on || !!kindOf(x); button.hidden = coming || !any; button.classList.toggle('soft', on); host.classList.toggle('flips', any);
    if (on) fill(button, 'Show drawing'); else fill(button, icon('play'), 'Play video');
    if (any) pick.hidden = false; pick.classList.toggle('none', !any);       // once it's been shown it keeps its place, so the words under it don't jump
    for (const b of pick.children) { const c = (b === pick.firstChild) === (on || coming); b.setAttribute('aria-checked', String(c)); b.tabIndex = c ? 0 : -1; }
  }
  // lift(true): the video is on show. The drawing stops once it's out of sight, and is moving again before it's back.
  function lift(up) { clearTimeout(rest); host.classList.toggle('film', up); const box = host.querySelector('.yt,.clip'); if (box) box.inert = !up; if (moving) { if (up) rest = setTimeout(() => moving && moving.pause(), 400); else moving.play(); } }
  function go() {
    const mine = x, kind = kindOf(x); coming = true; label();
    (kind === 'clip' ? playClip : playTube)(host, x, { on() { on = true; coming = false; lift(true); label(); }, off() { lift(false); }, gone() { if (x !== mine || !host.isConnected) return; on = coming = false; lift(false); label(); } });
  }
  function choose(film) {
    if (!x || film === (on || coming)) return; settings({ video: film }); if (film) asked.add(x.id); else asked.delete(x.id);
    if (!film) { stopVideo(); return; }
    if (!kindOf(x)) return label(); if (big && !room()) big(); else go();
  }
  return {
    el: host, button, pick,
    show(next) {
      if (x && next && x.id === next.id && host.childElementCount) return;
      stopMedia(); x = next; on = coming = false; host.classList.remove('film'); pick.hidden = true; fill(host, h('div', { class: 'cover' }, h('div', { class: 'fit' }, picture(x)))); label();
      requestAnimationFrame(() => { if (host.isConnected && x === next && !on && !coming && kindOf(x) && wanted() && room()) go(); });
    },
    resume() { const n = x; x = null; if (n) this.show(n); },
  };
}
