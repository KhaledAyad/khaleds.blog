// Slides that tell: cover, say, evidence, recap. Short, and never three in a row.
import { h, inline, rich } from '../dom.js';
import { visual } from '../visuals.js';
import { scene } from '../art.js';
import { METERS, fmt, delta } from '../company.js';
import { head } from './ask.js';

export function cover(s, ctx) { const { lesson, company } = ctx; ctx.root.classList.add('is-cover');
  ctx.body.append(h('div.cover', null, h('div.cover-art', { 'aria-hidden': 'true' }, scene(lesson.n, lesson.part)), h('div.cover-t', null, h('p.hint', null, `Lesson ${lesson.n}, about ${lesson.minutes || 15} minutes`), h('h1', null, inline(s.title)), h('p.promise', null, inline(s.promise)))),
    h('section.story', { 'aria-label': 'Pocket Orchard' }, h('h2', null, `Pocket Orchard, month ${lesson.n}`), meters(company.state), lastMonth(company.last), ...company.arrivals.map(a => h('div.arrival', null, h('p', null, h('b', null, `Because of lesson ${a.from}: `), inline(a.text)), chips(a.fx))), h('div', null, rich(s.scene))));
  ctx.main(ctx.resumed ? 'Carry on' : 'Start', ctx.next); }
const lastMonth = m => m ? h('p.hint', null, `Last month: ${m.fresh} new customers, ${m.leave} left, and the bills came to £${m.bills.toLocaleString('en-GB')}.`, m.saved ? ' The money ran out, so Mina borrowed £4,000 from her sister. Trust and team took the knock.' : '') : '';
export const meters = st => h('dl.meters', null, METERS.map(([k, t]) => h('div', null, h('dt', null, t), h('dd.num', null, fmt(k, st[k])))));
export const chips = fx => h('ul.chips', null, METERS.filter(([k]) => fx[k]).map(([k, t]) => h('li', { class: fx[k] > 0 ? 'up' : 'down' }, `${t} `, h('b.num', null, delta(k, fx[k])))));

export function say(s, ctx) { const v = s.visual ? visual(s.visual) : null; ctx.body.append(h('div', { class: 'say' + (v ? ' has-v' : '') }, h('div.say-t', null, head(s.title), s.body ? h('div.lead', null, rich(s.body)) : ''), v ? h('figure.vis', null, v) : ''));
  if (!s.steps?.length) return ctx.main('Next', ctx.next); const ol = h('ol.steps'); ctx.body.append(ol); let i = 0; const step = () => { const li = h('li', null, inline(s.steps[i])); ol.append(li); if (i) li.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); i++; ctx.main(i < s.steps.length ? 'Show the next one' : 'Next', i < s.steps.length ? step : ctx.next); }; step(); }

const LEVELS = [['debunked', 'Debunked'], ['thin', 'Thin'], ['mixed', 'Mixed'], ['good', 'Good'], ['strong', 'Strong']]; const MEAN = { strong: 'Many good studies agree.', good: 'Good studies point the same way.', mixed: 'Studies disagree, or it depends.', thin: 'One study, a small one, or expert opinion.', debunked: 'It fell apart when somebody checked.' };
export function evidence(s, ctx) { const at = LEVELS.findIndex(l => l[0] === s.strength); ctx.body.append(h('p.hint', null, 'How sure can we be?'), head(s.claim), h('div.gauge', { role: 'img', 'aria-label': `Evidence: ${LEVELS[at][1]}. ${MEAN[s.strength]}` }, LEVELS.map(([k, t], i) => h('span', { class: i === at ? 'on ' + k : '' }, t))), h('p.gauge-t', null, MEAN[s.strength]),
  h('div.two', null, h('div.card', null, h('h3', null, 'What supports it'), rich(s.for)), h('div.card', null, h('h3', null, 'What cuts against it'), rich(s.against))), h('div.sowhat', null, h('h3', null, 'So what do you do?'), rich(s.sowhat))); ctx.main('Next', ctx.next); }

export function recap(s, ctx) { const { lesson } = ctx; ctx.root.classList.add('is-recap'); const last = lesson.n === 40; const ta = h('textarea', { rows: '3', 'aria-label': 'What you remember', placeholder: 'Type it roughly. Nobody marks this.' });
  ctx.body.append(h('h1', null, last ? 'You made it to the roof' : 'Before you go'), h('p.lead', null, 'Without looking back: what are the one or two things worth keeping from today?'), ta);
  const show = () => { ta.readOnly = true; const r = ctx.result(); const box = h('div.recap-b', null, h('h2', null, 'Worth keeping'), h('ol.takeaways', null, s.lines.map(l => h('li', null, inline(l)))), r.asked ? h('p', null, `You got ${r.right} of ${r.asked} right first time.`) : '', h('p.tomorrow', null, h('b', null, last ? 'What next: ' : 'Next time: '), inline(s.next)), h('p.hint', null, `${lesson.cards.length} questions from today will come back over the next weeks, just before you'd forget them.`), h('div.recap-art', { 'aria-hidden': 'true' }, scene(lesson.n, lesson.part, { done: true }))); if (ta.value.trim()) ctx.body.append(h('p.hint', null, 'Compare yours with ours. Anything you missed is the bit to watch for in practice.')); ctx.body.append(box); box.scrollIntoView({ block: 'start', behavior: 'smooth' }); ctx.main('Finish', ctx.finish); };
  ctx.main('Show me', show); }
