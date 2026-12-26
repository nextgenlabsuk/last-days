// CPU light maps: per-light visibility patches, indoor sky exposure through windows, and swept sun shadows.
import { W, H } from './world.js';
export const LR = 4, SR = 4; const LW = W * LR, LH = H * LR, SW = W * SR, SH = H * SR;
export class Lighting {
  constructor(world) {
    this.w = world; this.dim = [LW, LH * 2, SW, SH]; this.acc = new Float32Array(LW * LH * 2 * 3); this.sky = new Uint8Array(LW * LH * 2); this.out = new Uint8Array(LW * LH * 2 * 4); this.shadow = new Uint8Array(SW * SH); this.S = new Float32Array(SW * SH);
    this.patches = []; this.cur = new Float32Array(world.lights.length); this.heights(); this.exposure(); for (let i = 0, o = 3; i < this.sky.length; i++, o += 4) this.out[o] = this.sky[i];
  }
  open(f, x0, y0, x1, y1, winPass) { // segment test against wall edges
    const w = this.w, dx = x1 - x0, dy = y1 - y0; const pass = k => k === 0 || k === 3 || k === 4 || (winPass && k === 2);
    if (dx) for (let i = Math.floor(Math.min(x0, x1)) + 1; i <= Math.max(x0, x1); i++) { const y = y0 + dy * (i - x0) / dx, j = Math.floor(y); if (j >= 0 && j < H && i >= 0 && i <= W) { const k = w.wallV[f][j * (W + 1) + i]; if (!pass(k)) return false; const q = y - j; if ((k === 2 && (q < .12 || q > .88)) || (k === 3 && (q < .06 || q > .94))) return false; } }
    if (dy) for (let j = Math.floor(Math.min(y0, y1)) + 1; j <= Math.max(y0, y1); j++) { const x = x0 + dx * (j - y0) / dy, i = Math.floor(x); if (i >= 0 && i < W && j >= 0 && j <= H) { const k = w.wallH[f][j * (W + 1) + i]; if (!pass(k)) return false; const q = x - i; if ((k === 2 && (q < .12 || q > .88)) || (k === 3 && (q < .06 || q > .94))) return false; } }
    return true;
  }
  patch(l) {
    const R = Math.ceil(l.rad * LR), cx = Math.floor(l.x * LR), cy = Math.floor(l.y * LR), n = 2 * R + 1, a = new Float32Array(n * n), b = l.both ? new Float32Array(n * n) : null;
    for (let j = 0; j < n; j++)for (let i = 0; i < n; i++) { const x = (cx - R + i + .5) / LR, y = (cy - R + j + .5) / LR, d = Math.hypot(x - l.x, y - l.y); if (d > l.rad || x < 0 || y < 0 || x >= W || y >= H) continue; const h = l.street ? 3.2 : 1.5; let v = (1 - d / l.rad) ** 1.6 * (h * h) / (h * h + d * d * .55); if (!this.open(l.f, l.x, l.y, x, y, true)) v = 0; a[j * n + i] = v; if (b) b[j * n + i] = v; }
    return { x0: cx - R, y0: cy - R, n, a, f: l.f, both: !!l.both };
  }
  exposure() {
    const w = this.w, e = [new Float32Array(LW * LH), new Float32Array(LW * LH)], win = w.winList || [];
    for (const f of [0, 1]) for (let y = 0; y < LH; y++)for (let x = 0; x < LW; x++) e[f][y * LW + x] = w.roomAt[f][Math.floor(y / LR) * W + Math.floor(x / LR)] >= 0 ? .60 : 1;
    const ap = win.map(o => ({ ...o, k: o.big ? .8 : .62 })).concat(w.doors.filter(d => d.ext && d.open).map(d => ({ ...d, k: .7 })));
    for (const o of ap) { const cx = o.ax === 'h' ? o.x + .5 : o.x, cy = o.ax === 'h' ? o.y : o.y + .5, R = 4.5, rm = w.rooms[o.room]; for (let y = Math.floor((cy - R) * LR); y < (cy + R) * LR; y++)for (let x = Math.floor((cx - R) * LR); x < (cx + R) * LR; x++) { if (x < 0 || y < 0 || x >= LW || y >= LH) continue; const X = (x + .5) / LR, Y = (y + .5) / LR, rr = w.roomAt[o.f][Math.floor(Y) * W + Math.floor(X)]; if (rr < 0) continue; const dx = X - cx, dy = Y - cy, d = Math.hypot(dx, dy); if (d > R) continue; const inn = o.ax === 'h' ? Math.abs(dy) : Math.abs(dx); let px = cx, py = cy; const s = .02; if (o.ax === 'h') py += Math.sign(dy) * s; else px += Math.sign(dx) * s; if (!this.open(o.f, px, py, X, Y, false)) continue; e[o.f][y * LW + x] += (o.k * (1 - d / R) ** 1.5 * (inn + .35) / (d + .35)) * (w.after ? .85 : 1); } }
    // contact occlusion outdoors from the height field
    const hb = this.blurH; for (const f of [0, 1]) for (let y = 0; y < LH; y++)for (let x = 0; x < LW; x++) { const i = y * LW + x; let v = e[f][i]; if (w.roomAt[f][Math.floor(y / LR) * W + Math.floor(x / LR)] < 0) v = f ? 1 : 1 - Math.min(.42, hb[i] * .16); this.sky[f * LW * LH + i] = Math.min(255, v * 255); }
  }
  heights() {
    const w = this.w, Hm = this.Hm = new Float32Array(SW * SH), max = (x0, y0, x1, y1, fn) => { for (let y = Math.max(0, Math.floor(y0 * SR)); y < Math.min(SH, y1 * SR); y++)for (let x = Math.max(0, Math.floor(x0 * SR)); x < Math.min(SW, x1 * SR); x++) { const h = fn((x + .5) / SR, (y + .5) / SR), i = y * SW + x; if (h > Hm[i]) Hm[i] = h; } };
    const T = Math.tan(41 * Math.PI / 180); for (const h of w.houses) { const r = h.ridge === 'x'; max(h.x - .3, h.y - .3, h.x + h.w + .3, h.y + h.d + .3, (x, y) => h.ridge === 'flat' ? h.top + .3 : Math.max(0, h.top + T * (4 - Math.abs(r ? y - h.y - h.d / 2 : x - h.x - h.w / 2)))); }
    for (const [x, y, a, b, h] of w.boxes) max(x - a / 2, y - b / 2, x + a / 2, y + b / 2, () => h);
    const no = (x, y) => (Math.sin(x * 5.1 + y * 3.7) + Math.sin(y * 6.3 - x * 2.9)) * .5; for (const [x, y, r, h, pine, cut] of w.trees) if (!cut) max(x - r, y - r, x + r, y + r, (X, Y) => { const d = Math.hypot(X - x, Y - y) / (r * (1 + .18 * no(X, Y))); return d > 1 ? 0 : pine ? h * (1 - d * .85) : (no(X * 2.3, Y * 2.1) > .72 && d > .3 ? 0 : h * (1 - .35 * d * d)); });
    // small blur for ambient occlusion
    const b = this.blurH = new Float32Array(LW * LH), t = new Float32Array(LW * LH); for (let y = 0; y < LH; y++)for (let x = 0; x < LW; x++) { const X = Math.min(SW - 1, Math.floor((x + .5) * SR / LR)), Y = Math.min(SH - 1, Math.floor((y + .5) * SR / LR)); b[y * LW + x] = Math.min(2.6, Hm[Y * SW + X]); }
    for (let p = 0; p < 2; p++) { for (let y = 0; y < LH; y++)for (let x = 0; x < LW; x++) { let s = 0; for (let k = -2; k <= 2; k++)s += b[y * LW + Math.min(LW - 1, Math.max(0, x + k))]; t[y * LW + x] = s / 5; } for (let y = 0; y < LH; y++)for (let x = 0; x < LW; x++) { let s = 0; for (let k = -2; k <= 2; k++)s += t[Math.min(LH - 1, Math.max(0, y + k)) * LW + x]; b[y * LW + x] = s / 5; } }
  }
  /* one sweep along the sun: S(p) = max(H, S)(p toward sun) - drop */
  sun(dx, dy, tan) {
    const S = this.S, Hm = this.Hm, o = this.shadow, m = Math.max(Math.abs(dx), Math.abs(dy)), sx = dx / m, sy = dy / m, drop = tan * Math.hypot(sx, sy) / SR, xmaj = Math.abs(dx) >= Math.abs(dy);
    const N = xmaj ? SW : SH, K = xmaj ? SH : SW, st = (xmaj ? sx : sy) > 0 ? -1 : 1, off = xmaj ? sy : sx, a = xmaj ? 1 : SW, b = xmaj ? SW : 1; const start = st > 0 ? 0 : N - 1, fo = Math.floor(off), fr = off - fo;
    for (let c = 0, i = start; c < N; c++, i += st)for (let k = 0; k < K; k++) { let v = 0; if (c) { const p = i - st, k0 = Math.min(K - 1, Math.max(0, k + fo)), k1 = Math.min(K - 1, k0 + 1), q0 = p * a + k0 * b, q1 = p * a + k1 * b; v = Math.max(Hm[q0], S[q0]) * (1 - fr) + Math.max(Hm[q1], S[q1]) * fr - drop; if (v < 0) v = 0; } const q = i * a + k * b; S[q] = v; o[q] = Math.min(255, v * 25.5); }
    return o;
  }
  /* change one light: only its own patch of the map is touched. Returns the dirty rectangles. */
  set(i, v) {
    const l = this.w.lights[i], d = (v - this.cur[i]) * l.pow; this.cur[i] = v; const p = this.patches[i] ??= this.patch(l), A = this.acc, O = this.out, x0 = Math.max(0, p.x0), x1 = Math.min(LW, p.x0 + p.n), y0 = Math.max(0, p.y0), y1 = Math.min(LH, p.y0 + p.n), r = d * l.col[0], g = d * l.col[1], b = d * l.col[2], out = [];
    for (const f of p.both ? [0, 1] : [p.f]) { for (let y = y0; y < y1; y++)for (let x = x0; x < x1; x++) { const q = p.a[(y - p.y0) * p.n + x - p.x0]; if (!q) continue; const c = (f * LH + y) * LW + x, o = c * 3, k = c * 4; O[k] = Math.max(0, Math.min(255, (A[o] += q * r) * 160)); O[k + 1] = Math.max(0, Math.min(255, (A[o + 1] += q * g) * 160)); O[k + 2] = Math.max(0, Math.min(255, (A[o + 2] += q * b) * 160)); } out.push([x0, f * LH + y0, x1 - x0, y1 - y0]); } return out;
  }
}
