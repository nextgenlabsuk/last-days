// Commuters' cars, passing traffic and the bus.
import { W } from './world.js'; import { ALDER, MILL, WHARF, roadOf } from './plans.js'; import { wrap } from './nav.js';
export const lane = (road, dir) => road + (dir > 0 ? 1.6 : 4.4);
export class Traffic {
  constructor(sim) { this.sim = sim; const w = sim.w; this.own = w.cars.map(c => ({ ...c, h: c.d * 45, s: 0, path: null, own: 1, gone: false })); this.pass = [0, 1, 2, 3].map(i => ({ kind: 'hatch', col: 0, gone: true, wait: 5 + i * 14, road: i === 3 ? WHARF : i === 2 ? MILL : ALDER, h: 0, s: 0 })); this.buses = [ALDER, WHARF].map((r, i) => ({ kind: 'bus', gone: true, h: 0, s: 0, x: -9, y: lane(r, 1), hold: 0, last: -1, side: i })); this.bus = this.buses[0]; }
  get all() { return [...this.own, ...this.pass, ...this.buses].filter(c => !c.gone); }
  road(c) { return roadOf(c.py); }
  leave(c, done) { const d = c.side, L = lane(this.road(c), d), nose = Math.sin(c.h * Math.PI / 180) * d > 0, y1 = L - 1.8 * d; c.path = nose ? [[c.px, y1], [c.px + 1.8 * d, L], [d > 0 ? W + 5 : -5, L]] : [[c.px, y1 + .5 * d, 1], [c.px - 1.6 * d, L, 1], [d > 0 ? W + 5 : -5, L]]; c.i = 0; c.done = () => { c.gone = true; }; done?.(); }
  back(c, done) { const d = c.side, L = lane(this.road(c), d); c.gone = false; c.x = d > 0 ? -5 : W + 5; c.y = L; c.h = d > 0 ? 0 : 180; c.s = 7; c.path = [[c.px - 1.9 * d, L], [c.px, L - 1.9 * d], [c.px, c.py]]; c.i = 0; c.done = done; }
  drive(c, dt) {
    const p = c.path?.[c.i]; if (!p) { c.path = null; c.s = 0; const f = c.done; c.done = null; f?.(); return; } const rev = p[2], dx = p[0] - c.x, dy = p[1] - c.y, D = Math.hypot(dx, dy); let want = wrap(Math.atan2(dy, dx) * 57.2958 + (rev ? 180 : 0)), q = wrap(want - c.h); if (q > 180) q -= 360; c.h = wrap(c.h + Math.max(-150 * dt, Math.min(150 * dt, q)));
    let v = rev ? 1.6 : D > 12 || c.i === c.path.length - 1 && !c.own ? 8 : Math.max(2.2, Math.min(8, D * .75)); if (c.kind === 'bus') v = Math.min(v, 7.5, Math.max(.7, D * .6)); if (c.i === c.path.length - 1 && c.own && D < 6) v = Math.max(.8, D * .7);
    const ux = dx / (D || 1), uy = dy / (D || 1); const ahead = (x, y, gap, wide) => { const a = (x - c.x) * ux + (y - c.y) * uy, b = Math.abs((x - c.x) * uy - (y - c.y) * ux); if (a > .5 && a < gap + 7 && b < wide) v = Math.min(v, Math.max(0, (a - gap) * 1.1)); };
    const half = c.kind === 'bus' ? 5.6 : 2.6; if (Math.abs(uy) < .5) { for (const o of this.all) if (o !== c && !(o.own && !o.path && !o.queued)) ahead(o.x, o.y, half + (o.kind === 'bus' ? 5.6 : 2.6) + 1.2, 1.3); } if (!c.wait || c.wait < 14) for (const o of this.sim.P) if (!o.off && !o.f && o.state === 'go' && Math.abs(o.x - c.x) < 14 && Math.abs(o.y - c.y) < 9) ahead(o.x, o.y, half + 1.1, 1.25); if (v < .2) c.wait = (c.wait || 0) + dt; else if (c.s > 2) c.wait = 0;
    c.s += Math.max(-10 * dt, Math.min(3.2 * dt, v - c.s)); if (c.s < 0) c.s = 0; const st = Math.min(D, c.s * dt); c.x += ux * st; c.y += uy * st; if (D - st < .12) { c.x = p[0]; c.y = p[1]; c.i++; }
  }
  update(dt) {
    const S = this.sim, h = S.hour; for (const c of this.own) if (c.path) this.drive(c, dt);
    for (const c of this.pass) { if (c.gone) { if (S.ob?.crisis >= 2) continue; c.wait -= dt * (h < 6 || h > 22 ? .25 : h > 7.5 && h < 9 || h > 16 && h < 18.5 ? 1.8 : 1); if (c.wait <= 0) { const d = S.r() < .5 ? 1 : -1; c.gone = false; c.kind = ['hatch', 'saloon', 'estate'][Math.floor(S.r() * 3)]; c.col = Math.floor(S.r() * 8); c.x = d > 0 ? -5 : W + 5; c.y = lane(c.road, d); c.h = d > 0 ? 0 : 180; c.s = 8; c.path = [[d > 0 ? W + 5 : -5, c.y]]; c.i = 0; c.done = () => { c.gone = true; c.wait = 25 + S.r() * 60; }; } } else this.drive(c, dt); }
    for (const b of this.buses) { const slot = Math.floor((S.min + b.side * 12) / 30); if (b.gone) { if (slot !== b.last && (!(S.ob?.crisis >= 3) || S.ob.evac() || S.ob.evacAt && S.min < S.ob.evacAt) && !S.ob?.nobus?.[b.side] && h > 5.6 && h < 23.6) { b.last = slot; b.gone = false; b.x = -9; b.h = 0; b.s = 7; b.path = [[49, b.y]]; b.i = 0; b.done = () => { b.hold = 9; S.busHere(b.side); }; } } else if (b.hold > 0) { b.hold -= dt; if (b.hold <= 0) { S.busGo(b.side); b.path = [[W + 9, b.y]]; b.i = 0; b.done = () => { b.gone = true; }; S.ob?.busLeaves(b); } } else this.drive(b, dt); }
  }
}
