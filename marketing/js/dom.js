// Small helpers. Lesson text never reaches innerHTML.
export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'); const n = document.createElement(name || 'div');
  if (cls.length) n.className = cls.join(' ');
  for (const k in props || {}) { const v = props[k]; if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const s in v) n.style.setProperty(s, v[s]);
    else if (k === 'class') n.className += ' ' + v; else if (k in n && typeof v !== 'string') n[k] = v; else n.setAttribute(k, v === true ? '' : v); }
  put(n, kids); return n;
}
export function put(n, kids) { for (const k of [kids].flat(9)) if (k != null && k !== false) n.append(k.nodeType ? k : String(k)); return n; }
export function svg(tag, props, ...kids) { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in props || {}) if (props[k] != null) n.setAttribute(k, props[k]); for (const k of kids.flat(9)) if (k != null && k !== false) n.append(k.nodeType ? k : String(k)); return n; }
// **bold**, *italic* only
export function inline(s) { const out = []; let m, i = 0; const re = /\*\*([^*]+)\*\*|\*([^*]+)\*/g; s = String(s ?? ''); while ((m = re.exec(s))) { if (m.index > i) out.push(s.slice(i, m.index)); out.push(h(m[1] ? 'strong' : 'em', null, m[1] || m[2])); i = re.lastIndex; } if (i < s.length) out.push(s.slice(i)); return out; }
export function rich(s) { return String(s ?? '').split(/\n\n+/).map(p => h('p', null, inline(p))); }
export const money = v => (v < 0 ? '-£' : '£') + Math.abs(Math.round(v)).toLocaleString('en-GB');
export const num = (v, d = 0) => Number(v).toLocaleString('en-GB', { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// A labelled slider. onput(value) fires on every move. Returns {el, set, get}
export function slider({ label, min, max, step = 1, value, fmt = num, onput }) {
  const out = h('output', null, fmt(value)); const id = 'r' + Math.random().toString(36).slice(2, 8);
  const inp = h('input', { type: 'range', id, min: String(min), max: String(max), step: String(step) }); inp.value = value;
  const paint = () => { inp.style.setProperty('--fill', ((inp.value - min) / (max - min) * 100) + '%'); out.textContent = fmt(+inp.value); inp.setAttribute('aria-valuetext', fmt(+inp.value)); };
  inp.addEventListener('input', () => { paint(); onput && onput(+inp.value); }); paint();
  return { el: h('div.range', null, h('div.range-top', null, h('label', { for: id }, label), out), inp), set(v) { inp.value = v; paint(); }, get: () => +inp.value, input: inp };
}
