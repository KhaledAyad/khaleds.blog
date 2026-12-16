// One big number with a minus and a plus. Tap the number to type it. Holding a button runs on, but is never needed.
import { h, icon } from './dom.js';
import { round, show } from './progress.js';

export function stepper({ value, step, min = 0, max = 9999, unit, caption, name, start, whole, changed }) {
  let v = value, kept = value;   // kept: the last good number, to go back to when what's typed isn't one
  const input = h('input', { type: 'text', inputmode: whole ? 'numeric' : 'decimal', autocomplete: 'off', enterkeyhint: 'done', maxlength: '6', 'aria-label': name }), cap = h('span', { class: 'cap' }, caption || ''), box = h('div', { class: 'step' + (caption ? '' : ' bare'), role: 'group', 'aria-label': name });
  const fit = () => { const t = input.value || '00'; input.style.setProperty('--w', `${[...t].reduce((n, c) => n + (c === '.' || c === ',' ? 0.5 : 1.02), 0.12)}ch`); box.classList.toggle('empty', v == null); };
  const paint = () => { input.value = v == null ? '' : show(v); fit(); };
  const set = n => { v = n == null ? null : Math.min(max, Math.max(min, round(n))); paint(); changed(v); };
  const by = d => set(v == null ? (start ?? min) : d > 0 ? v + step : v - step);
  input.addEventListener('focus', () => { kept = v; input.select(); });
  input.addEventListener('input', () => { const n = parseFloat(input.value.replace(',', '.')); v = isFinite(n) && n >= 0 ? Math.min(max, whole ? Math.round(n) : round(n)) : null; fit(); if (v != null || kept == null) changed(v); });
  input.addEventListener('blur', () => { if (v == null) v = kept; if (v != null && v < min) v = min; paint(); changed(v); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); if (e.key === 'ArrowUp') { e.preventDefault(); by(1); } if (e.key === 'ArrowDown') { e.preventDefault(); by(-1); } });
  const button = (d, shape, label) => {
    let t = 0, ran = false; const b = h('button', { type: 'button', 'aria-label': label + ' ' + name.toLowerCase() }, icon(shape)), stop = () => { clearTimeout(t); t = 0; };
    const run = wait => { t = setTimeout(() => { ran = true; by(d); run(Math.max(60, wait * 0.85)); }, wait); };
    b.addEventListener('pointerdown', e => { if (e.button) return; ran = false; stop(); run(420); });
    for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, stop);
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('click', () => { stop(); if (!ran) by(d); ran = false; });
    return b;
  };
  box.append(button(-1, 'minus', 'Less'), h('label', {}, h('span', { class: 'fig' }, input, unit && h('span', {}, unit)), cap), button(1, 'plus', 'More'));
  v = value; paint();
  return { el: box, get value() { return v; }, set: n => { v = n; paint(); }, caption: t => { cap.textContent = t; }, focus: () => input.focus() };
}
