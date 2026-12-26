// Animals: the farm's sheep and hens, and the rabbits, deer and foxes in the countryside. They graze, keep together, run from danger, get hunted, and get eaten.
import { W, H as MH, TOWN, FH } from './world.js'; import { RIVER } from './plans.js'; import { inRoad } from './nav.js';
const R = Math.random, hyp = Math.hypot, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), pick = L => L[Math.floor(R() * L.length)];
/* v, run: metres a second. see: how close is too close. meat: meals. r, h: size, for hitting and drawing */
export const KIND = {
  sheep: { n: 'sheep', v: .42, run: 3.1, see: 1.7, dead: 6, hp: 1.1, meat: 6, r: .55, h: .85, herd: 1, tame: 1 }, hen: { n: 'hen', v: .32, run: 2.3, see: 1.0, dead: 3.5, hp: .2, meat: 1, r: .2, h: .35, herd: 1, tame: 1 },
  rabbit: { n: 'rabbit', v: .45, run: 6.2, see: 5.2, dead: 5, hp: .2, meat: 1, r: .18, h: .25 }, deer: { n: 'deer', v: .75, run: 7.4, see: 12, dead: 10, hp: 1.1, meat: 8, r: .5, h: 1.15, herd: 1 }, fox: { n: 'fox', v: .9, run: 5.6, see: 8, dead: 6, hp: .5, meat: 0, r: .3, h: .45 } };
/* where each lot lives: [kind, how many, x0, y0, x1, y1] */
const HOMES = [['sheep', 11, 190, 61, 209, 78], ['sheep', 7, 180, 41, 207, 54], ['hen', 6, 150, 63, 161, 73], ['deer', 4, 170, 3, 208, 23], ['deer', 3, 180, 167, 208, 186], ['fox', 1, 170, 3, 208, 23], ['fox', 1, 180, 167, 208, 186],
  ['rabbit', 4, 128, 62, 143, 77], ['rabbit', 3, 131, 4, 160, 22], ['rabbit', 4, 178, 134, 208, 147], ['rabbit', 3, 190, 83, 209, 89], ['rabbit', 3, 131, 166, 168, 184], ['rabbit', 3, 148, 112, 190, 117]];
