// The camera operator. It looks for whatever is happening in the simulation right now, picks a subject and a shot,
// and holds it long enough to watch. It never causes anything: if nothing is going on, it shows ordinary life.
import { toScreen } from './render.js';
const R = Math.random, hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ACT = { flee: 60, bury: 52, lift: 44, raidgrp: 58, trade: 44, walkout: 46, tend: 40, board: 36, supper: 34, clear: 34, forage: 30, haul: 28, search: 32, stash: 34, meds: 36, breakup: 40, petition: 30, dig: 24, harvest: 26, fish: 24, escape: 48, escort: 24, checkon: 30, play: 20, pub: 18, cafe: 16, cook: 16, garden: 18, work: 12, shop: 14, stroll: 16, hide: 26, watch: 24, meal: 14 };
const live = b => !!b && !b.off && (!!b.foe || b.grab > 0 || !!b.tgt || b.state === 'eat' || b.act?.k === 'flee'); // something is happening to them right now
export class Director {
  constructor(o) { Object.assign(this, { on: false, left: 0, held: 0, seen: [], did: [], shot: null, scan: 0, logAt: null, hot: 0 }, o); } // o: cam, st, sim(), world(), unit(), cut(b, how), dims()
  start() { this.on = true; this.left = 0; this.held = 0; this.seen = []; this.did = []; this.logAt = this.sim().log.at(-1); this.boost = new Map(); }
  stop() { this.on = false; this.shot = null; this.hot = 0; this.st.slowed = false; }
  score(b) {
    if (b.off) return 0; const S = this.sim(), O = S.ob; let v; if (b.zombie) v = b.state === 'eat' ? 48 : b.tgt ? 58 : b.anim === 'atk' ? 70 : 20; else if (b.trooper) v = b.foe ? 80 : 18;
    else { v = b.foe || b.grab > 0 ? 92 : ACT[b.act?.k] ?? (b.act?.k === 'sleep' ? 2 : 10); if (b.carry_) v = Math.max(v, 54); if (b.anim === 'argue') v += 26; else if (b.chat > 0) v += 14; if (b.inf) v += 10 + 22 * O.stage(b); if (b.needs?.grief > .5) v += 6; if (b.state === 'go' && b.anim === 'walk') v += 4; if (O.groupOf?.(b)?.lead === b.id) v += 4; if (b.f || b.stair) v -= 4; }
    if (b.act?.k === 'toilet') return .5; v += (this.boost.get(b.who >= 0 && b.zombie ? b.who : b.id) || 0) * (v > 40 ? .7 : .3); if (b.age < 16) v *= .45; if (!live(b) || b.tgt) v *= .55 ** this.did.filter(d => d === b.doing).length; const i = this.seen.lastIndexOf(b); if (i >= 0) v *= .35 + .1 * Math.min(5, this.seen.length - 1 - i); return v;
  }
  find() {
    const S = this.sim(); let best = null, bv = 0; for (const b of [...S.P, ...S.zeds, ...S.ob.troops]) { const v = this.score(b) * (.85 + R() * .3); if (v > bv) { bv = v; best = b; } } return [best, bv];
  }
  /* new events pull the camera to whoever they are about */
  listen() { const L = this.sim().log; let i = L.length; while (i > 0 && L[i - 1] !== this.logAt && L.length - i < 8) i--; for (const l of L.slice(i)) for (const id of l.ids || []) this.boost.set(id, Math.max(this.boost.get(id) || 0, l.big ? 60 : 16)); this.logAt = L.at(-1); }
  pick(force) {
    const [b, v] = this.find(), S = this.sim(), quiet = v < 26, wideNow = quiet && R() < .4 || !force && !this.seen.length || R() < .1 && v < 60, U = this.unit(); this.hot = live(b) ? 1 : 0;
    if (wideNow || !b) { const W = this.world(), h = b && R() < .6 ? null : W.houses[Math.floor(R() * W.houses.length)], [x, y] = h ? toScreen(h.x + h.w / 2, h.y + h.d + 2, 0) : toScreen(b.x, b.y, 0), a = R() * 6.28, sp = 26 + R() * 26; this.shot = { kind: 'wide', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .5, push: .006 }; this.cut(null, { x, y, z: U * (.24 + R() * .16) }); this.left = 6 + R() * 3; }
    else { const near = [...S.P, ...S.zeds].filter(q => q !== b && !q.off && q.f === b.f && hyp(q.x - b.x, q.y - b.y) < 7).length, z = this.hot ? (near > 3 ? .72 : .95) : near > 3 ? .8 : R() < .35 ? 1.35 : R() < .5 ? 1.05 : .7; this.shot = { kind: 'on', b, push: this.hot ? .02 : .012 }; this.cut(b, { z: U * z }); this.left = this.hot ? 8 + R() * 6 : 6 + R() * 5; this.did = [...this.did.slice(-3), b.doing]; this.seen.push(b); if (this.seen.length > 24) this.seen.shift(); }
    this.held = 0; for (const [k, q] of this.boost) q < 6 ? this.boost.delete(k) : this.boost.set(k, q * .55);
  }
  update(dt) {
    if (!this.on) return; const { cam, st } = this, s = this.shot; this.held += dt; this.left -= dt; this.listen(); if (s) { cam.tz = Math.min(cam.tz * (1 + s.push * dt), this.unit() * 1.7); if (s.kind === 'wide') { cam.x += s.vx * dt; cam.y += s.vy * dt; } }
    if ((this.scan -= dt) < 0 && s && this.held > 3.5) { this.scan = .5; const b = s.b, now = b ? this.score(b) : 0; const was = this.hot; this.hot = live(b) ? 1 : 0; if (was && !this.hot) this.left = Math.min(this.left, 2.5); const [q, v] = this.find(); if (q !== b && live(q) && !this.hot && v > now + 20 && this.held > 5) this.left = 0; if (b?.off || b?.zombie && !this.sim().zeds.includes(b)) this.left = Math.min(this.left, 1.6); if (this.hot) this.left = Math.max(this.left, this.held < 22 ? 1.5 : 0); }
    st.slowed = !!this.hot && st.calm; if (this.left <= 0) this.pick(!!s);
  }
}
/* a planned move between two framings, eased at both ends */
export class Move {
  constructor(cam) { this.cam = cam; this.a = this.b = null; this.t = -1; this.d = 10; }
  mark(k) { this[k] = { x: this.cam.x, y: this.cam.y, z: this.cam.zoom }; }
  get playing() { return this.t >= 0; }
  play() { if (!this.a || !this.b) return false; this.t = 0; return true; } stop() { this.t = -1; }
  update(dt) { if (this.t < 0) return; const { a, b, cam } = this; this.t += dt; const u = clamp((this.t - .4) / this.d, 0, 1), e = u * u * u * (u * (u * 6 - 15) + 10), w = 1 / a.z + (1 / b.z - 1 / a.z) * e; cam.zoom = cam.tz = 1 / w; cam.x = a.x + (b.x - a.x) * e; cam.y = a.y + (b.y - a.y) * e; cam.vx = cam.vy = 0; if (this.t > this.d + 1) this.t = -1; }
}
