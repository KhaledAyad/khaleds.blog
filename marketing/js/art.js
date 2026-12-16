// Pictures for the course: handmade paper-craft scenes (WebP files in art/), plus the drawn Pocket Orchard tree that grows as you learn.
// The old drawn scenes and street live on in art/drawn.js, which the course no longer loads.
import { svg } from './dom.js';
import { PARTS } from './art/paper.js';
import { grow } from './art/grow.js';

export const ART_W = 1000, ART_H = 562;
const url = f => new URL('../art/' + f, import.meta.url).href;
const picture = (file, o = {}) => { const el = document.createElement('img'); el.src = url(file); el.alt = ''; el.width = ART_W; el.height = ART_H; el.decoding = 'async'; if (o.lazy) el.loading = 'lazy'; el.className = 'art'; return el; };
export function sheet(w, h, p, size) { const [c, cd, ct] = PARTS[p.part] || PARTS[1]; const n = svg('svg', { viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true', focusable: 'false', class: 'art', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', style: `--c:${c};--c-deep:${cd};--c-tint:${ct};display:block;max-width:100%;height:auto`, width: size?.[0], height: size?.[1] }); n.innerHTML = p.markup(); return n; }
// A lesson's picture: art/lesson-01.webp to lesson-40.webp. The second picture on a page (the recap) loads late.
export function scene(n, part, opts = {}) { const k = Math.max(1, Math.min(40, Math.round(Number(n)) || 1)); return picture(`lesson-${String(k).padStart(2, '0')}.webp`, { lazy: !!opts?.done }); }
// The home street. Eight stalls in a row, one for each part; stallBoxes gives each stall's place as a share of the picture.
export function street() { const el = picture('street.webp'); el.className = 'art street-art'; return el; }
const STALL_X = [8, 176, 342, 508, 674, 842, 1008, 1172, 1336], STALL_Y = [372, 618], SRC = [1344, 752];
export const stallBoxes = () => Array.from({ length: 8 }, (_, i) => ({ x: STALL_X[i] / SRC[0] * 100, y: STALL_Y[0] / SRC[1] * 100, w: (STALL_X[i + 1] - STALL_X[i]) / SRC[0] * 100, h: (STALL_Y[1] - STALL_Y[0]) / SRC[1] * 100 }));
export function tree(progress = 0, size = 180) { return sheet(200, 220, grow(progress), [size, Math.round(size * 1.1)]); }
