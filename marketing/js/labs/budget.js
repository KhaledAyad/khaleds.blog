// Three labs about spending: split (cut the budget in two), allocate (feed the channels), auction (cards that reorder).
import { h, svg, slider, num, money, clamp } from '../dom.js';
import { frame, plot, text, trim, path, button, nice, pounds, short, pct, some, sign, coin, widthOf } from './kit.js';
import { read, named, list } from './models.js';
import * as M from './models-market.js';

// One bar, cut in two. Watch the running profit: sales ads start fast and stay flat, brand starts slow and bends upwards.
export function split(root, params = {}, api) {
  const budget = read(params.budget, 10000, 1, 1e9), years = Math.round(read(params.years, 3, 3, 6)); let share = clamp(Math.round(read(params.share, 0)), 0, 100);
  const f = frame(root, api, { id: 'split', name: 'Sales now or brand model', formula: '**Profit** = what the ads bring in less their cost. Made-up numbers.' });
  const T = years * 12, flat = M.splitLine(budget, 0, T), top = M.splitLine(budget, M.bestSplit(budget, T).share, T)[T] * 1.12;
  const draw = (w, H) => {
    const line = M.splitLine(budget, share, T), low = Math.min(0, ...M.splitLine(budget, 100, T)), x0 = 3, x1 = w - 6, y1 = H - 20, y0 = 14, X = m => x0 + m / T * (x1 - x0), Y = v => y1 - (v - low) / (top - low) * (y1 - y0), out = [], spot = (m, name) => { const v = line[m], x = X(m), end = m === T || x > w - 80; return [svg('circle', { cx: x, cy: Y(v), r: 7, class: 'ink c' }), text(end ? x1 : x - 2, clamp(Y(v) - 17, 12, y1 - 4), short(v), 'end', 'big halo')]; };
    for (let y = 1; y <= years; y++) out.push(svg('path', { d: `M${X(y * 12)} ${y0}V${y1}`, class: 'grid' }), text(X(y * 12 - 6), H - 4, `year ${y}`, 'middle', 'soft'));
    out.push(svg('path', { d: `M${x0} ${Y(0)}H${x1}`, class: 'ink thin' }), svg('path', { d: path(flat.map((v, m) => [X(m), Y(v)])), class: 'ink thin dash' }), svg('path', { d: path(line.map((v, m) => [X(m), Y(v)])), class: 'fat-o' }), svg('path', { d: path(line.map((v, m) => [X(m), Y(v)])), class: 'fat' }));
    out.push(text(x0 + 5, y0 + 4, 'Profit so far', 'start', 'soft halo'), spot(12), spot(36)); return out;
  };
  const p = plot(f, { height: w => (w > 400 ? 250 : 188), label: 'Running profit over the years for this split, beside the dashed line for spending it all on sales now', draw });
  const brand = h('span.lab-cut-a'), now = h('span.lab-cut-b'), inp = h('input', { type: 'range', min: '0', max: '100', step: '1', 'aria-label': 'Share of the budget spent on brand' }), bar = h('div.lab-cut', null, brand, now, inp);
  const sync = () => {
    const r = M.split(budget, share), z = M.split(budget, 0), d1 = r.profit1 - z.profit1, d3 = r.profit3 - z.profit3, say = d => (Math.abs(d) < budget * 0.004 ? 'level' : `${money(Math.abs(d))} ${d > 0 ? 'ahead' : 'behind'}`); bar.style.setProperty('--at', share + '%'); inp.setAttribute('aria-valuetext', `${share}% on brand, ${100 - share}% on sales now`);
    const px = (bar.clientWidth || 290) / 100, fitted = (part, ...names) => names.map(n => n + pct(part)).find(t => part * px > widthOf(t, '800 16px Bricolage') + 20) || ''; brand.textContent = fitted(share, 'Brand ', ''); now.textContent = fitted(100 - share, 'Sales now ', 'Sales ', '');
    p.paint(); f.tell(share === 0 ? `All on sales now: ${money(r.profit1)} in year one, ${money(r.profit3)} after three.` : `Next to all sales ads: ${say(d1)} after one year, ${say(d3)} after three.`); f.report({ brandShare: share, profit1: r.profit1, profit3: r.profit3, gap: r.gap });
  };
  inp.value = share; inp.addEventListener('input', () => { share = +inp.value; sync(); });
  f.pic.append(p.el, h('p.lab-keys', null, h('span', null, h('i.k-c'), 'Your split'), h('span', null, h('i.k-dash'), 'All on sales now'))); f.ctl.append(h('p.lab-cut-t', { 'aria-hidden': 'true' }, 'Slide to cut the budget in two'), bar); p.start(); sync(); return f.end;
}