class Beast {
  constructor(k, g) { const K = KIND[k]; Object.assign(this, { beast: 1, k, g, x: 0, y: 0, z: 0, f: 0, face: R() * 360, hp: K.hp, r: K.r, h: K.h, state: 'graze', t: R() * 12, flee: 0, dist: R() * 9, dead: 0, id: Math.floor(R() * 1e6), sz: ({ deer: .82, fox: .8, sheep: .9 }[k] || .92) + R() * .16, v_: 0, leap: 0, in: 0, wary: 0 }); this.horn = k === 'deer' && R() < .4 ? 1 : 0; }
  look(b) { return Math.atan2(b.y - this.y, b.x - this.x) * 57.2958; }
}
export class Wildlife {
  constructor(S, d) {
    this.S = S; this.L = []; this.told = {}; this.n0 = {}; HOMES.forEach((h, g) => { this.n0[g] = h[1]; });
    if (d) { this.told = d.told || {}; for (const q of d.L) { const b = new Beast(q[0], q[1]); [, , b.x, b.y, b.face, b.hp, b.dead, b.meat, b.sz, b.id, b.horn, b.how] = q; b.face0 = b.face; if (b.dead) b.state = 'dead'; this.L.push(b); } } else HOMES.forEach(([k, n], g) => { for (let i = 0; i < n; i++) this.born(k, g); });
  }
  save() { return { told: this.told, L: this.L.map(b => [b.k, b.g, +b.x.toFixed(1), +b.y.toFixed(1), Math.round(b.face), +b.hp.toFixed(2), b.dead, b.meat, +b.sz.toFixed(2), b.id, b.horn, b.how]) }; }
  born(k, g) { const [, , x0, y0, x1, y1] = HOMES[g]; for (let i = 0; i < 60; i++) { const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0); if (!this.ok(x, y, k)) continue; const b = new Beast(k, g); b.x = x; b.y = y; this.L.push(b); return b; } return null; }
  /* open ground, clear of trees, walls and water */
  ok(x, y) { const w = this.S.w; if (x < TOWN - 6 || y < 1 || x > W - 2 || y > MH - 2 || y > RIVER[0] - .6 && y < RIVER[1] + .6) return false; return w.roomAt[0][Math.floor(y) * W + Math.floor(x)] < 0 && !w.block[0][w.cell(x, y, 0)]; }
  /* one short step, sliding along whatever is in the way. Deer and foxes jump field walls, and rabbits go through them */
  step(b, dx, dy) {
    const w = this.S.w, W1 = W + 1, thru = !KIND[b.k].tame, hop = (x, y, nx, ny) => { const ix = Math.floor(x), iy = Math.floor(y), jx = Math.floor(nx), jy = Math.floor(ny); let k = 0; if (jx !== ix) k = w.wallV[0][iy * W1 + Math.max(ix, jx)]; else if (jy !== iy) k = w.wallH[0][Math.max(iy, jy) * W1 + ix]; if (!k) return true; if (k === 4 && thru) { if (b.k !== 'rabbit') b.leap = Math.max(b.leap, .45); return true; } return false; };
    const ox = b.x, oy = b.y, nx = b.x + dx, ny = b.y + dy; if (this.ok(nx, b.y) && hop(b.x, b.y, nx, b.y)) b.x = nx; if (this.ok(b.x, ny) && hop(b.x, b.y, b.x, ny)) b.y = ny; return hyp(b.x - ox, b.y - oy) > hyp(dx, dy) * .25;
  }
  once(k, t, a) { if (this.told[k]) return; this.told[k] = 1; this.S.event(t, a); }
  scare(b, from, n = 1) { if (b.dead || b.in) return; const K = KIND[b.k]; b.flee = Math.max(b.flee, (2.2 + R() * 2.5) * n); b.fx = from.x; b.fy = from.y; b.state = 'run'; if (K.herd) for (const q of this.L) if (q !== b && !q.dead && q.g === b.g && !(q.flee > 0) && hyp(q.x - b.x, q.y - b.y) < 9) { q.flee = b.flee * (.7 + R() * .4); q.fx = from.x; q.fy = from.y; q.state = 'run'; } if (R() < .5) this.call(b, .5); }
  call(b, g = .35) { const s = { sheep: 'baa', hen: 'cluck', fox: 'dog', deer: null }[b.k]; if (!s || this.S.min < (this.hush || 0)) return; this.hush = this.S.min + .5; this.S.ob?.sound(s, b, g, b.k === 'sheep' ? 1.6 : 1.1); if (b.flee > 0 && b.k === 'sheep') this.S.ob?.noise(b, 8); }
  hurt(b, d, by) {
    const S = this.S, K = KIND[b.k]; if (b.dead) return; b.hp -= d; if (b.hp > 0) { this.scare(b, by, 2); b.lame = 1; return; } this.die(b, 'hunted'); if (by) { if (by.hero) { S.hero?.say(K.meat ? `You killed a ${K.n}. ${K.meat} meal${K.meat > 1 ? 's' : ''} of meat` : `You killed a ${K.n}`, 'good'); } for (const q of this.L) if (q.g === b.g) q.wary = S.min + 1440; if (K.tame && by.home !== S.farm.home) S.farm.caught(by, 1, K.n === 'hen' ? 'a hen' : 'a sheep'); }
  }
  die(b, how) { b.dead = Math.max(1, Math.round(this.S.min)); b.how = how; b.state = 'dead'; b.meat = how === 'hunted' ? KIND[b.k].meat : 0; b.flee = 0; b.v_ = 0; b.z = 0; b.leap = 0; this.S.ob?.sound(how === 'hunted' ? 'thud' : 'bite', b, .4); this.S.ob?.stain?.(b.x, b.y, b.id % 3); }
  /* everything the animals notice */
  think(b, K) {
    const S = this.S, O = S.ob, h = S.hour, wary = b.wary > S.min ? 3.2 : 1; let t = null, bd = 1e9; const near = (q, r) => { const d = hyp(q.x - b.x, q.y - b.y); if (d < r && d < bd) { bd = d; t = q; } };
    for (const p of this.about) if (Math.abs(p.x - b.x) < 45 && !p.off && !(K.tame && p.farmer)) near(p, K.see * wary * (p.sneak ? .5 : p.act?.run ? 1.35 : 1)); for (const z of this.dead_) near(z, K.dead);
    if (O?.noises) for (const q of O.noises) if (q.r > 15 && O.t - q.t < .6 && hyp(q.x - b.x, q.y - b.y) < q.r) { t = q; break; } if (K.tame !== 1) for (const c of S.traffic.all) if (!c.gone && c.s > 1 && hyp(c.x - b.x, c.y - b.y) < 7) t = c;
    if (t) return this.scare(b, t);
    /* the dead catch what is too slow */
    if (b.flee > 0) return; const [, , x0, y0, x1, y1] = HOMES[b.g], out = b.x < x0 || b.x > x1 || b.y < y0 || b.y > y1;
    if (b.k === 'fox') { if (h > 6.5 && h < 18.5) { if (!b.in && !this.seen(b)) b.in = 1; } else { b.in = 0; let g = null, gd = 26; for (const q of this.L) if (!q.dead && !q.in && (q.k === 'rabbit' || q.k === 'hen')) { const d = hyp(q.x - b.x, q.y - b.y); if (d < gd) { gd = d; g = q; } } if (g && !(b.full > S.min)) { b.prey = g; if (gd < .7) { this.die(g, 'fox'); g.meat = 0; b.full = S.min + 900; b.prey = null; b.state = 'graze'; b.t = 12; if (g.k === 'hen') this.once('fox' + S.day, 'A fox got one of the hens at Mill Farm'); } else { b.state = 'walk'; b.gx = g.x; b.gy = g.y; b.t = 3; } return; } } }
    if (b.k === 'rabbit') { const up = h > 5.5 && h < 21, wet = S.clim.kind === 'rain'; if (b.in) { if (up && !wet && R() < .02) b.in = 0; } else if ((!up || wet) && R() < .02 && !this.seen(b)) b.in = 1; }
    if (b.t > 0) return; if (b.state === 'walk' || R() < .35) { b.state = R() < (K.tame ? .72 : .6) ? 'graze' : 'idle'; b.t = 4 + R() * 14; if (R() < .12) this.call(b); return; }
    let gx, gy; const M = K.herd ? this.L.filter(q => q !== b && q.g === b.g && !q.dead) : []; if (M.length && R() < .55) { const c = pick(M); gx = c.x + (R() - .5) * 5; gy = c.y + (R() - .5) * 5; } else { gx = b.x + (R() - .5) * 11; gy = b.y + (R() - .5) * 11; } if (out) { gx = x0 + R() * (x1 - x0); gy = y0 + R() * (y1 - y0); } else { gx = clamp(gx, x0, x1); gy = clamp(gy, y0, y1); } b.gx = gx; b.gy = gy; b.state = 'walk'; b.t = 3 + hyp(gx - b.x, gy - b.y) / K.v;
  }
  seen(b) { const h = this.S.hero?.p; return !!h && hyp(h.x - b.x, h.y - b.y) < 26; }
  tick(s) {
    const S = this.S; if ((this.at_ = (this.at_ || 0) - s) <= 0 || !this.about) { this.at_ = .5; const w = S.w; this.about = S.P.filter(p => !p.off && !p.f && p.x > TOWN - 45 && w.roomAt[0][Math.floor(p.y) * W + Math.floor(p.x)] < 0); this.dead_ = (S.ob?.zeds || []).filter(z => !z.f && z.x > TOWN - 15); } for (let i = 0; i < this.L.length; i++) {
      const b = this.L[i], K = KIND[b.k]; if (b.dead) continue; b.t -= s; if (b.leap > 0) b.leap -= s; if (b.flee > 0) { b.flee -= s; if (b.flee <= 0) { b.state = 'idle'; b.t = 2 + R() * 4; b.turn = 0; if (b.k === 'rabbit' && R() < .6 && !this.close(b)) b.in = 1; } } const now = (b.th = (b.th ?? R() * .3) - s) <= 0; if (now) { b.th = .28; this.think(b, K); } if (b.in || b.dead) continue;
      if (now) for (const z of this.dead_) if (S.ob.zeds.includes(z) && !(z.stun > 0) && !z.crawl && hyp(z.x - b.x, z.y - b.y) < b.r + .5 && R() < .25) { this.die(b, 'dead'); if (K.tame) this.once('zed' + b.k, `The dead have got in among the ${b.k === 'sheep' ? 'sheep' : 'hens'} at Mill Farm`); break; } if (b.dead) continue;
      let a = null, v = 0; if (b.flee > 0) { const u = Math.atan2(b.y - b.fy, b.x - b.fx), [, , x0, y0, x1, y1] = HOMES[b.g], cx = clamp(b.x, x0, x1) - b.x, cy = clamp(b.y, y0, y1) - b.y, m = Math.min(1, hyp(cx, cy) * .12), l = hyp(cx, cy) || 1; a = Math.atan2(Math.sin(u) + cy / l * m, Math.cos(u) + cx / l * m) + (b.turn || 0) + Math.sin(b.t * 3 + b.id) * (b.k === 'rabbit' ? .55 : .12); v = K.run * (b.lame ? .55 : 1) * (.85 + .15 * b.sz); } else if (b.state === 'walk') { const dx = b.gx - b.x, dy = b.gy - b.y; if (hyp(dx, dy) < .35 || b.t < 0) { b.state = 'graze'; b.t = 5 + R() * 14; } else { a = Math.atan2(dy, dx); v = K.v * (b.prey ? 2.4 : 1); } }
      b.v_ += (v - b.v_) * Math.min(1, s * 4); if (a !== null) { let q = ((a * 57.2958 - b.face) % 360 + 540) % 360 - 180; const m = (b.flee > 0 ? 520 : 170) * s; b.face += Math.max(-m, Math.min(m, q)); } if (b.v_ > .03) { let d = b.v_ * s; const c = Math.cos(b.face / 57.2958), q = Math.sin(b.face / 57.2958); b.dist += d; while (d > 0) { const e = Math.min(d, .3); d -= e; if (!this.step(b, c * e, q * e)) { if (b.flee > 0) b.turn = (b.turn || 0) + (b.id & 1 ? .7 : -.7); else { b.state = 'idle'; b.t = 1 + R() * 3; b.v_ = 0; } break; } } } b.z = b.leap > 0 ? Math.sin(clamp(1 - b.leap / .45) * 3.1416) * .55 : 0;
    }
  }
  close(b) { const h = this.S.hero?.p; return !!h && hyp(h.x - b.x, h.y - b.y) < 9; }
  /* once a day: what was eaten or hunted is slowly made up, though not the farm's own animals */
  daily() { const S = this.S; this.L = this.L.filter(b => !b.dead || S.min - b.dead < 2880); HOMES.forEach(([k], g) => { if (KIND[k].tame) return; const n = this.L.filter(b => b.g === g && !b.dead).length; if (n < this.n0[g] && R() < (k === 'rabbit' ? .6 : .2)) { const b = this.born(k, g); if (b && this.seen(b)) this.L.pop(); } }); }
  count(k) { return this.L.filter(b => b.k === k && !b.dead).length; }
  /* cutting up something that is already dead. Gives back how many meals there are */
  meatAt(x, y, r = 1.4) { let g = null, bd = r; for (const b of this.L) if (b.dead && b.meat > 0) { const d = hyp(b.x - x, b.y - y); if (d < bd) { bd = d; g = b; } } return g; }
  /* hungry people without a farm of their own may go after the sheep */
  options(p, add) {
    const S = this.S, O = S.ob, H = S.homes[p.home], g = S.w.homes[p.home].gate, own = p.home === S.farm.home; if (p.age < 18 || O.crisis < 3 || !S.clim.light || (p.needs.fear || 0) > .7 || !O.mayGo(p, H.food < H.n ? 1 : 0) || H.food > H.n * (own ? 1 : 1.6)) return; if (!(p.weapon && !p.weapon.gun && p.weapon.d >= .3 || p.weapon?.gun)) return; let b = null, bd = own ? 60 : 135; for (const q of this.L) if (q.k === 'sheep' && !q.dead) { const d = hyp(q.x - g[0], q.y - g[1]); if (d < bd) { bd = d; b = q; } } if (!b || S.P.some(q => q !== p && !q.off && q.act?.k === 'slaughter' && q.home === p.home)) return;
    add(.95 + clamp(1.4 - H.food / Math.max(1, H.n) * .5) * .5 - bd * .0025, () => { const c = S.nav.pt(S.nav.near(S.w.cell(b.x, b.y, 0), b.x, b.y)), s = S.pseudo(c.x, c.y, 0); return S.go(p, s, { k: 'slaughter', min: 12, use: 1, doing: 'Going after the sheep', on: 'Butchering a sheep' }); });
  }
  done(p) {
    const S = this.S; if (p.act.k === 'larder') { const n = p.load || 0; p.load = 0; S.homes[p.home].food += n; if (n) S.remember(p, `Brought home ${n} meals of meat`, .4, undefined, 'good'); return; } let b = null, bd = 14; for (const q of this.L) if (q.k === 'sheep' && !q.dead) { const d = hyp(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; b = q; } } if (!b) { S.remember(p, 'Went after the sheep and came back with nothing', .4, undefined, 'bad'); return; } b.x = p.x + .5; b.y = p.y + .4; this.die(b, 'hunted'); const n = b.meat; b.meat = 0; p.load = (p.load || 0) + n; S.remember(p, 'Killed a sheep for food', .6); this.once('cull', `${p.name} has killed one of the sheep for food`, p.id); if (p.home !== S.farm.home) S.farm.caught(p, n, 'a sheep'); p.next = [() => { const s = S.find(p, S.homePlace(p), ['fridge', 'snack', 'sink', 'relax']); return s ? S.go(p, s, { k: 'larder', min: 3, doing: 'Carrying meat home', on: 'Putting the meat away' }) : false; }];
  }
}
