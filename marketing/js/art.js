// Pictures for the course, drawn in code as layers of cut card. Nothing here reads lesson text.
import { svg } from './dom.js';
import { PARTS, Pen } from './art/paper.js';
import { part1 } from './art/scenes1.js';
import { part2 } from './art/scenes2.js';
import { part3 } from './art/scenes3.js';
import { part4 } from './art/scenes4.js';
import { part5 } from './art/scenes5.js';
import { part6 } from './art/scenes6.js';
import { part7b } from './art/scenes7b.js';
import { part8 } from './art/scenes8.js';
import { part7 } from './art/scenes7.js';
import { tree as plant } from './art/plants.js';
import { drawStreet, stallBoxes } from './art/street.js';
import { grow } from './art/grow.js';

const SCENES = { ...part1, ...part2, ...part3, ...part4, ...part5, ...part6, ...part7b, ...part7, ...part8 };
function sheet(w, h, p, size) { const [c, cd, ct] = PARTS[p.part] || PARTS[1]; const n = svg('svg', { viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true', focusable: 'false', class: 'art', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', style: `--c:${c};--c-deep:${cd};--c-tint:${ct};display:block;max-width:100%;height:auto`, width: size?.[0], height: size?.[1] }); n.innerHTML = p.markup(); return n; }
export function scene(n, part = Math.ceil(n / 5), opts = {}) { const p = new Pen(part, n); if (SCENES[n]) SCENES[n](p, opts || {}); else { p.box(8, 8, 622, 382, p.ct, { s: 3 }); p.box(8, 300, 622, 90, p.c); plant(p, 320, 340, 1.6, { fruit: opts.done ? 9 : 5, sway: 1 }); } return sheet(640, 400, p); }
export function street(state = {}) { const { p, w, h } = drawStreet(state); return sheet(w, h, p); }
export { stallBoxes };
export function tree(progress = 0, size = 180) { return sheet(200, 220, grow(progress), [size, Math.round(size * 1.1)]); }