// Each channel starts keen and gets full. Feed the one whose next spoonful earns the most.
export function allocate(root, params = {}, api) {
  const budget = read(params.budget, 12000, 1, 1e10), BLOCKS = 20, each = budget / BLOCKS; let ch = list(params.channels).slice(0, 5).map((c, i) => ({ t: named(c.t, `Channel ${i + 1}`), max: read(c.max, 300, 0, 1e9), half: read(c.half, budget / 4, 0, 1e10) })); if (!ch.length) ch = [{ t: 'Search ads', max: 400, half: budget / 4 }, { t: 'Social ads', max: 700, half: budget }];
  const n = ch.map(() => 0), best = M.bestAllocation(ch, budget, BLOCKS).sales, f = frame(root, api, { id: 'allocate', name: 'Sharing a budget model', formula: '**Sales** = the most it could sell x spend / (spend + spend that gets half).' });
  const tokens = h('div.lab-coins.tiny', { role: 'img' }), top = Math.max(...ch.map(c => M.channelSales(c, budget)), 1), clear = button('Start again', () => { n.fill(0); sync(); });
  const rows = ch.map((c, i) => {
    const g = svg('svg', { viewBox: '0 0 84 58', width: 84, height: 58, 'aria-hidden': 'true', class: 'lab-svg lab-mini' }), spent = h('b.num'), next = h('span');
    const less = h('button.lab-sq', { type: 'button', onclick: () => { if (n[i]) { n[i]--; sync(); } } }, sign('-')), more = h('button.lab-sq', { type: 'button', onclick: () => { if (left() > 0) { n[i]++; sync(); } } }, sign('+'));
    return { g, spent, next, less, more, el: h('li.lab-chan', null, g, h('div.lab-chan-t', null, h('strong', null, c.t), spent, next), h('div.lab-pair', null, less, more)) };
  });
  const left = () => BLOCKS - n.reduce((a, b) => a + b, 0);
  const sync = () => {
    const spend = n.map(x => x * each), total = M.allocSales(ch, spend), l = left(), X = v => 3 + v / budget * 78, gap = best > 0 ? Math.max(0, (best - total) / best * 100) : 0;
    rows.forEach((r, i) => {
      const c = ch[i], Y = v => 54 - v / top * 48, pts = to => Array.from({ length: 31 }, (_, k) => [X(to * k / 30), Y(M.channelSales(c, to * k / 30))]), got = M.channelSales(c, spend[i]), gain = M.channelSales(c, spend[i] + each) - got;
      r.g.replaceChildren(svg('path', { d: 'M3 2V54H82', class: 'ink thin' }), spend[i] ? svg('path', { d: path(pts(spend[i])) + `V54H3Z`, class: 'c' }) : '', svg('path', { d: path(pts(budget)), class: 'ink thin' }), svg('circle', { cx: X(spend[i]), cy: Y(got), r: 5, class: 'ink thin w' }));
      r.spent.textContent = `${short(spend[i])}, ${num(got)} sold`; r.next.textContent = `next ${short(each)}: +${num(gain, gain < 10 ? 1 : 0)}`; r.less.setAttribute('aria-label', `Take ${money(each)} from ${c.t}`); r.more.setAttribute('aria-label', `Give ${money(each)} to ${c.t}`); r.less.setAttribute('aria-disabled', String(!n[i])); r.more.setAttribute('aria-disabled', String(l <= 0));
    });
    tokens.replaceChildren(...Array.from({ length: BLOCKS }, (_, i) => h('i', { class: i < l ? '' : 'off' }))); tokens.setAttribute('aria-label', `${money(l * each)} left`); clear.disabled = l === BLOCKS;
    f.tell(l === BLOCKS ? `You have ${money(budget)} to share. Nothing is spent yet.` : `${num(total)} sales so far. ${l ? `${money(l * each)} still to spend.` : gap < 0.05 ? 'That is the best this budget can do.' : `The best share-out would sell ${num(best - total, best - total < 10 ? 1 : 0)} more.`}`); f.report({ sales: total, gap, left: l * each });
  };
  f.el.querySelector('.lab-body').classList.add('one'); f.pic.append(h('div.lab-purse', null, tokens, clear), h('ul.lab-list', null, rows.map(r => r.el))); f.ctl.remove(); sync(); return f.end;
}

