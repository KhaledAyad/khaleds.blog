// The old drawn pictures (cut card in SVG). No longer loaded by the course; kept for tests and tools, which import this file directly.
import { PARTS, Pen } from './paper.js';
import { grow } from './grow.js';
import { part1 } from './scenes1.js';
import { part2 } from './scenes2.js';
import { part3 } from './scenes3.js';
import { part4 } from './scenes4.js';
import { part5 } from './scenes5.js';
import { part6 } from './scenes6.js';
import { part7b } from './scenes7b.js';
import { part8 } from './scenes8.js';
import { part7 } from './scenes7.js';
import { tree as plant } from './plants.js';
import { drawStreet, stallBoxes } from './street.js';

function sheet(w, h, p, size) { const [c, cd, ct] = PARTS[p.part] || PARTS[1]; const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); const at = { viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true', focusable: 'false', class: 'art', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', style: `--c:${c};--c-deep:${cd};--c-tint:${ct};display:block;max-width:100%;height:auto`, width: size?.[0], height: size?.[1] }; for (const k in at) if (at[k] != null) n.setAttribute(k, at[k]); n.innerHTML = p.markup(); return n; }
const SCENES = { ...part1, ...part2, ...part3, ...part4, ...part5, ...part6, ...part7b, ...part7, ...part8 };
export function scene(n, part = Math.ceil(n / 5), opts = {}) { const p = new Pen(part, n); if (SCENES[n]) SCENES[n](p, opts || {}); else { p.box(8, 8, 622, 382, p.ct, { s: 3 }); p.box(8, 300, 622, 90, p.c); plant(p, 320, 340, 1.6, { fruit: opts.done ? 9 : 5, sway: 1 }); } return sheet(640, 400, p); }
export function street(state = {}) { const { p, w, h } = drawStreet(state); return sheet(w, h, p); }
export { stallBoxes };
export function tree(progress = 0, size = 180) { return sheet(200, 220, grow(progress), [size, Math.round(size * 1.1)]); }
