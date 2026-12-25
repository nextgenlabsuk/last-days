// The long haul: food that runs out and a town that never empties of the dead for long.
import { W, FH } from './world.js'; import { Undead } from './outbreak.js';
const R = Math.random, hyp = Math.hypot, DAY = 1440, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), pickR = L => L[Math.floor(R() * L.length)];
const HIDE = { school: 7, depot: 6, stores: 5, surgery: 5, pub: 5, farm: 4, police: 4 }, WHY = ['had been hiding', 'had taken shelter', 'had shut themselves in'];
export const Haul = {
  get hard() { return this.S.rv.haul; },
  /* how long since the last broadcast, in days */
  fallen() { return this.crisis < 4 ? 0 : (this.S.min - this.since) / DAY; },
  /* how many of the dead the roads can keep bringing. It climbs for about two weeks, then holds */
  tide() { return this.S.rv.herds * (.45 + .55 * this.hard) * Math.min(20, 4 + this.fallen() * 1.05); },
  haulHour() {
    const S = this.S, h = this.haul ??= {}, occ = new Set(S.P.filter(p => !p.off).map(p => p.home));
    if (!this.power && !h.rot) { const cold = clamp((6 - S.clim.t) / 8); h.off = (h.off || 0) + 1.6 - cold * 1.3; if (h.off > 44) { // fridges and freezers go first. Frost outside slows it
      h.rot = 1; const k = clamp(1 - .66 * this.hard * (1 - .5 * cold), .08, 1); for (const H of S.homes) H.food = Math.floor(H.food * k); this.stock *= k; this.say('Without power, most of the fresh food has gone off', 1); } }
    if (this.crisis < 4) return; const D = this.fallen();
    if (h.rot && S.hour < 1) S.homes.forEach((H, i) => { if (!occ.has(i) && H.food > 0) H.food = Math.max(0, H.food - Math.ceil(H.food * .07 * this.hard)); }); // rats, damp and strangers passing through
    if (!h.nests && D > .8) { h.nests = 1; const n = Math.round(.4 + this.hard * Math.min(1.5, S.rv.herds)); if (S.rv.herds) for (let i = 0; i < n; i++) this.nest(); } else if (D > (h.next ??= 5 + R() * 3) && S.rv.herds) { h.next = D + 4 + R() * 4; if (this.zeds.filter(z => z.nest).length < 5) this.nest(); }
  },
  /* strangers who hid indoors with somebody who was bitten */
  nest() {
    const S = this.S, w = S.w, L = w.places.map((p, i) => [p, i]).filter(([p, i]) => HIDE[p.kind] && !S.P.some(q => !q.off && S.nav.place(q.x, q.y) === i) && !S.P.some(q => !q.off && w.homes[q.home].place === i) && !this.zeds.some(z => S.nav.place(z.x, z.y) === i)); if (!L.length) return; const [pl, i] = pickR(L), sp = pl.spots.filter(s => !s.f && !s.bad && !s.out && w.roomAt[0][Math.floor(s.ay) * W + Math.floor(s.ax)] >= 0).sort(() => R() - .5), n = Math.min(sp.length, Math.round(HIDE[pl.kind] * (.6 + R() * .45) * (.6 + .4 * this.hard))); if (n < 2) return;
    for (let k = 0; k < n; k++) { const z = this.stranger(sp[k].ax, sp[k].ay); z.nest = 1; z.doing = 'Standing in the dark'; z.wait = 5; } this.say(`${n} strangers ${pickR(WHY)} at ${pl.name}. One of them was bitten. Now they are all dead, and still inside`, 1); const l = S.log.at(-1); l.x = +sp[0].ax.toFixed(1); l.y = +sp[0].ay.toFixed(1);
  },
  stranger(x, y) { const q = pickR, z = new Undead({ who: -1, name: 'A stranger', k: q([0, 1, 4, 5, 6, 7, 11, 12, 13, 14, 15, 16, 17]), age: 30, x, y, f: 0, pal: { skin: q(['#8c9078', '#7b8270', '#6a6d58', '#93907c', '#555a48']), hair: q(['#2a231c', '#3a2a1c', '#6d685f', '#1f1813']), top: q(['#7d4541', '#8b9499', '#66705a', '#3f5a6d', '#a39a86', '#2a3038', '#5e6f8e', '#93604a']), jacket: q(['#3c3a34', '#5a3f35', '#2f3b4a']), bottom: q(['#39445a', '#2a2c33', '#55524a', '#3b4a63']), shoes: q(['#241f1c', '#5a4030']) } }); z.hp = 1.3 + R() * .6; if (R() < .05) z.crawl = 1; this.zeds.push(z); return z; },
  /* anyone still alive has learned something: up to a quarter better in a fight after a week */
  learned() { return Math.min(.24, this.fallen() * .035); },
  /* tins do not last, so careful people wait longer between meals */
  ration(p) { const H = this.S.homes[p.home]; return this.crisis < 4 || p.age < 16 ? 1 : clamp((.45 + H.food / Math.max(1, H.n) * .22) * this.lawRation(p), .4, 1); }
};
