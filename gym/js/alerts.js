// Two short beeps, and keeping the screen on. Both start from a tap, because phones insist on it.
let ctx = null, lock = null, want = false;
export const beeps = [];                    // when it beeped, for the tests
export function unlock() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // plays over music instead of stopping it
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch { /* no sound here */ }
}
export function beep() {
  beeps.push(Date.now()); if (!ctx) return;
  const go = () => { for (const at of [0, 0.22]) { const t = ctx.currentTime + at + 0.02, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.01); g.gain.setValueAtTime(0.5, t + 0.11); g.gain.linearRampToValueAtTime(0, t + 0.13); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.15); } };
  try { if (ctx.state === 'running') go(); else ctx.resume().then(go).catch(() => {}); } catch { /* silent is fine */ }
}
export async function awake(on) {
  want = on;
  if (!on) { const l = lock; lock = null; try { await l?.release(); } catch { /* gone already */ } return; }
  if (lock || document.visibilityState !== 'visible' || !navigator.wakeLock) return;
  try { const l = await navigator.wakeLock.request('screen'); if (!want) { l.release(); return; } lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); } catch { /* low battery can refuse */ }
}
document.addEventListener('visibilitychange', () => { if (want && document.visibilityState === 'visible') awake(true); });
