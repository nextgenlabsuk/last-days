// What stands where, as shapes instead of pictures. Worked out a block at a time, as you come near it.
import { G, W, H, FH, OUTER } from '../world.js'; import { FARE, STN, RW, RIVER, LINK } from '../plans.js';
export { W, H, FH }; export const CELL = 16, WZ = -.9; const WALL = /^w_(\w+?)_(plain|win|door|shop)_([HV])$/, off = o => Math.floor((o + 64) / CELL);
export class Blocks {
  constructor(world, M) {
    this.w = world; this.M = M; this.S = new Map(); this.GL = new Map(); this.D = new Map(); this.done = new Map(); this.miss = new Set(); this.ext = new Map(); this.hs = new Map(world.houses.map(h => [h.id, h])); const put = (m, o) => { const k = off(o.x) + ',' + off(o.y); let l = m.get(k); if (!l) m.set(k, l = []); l.push(o); };
    for (const o of world.keep.S) { if (o.n.startsWith('cap_')) continue; put(this.S, o); const m = WALL.exec(o.n); if (m) { const f = o.z > 1 ? 1 : 0; if (this.room(f, o.x, o.y) < 0) this.ext.set(o.g + ',' + f, m[1]); } } for (const o of world.keep.GL) put(this.GL, o); for (const o of world.keep.D) put(this.D, o);
    this.gone = new Set(); this.up = new Map(); for (const [x, y] of world.floors) { const k = off(x) + ',' + off(y); (this.up.get(k) || this.up.set(k, []).get(k)).push([x, y]); } const bucket = (L, at) => { const m = new Map(); for (const o of L) { const [x, y] = at(o), k = off(x) + ',' + off(y); (m.get(k) || m.set(k, []).get(k)).push(o); } return m; }; this.fl = bucket(world.floors, o => o); this.fa = bucket(world.flats, o => o); this.kb = bucket(world.kerbs, o => o);
  }
  room(f, x, y) { return x < 0 || y < 0 || x >= W || y >= H ? -1 : this.w.roomAt[f][y * W + x]; }
  /* trees cut down and windows broken since: look at everything again */
  refresh(felled) { this.gone = new Set((felled || []).map(t => t[0].toFixed(2) + ',' + t[1].toFixed(2))); this.done.clear(); }
  shape(n, x, y, z, o) { const it = this.M.items[n]; if (!it) { this.miss.add(n); return null; } const b = it[4]; return { n, x, y, z, rot: 0, fx: 1, fy: 1, a: 0, b: 0, t: null, near: 0, ...o, r: Math.hypot(Math.max(-b[0], b[3]), Math.max(-b[1], b[4]), (b[5] - b[2]) / 2), cz: z + (b[5] + b[2]) / 2, big: 0 }; }
  get(i, j) {
    const k = i + ',' + j; let c = this.done.get(k); if (c) return c; const L = [], M = this.M, paper = n => M.paper[n] ?? M.paper.brick, put = (n, x, y, z, o) => { const q = this.shape(n, x, y, z, o); if (q) { q.big = q.r > .55; L.push(q); } };
    for (const s of this.S.get(k) || []) {
      const m = WALL.exec(s.n), h = s.g >= 0 ? this.hs.get(s.g) : null;
      if (m) { const f = s.z > 1 ? 1 : 0, v = m[3] === 'V', b = this.room(f, s.x, s.y), a = v ? this.room(f, s.x - 1, s.y) : this.room(f, s.x, s.y - 1), e = this.ext.get(s.g + ',' + f) || m[1], K = m[2], of = i => i < 0 ? e : this.w.rooms[i].wall, flip = v ? { fx: -1 } : { fy: -1 };
        put(`wall_${K}_${m[3]}`, s.x, s.y, s.z, { a: paper(of(b)), b: paper(of(a)) }); if (K !== 'shop') { if (b >= 0) put(`trim_in_${K}_${m[3]}`, s.x, s.y, s.z, { near: 2 }); else if (K !== 'door') put(`trim_out_${K}_${m[3]}`, s.x, s.y, s.z); if (a >= 0) put(`trim_in_${K}_${m[3]}`, s.x, s.y, s.z, { near: 2, ...flip }); else if (K !== 'door') put(`trim_out_${K}_${m[3]}`, s.x, s.y, s.z, flip); } continue; }
      if (/^(oak|maple|birch|pine|apple)/.test(s.n) && this.gone.has(s.x.toFixed(2) + ',' + s.y.toFixed(2))) continue;
      const wr = /^wreck([AB])_(\d)/.exec(s.n); if (wr) { (c ??= { cars: [] }).cars.push({ kind: wr[1] === 'A' ? 'hatch' : 'saloon', x: s.x, y: s.y, h: wr[2] * 45, hp: .12, glass: 0, s: 0 }); continue; }
      const in_ = s.g >= 0 && s.z < 4 && this.room(s.z > 1 ? 1 : 0, Math.floor(s.x), Math.floor(s.y)) >= 0; put(s.n, s.x, s.y, s.z, { t: s.t, near: in_ ? 1 : /^(tuft|long|fern|fl[ABC]|ball|litter)/.test(s.n) ? 3 : 0 });
      // the overhead camera only ever saw two sides of a house. These are the other two
      if (/^roof_/.test(s.n)) put(s.n, s.x, s.y, s.z, s.n.endsWith('S') ? { fy: -1 } : { fx: -1 });
      if (h && /^(gable|verge)_/.test(s.n)) { const gb = s.n[0] === 'g', x = gb ? s.n.endsWith('E') : s.n.endsWith('S'), o = gb ? 0 : .35; x ? put(s.n, h.x - o, s.y, s.z, { fx: -1 }) : put(s.n, s.x, h.y - o, s.z, { fy: -1 }); }
    }
    const broke = new Set(this.w.winList.filter(o => o.broken).map(o => o.x + ',' + o.y + ',' + o.f * FH + (o.ax === 'v' ? 'V' : 'H'))), GS = []; for (const o of this.GL.get(k) || []) if (!broke.has(o.x + ',' + o.y + ',' + o.z + o.n.slice(-1))) { const q = this.shape(o.n, o.x, o.y, o.z); if (q) { q.big = 1; GS.push(q); } }
    c = { L, GS, cars: c?.cars || [], D: (this.D.get(k) || []).map(d => [d.n.slice(2), d.x, d.y, d.t, 1]) }; this.done.set(k, c); return c;
  }
  /* the ground in one block: runs of the same kind of ground become one piece */
  ground(i, j) {
    const v = [], w = this.w, k = i + ',' + j, q = (x, y, z, l, x1 = x + 1, y1 = y + 1) => v.push(x, y, z, l, x1, y, z, l, x1, y1, z, l, x, y, z, l, x1, y1, z, l, x, y1, z, l), X0 = Math.max(0, i * CELL - 64), Y0 = Math.max(0, j * CELL - 64), X1 = Math.min(W, (i + 1) * CELL - 64), Y1 = Math.min(H, (j + 1) * CELL - 64);
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1;) { const t = w.tile[y * W + x]; let e = x + 1; while (e < X1 && w.tile[y * W + e] === t) e++; q(x, y, t === G.water ? WZ : 0, t === G.water ? 99 : t, e); x = e; }
    for (const [x, y, l] of this.fl.get(k) || []) { q(x, y, FH, l); q(x, y, FH - .03, 200); } for (const [x, y, l, , z] of this.fa.get(k) || []) q(x, y, z, l); const c = G.conc; for (const [x, y, s] of this.kb.get(k) || []) { if (s === 0) q(x, y - .14, .012, c, x + 1, y); if (s === 1) q(x, y, .012, c, x + 1, y + .14); if (s === 2) q(x - .14, y, .012, c, x, y + 1); if (s === 3) q(x, y, .012, c, x + .14, y + 1); }
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const r = this.room(0, x, y); if (r < 0) continue; const t = this.hs.get(w.rooms[r].bld)?.top; if (t) q(x, y, t - .02, 200); } return new Float32Array(v);
  }
  /* the land past the edge, and the river's banks */
  rest() {
    const v = [], q = (x, y, z, l, x1, y1) => v.push(x, y, z, l, x1, y, z, l, x1, y1, z, l, x, y, z, l, x1, y1, z, l, x, y1, z, l); for (const [x, y, l, x1] of this.w.outer) q(x, y, l === G.water ? WZ : 0, l === G.water ? 99 : l, x1 ?? x + 1, y + 1);
    const face = (x0, y0, x1, y1, l) => v.push(x0, y0, 0, l, x1, y1, 0, l, x1, y1, WZ, l, x0, y0, 0, l, x1, y1, WZ, l, x0, y0, WZ, l); for (const y of RIVER) face(-OUTER, y, W + OUTER, y, 97); for (const x of [FARE + 83, STN + RW + 2, STN - 2, 2, LINK + RW + 1, LINK - 1]) face(x, RIVER[0], x, RIVER[1], 98); return new Float32Array(v);
  }
}