// The cards sort themselves by score, not by bid. You pay just enough to stay above the card below.
export function auction(root, params = {}, api) {
  const value = read(params.value, 4, 0, 1e6), clicks = read(params.clicks, 1000, 0, 1e9), rivals = list(params.rivals).slice(0, 5).map((r, i) => ({ t: named(r.t, `Rival ${i + 1}`), bid: read(r.bid, 1, 0, 1e6), quality: read(r.quality, 5, 1, 10) }));
  const bMax = +Math.max(value * 1.5, ...rivals.map(r => r.bid * 1.4), 1).toFixed(1), s = { bid: clamp(read(params.bid, +(value * 0.5).toFixed(1), 0, 1e6), 0, bMax), quality: clamp(Math.round(read(params.quality, 4)), 1, 10) };
  const f = frame(root, api, { id: 'auction', name: 'Ad auction model', formula: '**Score** = bid x quality. **You pay** the next score / your quality, plus 1p.' });
  const cards = [...rivals.map(r => ({ ...r })), { you: true, t: 'You' }].map(r => { const place = h('span.lab-place'), score = h('span'), got = h('b.num'); return { r, place, score, got, el: h('li.lab-card' + (r.you ? '.me' : ''), null, place, h('span.lab-card-t', null, h('strong', null, r.t), score), got) }; }), ol = h('ol.lab-cards', null, cards.map(c => c.el)), TALL = 47;
  ol.style.height = cards.length * TALL - 5 + 'px';
  const sync = () => {
    const a = M.auction({ value, rivals, clicks }, s.bid, s.quality), seat = c => a.order.findIndex(o => (c.r.you ? o.you : !o.you && o.t === c.r.t && o.bid === c.r.bid));
    cards.forEach(c => { let i = seat(c); const out = i < 0; if (out) i = cards.length - 1; const o = out ? { score: 0, clicks: 0 } : a.order[i]; c.el.style.transform = `translateY(${i * TALL}px)`; c.place.textContent = out ? '-' : String(i + 1); c.el.classList.toggle('unseen', out || i >= M.SLOTS); const bid = c.r.you ? s.bid : c.r.bid, q = c.r.you ? s.quality : c.r.quality; c.score.textContent = `${coin(bid)} x ${num(q, 1)} = ${num(o.score, 1)}`; c.got.textContent = o.clicks ? some(o.clicks, 'click') : 'not shown'; c.i = i; });
    const focusless = [...cards].sort((x, y) => x.i - y.i); focusless.forEach(c => c.el.setAttribute('aria-posinset', String(c.i + 1)));
    f.tell(s.bid <= 0 ? 'No bid, no ad, no clicks.' : !a.clicks ? `Place ${a.position}. Only the top three ads are shown, so nobody sees yours.` : `Place ${a.position}: ${some(a.clicks, 'click')} at ${coin(a.cpc)} each. ${a.profit < 0 ? `You lose ${money(-a.profit)}.` : `Profit ${money(a.profit)}.`}`); f.report({ position: a.position, cpc: a.cpc, profit: a.profit });
  };
  f.pic.append(ol); f.ctl.append(slider({ label: `Your bid (a click earns ${pounds(value)})`, min: 0, max: bMax, step: 0.1, value: s.bid, fmt: coin, onput: v => { s.bid = v; sync(); } }).el, slider({ label: 'Your ad quality out of 10', min: 1, max: 10, step: 1, value: s.quality, fmt: v => num(v), onput: v => { s.quality = v; sync(); } }).el); sync(); return f.end;
}
