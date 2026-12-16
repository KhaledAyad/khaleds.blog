// ?scenes=1,2,3&cols=2&done=1   ?kit=people   ?street=wide|narrow&done=12&current=13   ?tree=1
import { scene, street, stallBoxes, tree } from '../../js/art/drawn.js';
import { svg } from '../../js/dom.js';
const q = new URLSearchParams(location.search), g = document.querySelector('.g'); g.style.setProperty('--n', q.get('cols') || 1);
const add = (n, t) => { const f = document.createElement('figure'); f.append(n); if (t && !q.has('bare')) { const c = document.createElement('figcaption'); c.textContent = t; f.append(c); } g.append(f); };
const stats = window.stats = {};
if (q.has('kit')) { const { kit } = await import('./kit.js'); kit(q.get('kit'), add, q); }
else if (q.has('street')) { const done = {}; for (let i = 1; i <= +(q.get('done') || 0); i++) done[i] = true; const nar = q.get('street') === 'narrow'; const t = performance.now(), s = street({ done, current: +(q.get('current') || 1), narrow: nar }); stats.ms = performance.now() - t; stats.kb = s.outerHTML.length / 1024; if (q.has('boxes')) for (const b of stallBoxes(nar)) s.append(svg('rect', { x: b.x, y: b.y, width: b.w, height: b.h, fill: 'none', stroke: 'red', 'stroke-width': 2 })); add(s); }
else if (q.has('tree')) for (let i = 0; i <= 12; i++) add(tree(i / 12, +(q.get('size') || 180)), String(i));
else { const list = q.get('scenes') ? q.get('scenes').split(',').map(Number) : Array.from({ length: 40 }, (_, i) => i + 1); for (const n of list) { const t = performance.now(), s = scene(n, Math.ceil(n / 5), { done: q.get('done') === '1' }); stats[n] = [+(performance.now() - t).toFixed(1), +(s.outerHTML.length / 1024).toFixed(1)]; add(s, String(n)); } }
window.ready = true;
