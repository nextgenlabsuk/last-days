// The same town plan as the overhead game, with real shapes standing in it instead of pictures.
import { World, G, W, H, FH, CARCOL } from '../world.js';
export { W, H, FH, G };
export class Town extends World {
  finish() { super.outskirts(); this.outskirts = () => { }; this.keep = { S: this.S.slice(), GL: this.GL.slice(), D: this.D.slice() }; super.finish(); }
  roomId(f, x, y) { return x < 0 || y < 0 || x >= W || y >= H ? -1 : this.roomAt[f][y * W + x]; }
  /* every shape to draw: { n, x, y, z, rot, fx, fy, a, b, t, near } */
  shapes(M, [X0, Y0, X1, Y1]) {
    const L = [], ext = new Map(), paper = n => M.paper[n] ?? M.paper.brick, inn = o => o.x >= X0 && o.x <= X1 && o.y >= Y0 && o.y <= Y1, S = this.keep.S.filter(inn), wall = /^w_(\w+?)_(plain|win|door|shop)_([HV])$/, miss = new Set();
    const put = (n, x, y, z, o = {}) => { if (!M.items[n]) { miss.add(n); return; } L.push({ n, x, y, z, rot: 0, fx: 1, fy: 1, a: 0, b: 0, t: null, ...o }); };
    for (const s of S) { const m = wall.exec(s.n); if (!m) continue; const f = s.z > 1 ? 1 : 0; if (this.roomId(f, s.x, s.y) < 0) ext.set(s.g + ',' + f, m[1]); }
    for (const s of S) {
      const m = wall.exec(s.n), h = this.houses.find(q => q.id === s.g); if (/^cap_/.test(s.n)) continue;
      if (m) { const f = s.z > 1 ? 1 : 0, v = m[3] === 'V', b = this.roomId(f, s.x, s.y), a = v ? this.roomId(f, s.x - 1, s.y) : this.roomId(f, s.x, s.y - 1), e = ext.get(s.g + ',' + f) || m[1], k = m[2], of = i => i < 0 ? e : this.rooms[i].wall, flip = v ? { fx: -1 } : { fy: -1 };
        put(`wall_${k}_${m[3]}`, s.x, s.y, s.z, { a: paper(of(b)), b: paper(of(a)) }); if (k !== 'shop') { if (b >= 0) put(`trim_in_${k}_${m[3]}`, s.x, s.y, s.z, { near: 2 }); else if (k !== 'door') put(`trim_out_${k}_${m[3]}`, s.x, s.y, s.z); if (a >= 0) put(`trim_in_${k}_${m[3]}`, s.x, s.y, s.z, { near: 2, ...flip }); else if (k !== 'door') put(`trim_out_${k}_${m[3]}`, s.x, s.y, s.z, flip); } continue; }
      const in_ = this.roomId(s.z > 1 ? 1 : 0, Math.floor(s.x), Math.floor(s.y)) >= 0 && s.g >= 0 && s.z < 4, small = /^(tuft|long|fern|fl[ABC]|ball|litter)/.test(s.n); put(s.n, s.x, s.y, s.z, { t: s.t, near: in_ ? 1 : small ? 3 : 0 });
      // the overhead camera only ever saw two sides of a house. These are the other two
      if (/^roof_/.test(s.n)) put(s.n, s.x, s.y, s.z, s.n.endsWith('S') ? { fy: -1 } : { fx: -1 });
      if (h && /^(gable|verge)_/.test(s.n)) { const E = h, alongX = s.n.startsWith('gable') ? s.n.endsWith('E') : s.n.endsWith('S'), o = s.n.startsWith('verge') ? .35 : 0; alongX ? put(s.n, E.x - o, s.y, s.z, { fx: -1 }) : put(s.n, s.x, E.y - o, s.z, { fy: -1 }); }
    }
    for (const c of this.cars) if (inn(c) && M.items[c.kind]) put(c.kind, c.x, c.y, 0, { rot: c.d * Math.PI / 4, t: CARCOL[c.col] }); else if (inn(c)) put('saloon', c.x, c.y, 0, { rot: c.d * Math.PI / 4, t: CARCOL[c.col] });
    if (miss.size) console.warn('no 3D shape for', [...miss].join(', ')); return { L, glass: this.keep.GL.filter(inn).filter(o => M.items[o.n]).map(o => ({ n: o.n, x: o.x, y: o.y, z: o.z, rot: 0, fx: 1, fy: 1, a: 0, b: 0 })) };
  }
  floorMesh([X0, Y0, X1, Y1]) {
    const g = this.groundArr, v = []; for (let i = 0; i < g.length; i += 18) if (g[i] >= X0 && g[i] <= X1 && g[i + 1] >= Y0 && g[i + 1] <= Y1) for (let k = 0; k < 3; k++) v.push(g[i + k * 6], g[i + k * 6 + 1], g[i + k * 6 + 2], g[i + k * 6 + 3]);
    const q = (x, y, z) => v.push(x, y, z, 200, x + 1, y, z, 200, x + 1, y + 1, z, 200, x, y, z, 200, x + 1, y + 1, z, 200, x, y + 1, z, 200), up = new Set(this.floors.map(([x, y]) => x + ',' + y)), two = new Set(this.floors.map(f => f[3]));
    for (let y = Math.max(0, Y0); y < Y1; y++) for (let x = Math.max(0, X0); x < X1; x++) { if (up.has(x + ',' + y)) q(x, y, 2.47); const r = this.roomId(0, x, y); if (r < 0) continue; const t = this.houses.find(h => x >= h.x && y >= h.y && x < h.x + h.w && y < h.y + h.d)?.top; if (t) q(x, y, t - .02); } return new Float32Array(v);
  }
}
