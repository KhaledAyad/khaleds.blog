// Two labs you push around: map (drag your pin) and forces (shift the block).
import { h, svg, num, clamp } from '../dom.js';
import { frame, plot, text, trim, button, some, sign, uid, widthOf } from './kit.js';
import { read, named, list, forces as weigh } from './models.js';
import * as M from './models-market.js';

// Every small dot is a customer. Dots near your pin light up. Rivals sit in white patches they have already claimed.
export function map(root, params = {}, api) {
  const ends = (v, a, b) => (Array.isArray(v) && v.length >= 2 ? [named(v[0], a), named(v[1], b)] : [a, b]), [xl, xh] = ends(params.x, 'Cheap', 'Costly'), [yl, yh] = ends(params.y, 'Plain', 'Special');
  const brands = list(params.brands).slice(0, 8).map((b, i) => ({ t: named(b.t, `Rival ${i + 1}`), x: read(b.x, 50, 0, 100), y: read(b.y, 50, 0, 100) })), people = list(params.people).slice(0, 8).map(p => ({ t: named(p.t, ''), x: read(p.x, 50, 0, 100), y: read(p.y, 50, 0, 100), size: read(p.size, 20, 0, 1e9) })), world = { brands, people }, peak = M.mapPeak(people), me = emptySpot();
  // Start somewhere quiet, so there is something to find.
  function emptySpot() { let best = null; for (const x of [50, 35, 65, 20, 80]) for (const y of [45, 30, 60, 75]) { const s = M.mapScore(world, x, y, peak), v = s.demand + s.crowding; if (!best || v < best.v - 1) best = { x, y, v }; } return { x: clamp(read(params.me?.x, best.x), 0, 100), y: clamp(read(params.me?.y, best.y), 0, 100) }; }
  const f = frame(root, api, { id: 'map', name: 'Positioning map', formula: '**Score** = people near your pin x the room rivals have left.' }), all = people.reduce((a, p) => a + p.size, 0) || 1, rnd = M.seeded(7), crowd = [];
  people.forEach(p => { const n = Math.round(p.size / all * 90); for (let i = 0; i < n; i++) { const a = i * 2.39996 + rnd() * 0.5, r = Math.sqrt((i + 0.6) / 90) * 25; crowd.push({ x: clamp(p.x + Math.cos(a) * r, 1, 99), y: clamp(p.y + Math.sin(a) * r, 1, 99) }); } });
  const P = { l: 2, t: 22, b: 22 }, HANG = 44; let drag = false, size = { w: 300, H: 300 };
  const draw = (w, H) => {
    size = { w, H }; const iw = w - 4, ih = H - P.t - P.b, X = v => P.l + v / 100 * iw, Y = v => P.t + (1 - v / 100) * ih, out = [svg('rect', { x: P.l, y: P.t, width: iw, height: ih, rx: 12, class: 'ink w' }), svg('path', { d: `M${X(50)} ${P.t + 4}V${P.t + ih - 4}M${P.l + 4} ${Y(50)}H${P.l + iw - 4}`, class: 'grid' })];
    crowd.forEach(c => { const d = Math.hypot(c.x - me.x, c.y - me.y); out.push(svg('circle', { cx: X(c.x), cy: Y(c.y), r: d < 22 ? 4.6 : 3.4, class: d < 22 ? 'fan' : 'folk' })); });
    out.push(text(w / 2, 14, yh, 'middle'), text(w / 2, H - 5, yl, 'middle'), text(P.l + 8, Y(50) + 4.5, trim(xl, w * 0.36), 'start', 'halo'), text(w - P.l - 8, Y(50) + 4.5, trim(xh, w * 0.36), 'end', 'halo'));
    const flip = (v, t, pad) => { const half = widthOf(t) / 2 + pad; return clamp(X(v), P.l + half, w - P.l - half); };
    people.forEach(p => { if (p.t) { const t = trim(p.t, w * 0.55); out.push(text(flip(p.x, t, 5), clamp(Y(p.y) + ih * 0.16 + 12, P.t + 16, H - P.b - 8), t, 'middle', 'deep halo')); } });
    brands.forEach(b => { const x = X(b.x), y = Y(b.y), t = trim(b.t, w * 0.4); out.push(svg('path', { d: `M${x} ${y - 9}L${x + 9} ${y}L${x} ${y + 9}L${x - 9} ${y}Z`, class: 'ink dark' }), text(flip(b.x, t, 5), y - 15 < P.t + 14 ? y + 24 : y - 15, t, 'middle', 'halo')); });
    // Near the top the pin hangs down, so it never covers the sentence.
    const x = X(me.x), y = Y(me.y); out.push(svg('g', { class: 'pin', transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})${y < HANG ? ' rotate(180)' : ''}` }, svg('circle', { r: 26, class: 'grab' }), svg('path', { d: 'M0 0C-6 -10 -15 -16 -15 -27A15 15 0 0 1 15 -27C15 -16 6 -10 0 0Z', class: 'ink c' }), svg('circle', { cy: -27, r: 5, class: 'ink thin w' })));
    return out;
  };
  const p = plot(f, { height: w => Math.min(w > 400 ? 340 : 290, w * 1.02), label: '', draw, cls: 'lab-drag lab-map' }), g = p.el, meters = ['People near you', 'Crowded by rivals', 'Score'].map((t, i) => { const fill = h('div.lab-go'), n = h('b.num'); return { fill, n, el: h('div.lab-meter' + (i === 2 ? '.sum' : ''), null, h('span', null, t), n, h('div.lab-bar', { 'aria-hidden': 'true' }, fill)) }; });
  g.setAttribute('role', 'slider'); g.setAttribute('tabindex', '0'); g.setAttribute('aria-label', 'Your pin. Arrow keys move it.'); g.setAttribute('aria-valuemin', '0'); g.setAttribute('aria-valuemax', '100');
  const sync = () => {
    const r = M.mapScore(world, me.x, me.y, peak), v = [r.demand, r.crowding, r.score]; p.paint(); meters.forEach((m, i) => { m.fill.style.width = v[i] + '%'; m.n.textContent = num(v[i]); });
    const close = brands.map(b => ({ t: b.t, d: Math.hypot(b.x - me.x, b.y - me.y) })).sort((a, b) => a.d - b.d)[0], few = r.demand < 35, full = r.crowding > 50;
    f.tell(few && full ? `Few people here, and ${close.t} is already in their heads.` : few ? 'Plenty of room. Hardly anybody wants what you would be.' : full ? `Lots of people, but ${close.t} is already standing here.` : r.demand < 65 ? 'Some people, and some room. Is there a better spot?' : 'Plenty of people, and room to be the one they think of.');
    g.setAttribute('aria-valuenow', String(Math.round(r.score))); g.setAttribute('aria-valuetext', `${num(me.x)} of 100 towards ${xh}, ${num(me.y)} of 100 towards ${yh}. Score ${num(r.score)}`); f.report({ crowding: r.crowding, demand: r.demand, score: r.score });
  };
  const go = e => { const a = p.at(e); me.x = clamp(Math.round((a.x - P.l) / (size.w - 4) * 100), 0, 100); me.y = clamp(Math.round((1 - (a.y - P.t) / (size.H - P.t - P.b)) * 100), 0, 100); sync(); };
  const grabbed = e => { const a = p.at(e), x = P.l + me.x / 100 * (size.w - 4), y = P.t + (1 - me.y / 100) * (size.H - P.t - P.b); const up = y < HANG ? y - a.y : a.y - y; return Math.abs(a.x - x) < 26 && up > -50 && up < 18; };
  // Touching the pin drags it and holds the page still. Touching anywhere else lets the page scroll, and a tap moves the pin there.
  let nudge = 0; g.addEventListener('touchstart', e => { if (grabbed(e.touches[0])) e.preventDefault(); }, { passive: false });
  g.addEventListener('pointerdown', e => { if (!grabbed(e)) return; drag = true; const a = p.at(e); nudge = P.t + (1 - me.y / 100) * (size.H - P.t - P.b) - a.y; g.setPointerCapture?.(e.pointerId); }); g.addEventListener('pointermove', e => { if (drag) go({ clientX: e.clientX, clientY: e.clientY + nudge }); }); for (const t of ['pointerup', 'pointercancel']) g.addEventListener(t, () => { f.after(0, () => { drag = false; }); });
  g.addEventListener('click', e => { if (!drag && e.detail !== 0) go(e); });
  g.addEventListener('keydown', e => { const k = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key]; if (!k) return; e.preventDefault(); e.stopPropagation(); me.x = clamp(me.x + k[0], 0, 100); me.y = clamp(me.y + k[1], 0, 100); sync(); });
  f.pic.append(g); f.ctl.append(h('div.lab-meters', null, meters.map(m => m.el))); p.start(); sync(); return f.end;
}

// A heavy block between two crowds. Push harder and some of it pushes back. Take a weight away and nothing does.
export function forces(root, params = {}, api) {
  const side = (v, d) => { const a = list(v).slice(0, 5).map((x, i) => ({ t: named(x.t, `Force ${i + 1}`), v: read(x.v, 3, 0, 20), max: read(x.max, read(x.v, 3, 0, 20) + 3, 0, 20), min: read(x.min, 0, 0, 20) })); return a.length ? a : d; };
  const pushes = side(params.for, [{ t: 'Reasons to change', v: 3, max: 6, min: 0 }]), barriers = side(params.against, [{ t: 'Habit', v: 5, max: 8, min: 1 }]), points = Math.round(read(params.points, 6, 0, 30)), a = pushes.map(() => 0), b = barriers.map(() => 0), past = [], W = { pushes, barriers };
  const f = frame(root, api, { id: 'forces', name: 'Push and resistance model', formula: '**Net push** = push less barriers. Extra push stirs up half as much pushback.' });
  const draw = (w, H) => {
    const r = weigh(W, a, b), most = Math.max(r.push, r.hold + r.pushback, 8), reach = w * 0.3, size = 44, mid = w / 2 + clamp(r.net / 8, -1, 1) * (w * 0.2), y = H - 14, len = (v, room) => clamp(v / most * reach, 16, room), th = v => 12 + v / most * 16, arrow = (x, dir, v, cls) => { const L = len(v, dir > 0 ? x - 4 : w - x - 4), t = th(v) / 2, hd = Math.min(16, L * 0.6), cy = y - size / 2; return svg('path', { d: `M${x} ${cy}l${-dir * hd} ${-t - 6}v6h${-dir * (L - hd)}v${2 * t}h${dir * (L - hd)}v6Z`, class: 'ink ' + cls }); };
    const L = mid - size / 2 - 3, R = mid + size / 2 + 3, tl = 'Push', tr = 'Barriers'; return [svg('path', { d: `M0 ${y}H${w}`, class: 'ink' }), svg('path', { d: `M${w / 2 - 6} ${y + 11}l6 -7l6 7Z`, class: 'ink thin dark' }), arrow(L, 1, r.push, 'c'), arrow(R, -1, r.hold + r.pushback, 'cost'), svg('rect', { x: mid - size / 2, y: y - size, width: size, height: size, rx: 6, class: 'ink dark2' }), svg('text', { x: mid, y: y - size / 2 + 6, 'text-anchor': 'middle', class: 'big white' }, (r.net > 0 ? '+' : '') + num(r.net, 1)), text(0, 13, `${tl} ${num(r.push)}`, 'start'), text(w, 13, `${tr} ${num(r.hold)}${r.pushback ? ` + pushback ${num(r.pushback, 1)}` : ''}`, 'end')];
  };
  const p = plot(f, { height: 94, label: 'A block pushed from the left and held back from the right', draw }), tokens = h('div.lab-coins', { role: 'img' }), undo = button('Undo', () => { const u = past.pop(); if (u) { u[0][u[1]]--; sync(); } }), left = () => points - a.reduce((x, y) => x + y, 0) - b.reduce((x, y) => x + y, 0);
  const cards = (items, spend, up) => items.map((x, i) => { const n = h('b.num'), btn = h('button.lab-force', { type: 'button', onclick: () => { const room = up ? x.v + spend[i] < x.max : x.v - spend[i] > x.min; if (left() > 0 && room) { spend[i]++; past.push([spend, i]); sync(); } } }, h('span.lab-force-t', null, x.t), n, h('span.lab-mark', null, sign(up ? '+' : '-'))); return { btn, n, x, i, spend, up }; }), L = cards(pushes, a, true), R = cards(barriers, b, false);
  const sync = () => {
    const r = weigh(W, a, b), l = left(); p.paint(); [...L, ...R].forEach(c => { const v = c.up ? c.x.v + c.spend[c.i] : c.x.v - c.spend[c.i], stuck = c.up ? v >= c.x.max : v <= c.x.min; c.n.textContent = num(v, 1); c.btn.setAttribute('aria-disabled', String(stuck || l <= 0)); c.btn.setAttribute('aria-label', `${c.up ? 'Add push' : 'Lower barrier'}: ${c.x.t}, now ${num(v, 1)}${stuck ? ', as far as it goes' : ''}`); c.btn.classList.toggle('stuck', stuck); });
    tokens.replaceChildren(...Array.from({ length: points }, (_, i) => h('i', { class: i < l ? '' : 'off' }))); tokens.setAttribute('aria-label', `${some(l, 'point')} left`); undo.disabled = !past.length;
    f.tell(r.net > 0 ? `The change moves, with ${num(r.net, 1)} to spare.${r.pushback ? ` Pushing cost you ${num(r.pushback, 1)} in pushback.` : ''}` : r.net === 0 ? 'Dead level. Nothing moves yet.' : `The barriers are winning by ${num(-r.net, 1)}.${r.pushback ? ` ${num(r.pushback, 1)} of that is pushback you stirred up.` : ''}`); f.report({ net: r.net, pointsLeft: l });
  };
  f.pic.append(p.el); f.ctl.append(h('div.lab-purse', null, h('span', { 'aria-hidden': 'true' }, 'Points'), tokens, undo), h('div.lab-sides', null, h('div', { role: 'group', 'aria-label': 'Push harder' }, h('p', null, 'Push harder'), L.map(c => c.btn)), h('div', { role: 'group', 'aria-label': 'Lower a barrier' }, h('p', null, 'Lower a barrier'), R.map(c => c.btn)))); p.start(); sync(); return f.end;
}
