// Small helpers for making elements. Words always go in as text, never as HTML.
const NS = 'http://www.w3.org/2000/svg';
export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'vars') for (const n in v) e.style.setProperty(n, v[n]);
    else if (k in e && typeof v !== 'string') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...real(kids));
  return e;
}
const real = kids => kids.flat(3).filter(c => c != null && c !== false && c !== '');
export const fill = (e, ...kids) => e.replaceChildren(...real(kids)); // use this, not replaceChildren, which would print the word "false"
export function s(tag, props, ...kids) { const e = document.createElementNS(NS, tag); for (const k in props) e.setAttribute(k, props[k]); e.append(...kids.flat()); return e; }

const SHAPES = {
  back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', go: 'M9 5l7 7-7 7', down: 'M6 9l6 6 6-6', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', check: 'M5 12.5l4.5 4.5L19 7',
  swap: 'M4 9h15M15 5l4 4-4 4M20 16H5M9 12l-4 4 4 4', list: 'M4 7h16M4 12h16M4 17h10', play: 'M8 5.5v13l10.5-6.5z',
  train: 'M5.500 5h13a2.500 2.500 0 0 1 0 5h-13a2.500 2.500 0 0 1 0-5zM5.500 14h13a2.500 2.500 0 0 1 0 5h-13a2.500 2.500 0 0 1 0-5z', progress: 'M4 17l5-5 4 3 7-8', you: 'M12 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c.8-3.4 3.500-5 7-5s6.200 1.600 7 5',
};
export const icon = (name, cls = '') => s('svg', { class: 'i ' + cls, viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: SHAPES[name] }), name === 'train' ? s('rect', { x: 4, y: 6, width: 16, height: 3, rx: 1.5, fill: 'currentColor' }) : []);
export const mark = () => s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('rect', { x: 1, y: 4, width: 22, height: 7, rx: 3.5, fill: 'var(--blue)' }), s('rect', { x: 2, y: 14, width: 20, height: 5, rx: 2.5, fill: 'none', stroke: 'var(--blue)', 'stroke-width': 2 }));
export const brand = () => h('span', { class: 'mark' }, mark(), 'This Set');

export const btn = (cls, text, onclick, more) => h('button', { type: 'button', class: cls, onclick, ...more }, text);
export const iconBtn = (name, label, onclick, more) => h('button', { type: 'button', class: 'icon', 'aria-label': label, onclick, ...more }, icon(name));
export const row = (title, val, onclick, more = {}) => h('button', { type: 'button', class: 'row', onclick, ...more }, h('span', {}, title), val && h('span', { class: 'val' }, val), icon('go', 'go'));
export const bars = (n, done, now = -1) => h('span', { class: 'bars', 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => h('i', { class: i < done ? 'on' : i === now ? 'now' : '' }, i === now && h('u'))));

// Pick one of a few. list: [id, name, line]
export function options(list, now, pick, label) {
  const box = h('div', { class: 'opts', role: 'radiogroup', 'aria-label': label }, list.map(([id, name, line]) => h('button', { type: 'button', class: 'opt', role: 'radio', 'aria-checked': String(id === now), onclick: () => pick(id) }, h('span', {}, h('b', {}, name), line && h('small', {}, line)), icon('check'))));
  return arrows(box);
}
export function segment(list, now, pick, label) {
  const box = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': label }, list.map(([id, name]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(id === now), onclick: e => { for (const b of box.children) b.setAttribute('aria-checked', String(b === e.currentTarget)); stops(box); pick(id); } }, name)));
  return arrows(box);
}
const stops = box => { const on = [...box.children].find(b => b.getAttribute('aria-checked') === 'true') || box.children[0]; for (const b of box.children) b.tabIndex = b === on ? 0 : -1; };
function arrows(box) {                      // arrow keys move between choices, as they do in any radio group
  stops(box);
  box.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const all = [...box.children], n = all[(all.indexOf(document.activeElement) + d + all.length) % all.length]; n.focus(); });
  return box;
}
export const toggle = (title, line, on, flip) => { const b = h('button', { type: 'button', class: 'row', role: 'switch', 'aria-checked': String(on), onclick: () => { on = !on; b.setAttribute('aria-checked', String(on)); flip(on); } }, h('span', {}, title, line && h('small', {}, line)), h('span', { class: 'switch' })); return b; };

// ---- a sheet ----------------------------------------------------------------
let open = null;
export function sheet(title, content, { foot, closed, label = 'Close' } = {}) {
  shut();
  const d = h('dialog', { 'aria-label': title }, h('div', { class: 'sheet-top' }, h('h2', {}, title), iconBtn('close', label, () => d.close())), h('div', { class: 'sheet-in' }, content), foot && h('div', { class: 'sheet-foot' }, foot));
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => { d.remove(); if (open === d) open = null; if (closed) closed(); });
  document.body.append(d); open = d; d.showModal(); if (document.activeElement && document.activeElement.closest('.sheet-top')) document.activeElement.blur();
  return d;
}
export function shut() { if (open) open.close(); }

// ---- a word back, with Undo -------------------------------------------------
export function toast(box, text, undo, secs = 5) {
  clearTimeout(box.timer); const clear = () => { clearTimeout(box.timer); box.replaceChildren(); };
  box.replaceChildren(h('span', {}, text), undo ? btn('', 'Undo', () => { clear(); undo(); }) : '');
  box.timer = setTimeout(clear, secs * 1000);
}
export const toastBox = () => h('div', { class: 'toast', role: 'status' });
