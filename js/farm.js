// Mill Farm: wheat that grows in the big fields, the people who work it, and the tractor.
import { W, FH } from './world.js';
const DAY = 1440, R = Math.random, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), hyp = Math.hypot, pickR = L => L[Math.floor(R() * L.length)];
/* two fields beside Farm Lane, worked in strips 3 m square */
const FIELDS = [{ x: 172, y: 92, w: 12, h: 5, gate: [191.5, 91.2] }, { x: 130, y: 92, w: 11, h: 5, gate: [145.5, 91.2] }], RIPE = 7, STORE = [171.5, 75.3], SHED = [176.4, 77.6];
export const WORK = { fdig: 'dig', dig: 'dig', bury: 'dig', freap: 'reap', fsow: 'sow', fwater: 'water' }, TOOL = { dig: 'dspade', reap: 'scythe', water: 'can' };
export class Farm {
  constructor(S, d) {
    this.S = S; this.v = 1; this.L = []; FIELDS.forEach((f, n) => { for (let j = 0; j < f.h; j++)for (let i = 0; i < f.w; i++) this.L.push({ n, i, j, x: f.x + i * 3, y: f.y + j * 3, s: n ? 'cut' : 'soil', t: 0, w: -1e9, k: 0 }); });
    this.tr = { x: SHED[0], y: SHED[1], d: 0, on: -1, path: null, i: 0, s: 0 }; this.home = S.w.homes.findIndex(h => h.camp && S.w.places[h.place].kind === 'farm'); this.told = {};
    if (d) { d.L.forEach((q, i) => { const o = this.L[i]; if (o) [o.s, o.t, o.w, o.k] = q; }); Object.assign(this.tr, d.tr); this.told = d.told || {}; } else for (const q of this.L) if (!q.n) { q.s = 'crop'; q.t = S.min - (RIPE - 4.2 - this.h(q) * .5) * DAY; } // the first field was sown before anyone was watching
  }
  save() { return { L: this.L.map(q => [q.s, Math.round(q.t), Math.round(q.w), q.k]), tr: { x: +this.tr.x.toFixed(1), y: +this.tr.y.toFixed(1), d: this.tr.d }, told: this.told }; }
  h(q) { return ((q.i * 73 + q.j * 151 + q.n * 37) % 97) / 97; }
  /* 0 just sown, 1 ripe */
  grown(q) { return q.s !== 'crop' ? 0 : clamp((this.S.min - q.t) / DAY / RIPE); }
  get ripe() { return this.L.filter(q => this.grown(q) >= 1).length; }
  yield_() { const r = this.S.rv; return Math.max(1, Math.round((3 + R() * 2.2) * (r.haul > 1 ? .75 : r.haul < 1 ? 1.3 : 1))); }
  /* what ground a strip shows, for the picture and for footsteps */
  soil(q) { return q.s === 'cut' ? 'stubble' : 'plough'; }
  once(k, t, a) { if (this.told[k]) return; this.told[k] = 1; this.S.event(t, a); this.S.log.at(-1).big = 1; }
  minute(m) {
    const S = this.S, C = S.clim, cold = C.t < 4, wet = C.kind === 'rain'; let dead = 0, flat = 0;
    for (const q of this.L) { if (q.s !== 'crop') continue; if (cold) q.t += m; else if (wet) { q.t -= m * .25; q.w = S.min; } else if (S.min - q.w < DAY * .6) q.t -= m * .3; const g = this.grown(q); if (g >= 1) { if (C.snow > .55) { q.s = 'dead'; flat++; } } else if (C.t < -2) { if (g > .1) { q.s = 'dead'; dead++; } else q.t += m; } }
    if (dead) { this.v++; if (dead > 8) this.once('frost' + S.day, `Frost has killed the young wheat at Mill Farm. ${dead * 4} meals' worth is lost`); } if (flat) { this.v++; if (flat > 3) this.once('flat' + S.day, `Snow has flattened the wheat at Mill Farm. ${flat * 4} meals' worth is lost`); } if (this.ripe > 20) this.once('ripe', 'The wheat at Mill Farm is ready to harvest'); if ((this.hr = (this.hr || 0) + m) > 45) { this.hr = 0; this.v++; }
  }
  /* the tractor, and anybody part way along a strip */
  tick(s) {
    const S = this.S, T = this.tr; if (T.on >= 0) {
      const p = S.P[T.on]; if (!p || p.off || !p.spot || p.act?.k !== 'tractor' || p.state !== 'act' || p.foe || p.grab > 0) { if (p) p.ride = 0; T.on = -1; T.path = null; T.s = 0; if (hyp(T.x - SHED[0], T.y - SHED[1]) > 3) this.once('left', 'The tractor has been left standing out in the field', p?.id); }
      else { const g = T.path[T.i]; if (!g) { this.stop(p); return; } const dx = g[0] - T.x, dy = g[1] - T.y, d = hyp(dx, dy), v = g[2] ? 1.25 : 2.6; T.s += (v - T.s) * Math.min(1, s * 1.5); const k = Math.min(1, T.s * s / (d || 1)); T.x += dx * k; T.y += dy * k; if (d > .05) T.d = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 0 : 2 : dy > 0 ? 3 : 1; if (g[2]) for (const q of this.L) if (q.n && q.s !== 'soil' && q.s !== 'crop' && Math.abs(T.y - q.y - 1.5) < 1 && Math.abs(T.x - q.x - 1.5) < .8) { q.s = 'soil'; this.v++; } if (k >= 1) T.i++; p.x = T.x; p.y = T.y; p.spot.ax = p.spot.x = T.x; p.spot.ay = p.spot.y = T.y + 1.6; p.left = 9; }
    }
    for (const p of S.P) { const a = p.act; if (p.off || p.state !== 'act' || a?.fq === undefined || p.chat > 0 || !p.spot || !this.L[a.fq]) continue; const q = this.L[a.fq], n = 9, u = clamp(1 - p.left / (a.len ||= p.left || 1)), c = Math.min(8, Math.floor(u * n)), row = Math.floor(c / 3), col = row & 1 ? 2 - c % 3 : c % 3, side = row & 1 ? 1 : -1, reap = a.k === 'freap'; const tx = q.x + col + .5 + (reap ? side * .85 : side * .5), ty = q.y + row + .5, dx = tx - p.x, dy = ty - p.y, d = hyp(dx, dy); if (d > .02) { const k = Math.min(1, .7 * s / d); p.x += dx * k; p.y += dy * k; p.spot.ax = p.spot.x = p.x; p.spot.ay = p.spot.y = p.y; } p.want = side < 0 ? 0 : 180; const done = Math.floor(u * n); if (reap && q.s === 'crop' && q.k !== done) { q.k = done; this.v++; } }
  }
  start(p) {
    const T = this.tr, rows = [0, 1, 2, 3, 4].filter(j => this.L.some(q => q.n && q.j === j && q.s === 'cut')).slice(0, 2), F = FIELDS[1], P = [[182, 78.6], [182, 85], [145.5, 85], [145.5, 91]]; if (!rows.length || T.on >= 0 || this.S.ob?.fortOf?.(this.home)?.up.wall > 0) return false; let e = 1; for (const j of rows) { const y = F.y + j * 3 + 1.5, a = F.x + 1.2, b = F.x + F.w * 3 - 1.2; P.push([145.5, y], [e ? b : a, y], [e ? a : b, y, 1], [145.5, y]); e = 1 - e; } P.push([145.5, 85], [174, 85], [174, 79], [SHED[0] - 1, SHED[1] + .6], SHED); T.path = P; T.i = 0; T.s = 0; T.on = p.id; p.ride = 1; p.act = { k: 'tractor', min: 9 }; p.spot = this.S.pseudo(T.x, T.y, 0); p.state = 'act'; p.left = 9; p.doing = 'Ploughing with the tractor'; this.once('tractor', `${p.name} has the tractor out, ploughing`, p.id); return true;
  }
  stop(p) { const T = this.tr; T.on = -1; T.path = null; T.s = 0; T.d = 0; p.ride = 0; p.left = 0; const c = this.S.nav.pt(this.S.nav.near(this.S.w.cell(T.x, T.y + 1.7, 0), T.x, T.y + 1.7)); p.x = c.x; p.y = c.y; p.spot = this.S.pseudo(c.x, c.y, 0); p.act = { k: 'parked' }; }
  /* the best strip for somebody to work on now, or nothing */
  next(p, only) {
    const S = this.S, busy = new Set(S.P.filter(q => q !== p && !q.off && q.act?.fq !== undefined).map(q => q.act.fq)), C = S.clim, soft = C.t > 1 && C.snow < .1, L = this.L.map((q, i) => { if (busy.has(i)) return null; const g = this.grown(q); let k, u; if (g >= 1) { k = 'freap'; u = 3; } else if (g > .62 && C.t < 3 && C.w > .3) { k = 'freap'; u = 2; } else if (q.s === 'soil' && soft && C.t > 5) { k = 'fsow'; u = 1.6; } else if (q.s === 'crop' && C.kind !== 'rain' && S.min - q.w > DAY * .7 && C.t > 6) { k = 'fwater'; u = 1; } else if ((q.s === 'cut' || q.s === 'dead') && soft && C.t > 5) { k = 'fdig'; u = .7; } else return null; if (only && !only.includes(k)) return null; return { i, k, u: u - hyp(q.x - p.x, q.y - p.y) * .012 + (q.k ? .8 : 0) - this.h(q) * .1 }; }).filter(Boolean); return L.sort((a, b) => b.u - a.u)[0];
  }
  go(p, j) { const S = this.S, q = this.L[j.i], T = { freap: [18, 'Going out to the wheat', 'Cutting wheat with a scythe'], fsow: [19, 'Going out to sow the field', 'Sowing wheat by hand'], fwater: [8, 'Carrying water to the field', 'Watering the young wheat'], fdig: [30, 'Going out to dig the field', 'Digging over the field'] }[j.k]; const s = S.pseudo(q.x + (j.k === 'freap' ? -.3 : 0) + .1, q.y + .5, 0); return S.go(p, s, { k: j.k, fq: j.i, use: 1, min: T[0], doing: T[1], on: T[2] }); }
  /* a farmer's own day */
  day(p, add) {
    const S = this.S, h = S.hour, C = S.clim; if (!p.farmer || !C.light || h < 6.6 || h > 18 || h > 12.3 && h < 13.2 || C.blizzard || p.ill > .5) return; const T = this.tr; if (p.farmer === 1 && C.kind !== 'snow' && C.snow < .1 && T.on < 0 && hyp(T.x - SHED[0], T.y - SHED[1]) < 2 && this.L.some(q => q.n && q.s === 'cut') && !(p.drove > S.min - 420)) add(2.3, () => { p.drove = S.min; return S.go(p, S.pseudo(176.4, 79.2, 270), { k: 'mount', min: 1, doing: 'Going to the tractor', on: 'Climbing into the tractor' }); }); const j = this.next(p); if (j) add(1.7, () => this.go(p, j)); else add(.7, () => { const q = pickR(this.L); return S.go(p, S.pseudo(q.x + 1.5, q.y + 1.5, 90 * Math.floor(R() * 4)), { k: 'look', min: 10, doing: 'Walking the fields', on: 'Checking the soil' }); });
  }
  /* survivors: worth the walk when food is short, and most of all when the wheat is ripe */
  options(p, add) {
    const S = this.S, O = S.ob, H = S.homes[p.home], g = S.w.homes[p.home].gate, own = p.home === this.home; if (p.age < 16 || !S.clim.light || (p.needs.fear || 0) > .7 || S.clim.blizzard || !O.mayGo(p, H.food < H.n ? 1 : 0)) return; const d = hyp(g[0] - 170, g[1] - 90); if (d > (own ? 1e3 : 95)) return; const need = clamp(1.3 - H.food / Math.max(1, H.n) * .16), j = this.next(p, own ? null : ['freap']); if (!j) return; const u = (j.k === 'freap' ? 1.2 : j.k === 'fwater' ? .5 : .62) + need * .4 + (p.role_ === 'grow' ? .6 : p.role_ === 'food' ? .3 : 0) + (p.farmer ? .4 : 0) - (own ? 0 : d * .005); add(u, () => this.go(p, j));
  }
  done(p, a) {
    const S = this.S, q = this.L[a.fq], O = S.ob, H = S.homes[p.home]; if (a.k === 'mount') { return this.start(p); } if (a.k === 'store') { const n = p.load || 0; p.load = 0; H.food += n; if (n) S.remember(p, `Brought in ${n} meals of wheat`, .4, undefined, 'good'); return; } if (!q) return; this.v++;
    switch (a.k) {
      case 'fdig': q.s = 'soil'; q.k = 0; break; case 'fsow': q.s = 'crop'; q.t = S.min; q.k = 0; q.w = -1e9; if (O.crisis >= 4) this.once('sow', `${p.name} is sowing the fields at Mill Farm. It will be a week before there is anything to eat`, p.id); break; case 'fwater': q.w = S.min; break;
      case 'freap': { const g = this.grown(q), n = Math.max(1, Math.round(this.yield_() * (g >= 1 ? 1 : g * .6))); q.s = 'cut'; q.k = 0; p.load = (p.load || 0) + n; const own = p.home === this.home; if (O.crisis >= 4) this.once('reap', `${p.name} is cutting wheat at Mill Farm`, p.id); if (!own) this.caught(p, n); if (p.load >= 8 || !this.next(p, ['freap']) || !S.clim.light) p.next = [own ? () => S.go(p, S.pseudo(STORE[0] + R() - .5, STORE[1], 270), { k: 'store', min: 3, doing: 'Carrying the harvest to the barn', on: 'Stacking the wheat' }) : () => { const s = S.find(p, S.homePlace(p), ['fridge', 'snack', 'sink', 'relax']) || O.spotIn(p, ['relax']); return s ? S.go(p, s, { k: 'store', min: 3, doing: 'Carrying wheat home', on: 'Putting the wheat away' }) : false; }]; else p.next = [() => { const j = this.next(p, ['freap']); return j ? this.go(p, j) : false; }]; }
    }
  }
  /* somebody else's crop */
  caught(p, n, what = 'wheat') {
    const S = this.S, O = S.ob, L = S.P.filter(q => !q.off && q.home === this.home && q.age > 15 && hyp(q.x - p.x, q.y - p.y) < 45), own = S.P.some(q => !q.off && q.home === this.home); if (!own || !L.length || p.seen_ > S.min - 600 || R() > .5) return; p.seen_ = S.min; const q = L[0], g = O.groupOf(p), o = O.groupOf(q); S.rel(q, p).v = clamp(S.rel(q, p).v - .4, -1, 1); if (g && o) { g.rel[o.id] = clamp((g.rel[o.id] || 0) - .1, -1, 1); o.rel[g.id] = clamp((o.rel[g.id] || 0) - .35, -1, 1); } S.event(`${q.name} caught ${p.name} stealing ${what} from Mill Farm`, q.id, p.id); S.log.at(-1).big = 1; S.remember(q, `Caught ${p.name} stealing ${what} from us`, .7, p.id, 'bad'); S.remember(p, `Got caught taking ${what}`, .6, q.id, 'bad');
  }
  /* two people have always lived here. Only in towns that start from day one */
  settle() {
    const S = this.S, P = S.P, id = this.home, pl = S.w.homes[id].place, beds = S.w.places[pl].spots.filter(s => s.kind === 'bed'), last = 'Thackray', mk = (first, sex, age, body, k) => { const T = {}; for (const t in P[0].T) T[t] = clamp(.5 + (S.r() + S.r() - 1) * .4, .1, .95); T.work = .92; T.brave = Math.max(T.brave, .55); const p = new P[0].constructor({ id: P.length, body, first, last, name: first + ' ' + last, sex, age, eth: 'uk', home: id, role: 'adult', T, pal: { skin: '#d9a88c', hair: '#8d8a84', top: sex === 'm' ? '#5b6b58' : '#7d4541', jacket: '#4a4a35', bottom: '#3b4a63', shoes: '#5a4030' }, needs: { hunger: .3, thirst: .3, tired: .3, stress: .15, lonely: .2, bored: .1, grubby: .3 }, bladder: .3, ill: 0, hurt: null, rel: {}, mem: [{ d: -9000 + age * 30, t: 'Took on Mill Farm', w: .8 }, { d: -24, t: 'Sowed the long field', w: .6 }], v: 1.2, partner: -1, parents: [], kids: [], job: { t: 'Farmer' }, seek: sex === 'm' ? 'f' : 'm', amb: 'garden', prog: .3, farmer: k }); p.T0 = { ...T }; P.push(p); const b = beds[k - 1] || beds[0]; p.bed = b ? b.i : -1; if (b) b.owner = p.id; const s = b || S.w.places[pl].spots.find(s => s.kind === 'relax'); p.x = s.ax; p.y = s.ay; p.f = s.f; return p; }; const a = mk(pickS(S, ['Alan', 'Keith', 'Martin', 'Graham']), 'm', 54 + Math.floor(S.r() * 6), 12, 1), b = mk(pickS(S, ['Ruth', 'Jean', 'Helen', 'Christine']), 'f', 50 + Math.floor(S.r() * 7), 16, 2); a.partner = b.id; b.partner = a.id; a.rel[b.id] = { v: .75, n: 9, tag: 'Partner' }; b.rel[a.id] = { v: .75, n: 9, tag: 'Partner' }; S.homes[id].n = 2;
  }
}
const pickS = (S, L) => L[Math.floor(S.r() * L.length)];
