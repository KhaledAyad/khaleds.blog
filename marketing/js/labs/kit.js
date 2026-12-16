// Shared parts for the labs: the frame, buttons, choices and a drawing that fits its box.
import { h, svg, inline, reduced, num, money } from '../dom.js';

let seq = 0;
export const uid = p => `lab-${p}-${++seq}`;
const tidy = v => Math.round(v * 100) / 100;

// Every lab sits in one frame: a sentence that says what is happening, the picture, the controls, the formula.
export function frame(root, api, { id, name, formula }) {
  const timers = new Set(), undo = [], say = h('p.lab-say'), pic = h('div.lab-pic'), ctl = h('div.lab-ctl');
  const live = h('div.sr', { role: 'status', 'aria-live': 'polite' });
  const el = h('section.lab', { 'aria-label': name, 'data-lab': id }, say, h('div.lab-body', null, pic, ctl), h('p.lab-foot', null, inline(formula), ' ', h('span.lab-nb', null, 'A simplified model.')), live);
  root.append(el);
  let first = true, quiet = true, speak = 0, hush = 0;
  const f = {
    el, pic, ctl,
    after(ms, fn) { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; },
    stop(t) { clearTimeout(t); timers.delete(t); },
    onEnd(fn) { undo.push(fn); },
    // The sentence changes at once for the eye, and is read out once things settle.
    tell(text, spoken = text) {
      say.textContent = text; if (quiet) { quiet = false; return; }
      f.stop(speak); f.stop(hush); speak = f.after(700, () => { live.textContent = spoken; hush = f.after(6000, () => { live.textContent = ''; }); });
    },
    // Figures that do not exist yet (no test run, no answer locked in) are left out.
    report(metrics) {
      const out = {}; for (const k in metrics) if (Number.isFinite(metrics[k])) out[k] = tidy(metrics[k]);
      if (first) { first = false; api?.report?.(out, { initial: true }); } else api?.report?.(out);
    },
    end() { for (const t of timers) clearTimeout(t); timers.clear(); undo.forEach(fn => fn()); el.remove(); },
  };
  return f;
}

// An SVG drawn at real pixel size, so labels never shrink on a phone. draw(width, height) returns nodes.
export function plot(f, { height, label, draw, cls = '' }) {
  const el = svg('svg', { role: 'img', 'aria-label': label, class: 'lab-svg ' + cls }); let w = 0;
  const tall = () => (typeof height === 'function' ? height(w) : height);
  const paint = () => { const H = tall(); el.setAttribute('viewBox', `0 0 ${w} ${H}`); el.setAttribute('height', H); el.replaceChildren(...[draw(w, H)].flat(9).filter(Boolean)); };
  const fit = () => { const now = Math.round(el.parentNode?.clientWidth || 0) || 300; if (now !== w) { w = now; return true; } return false; };
  const see = new ResizeObserver(() => { if (fit()) paint(); }); f.onEnd(() => see.disconnect());
  return { el, paint() { fit(); paint(); }, start() { see.observe(el.parentNode); fit(); paint(); }, at(e) { const r = el.getBoundingClientRect(); return { x: (e.clientX - r.left) * w / (r.width || 1), y: (e.clientY - r.top) * tall() / (r.height || 1) }; }, get width() { return w; } };
}

// A minus and a plus with the value between them.
export function stepper({ label, value, min, max, step = 1, fmt = num, onput, hideLabel }) {
  let v = value; const id = uid('s'), out = h('output.lab-step-v', { id });
  const go = d => { const n = Math.min(max, Math.max(min, Math.round((v + d * step) / step * 1e6) / 1e6 * step)); if (n !== v) { v = n; paint(); onput?.(v); } };
  const less = h('button.lab-sq', { type: 'button', 'aria-label': `Less: ${label}`, onclick: () => go(-1) }, sign('-')), more = h('button.lab-sq', { type: 'button', 'aria-label': `More: ${label}`, onclick: () => go(1) }, sign('+'));
  const paint = () => { out.textContent = fmt(v); less.setAttribute('aria-disabled', String(v <= min)); more.setAttribute('aria-disabled', String(v >= max)); };
  paint();
  return { el: h('div.lab-step', { role: 'group', 'aria-label': label }, hideLabel ? null : h('span.lab-step-t', { 'aria-hidden': 'true' }, label), less, out, more), get: () => v, set(n) { v = n; paint(); } };
}
export function sign(s) {
  return svg('svg', { viewBox: '0 0 20 20', width: 20, height: 20, 'aria-hidden': 'true', class: 'lab-sign' }, svg('path', { d: s === '+' ? 'M10 3V17M3 10H17' : s === '-' ? 'M3 10H17' : s === 'yes' ? 'M3 11L8 16L17 4' : 'M4 4L16 16M16 4L4 16' }));
}

// Pick one of a few. Real radio buttons underneath, so arrow keys work.
export function choice({ label, options, value, onput }) {
  const name = uid('c');
  const el = h('div.lab-choice', { role: 'radiogroup', 'aria-label': label }, options.map(([v, t]) => { const i = h('input', { type: 'radio', name, value: String(v) }); i.checked = v === value; i.addEventListener('change', () => { if (i.checked) onput(v); }); return h('label', null, i, h('span', null, t)); }));
  return { el };
}
export const button = (text, onclick, kind = 'small') => h('button.btn.' + kind, { type: 'button', onclick }, text);
export const row = (...kids) => h('div.lab-row', null, kids);

// Text in a drawing. Pass at: 'start' | 'middle' | 'end', cls: 'big' | 'soft' | 'tag'.
export const text = (x, y, s, at = 'start', cls = '') => svg('text', { x, y, 'text-anchor': at, class: cls }, s);
let pen; export function widthOf(s, font = '600 13px Figtree, system-ui, sans-serif') { pen ||= document.createElement('canvas').getContext('2d'); pen.font = font; return pen.measureText(s).width; }
export function trim(s, max, font) { s = String(s ?? ''); if (widthOf(s, font) <= max) return s; while (s.length > 1 && widthOf(s + '...', font) > max) s = s.slice(0, -1); return s.trimEnd() + '...'; }
export const path = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');

// Round a number to something a person would say: 1, 2 or 5, then noughts.
export function nice(x) { if (!(x > 0)) return 1; const p = 10 ** Math.floor(Math.log10(x)), m = x / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
export const coin = v => (v < 0 ? '-£' : '£') + Math.abs(v).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const pounds = v => (Math.abs(v) < 20 && Math.abs(v - Math.round(v)) > 0.004 ? coin(v) : money(v));
export const short = v => { const a = Math.abs(v), s = v < 0 ? '-£' : '£'; return a >= 1e6 ? s + num(a / 1e6, 1) + 'm' : a >= 10000 ? s + num(a / 1000, a < 1e5 ? 1 : 0) + 'k' : pounds(v); };
export const pct = (v, d = 0) => num(v, d) + '%';
export const some = (n, one, many = one + 's') => `${num(n)} ${Math.round(n) === 1 ? one : many}`;
export const still = reduced;

// Steps a slider from a to b, easing the learner's eye. Used for count-up style moves; jumps when motion is reduced.
export function glide(f, ms, tick, done) {
  if (reduced()) { tick(1); done?.(); return () => {}; }
  let id = 0, t0 = 0, dead = false; const run = t => { if (dead) return; t0 ||= t; const p = Math.min(1, (t - t0) / ms); tick(p); if (p < 1) id = requestAnimationFrame(run); else done?.(); };
  id = requestAnimationFrame(run); const stop = () => { dead = true; cancelAnimationFrame(id); }; f.onEnd(stop); return stop;
}
