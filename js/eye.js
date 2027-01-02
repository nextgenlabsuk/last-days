// Living in the town at eye level. The rules, the people and everything you can do are the overhead game's own;
// this file only holds the camera, turns "forwards" into the right direction, and hands what would be drawn to js/v3.
import { View, BEST } from './v3/view.js'; import { Close } from './v3/people.js'; import { Renderer, MODE } from './render.js'; import { W, FH } from './world.js'; import { stature } from './figures.js';
const hyp = Math.hypot, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), D = 57.2958, diff = (a, b) => ((a - b) % 360 + 540) % 360 - 180, ease = (k, s) => 1 - Math.exp(-k * s);
export const NAMES = ['Overhead', 'Third person', 'First person'];
export class Eye {
  constructor(o) { Object.defineProperties(this, Object.getOwnPropertyDescriptors(o)); this.mode = 0; this.yaw = 0; this.pitch = -.08; this.dist = 2.7; this.side = 1; this.cam = { p: [0, 0, 2], f: [1, 0, 0], fov: 1.1 }; this.ez = 1.62; this.d = 2.7; this.kick = 0; this.at = [37, 30, 0]; this.slow = this.acc = this.n = 0; this.idle = 9; this.gfx = this.store.get('gfx3') ?? BEST; this.chose = this.store.get('gfx3') !== null; } // o: R(), world(), sim(), hero, store, say(text), subject(), sheet()
  get on() { return this.mode > 0 && !!this.V?.world && this.live(); }
  get first() { const p = this.hero.p; return this.mode === 2 && this.hero.on && p && !p.wheel && !p.off && !this.hero.lying && p.anim !== 'sleep' && p.anim !== 'dead' && !(p.held > 0 && p.floor); }
  async set(m) {
    if (m && !this.V) { if (this.busy) return; this.busy = 1; try { const V = new View(this.R(), matchMedia('(pointer: coarse)').matches); await V.load(t => this.say(t)); this.V = V; V.close = new Close(this.R().fig, V.small); V.close.load().catch(e => console.warn('close-up people', e)); } catch (e) { console.error(e); this.say('The 3D view could not start: ' + e.message); this.busy = 0; return; } this.busy = 0; }
    const was = this.mode; this.mode = m; this.store.set('eye', m); if (m && !was) { const b = this.subject(); if (b) { this.yaw = b.face / D; this.pitch = -.08; } this.names = null; } document.body.classList.toggle('eye', m > 0); this.changed?.();
  }
  /* borrow or give back the graphics, when the overhead view is needed for a moment (menus, making a character) */
  swap(on) { const V = this.V; if (!V || on === !!V.mine) return; if (on) { V.claim(); if (V.world !== this.world()) { V.town(this.world()); V.refresh(this.sim().ob?.felled); this.own = []; this.again?.(); } } else { V.release(); this.R().fig.fp = false; document.exitPointerLock?.(); } }
  ready() { const w = this.world(); if (this.mode && this.V && this.V.world !== w) { this.V.claim(); this.V.town(w); this.V.refresh(this.sim().ob?.felled); this.own = []; this.again?.(); } return this.on; }
  quality() { this.gfx = (this.gfx + 2) % 3; this.chose = true; this.store.set('gfx3', this.gfx); this.V && (this.V.scale = 1); return ['Fast', 'Good', 'Best'][this.gfx]; }
  turn(dx, dy, k) { const p = this.hero.p, z = this.hero.on && p?.aiming ? .55 : 1; this.yaw += dx * k * z; this.pitch = clamp(this.pitch - dy * k * z, -1.25, 1.1); this.idle = 0; }
  zoom(v) { this.dist = clamp(this.dist / v, 1.5, 6); }
  /* ---- before the rules run: what "forwards" means, and where the weapon points */
  steer(I, dt) {
    const h = this.hero, p = h.p; this.idle += dt; if (!p) return; if (I) { if (hyp(I.rx, I.ry) > .02) { const t = this.touch(); this.turn(I.rx * Math.abs(I.rx) * dt, I.ry * Math.abs(I.ry) * dt * .7, t ? 1.7 : 3.3); }
      const l = Math.min(1, hyp(I.mx, I.my)); if (l > .01) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), wx = -I.my * c - I.mx * s, wy = -I.my * s + I.mx * c, a = wx - wy, b = (wx + wy) / 2, k = l / (hyp(a, b) || 1); I.mx = a * k; I.my = b * k; } }
    if (p.wheel || p.seat_) { if (this.idle > 1.2) { const c = p.wheel || p.seat_, a = c.h ?? p.face; this.yaw += diff(a, this.yaw * D) / D * ease(2.6, dt); this.pitch += (-.16 - this.pitch) * ease(1.5, dt); } } const P = h.plan; if (P && !h.busy) { const q = this.ground(3.7); P.pt = q; if (P.run && !P.run.walk) h.runTo(q.x, q.y); }
  }
  aim(I) { const h = this.hero, p = h.p, on = I.aim && !p.wheel && !h.plan && !h.busy && !h.lying && !p.off && !p.stair && !(p.held > 0) && p.anim !== 'sleep' ? 1 : 0; if (on && !p.aiming) h.auto = 0; p.aiming = on; if (on) { const a = this.yaw * D; p.aimA = this.pad() ? h.assist(a) : a; } }
  face() { const p = this.hero.p; if (p && !p.wheel && !p.stair && !(p.held > 0)) { p.face = (this.yaw * D + 720) % 360; if (this.hero.hd !== undefined && !this.hero.coasting()) this.hero.hd = p.face; } }
  /* hit or shoot straight ahead, where the middle of the screen is */
  attack(shoot) { const h = this.hero, p = h.p; if (!p || p.off || p.wheel) return; this.face(); if (p.weapon?.gun && !(p.held > 0) && !h.plan && shoot) { const was = p.aiming, st = h.steady; p.aiming = 1; p.aimA = this.pad() || this.touch() ? h.assist(this.yaw * D) : this.yaw * D; h.steady = Math.max(was ? st || 0 : .3, .3); h.target(); h.fire(); p.aiming = was; this.kick = 1; } else h.strike(); }
  /* the spot on the ground the camera is looking at, never further than you can reach */
  ground(far) { const p = this.hero.p, c = this.cam, f = c.f; let x, y; if (f[2] < -.02) { const t = (c.p[2] - (p.f || 0) * FH) / -f[2]; x = c.p[0] + f[0] * t; y = c.p[1] + f[1] * t; } else { x = p.x + Math.cos(this.yaw) * 99; y = p.y + Math.sin(this.yaw) * 99; } const d = hyp(x - p.x, y - p.y), k = clamp(d, 1, far) / (d || 1); return { x: p.x + (x - p.x) * k, y: p.y + (y - p.y) * k }; }
  /* something you built, straight ahead and within reach */
  built() { const p = this.hero.p, c = Math.cos(this.yaw), s = Math.sin(this.yaw); let b = null, bd = 2.3; if (p.f) return null; for (const o of this.sim().ob.works) { const x = o.x + (o.ax === 'h' ? .5 : 0) - p.x, y = o.y + (o.ax === 'h' ? 0 : .5) - p.y, d = hyp(x, y); if (d < bd && (x * c + y * s) / (d || 1) > .8) { bd = d; b = o; } } return b; }
  /* ---- what the game wants drawn. It goes on calling the same function for every picture; here each one becomes a shape */
  catch(run, bufs) {
    const A = this.A(); this.names ??= new Map(Object.entries(A.s).map(([k, v]) => [v, k])); const N = this.names, B = this.V.B, got = { I: new Map(), D: [], P: [] }, put = Renderer.put, add = (m, o) => { if (o) { o.big = o.r > .55; (m.get(o.n) || m.set(o.n, []).get(o.n)).push(o); } }, R = this.R(), spare = this.spare ??= new Map();
    Renderer.put = (a, i, s, x, y, z, mode, g = -1, c = 0, t, bias = 0, k = 1) => {
      const crop = a === bufs.crop(); if (!crop && !bufs.L.includes(a)) return put.call(Renderer, a, i, s, x, y, z, mode, g, c, t, bias, k); if (crop && !i) this.crops = [];
      if (mode === MODE.GLOW) { if (bias < 0) return; const r = t[3] / 78 * 1.1; got.P.push(x, y, z, r, t[0], t[1], t[2], -1); return; } const n = N.get(s); if (!n) return; if (n.startsWith('d_')) { if (n !== 'd_shadow') got.D.push([n.slice(2), x, y, t || [1, 1, 1, 1], k]); return; } if (/^(front|door|glassdoor)_(open|closed)_/.test(n)) return;
      const v = /^(hatch|saloon|estate|van|police|ambul|truck|tractor|sports|suv|pickup|camper)_([\d.]+)$/.exec(n); if (v) { const id = n + x.toFixed(1) + y.toFixed(1); let q = spare.get(id); if (!q) spare.set(id, q = { kind: v[1], x, y, s: 0, hp: .35, glass: .3 }); q.h = v[2] * (v[1] === 'tractor' || v[1] === 'truck' ? 90 : 45); R.cars.add(q, t || [.3, .3, .3], 0, 0); return; }
      const bus = n.startsWith('bus_'), o = B.shape(bus ? 'bus_0' : n, x, y, z, { t, fx: k, fy: k, rot: n === 'bus_4' ? Math.PI : 0 }); if (o) { o.r *= k; if (crop) { o.near = 3; (this.crops ??= []).push(o); } else add(got.I, o); }
    };
    try { run(); } finally { Renderer.put = put; } for (const L of [this.crops, this.own]) for (const o of L || []) { if (hyp(o.x - this.at[0], o.y - this.at[1]) < 90) (got.I.get(o.n) || got.I.set(o.n, []).get(o.n)).push(o); } return got;
  }
  /* things that only change now and then: what you have built and planted */
  mine(L) { this.own = L.map(q => { const o = this.V?.B?.shape(q.n, q.x, q.y, q.z || 0); if (o) o.big = o.r > .55; return o; }).filter(Boolean); }
  /* ---- the camera */
  place(dt) {
    const h = this.hero, b = this.subject(); this.kick *= Math.exp(-dt * 9); if (!b) return; if (!b.off || b.off.ride) { const c = b.wheel || b.seat_, t = c ? [c.x, c.y, c.up || 0] : [b.x, b.y, b.z || 0]; if (hyp(t[0] - this.at[0], t[1] - this.at[1]) > 6) this.at = t; else { const k = ease(c ? 40 : 28, dt); this.at = this.at.map((v, i) => v + (t[i] - v) * (i < 2 ? k : ease(14, dt))); } }
    const mine = h.on, car = b.wheel || b.seat_, aim = mine && b.aiming, gun = aim && b.weapon?.gun, port = innerHeight > innerWidth, base = port ? 1.28 : 1.08; if (!mine) { this.idle += dt; if (this.idle > 2.5) this.yaw += diff(b.face, this.yaw * D) / D * ease(1.6, dt); } const tall = b.beast ? .7 : b.body !== undefined ? stature(b, b.body) : 1, low = b.anim === 'dead' || b.fell > 0 || b.off?.dead ? .45 : b.anim === 'sleep' ? .9 : car ? 1.25 : (b.sneak ? 1.2 : 1.62) * tall; this.ez += (low - this.ez) * ease(9, dt);
    const cp = Math.cos(this.pitch + this.kick * .025), f = [Math.cos(this.yaw) * cp, Math.sin(this.yaw) * cp, Math.sin(this.pitch + this.kick * .025)], r = [-Math.sin(this.yaw), Math.cos(this.yaw)], H = [this.at[0], this.at[1], this.at[2] + this.ez]; this.cam.f = f;
    if (this.first) { const v = h.sp || 0; this.bob = (this.bob || 0) + v * dt; const a = this.yaw; this.cam.p = [H[0] + Math.cos(a) * .10, H[1] + Math.sin(a) * .10, H[2] + Math.sin(this.bob * 4.2) * .016 * Math.min(1, v / 2)]; this.cam.fov += ((gun ? base * .72 : base * 1.05) - this.cam.fov) * ease(10, dt); return; }
    const side = car || !mine ? 0 : (aim ? .52 : .48) * this.side * (port ? .6 : 1), o = [H[0] + r[0] * side, H[1] + r[1] * side, H[2] + .10], in_ = b.stair ? 1 : 0, s = car ? 1 : this.reach(H, o, in_), q = H.map((v, i) => v + (o[i] - v) * Math.max(0, s - .18)), R = b.off?.dead ? 3.6 : car ? 6.4 : aim ? 1.4 : this.dist, back = q.map((v, i) => v - f[i] * R), k = car ? this.clear(q, back) : this.reach(q, back, in_), d = Math.max(.25, R * k - .14); this.d += (d - this.d) * ease(d < this.d ? 22 : 5, dt); const e = Math.min(this.d, Math.max(.25, R * k)); this.cam.p = q.map((v, i) => v - f[i] * e); this.cam.p[2] = Math.max(.16, this.cam.p[2]); this.cam.fov += ((gun ? base * .78 : base) - this.cam.fov) * ease(10, dt);
  }
  clear(a, b) { return this.reach(a, b, 0); }
  /* walk a line out from the head until something solid is in the way */
  reach(a, b, stair) {
    const n = 26, w = this.world(), N = this.sim().nav, room = (x, y, f) => this.V.B.room(f, Math.floor(x), Math.floor(y)) >= 0, f = a[2] > FH ? 1 : 0, in0 = room(a[0], a[1], f); let q = { x: a[0], y: a[1] }, last = 0; for (let i = 1; i <= n; i++) {
      const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; if (z < .12 || x < -40 || y < -40) break; if (in0 && !stair && (z > f * FH + 2.38 || z < f * FH + .1)) break; const I = Math.floor(q.x * 2), J = Math.floor(q.y * 2), A = Math.floor(x * 2), C = Math.floor(y * 2); let hit = false;
      for (const [e, j, di, dj] of [[A !== I, J, Math.sign(A - I), 0], [C !== J, J, 0, Math.sign(C - J)]]) { if (!e || q.x < 1 || q.y < 1) continue; const ii = di ? I : A, k = this.edge(w, f, ii, j, di, dj); if (!k) continue; if (k === 4) { const key = di ? 'v' + ((di > 0 ? I + 1 : I) >> 1) + ',' + (J >> 1) : 'h' + (A >> 1) + ',' + ((dj > 0 ? J + 1 : J) >> 1); if (z < (w.fenceH?.get(key)?.[0] ?? 1) + .1) hit = true; } else if (k > 4) { if (z < (k === 5 || k === 8 ? 1 : 2.2)) hit = true; } else if (k === 3) { if (!N.edge(f, ii, j, di, dj, true) || z > f * FH + 1.95) hit = z < this.top(x, y); } else if (z < this.top(x, y)) hit = true; }
      if (!hit && !in0) for (const o of this.boxes(x, y)) if (o[4] > 1 && z < o[4] && Math.abs(x - o[0]) < o[2] / 2 + .08 && Math.abs(y - o[1]) < o[3] / 2 + .08) { hit = true; break; } if (!hit && !in0 && room(x, y, 0) && z < this.top(x, y) && z > 0) hit = true; if (hit) break; q = { x, y }; last = t;
    } return last;
  }
  edge(w, f, i, j, di, dj) { if (di) { const b = di > 0 ? i + 1 : i; return b & 1 ? 0 : w.wallV[f][(j >> 1) * (W + 1) + (b >> 1)]; } const b = dj > 0 ? j + 1 : j; return b & 1 ? 0 : w.wallH[f][(b >> 1) * (W + 1) + (i >> 1)]; }
  top(x, y) { for (const h of this.world().houses) if (x > h.x - .6 && y > h.y - .6 && x < h.x + h.w + .6 && y < h.y + h.d + .6) return h.top ?? 5; return 2.5; }
  boxes(x, y) { const w = this.world(); if (this.bw !== w) { this.bw = w; const m = this.bx = new Map(); for (const o of w.boxes) for (let j = Math.floor((o[1] - o[3] / 2) / 4); j <= Math.floor((o[1] + o[3] / 2) / 4); j++) for (let i = Math.floor((o[0] - o[2] / 2) / 4); i <= Math.floor((o[0] + o[2] / 2) / 4); i++) { const k = i + ',' + j; (m.get(k) || m.set(k, []).get(k)).push(o); } } return this.bx.get(Math.floor(x / 4) + ',' + Math.floor(y / 4)) || []; }
  /* ---- one picture */
  draw(env, got, raw, dt) {
    const V = this.V; V.gfx = this.gfx; this.pace(raw); this.place(dt); const p = this.cam.p, O = env.over ?? 0, u = Math.max(0, p[2] - 1), z = V.B.room(p[2] > FH ? 1 : 0, Math.floor(p[0]), Math.floor(p[1])) >= 0; V.roofed = z;
    /* the air: clear at noon, thick in fog, close at night */
    const ob = this.sim().ob, e = { ...env, rough: ob?.started ? Math.max(.01, (this.sim().min - (ob.first?.infection ?? this.sim().min)) / 1440) : 0, haze: .0092 + .030 * (env.fog || 0) + .006 * (env.rain || 0) + .004 * env.night + .014 * (env.fall || 0), sun: env.sun.map(v => v * .90), sky: env.sky.map(v => v * .90 + .012 * env.night), bounce: env.bounce.map(v => v * .95) }; this.R().fig.fp = this.first; V.frame(this.cam, this.at, e, got, this.hero.on ? this.hero.p.id : null, this.first, dt);
  }
  /* keep it smooth: fewer pixels first, then a simpler picture, unless you picked one yourself */
  pace(dt) { if (dt > .5 || document.hidden || window.__test) return; this.acc += dt; this.n++; if (this.acc < .8) return; const fps = this.fps = this.n / this.acc, V = this.V; this.acc = this.n = 0; if (fps < 27) this.slow++; else { this.slow = Math.max(0, this.slow - 1); if (fps > 56 && V.scale < 1 && !this.slow) V.scale = Math.min(1, V.scale + .05); } if (this.slow > 2) { this.slow = 0; if (V.scale > .62) V.scale -= .12; else if (this.gfx && !this.chose) { this.gfx--; V.scale = .9; } else V.scale = Math.max(.42, V.scale - .1); } }
}
