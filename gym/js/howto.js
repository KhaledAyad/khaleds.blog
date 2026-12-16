// How an exercise is done: the drawing or video, three lines, one thing to avoid. Used in a sheet here, and on the exercise's own page.
import { h, sheet } from './dom.js';
import { media, stopMedia } from './media.js';
import { state } from './store.js';
import { partName, listWords } from './words.js';
import { leftIn } from './plan.js';

const out = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
function credit(x) {
  if (x.clip) { const c = x.clip, l = /^CC (BY(?:-SA)?) (\d\.\d)$/.exec(c.lic); return h('p', { class: 'note' }, `Clip by ${c.by}, `, out('https://' + c.from, c.from), ', ', l ? out(`https://creativecommons.org/licenses/${l[1].toLowerCase()}/${l[2]}/`, c.lic) : c.lic, ', trimmed.'); }
  if (x.video) { const v = x.video, own = /^https:\/\/www\.youtube\.com\//.test(v.channel || ''); return h('p', { class: 'note' }, 'Video by ', out(own ? v.channel : `https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}&t=${Math.floor(v.start)}s`, v.by), ' on YouTube.'); }
}
export function about(x) {
  const lower = a => listWords(a.map(p => p === 'full' ? 'your whole body' : partName(p).toLowerCase())), left = x.kind === 'reps' && x.style !== 'warmup' ? leftIn(x, state.set.goal, state.set.hard) : 0;
  return [h('ol', { class: 'cues' }, x.cues.map(c => h('li', {}, c))), h('p', { class: 'avoid' }, h('b', {}, 'Avoid: '), x.mistake),
    h('p', { class: 'note' }, `Trains ${lower(x.parts)}${x.also.length ? ', and some ' + lower(x.also) : ''}.${left ? ` Stop when you could do about ${left} more.` : ''}`), credit(x)];
}
export function howto(x, { closed } = {}) {
  const m = media(); sheet(x.name, h('div', {}, m.el, m.pick, about(x)), { closed: () => { stopMedia(); if (closed) closed(); } }); m.show(x);
}
