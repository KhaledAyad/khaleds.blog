// Two labs about guessing well: fermi (small guesses multiply) and forecast (are you as sure as you think?).
import { h, svg, slider, num, money, clamp } from '../dom.js';
import { frame, plot, text, trim, button, pct, some, sign, nice } from './kit.js';
import { read, named, list, fermi as work, timesOff, inRange } from './models.js';

const figure = (v, unit = '') => { const u = String(unit).trim(), digits = Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2; return u.startsWith('£') ? (Math.abs(v) >= 20 ? money(v) : '£' + num(v, 2)) + (u.length > 1 ? ' ' + u.slice(1).trim() : '') : u === '%' ? num(v, digits) + '%' : num(v, digits) + (u ? ' ' + u : ''); };

// One step at a time. Each locked guess joins the chain and the running answer multiplies.
export function fermi(root, params = {}, api) {
  const unit = named(params.unit, ''); let steps = list(params.steps).slice(0, 7).map((x, i) => { const answer = read(x.answer, 1, 0, 1e15), low = read(x.low, answer / 10 || 0, 0, 1e15), high = read(x.high, answer * 10 || 1, 0, 1e15); return { t: named(x.t, `Step ${i + 1}`), how: named(x.how, ''), answer, low: Math.min(low, high), high: Math.max(low, high) || 1 }; }); if (!steps.length) steps = [{ t: 'How many?', how: '', answer: 10, low: 1, high: 100 }];
  const f = frame(root, api, { id: 'fermi', name: 'Estimate by steps', formula: '**Your estimate** = every guess multiplied together.' }), share = x => x.high <= 1, show = (x, v) => (share(x) ? pct(v * 100, v < 0.1 ? 1 : 0) : num(v, v < 10 ? 1 : 0));
  let got = [], at = 0, guess = 0; const chain = h('ol.lab-chain'), spot = h('div.lab-ask');
  // Wide ranges slide by multiples, narrow ones by equal steps.
  const scale = x => { const wide = x.low > 0 && x.high / x.low >= 30, tidy = v => { const p = 10 ** (Math.floor(Math.log10(Math.max(v, 1e-9))) - 1); return v >= x.high ? x.high : v <= x.low ? x.low : Math.round(v / p) * p; }; return i => tidy(wide ? x.low * (x.high / x.low) ** (i / 100) : x.low + (x.high - x.low) * i / 100); };
  const tell = () => { const done = at >= steps.length, r = work(steps.slice(0, got.length), got); f.tell(done ? (r.off < 1.15 ? `Your ${figure(r.total, unit)} is almost spot on. Our figure: ${figure(r.answer, unit)}.` : `You said ${figure(r.total)}, we say ${figure(r.answer, unit)}: ${num(r.off, 1)} times too ${r.big ? 'big' : 'small'}.`) : got.length ? `So far: ${num(r.total, r.total < 100 ? 1 : 0)}. ${some(steps.length - at, 'guess', 'guesses')} to go.` : `${some(steps.length, 'small guess', 'small guesses')}, multiplied, make one big estimate.`); f.report({ total: got.length ? r.total : 0, off: done ? r.off : undefined }); };
  const paint = () => {
    const done = at >= steps.length;
    chain.replaceChildren(...steps.map((x, i) => {
      const ready = i < got.length, off = ready ? timesOff(got[i], x.answer) : 1; if (!done) return h('li', { class: ready ? 'in' : i === at ? 'now' : '' }, h('span.lab-x', { 'aria-hidden': 'true' }, i ? 'x' : ''), h('span.lab-link', null, x.t), h('b.num', null, ready ? show(x, got[i]) : i === at ? '...' : '?'));
      return h('li.done', null, h('span.lab-x', { 'aria-hidden': 'true' }, i ? 'x' : ''), h('details', null, h('summary', null, h('span.lab-link', null, x.t), h('span.lab-vs', null, `${show(x, got[i])}, we say ${show(x, x.answer)}`), h('span.lab-off' + (off <= 1.5 ? '.ok' : ''), null, off <= 1.15 ? 'close' : off > 1e6 ? 'way off' : `${num(off, 1)}x ${got[i] > x.answer ? 'high' : 'low'}`)), x.how ? h('p', null, x.how) : null));
    }));
    if (done) { spot.replaceChildren(h('p.lab-hint', null, 'Tap a step to see our working.'), button('Start again', () => { got = []; at = 0; paint(); tell(); })); return; }
    const x = steps[at], v = scale(x); guess = v(50); const lock = button('', () => { got.push(guess); at++; paint(); tell(); (at < steps.length ? spot.querySelector('input') : spot.querySelector('button'))?.focus({ preventScroll: true }); }, 'main'), name = () => { lock.textContent = `Lock in ${show(x, guess)}`; }; name();
    const sl = slider({ label: 'Your guess', min: 0, max: 100, step: 1, value: 50, fmt: i => show(x, v(i)), onput: i => { guess = v(i); name(); } }); sl.input.setAttribute('aria-label', `${x.t}: your guess`); spot.replaceChildren(sl.el, lock);
  };
  f.pic.append(chain); f.ctl.append(spot); paint(); tell(); return f.end;
}

