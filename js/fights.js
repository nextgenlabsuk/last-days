// Close fighting: grabs and struggles, shoves, people knocked down, holding doors shut, running out of breath, and the dead that can only crawl.
import { FH } from './world.js';
const R = Math.random, hyp = Math.hypot, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const first = z => z.name.replace(/^(?!A )(\S+) .*/, '$1').replace(/^A /, 'a ');
/* how fit somebody is, mostly their age */
const fit = p => clamp(1.15 - Math.max(0, p.age - 28) * .012, .45, 1.1);
export const Fights = {
  /* ---- breath: 1 is fresh, 0 is spent */
  breath(p, s) {
    if (p.held > 0) p.held -= s; if (p.fell > 0) p.fell -= s; if (p.shoved > 0) p.shoved -= s; if (p.age < 16) return; const w = p.wind ?? 1, run = p.state === 'go' && p.act?.run && p.anim === 'walk', N = p.needs;
    const use = p.held > 0 ? .085 : p.foe ? .010 : run ? .017 : p.state === 'act' && p.act?.k === 'brace' ? .014 : 0; if (use) p.wind = clamp(w - use * s / fit(p)); else if (w < 1) p.wind = clamp(w + s * .034 * fit(p) * (1 - .4 * (N.hunger || 0)) * (1 - .4 * (p.ill || 0)) * (p.chill > .5 ? .7 : 1));
    p.spent = p.anim === 'idle' && !(p.held > 0) && (p.wind ?? 1) < (p.spent ? .5 : .26);
  },
  /* legs give out before the will does */
  pace(p) { const w = p.wind ?? 1; return w < .3 ? .66 + .34 * w / .3 : 1; },
  tiredOut(p) { return p.trooper ? 0 : (1 - (p.wind ?? 1)) * .2; },
  /* ---- moving somebody a short way without putting them through a wall */
  push(b, a, d) { if (b.stair) return; const N = this.S.nav, c = Math.cos(a), k = Math.sin(a); for (let i = 0; i < d; i += .12) { const x = b.x + c * .12, y = b.y + k * .12; if (!N.free(this.S.w.cell(x, y, b.f)) || !N.sight(b.f, b.x, b.y, x, y)) return; b.x = x; b.y = y; } },
  holders(v) { return this.zeds.filter(z => z.hold === v); },
  /* the dead get a grip */
  seize(z, v, n, sudden) {
    if (!(v.held > 0)) v.near = this.bystanders(v); z.hold = v; z.bt = (sudden ? .3 : .6) + R() * 1.0 + (v.hero ? .6 : 0); z.sud = sudden ? 1 : 0; z.path = null; v.held = .4; v.foe = z; v.path = null; if (!v.floor && R() < (sudden ? .45 : .06) + (n - 1) * .16 + (1 - (v.wind ?? 1)) * .3 + (z.crawl ? .25 : 0)) { v.floor = 1; v.fell = .9; this.sound('thud', v, .5); }
    v.doing = v.floor ? `On the ground, fighting off ${first(z)}` : `Struggling with ${first(z)}`;
  },
  /* one step of a struggle. False once it is over */
  grip(z, s) {
    const v = z.hold, S = this.S; if (!v) return false; if (z.stun > 0 || z.fell > 0 || v.off || (v.hp ?? 1) <= 0 || v.f !== z.f || v.stair || hyp(v.x - z.x, v.y - z.y) > 1.6) { z.hold = null; if (v.floor && !this.holders(v).length) v.floor = 0; return false; }
    const L = this.holders(v), n = L.length, d = hyp(v.x - z.x, v.y - z.y), gap = z.crawl ? 1.02 : v.floor ? .75 : .52; v.held = .4; v.grab = Math.max(v.grab || 0, .4); if (v.floor) v.fell = .9; z.t += s; z.anim = 'atk'; z.doing = z.crawl ? `Has ${v.first} by the ankle` : v.floor ? `On top of ${v.first}` : `Has hold of ${v.first}`; z.face = z.look2(v); if (!v.foe || !L.includes(v.foe)) v.foe = z; if (d > gap + .05) this.push(z, Math.atan2(v.y - z.y, v.x - z.x), Math.min(d - gap, s * 1.6)); else if (d < gap - .15) this.push(z, Math.atan2(z.y - v.y, z.x - v.x), Math.min(gap - d, s * 2));
    const sk = this.skill(v, n), h = clamp(.05 + sk * .50 - (n - 1) * .08 - (v.floor ? .06 : 0), .03, .5); if (R() < 1 - Math.exp(-(h + (v.mash || 0)) * s)) { this.free(v, z, sk); return false; }
    if ((z.bt -= s) > 0) return true; z.bt = 1.5 + R() * 1.2; this.noise(v, 11); if (R() < .4) this.sound(v.sex === 'f' ? 'scream_f' : 'scream_m', v, .34, 1.8); const r = R(), pb = clamp(.82 + (n - 1) * .08 + (v.floor ? .08 : 0) + (z.sud ? .1 : 0) - sk * .34 - (v.coat || 0) * .06, .3, .95);
    if (r < pb) { const bad = !z.crawl && R() < .28 + (n - 1) * .06 + (v.floor ? .10 : 0); this.leftBehind(v, 0, 1); this.bite(v, z, bad ? 'bad' : z.crawl ? 'leg' : 'limb'); v.hp = (v.hp ?? 1) - (bad ? .5 : .26); this.sound('bite', v, .55); if (!v.f) this.stain(v.x, v.y, 0); if (!(v.bit > S.min)) { v.bit = S.min + 600; this.say(`${z.name} bit ${v.name}`, 0, v.id); } } else if (r < pb + (1 - pb) * .55) { this.bite(v, z, 'scratch'); v.hp = (v.hp ?? 1) - .08; }
    if (v.hp <= 0) { this.leftBehind(v, 1); z.hold = null; this.die(v, `Killed by ${z.name}`, z); for (const q of L) { q.hold = null; q.state = 'eat'; q.wait = 5 + R() * 9; q.anim = 'eat'; q.path = null; q.doing = 'Feeding'; } return true; } return true;
  },
  /* they get loose: a shove, and sometimes the weapon goes in as well */
  free(v, z, sk) {
    const S = this.S; z.hold = null; const more = this.holders(v).length; v.wind = clamp((v.wind ?? 1) - .09); if (more) { v.foe = this.holders(v)[0]; } else { this.leftBehind(v, 0); v.shoved = v.floor ? 0 : .5; v.held = 0; v.grab = v.floor ? .9 : .4; v.fell = v.floor ? .7 : 0; v.floor = 0; v.foe = z; v.doing = `Fighting off ${first(z)}`; }
    this.sound(v.sex === 'f' ? 'grunt_f' : 'grunt_m', v, .3, 1.2); if (!(v.freed > S.min)) { v.freed = S.min + 300; S.remember(v, `Fought free of ${first(z)}`, .75, z.who, 'good'); } if (v.weapon && !v.weapon.gun && R() < .25 + sk * .45) this.hit(v, z, sk); if (this.zeds.includes(z)) this.shove(z, v, .5 + R() * .5 + v.T.brave * .2, .10 + v.T.brave * .18);
  },
  shove(z, v, d, fall) { this.push(z, Math.atan2(z.y - v.y, z.x - v.x), d); z.path = null; z.stun = Math.max(z.stun || 0, .35 + R() * .5); if (!z.crawl && R() < fall) this.topple(z); },
  topple(z) { z.fell = 1.1 + R() * 1.1; z.stun = z.fell + .3; z.hold = null; z.path = null; z.fr = (z.who + 9) % 2; z.doing = 'Knocked down'; this.sound('thud', z, .45); },
  cripple(z) { if (z.crawl) return; z.crawl = 1; z.hold = null; z.fell = 0; z.path = null; z.stun = Math.max(z.stun || 0, 1.1); this.sound('thud', z, .5); this.once('crawler', `${z.name} can no longer stand, and is still coming`, z.who) || 0; },
  low: z => z.fell > 0 || z.crawl,
  /* what a blow does besides harm */
  after(v, z, w) {
    v.helped = this.S.min;     if (!v.trooper) v.wind = clamp((v.wind ?? 1) - .022 - (w?.d > .55 ? .02 : 0)); if (z.hold && z.hold !== v && z.stun > .5) { const q = z.hold; z.hold = null; if (!q.trooper && !v.trooper && !(q.pulled > this.S.min)) { q.pulled = this.S.min + 200; this.S.remember(q, `${v.first} pulled one of them off me`, .9, v.id, 'good'); const r = this.S.rel(q, v); r.v = clamp(r.v + .25, -1, 1); this.say(`${v.name} pulled ${z.name} off ${q.name}`, 0, v.id, q.id); } }
    if (z.crawl || z.fell > 0) return; if (z.hp < 1.3 && R() < (['axe', 'spade'].includes(w?.s) ? .16 : .07)) this.cripple(z); else if (w?.d >= .4 && R() < .3) { this.push(z, Math.atan2(z.y - v.y, z.x - v.x), .3); if (R() < .22) this.topple(z); }
  },
  /* ---- holding a door shut */
  doors_(dt) {
    const S = this.S, B = new Map(); for (const z of this.zeds) if (z.state === 'bang' && z.door?.kind && z.door.ext && !z.door.fort && !z.door.f && !z.door.open && !z.door.broken) B.set(z.door, (B.get(z.door) || 0) + (z.crawl ? .4 : 1)); for (const d of this.braced || []) if (!B.has(d)) d.hold = 0; this.braced = [...B.keys()]; const on = new Map();
    for (const p of S.P) { if (p.off || p.act?.k !== 'brace') continue; const o = p.act.o; if (p.state !== 'act') { on.set(o, (on.get(o) || 0) + 1); continue; } if (B.has(o)) { p.quiet = 0; p.left = 40; p.wind = clamp((p.wind ?? 1) - .006 * B.get(o) * dt / fit(p)); } else if ((p.quiet = (p.quiet || 0) + dt) > 6) { p.left = 0; if (p.stood !== S.day) { p.stood = S.day; S.remember(p, 'Held the door until they went away', .8, undefined, 'good'); } } if ((p.wind ?? 1) < .08) { p.left = 0; S.remember(p, 'Could not hold the door any longer', .7, undefined, 'bad'); } else on.set(o, (on.get(o) || 0) + 1); }
    for (const [d, n] of B) {
      d.hold = S.P.filter(p => !p.off && p.act?.k === 'brace' && p.act.o === d && p.state === 'act').length; if ((on.get(d) || 0) >= (n > 2 ? 2 : 1) || (d.call || 0) > this.t) continue; d.call = this.t + 2.2; const q = this.side(d, true), at = S.nav.place(q.x, q.y); let b = null, bs = .34; if (at < 0) continue; const kids = S.P.some(p => !p.off && p.age < 16 && S.at(p) === at);
      for (const p of S.P) { if (p.off || p.hero || p.age < 16 || p.foe || p.held > 0 || p.grab > 0 || p.freeze > 0 || p.stair || p.act?.k === 'brace' || (p.wind ?? 1) < .45 || (p.hp ?? 1) < .4 || p.inf && this.stage(p) > .5 || S.at(p) !== at) continue; const e = hyp(p.x - q.x, p.y - q.y) + (p.f ? 7 : 0); if (e > (p.act?.k === 'sleep' ? 9 : 18)) continue; const v = p.T.brave * .65 + p.T.kind * .15 + p.T.work * .1 - p.T.worry * .2 + (kids ? .22 : 0) - e * .012; if (v > bs) { bs = v; b = p; } }
      if (!b) continue; const k = (on.get(d) || 0) ? .55 : 0, s = S.pseudo(q.x + (d.ax === 'h' ? k : 0), q.y + (d.ax === 'h' ? 0 : k), q.dir); s.dir = q.dir; this.interrupt(b); if (S.go(b, s, { k: 'brace', o: d, run: 1, min: 40, doing: 'Running to hold the door', on: 'Holding the door shut' })) this.once('brace', `${b.name} is holding the door shut at ${this.where(q)}`, b.id);
    }
  },
  /* the door gives: whoever was behind it goes down */
  burst(d) { const S = this.S; for (const p of S.P) if (!p.off && p.act?.k === 'brace' && p.act.o === d && p.state === 'act') { const q = this.side(d, false); this.interrupt(p); p.fell = 1.1; p.grab = 1.1; this.push(p, Math.atan2(p.y - q.y, p.x - q.x), .8); p.needs.fear = 1; this.sound('thud', p, .5); S.remember(p, 'The door gave way while I was holding it', .9, undefined, 'bad'); this.say(`The dead forced the door on ${p.name}`, 0, p.id); } d.hold = 0; }
};
