// Pathfinding. Inside a plot: A* limited to that plot. Between plots: walk to the gate, then follow a
// precomputed street field for the destination, so a trip across town costs almost nothing.
import { W, H, FH } from './world.js'; import { ALDER, MILL, WHARF, STN, RW } from './plans.js';
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
class Heap { constructor() { this.v = []; this.k = []; } get size() { return this.v.length; } push(c, k) { const v = this.v, h = this.k; let i = v.length; v.push(c); h.push(k); while (i) { const p = (i - 1) >> 1; if (h[p] <= k) break; v[i] = v[p]; h[i] = h[p]; i = p; } v[i] = c; h[i] = k; } pop() { const v = this.v, h = this.k, r = v[0], c = v.pop(), k = h.pop(); if (v.length) { let i = 0; for (; ;) { let m = 2 * i + 1; if (m >= v.length) break; if (m + 1 < v.length && h[m + 1] < h[m]) m++; if (h[m] >= k) break; v[i] = v[m]; h[i] = h[m]; i = m; } v[i] = c; h[i] = k; } return r; } }
export const inRoad = (x, y) => (y >= ALDER && y < ALDER + RW) || (y >= MILL && y < MILL + RW) || (y >= WHARF && y < WHARF + RW) || (x >= STN && x < STN + RW);
export class Nav {
  constructor(w) { this.w = w; this.nw = w.nw; this.nh = w.nh; this.n = w.nw * w.nh; const N = this.n * 2; this.g = new Float32Array(N); this.from = new Int32Array(N); this.mark = new Int32Array(N); this.done = new Int32Array(N); this.gen = 0; this.fields = new Map(); this.dm = new Map(w.doors.map(d => [d.f + d.ax + d.x + ',' + d.y, d])); for (const s of w.spots) this.reach(s); }
  reach(s) { // stand on the same side of the wall as the thing being used
    const h = v => Math.floor(v * 2), ok = c => { const q = this.pt(c); return this.free(c) && this.clear(s.f, h(s.x), h(s.y), h(q.x), h(q.y)); }; if (s.ax === undefined) return; const c = this.near(this.w.cell(s.ax, s.ay, s.f), s.ax, s.ay); if (ok(c)) { const q = this.pt(c); s.ax = q.x; s.ay = q.y; return; } const e = this.near(this.w.cell(s.x, s.y, s.f), s.x, s.y); if (ok(e)) { const q = this.pt(e); s.ax = q.x; s.ay = q.y; } else s.bad = 1;
  }
  place(x, y) { x = Math.floor(x); y = Math.floor(y); return x < 0 || y < 0 || x >= W || y >= H ? -1 : this.w.placeAt[y * W + x]; }
  edge(f, i, j, di, dj, shut) { const w = this.w; let k; if (di) { const b = di > 0 ? i + 1 : i; if (b & 1) return true; k = w.wallV[f][(j >> 1) * (W + 1) + (b >> 1)]; } else { const b = dj > 0 ? j + 1 : j; if (b & 1) return true; k = w.wallH[f][(b >> 1) * (W + 1) + (i >> 1)]; } if (k === 0) return true; if (k !== 3) return false; if (!shut) return true; const d = this.dm.get(f + (di ? 'v' : 'h') + (di ? (di > 0 ? i + 1 : i) >> 1 : i >> 1) + ',' + (di ? j >> 1 : (dj > 0 ? j + 1 : j) >> 1)); return !(d && d.open < .5); }
  free(c) { return !this.w.block[c >= this.n ? 1 : 0][c % this.n]; }
  step(f, i, j, dx, dy, z) { const nw = this.nw, b = this.w.block[f], a = i + dx, c = j + dy; if (a < 0 || c < 0 || a >= nw || c >= this.nh || b[c * nw + a]) return false; if (dx && dy) { if (b[j * nw + a] || b[c * nw + i]) return false; return this.edge(f, i, j, dx, 0, z) && this.edge(f, a, j, 0, dy, z) && this.edge(f, i, j, 0, dy, z) && this.edge(f, i, c, dx, 0, z); } return this.edge(f, i, j, dx, dy, z); }
  near(c, x, y) { // closest open cell reachable without crossing a wall
    if (this.free(c)) return c; const nw = this.nw, f = c >= this.n ? 1 : 0, k = c - f * this.n, i = k % nw, j = (k / nw) | 0; let best = c, bd = 1e9; const px = (x ?? i / 2 + .25) * 2 - .5, py = (y ?? j / 2 + .25) * 2 - .5; for (let b = -4; b <= 4; b++)for (let a = -4; a <= 4; a++) { const X = i + a, Y = j + b; if (X < 0 || Y < 0 || X >= nw || Y >= this.nh) continue; const q = f * this.n + Y * nw + X; if (!this.free(q)) continue; const d = Math.hypot(X - px, Y - py); if (d < bd && this.clear(f, i, j, X, Y)) { bd = d; best = q; } } return best;
  }
  clear(f, i, j, X, Y) { const n = Math.max(Math.abs(X - i), Math.abs(Y - j)); let a = i, b = j; for (let s = 1; s <= n; s++) { const x = Math.round(i + (X - i) * s / n), y = Math.round(j + (Y - j) * s / n); if (x !== a && !this.edge(f, a, b, x - a, 0)) return false; if (y !== b && !this.edge(f, x, b, 0, y - b)) return false; a = x; b = y; } return true; }
  pt(c) { const k = c % this.n; return { x: (k % this.nw + .5) / 2, y: ((k / this.nw | 0) + .5) / 2, f: c >= this.n ? 1 : 0 }; }
  astar(s, t, B, shut, limit = 60000) { // B = [x0,y0,x1,y1] in half cells
    const { nw, n } = this, ti = t % n % nw, tj = (t % n / nw) | 0, tf = t >= n ? 1 : 0, gen = ++this.gen, q = new Heap(), h = c => Math.hypot(c % n % nw - ti, (c % n / nw | 0) - tj) + ((c >= n ? 1 : 0) !== tf ? 4 : 0); this.g[s] = 0; this.mark[s] = gen; this.from[s] = -1; q.push(s, h(s)); let ex = 0;
    while (q.size && ex++ < limit) { const c = q.pop(); if (c === t) { const P = []; for (let k = t; k >= 0; k = this.from[k]) P.push(this.pt(k)); return P.reverse(); } if (this.done[c] === gen) continue; this.done[c] = gen; const f = c >= n ? 1 : 0, k = c % n, i = k % nw, j = (k / nw) | 0; const T = (d, co) => { const g = this.g[c] + co; if (this.mark[d] !== gen || g < this.g[d]) { this.mark[d] = gen; this.g[d] = g; this.from[d] = c; q.push(d, g + h(d)); } }; for (const [dx, dy, co] of DIRS) { const a = i + dx, b = j + dy; if (a < B[0] || b < B[1] || a >= B[2] || b >= B[3]) continue; if (this.step(f, i, j, dx, dy, shut)) T(f * n + b * nw + a, co); } const L = this.w.links.get(c); if (L) T(L.to, 7); } return null;
  }
  field(t) { // Dijkstra over the public street from target cell t; stores the direction to walk
    let F = this.fields.get(t); if (F) return F; const { nw, n } = this; F = new Uint8Array(n).fill(255); const g = new Float32Array(n).fill(1e9), q = new Heap(), open = (i, j) => this.w.placeAt[(j >> 1) * W + (i >> 1)] < 0; g[t] = 0; F[t] = 254; q.push(t, 0);
    while (q.size) { const c = q.pop(), i = c % nw, j = (c / nw) | 0, gc = g[c]; if (F[c] === 255) continue; for (let d = 0; d < 8; d++) { const [dx, dy, co] = DIRS[d], a = i + dx, b = j + dy; if (a < 0 || b < 0 || a >= nw || b >= this.nh || !open(a, b)) continue; if (!this.step(0, i, j, dx, dy)) continue; const k = b * nw + a, x = a / 2, y = b / 2, ng = gc + co * (inRoad(x, y) ? (Math.abs(x - 80.5) < 1.3 || Math.abs(x - 110.4) < 1.3 || Math.abs(x - 56.8) < 1.3 ? 1.1 : 2.4) : 1); if (ng < g[k] - 1e-4) { g[k] = ng; F[k] = d ^ (d < 4 ? 1 : 3); q.push(k, ng); } } } // opposite direction
    this.fields.set(t, F); return F;
  }
  gate(p) { const P = this.w.places[p]; return P.gc ??= this.near(this.w.cell(P.gate[0], P.gate[1], 0)); }
  box(p) { const P = this.w.places[p]; if (P.box) return P.box; const [a, b, c, d] = P.rect, [gx, gy] = P.gate; return P.box = [Math.min(a, gx - 1.5) * 2 | 0, Math.min(b, gy - 1) * 2 | 0, Math.max(c, gx + 1.5) * 2 | 0, Math.max(d, gy + 1) * 2 | 0]; }
  route(x0, y0, f0, x1, y1, f1, p1) {
    const p0 = this.place(x0, y0), w = this.w, s = this.near(w.cell(x0, y0, f0), x0, y0), t = this.near(w.cell(x1, y1, f1), x1, y1); if (p0 >= 0 && p0 === p1) return this.smooth(this.astar(s, t, this.box(p0))); const out = []; let c = s;
    if (p0 >= 0) { const g = this.gate(p0), a = g && this.astar(s, g, this.box(p0)); if (!a) return null; out.push(...a); c = g; } const goal = p1 >= 0 ? this.gate(p1) : t, F = goal && this.field(goal); if (!F) return null; let k = c, m = 0; if (F[k] === undefined || F[k] === 255) return null; while (k !== goal && m++ < 2000) { const d = F[k]; if (d > 7) break; k += DIRS[d][0] + DIRS[d][1] * this.nw; const q = this.pt(k); q.s = 1; out.push(q); }
    if (p1 >= 0) { const a = this.astar(goal, t, this.box(p1)); if (!a) return null; out.push(...a.slice(1)); } if (!out.length) out.push(this.pt(t)); return this.smooth(out);
  }
  smooth(P) { if (!P) return null; const o = [P[0]]; for (let i = 1; i < P.length; i++) { const a = o[o.length - 1], b = P[i], c = P[i + 1]; if (c && a.f === b.f && b.f === c.f && Math.abs((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)) < 1e-6) continue; o.push(b); } return o; }
  sight(f, x0, y0, x1, y1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3); let i = Math.floor(x0 * 2), j = Math.floor(y0 * 2); for (let k = 1; k <= n; k++) { const a = Math.floor((x0 + (x1 - x0) * k / n) * 2), b = Math.floor((y0 + (y1 - y0) * k / n) * 2); if (a !== i && !this.edge(f, i, j, a - i, 0, true)) return false; if (b !== j && !this.edge(f, a, j, 0, b - j, true)) return false; i = a; j = b; } return true; }
}
const wrap = a => { a %= 360; return a < 0 ? a + 360 : a; };
export class Body { // anything that walks
  constructor(sprite, x, y, f, dir) { Object.assign(this, { sprite, x, y, f, z: f * FH, face: dir, anim: 'idle', t: Math.random() * 9, path: null, i: 0, bias: 0, flat: 0, stair: null }); }
  turn(d, dt, k = 420) { let q = wrap(d - this.face); if (q > 180) q -= 360; const s = k * dt; this.face = wrap(this.face + Math.max(-s, Math.min(s, q))); }
  look(o) { return wrap(Math.atan2(o.y - this.y, o.x - this.x) * 57.2958); }
  follow(dt, v) { // true on arrival
    let left = v * dt; for (let guard = 0; guard < 60; guard++) {
      if (!this.path) return true; const p = this.path[this.i]; if (!p) { this.path = null; return true; }
      if (this.stair) { const s = this.stair, need = (1 - s.k) * 3.4 / .55; if (left >= need) { left -= need; this.x = s.x1; this.y = s.y1; this.f = s.f1; this.z = this.f * FH; this.stair = null; this.i++; continue; } s.k += left * .55 / 3.4; this.x = s.x0 + (s.x1 - s.x0) * s.k; this.y = s.y0 + (s.y1 - s.y0) * s.k; this.z = (s.f0 + (s.f1 - s.f0) * Math.min(1, Math.max(0, s.k * 1.14 - .07))) * FH; this.turn(Math.atan2(s.y1 - s.y0, s.x1 - s.x0) * 57.2958, dt); return false; }
      if (p.f !== this.f) { this.stair = { k: 0, x0: this.x, y0: this.y, x1: p.x, y1: p.y, f0: this.f, f1: p.f }; continue; }
      const px = p.x + (p.s ? this.ox || 0 : 0), py = p.y + (p.s ? this.oy || 0 : 0), dx = px - this.x, dy = py - this.y, d = Math.hypot(dx, dy); if (d <= left + .01) { this.x = px; this.y = py; left -= d; this.i++; if (this.i >= this.path.length) { this.path = null; return true; } if (left <= 0) return false; continue; } this.x += dx / d * left; this.y += dy / d * left; this.turn(Math.atan2(dy, dx) * 57.2958, dt); return false;
    } return false;
  }
}
export { wrap };
/* sprite frame for a body */
export function frame(b) { const n8 = Math.round(b.face / 45) % 8, n4 = (Math.round(b.face / 90) % 4) * 2, t = b.t; switch (b.anim) { case 'walk': return b.zombie ? ['walk', Math.floor(t * b.v / .5 * 10) % 12, n8] : ['walk', Math.floor(t * (b.v / 1.25) * 9.2) % 10, n8]; case 'use': return ['use', Math.floor(t * 1.7) % 2, n4]; case 'talk': return Math.floor(t * .8) % 3 ? ['talk', 0, n8] : ['idle', 0, n8]; case 'argue': return Math.floor(t * 1.8) % 3 ? ['argue', 0, n8] : ['talk', 0, n8]; case 'sit': return ['sit', 0, n4]; case 'sitw': return ['sitw', Math.floor(t * .9) % 4 ? 0 : 1, n4]; case 'sleep': return ['sleep', 0, n4]; case 'atk': return ['atk', Math.floor(t * 3.4) % 4, n8]; case 'eat': return ['eat', Math.floor(t * 1.5) % 2, n4]; default: return ['idle', [0, 0, 1, 0, 2][Math.floor(t * .35) % 5], n8]; } }