// Give a low and a high you are 80% sure of. Being right every time means your ranges are too wide.
export function forecast(root, params = {}, api) {
  let items = list(params.items).slice(0, 12).map(x => ({ q: named(x.q, ''), answer: read(x.answer, NaN), unit: named(x.unit, '') })).filter(x => x.q && Number.isFinite(x.answer)); if (!items.length) items = [{ q: 'How many weeks are there in ten years?', answer: 522, unit: 'weeks' }];
  const f = frame(root, api, { id: 'forecast', name: 'How sure are you', formula: '**Well judged** = about 8 in 10 answers land inside your ranges.' }), hits = []; let at = 0, shown = null;
  const pips = h('div.lab-marks', { role: 'img' }), q = h('p.lab-q'), low = field('Low'), high = field('High'), err = h('p.lab-err', { role: 'alert' }), form = h('form.lab-form', { novalidate: '' }), next = button('Next question', () => { at++; shown = null; draw(); (at < items.length ? low.input : form)?.focus?.({ preventScroll: true }); }, 'main'), lock = h('button.btn.main', { type: 'submit' }, 'Lock it in');
  function field(t) { const input = h('input.lab-in', { type: 'text', inputmode: 'decimal', autocomplete: 'off', enterkeyhint: t === 'Low' ? 'next' : 'done' }), u = h('small'); return { input, u, el: h('label.lab-field', null, h('span', null, t + ' ', u), input) }; }
  const parse = v => { const c = String(v).trim().toLowerCase().replace(/[£,%\s]/g, ''), m = /^(-?\d*\.?\d+)(k|m|bn|b)?$/.exec(c); return m ? +m[1] * ({ k: 1e3, m: 1e6, b: 1e9, bn: 1e9 }[m[2]] || 1) : NaN; };
  const p = plot(f, { height: 92, label: 'Your range and the answer', draw: w => {
    if (!shown) return []; const { lo, hi, a, hit, unit } = shown, span = Math.max(hi, a) - Math.min(lo, a) || Math.abs(a) || 1, from = Math.min(lo, a) - span * 0.12, to = Math.max(hi, a) + span * 0.12, X = v => 8 + (v - from) / (to - from) * (w - 16), l = X(lo), r = Math.max(X(hi), l + 4), end = (x, t, d) => text(clamp(x, 4, w - 4), 88, t, d, 'soft halo'), wide = r - l > 110;
    return [svg('path', { d: `M4 54H${w - 4}`, class: 'ink thin' }), svg('rect', { x: l, y: 43, width: r - l, height: 22, rx: 8, class: 'ink ' + (hit ? 'c' : 'w') }), wide ? [end(l, num(lo, 2), 'start'), end(r, num(hi, 2), 'end')] : end(clamp((l + r) / 2, 60, w - 60), `${num(lo, 2)} to ${num(hi, 2)}`, 'middle'), svg('path', { d: `M${X(a)} 28V66`, class: 'ink' }), svg('circle', { cx: X(a), cy: 54, r: 6, class: 'ink thin ' + (hit ? 'greenfill' : 'redfill') }), text(clamp(X(a), 60, w - 60), 18, figure(a, unit), 'middle', 'big halo')]; } });
  const tell = () => { const n = hits.length, y = hits.filter(Boolean).length; f.tell(shown ? (shown.hit ? `Inside. You have caught ${y} of ${n}.` : `Outside. You have caught ${y} of ${n}.`) : at >= items.length ? `You caught ${y} of ${n}. If you were truly 80% sure, about ${num(n * 0.8)} would be inside. ${y < n * 0.65 ? 'Your ranges are too narrow.' : y === n && n >= 5 ? 'Your ranges may be too wide.' : 'That is well judged.'}` : n ? `${y} of ${n} inside so far. Be 80% sure, not certain.` : 'Give a low and a high you are 80% sure the answer sits between.'); f.report({ asked: n, hits: y }); };
  const draw = () => {
    const over = at >= items.length, x = items[Math.min(at, items.length - 1)]; pips.replaceChildren(...items.map((_, i) => h('i', { class: i < hits.length ? (hits[i] ? 'yes' : 'no') : i === at ? 'now' : '' }, i < hits.length ? sign(hits[i] ? 'yes' : 'no') : null))); pips.setAttribute('aria-label', `${some(hits.filter(Boolean).length, 'hit')} from ${hits.length} of ${items.length}`);
    q.textContent = over ? '' : x.q; q.hidden = over; p.el.style.display = shown ? '' : 'none'; err.textContent = ''; form.hidden = over || !!shown; next.hidden = over || !shown; next.textContent = at + 1 < items.length ? 'Next question' : 'See how you did';
    if (!shown && !over) { low.input.value = high.input.value = ''; const u = x.unit ? `(${x.unit})` : ''; low.u.textContent = u; high.u.textContent = u; } p.paint(); tell();
  };
  form.addEventListener('submit', e => { e.preventDefault(); if (shown || at >= items.length) return; const a = parse(low.input.value), b = parse(high.input.value); if (!Number.isFinite(a) || !Number.isFinite(b)) { err.textContent = 'Type a number in both boxes.'; (Number.isFinite(a) ? high : low).input.focus(); return; } const x = items[at], hit = inRange(a, b, x.answer); hits.push(hit); shown = { lo: Math.min(a, b), hi: Math.max(a, b), a: x.answer, hit, unit: x.unit }; draw(); next.focus({ preventScroll: true }); });
  form.append(low.el, high.el, err, lock); f.pic.append(pips, q, p.el); f.ctl.append(form, next); p.start(); draw(); return f.end;
}
