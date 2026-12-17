// Runs one lesson: one slide on screen, one clear thing to press, the answer where the eye already is.
import { h, inline, rich, reduced } from './dom.js';
import * as store from './store.js'; import * as data from './data.js'; import { opening, apply } from './company.js';
import * as ask from './slides/ask.js'; import * as tell from './slides/tell.js'; import * as act from './slides/do.js'; import { recall } from './recall.js'; import { sourceButton } from './sources.js'; import { notesTool, screenName, shortTitle } from './notes.js';
const TYPES = { cover: tell.cover, say: tell.say, evidence: tell.evidence, recap: tell.recap, pick: ask.pick, multi: ask.multi, bet: ask.bet, guess: ask.guess, case: ask.caseStudy, chart: ask.chart, quiz: ask.quiz, worked: ask.worked, sort: act.sort, order: act.order, match: act.match, spot: act.spot, rewrite: act.rewrite, lab: act.lab, decision: act.decision, do: act.doIt, recall };

export async function play(root, n, { onExit, onFinish, test = false, start }) {
  const L = await data.lesson(n); const st = store.get(); store.touchDay();
  const warmIds = n > 1 && !test ? store.warmUp(n) : []; const warm = warmIds.length ? await data.cards(warmIds) : [];
  const slides = (test ? L.slides.filter(s => s.type === 'quiz') : [L.slides[0], ...(warm.length ? [{ type: 'recall', cards: warm }] : []), ...L.slides.slice(1)]).map((s) => ({ s, i: L.slides.indexOf(s) }));
  const saved = test ? null : st.at[n]; const tally = { right: saved?.right || 0, asked: saved?.asked || 0 }; const scored = new Set(saved?.scored || []); let at = 0, leave = [], busy = false;
  const open0 = opening(store.get().picks, n);
  const now = i => { let s = open0.state; for (const [k, p] of Object.entries(store.get().picks)) if (parseInt(k) === n && +k.split('-')[1] < i) s = apply(s, p.fx); return s; };

  const bar = h('div.bar', { role: 'progressbar', 'aria-label': 'Progress through this lesson', 'aria-valuemin': '0', 'aria-valuemax': String(slides.length) }, h('i'));
  const back = h('button.icon', { type: 'button', 'aria-label': 'Back one slide', onclick: () => go(at - 1) }, svgIcon('M15 5l-7 7 7 7')); const close = h('button.icon', { type: 'button', 'aria-label': 'Leave this lesson. Your place is kept.', onclick: () => { clean(); onExit(); } }, svgIcon('M6 6l12 12M18 6L6 18'));
  const notes = notesTool(), stage = h('main.stage', { tabindex: '-1' }), fb = h('p.fb', { role: 'status' }), hush = h('p.sr', { role: 'status' }), btn = h('button.btn.main.go', { type: 'button' }), alt = h('button.btn.quiet.alt', { type: 'button', hidden: true }), src = h('div.srcs');
  const dock = h('footer.dock', null, h('div.dock-in', null, fb, h('div.dock-b', null, alt, btn)));
  root.replaceChildren(h('div.player', { 'data-part': String(L.part) }, h('header.top', null, back, bar, notes.btn, close), notes.panel, stage, dock, hush)); document.title = `${L.title}. Marketing, Properly`;
  document.documentElement.dataset.part = L.part;
  let onMain = null; btn.addEventListener('click', () => { if (!btn.disabled && onMain) onMain(); }); let onAlt = null; alt.addEventListener('click', () => onAlt && onAlt());
  const clean = () => { leave.forEach(f => { try { f && f(); } catch { /* already gone */ } }); leave = []; };

  function go(k) { if (busy || k < 0) return; if (k >= slides.length) return finish(); busy = true; clean(); at = k; const { s, i } = slides[k]; const body = h('div.slide', { class: 't-' + s.type });
    const ctx = { body, root: body, lesson: L, id: `${n}-${i}`, seed: `${n}-${i}`, company: { ...open0, now: now(i) }, resumed: !!saved && saved.i > 0, next: () => go(at + 1), finish,
      score(ok, w = 1) { const key = s.type === 'recall' ? 'r' : i; if (s.type !== 'quiz' && scored.has(key)) return; scored.add(key); tally.asked++; if (ok) tally.right++; keep(); }, calibrate: (lv, ok) => store.setSure(`${n}-${i}`, lv, ok),
      say(t, ok) { fb.textContent = t; dock.classList.toggle('ok', ok === true); dock.classList.toggle('no', ok === false); }, hush(t) { hush.textContent = t; },
      main(label, fn, on = true) { btn.textContent = label; onMain = fn; btn.disabled = !on; btn.classList.remove('waiting'); }, wait(label) { btn.textContent = label; btn.disabled = true; btn.classList.add('waiting'); onMain = null; }, enable(on) { if (onMain) btn.disabled = !on; }, second(label, fn) { alt.textContent = label; alt.hidden = false; onAlt = fn; }, unsecond() { alt.hidden = true; onAlt = null; },
      ready() { ctx.main('Next', ctx.next); btn.focus({ preventScroll: true }); if (s.src?.length || s.note) body.append(sourceButton(s, L.part)); }, result: () => tally, onLeave: f => leave.push(f), top: () => stage.scrollTo(0, 0) };
    if (ctx.resumed && s.type === 'cover') ctx.next = () => go(Math.max(1, slides.findIndex(x => x.i === saved.i)));
    ctx.say('', null); alt.hidden = true; onAlt = null; ctx.main('Next', ctx.next); (TYPES[s.type] || tell.say)(s, ctx);
    if (['say', 'evidence', 'do'].includes(s.type) && (s.src?.length || s.note)) body.append(sourceButton(s, L.part));
    stage.replaceChildren(body); stage.scrollTo(0, 0); bar.firstChild.style.width = (slides.length > 1 ? k / (slides.length - 1) * 100 : 50) + '%'; bar.setAttribute('aria-valuenow', String(k + 1)); back.disabled = k === 0; if (k) keep(); const head = body.querySelector('h1,h2') || stage; head.tabIndex = -1; head.focus({ preventScroll: true }); notes.show({ n, i, where: screenName(L.slides, i), title: shortTitle(head !== stage && head.textContent.trim() || s.title || s.q || s.claim) });
    if (!reduced()) body.animate([{ transform: 'translateX(26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.2,.8,.3,1)' }); busy = false;
    if (k === slides.length - 3 && n < 40) data.lesson(n + 1).catch(() => {}); }
  function keep() { if (at > 0 && !test) store.setPlace(n, slides[at].i < 0 ? 1 : slides[at].i, { ...tally, scored: [...scored] }); }
  function finish() { clean(); if (test) return onFinish(n, tally); store.finishLesson(n, tally.right, tally.asked); store.addCards(L.cards.map(c => c.id)); store.touchDay(); onFinish(n); }
  const keys = e => { if (e.target.closest('textarea,input,select,button,a,summary')) return; if (e.key === 'Enter' || e.key === 'ArrowRight') { if (!btn.disabled) { e.preventDefault(); btn.click(); } } else if (e.key === 'ArrowLeft' && at) go(at - 1); else if (/^[1-4]$/.test(e.key)) stage.querySelectorAll('.options:not(.answered) .option')[e.key - 1]?.click(); };
  document.addEventListener('keydown', keys); go(start == null ? 0 : Math.max(0, slides.findIndex(x => (start < 0 ? x.s.type === 'recall' : x.i === start))) || (start < 0 ? 1 : 0)); return () => { clean(); notes.stop(); document.removeEventListener('keydown', keys); delete document.documentElement.dataset.part; };
}
export function svgIcon(d) { const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); n.setAttribute('viewBox', '0 0 24 24'); n.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); n.append(p); return n; }
