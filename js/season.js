// Weather, temperature, snow and short days, and what the cold does to people.
// The weather is worked out from the town's own number and the date, so a saved town keeps the same winter.
import { W } from './world.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, sm = k => { k = clamp(k); return k * k * (3 - 2 * k); }, hyp = Math.hypot, R = Math.random, DAY = 1440, YEAR = 48;
export class Climate {
  constructor(S, d) { this.S = S; this.force = null; const deep = S.rv.winter < 0; this.snow = d?.snow ?? (deep ? .8 : 0); this.ice = d?.ice ?? (deep ? .85 : 0); this.said = d?.said || {}; if (d?.from !== undefined) this.from = d.from; else this.plan(); this.read(); }
  /* the day winter starts: Infinity (saved as null) for never */
  plan() { const v = this.S.rv.winter, d = Math.floor(this.S.min / DAY); this.from = !v ? null : v < 0 ? d - 3 : d + v; }
  save() { return { snow: +this.snow.toFixed(3), ice: +this.ice.toFixed(3), said: this.said, from: this.from }; }
  h(a, b = 0) { let x = Math.imul((this.S.seed | 0) ^ Math.imul(a + 77, 0x9E3779B1) ^ Math.imul(b + 13, 0x85EBCA6B), 0xC2B2AE35); x ^= x >>> 15; x = Math.imul(x, 0x27D4EB2F); return ((x ^ x >>> 13) >>> 0) / 4294967296; }
  /* how deep into winter a day is, 0 to 1. A year here is 48 days, so winter is about two weeks long */
  deep(d) { if (this.from === null) return 0; const q = d - this.from; return q < 0 ? 0 : sm(q % YEAR / 3) * (1 - sm((q % YEAR - 17) / 4)); }
  storm(day) { return this.deep(day + .5) > .8 && this.h(day, 5) < .15; }
  at(min) { // degrees outside
    const d = min / DAY, k = Math.floor(d), f = sm(d - k), n = mix(this.h(k, 1), this.h(k + 1, 1), f) - .5, w = this.deep(d), snap = w > .6 ? mix(this.h(k, 2) < .22 ? 1 : 0, this.h(k + 1, 2) < .22 ? 1 : 0, f) : 0; return mix(10.5, -3.5, w) + 4.2 * Math.cos((min / 60 % 24 - 14.5) / 24 * 6.2832) + n * 6 - snap * 6;
  }
  sky(min) {
    if (min < 1000 && this.w < .5) return 'clear'; const day = Math.floor(min / DAY); if (this.storm(day)) return 'snow'; const r = this.h(Math.floor(min / 240), 3), w = this.deep(min / DAY), t = this.at(min); return w > .4 ? (r < .30 ? t > 1.5 ? 'rain' : 'snow' : r < .58 ? 'cloud' : r < .64 ? 'fog' : 'clear') : r < .15 ? t < .5 ? 'snow' : 'rain' : r < .38 ? 'cloud' : r < .45 && min / 60 % 24 < 12 ? 'fog' : 'clear';
  }
  read() {
    const S = this.S, f = this.force; const w = this.w = this.deep(S.min / DAY); this.t = this.at(S.min); this.kind = f && f !== 'auto' ? f : this.sky(S.min); if (f === 'rain') this.t = Math.max(this.t, 2); if (f === 'snow') this.t = Math.min(this.t, -1); this.blizzard = (!f || f === 'auto') && this.storm(S.day); this.sun = [mix(6.6, 8.1, w), mix(19.4, 16, w)]; S.rain = this.kind === 'rain' || this.kind === 'snow'; this.light = S.hour > this.sun[0] + .2 && S.hour < this.sun[1] - .2; this.zed = this.t >= 0 ? 1 : clamp(1 + this.t * .07, .3, 1);
  }
  /* the hour the light looks like: in winter the sun is late up and early down */
  get solar() { const h = this.S.hour, [a, b] = this.sun; return h < a ? h / a * 6.6 : h < b ? 6.6 + (h - a) / (b - a) * 12.8 : 19.4 + (h - b) / (24 - b) * 4.6; }
  once(k, t) { if (this.said[k]) return; this.said[k] = 1; this.S.event(t); this.S.log.at(-1).big = 1; }
  minute(m) {
    this.read(); const S = this.S, H = m / 60, t = this.t, fall = this.kind === 'snow'; this.snow = clamp(this.snow + (fall ? H * (this.blizzard ? .30 : .13) : t > .5 ? -H * .018 * Math.min(t, 9) * (this.kind === 'rain' ? 2 : 1) : 0)); this.ice = clamp(this.ice + H * (t < -1 ? .022 * Math.min(5, -t) : t > 0 ? -.03 * Math.min(t, 5) : 0));
    if (fall && this.snow > .05) this.once('snow', 'It has started to snow'); if (this.ice > .75) this.once('ice', 'The river has frozen over, but not hard enough to walk on'); if (this.blizzard && S.hour > 6) this.once('bliz' + S.day, 'A blizzard has closed in on the town'); if (t < -8) this.once('snap' + Math.floor(S.day / 3), `It is ${-Math.round(t)} below zero outside`); if (this.said.snow && this.snow < .02 && t > 4 && this.w < .3) { this.once('thaw', 'The snow has gone'); }
    if (t < -4 && S.ob?.started && S.ob.zeds.length > 2) this.once('slow', 'The cold is slowing the dead down');
  }
}
/* indoors, without the heating on */
export const inside = (S, i) => { const C = S.clim, H = S.homes[i]; if (S.ob.power) return 18; return C.t + 3 + (H?.hearth > S.min ? 15 : 0); };
export const wrapped = (S, p) => S.clim.t < 6 && !(p.home >= 0 && S.ob.power && S.w.roomAt[p.f || 0]?.[Math.floor(p.y) * W + Math.floor(p.x)] >= 0);
/* mixed into the outbreak, beside the other needs */
export const Cold = {
  coldMinute(m) {
    const S = this.S, C = S.clim; for (const q of this.plots || []) if (C.t < 4) q.t += m; if (C.t < -2) for (const q of this.plots || []) if (!q.dead) { q.dead = 1; C.once('frost', 'Frost has killed the vegetables'); } if (C.t > 7 && C.snow < .02 && this.plots) this.plots = this.plots.filter(q => !q.dead);
    for (const p of S.P) {
      if (p.off || p.trooper) continue; p.coat ??= .42 + (p.id * 37 % 100) / 100 * .4; const i = Math.floor(p.y) * W + Math.floor(p.x), r = S.w.roomAt[p.f || 0]?.[i] ?? -1, a = p.act?.k, act = p.state === 'act'; let e; if (r < 0 && this.sheltered(p)) e = C.t + (this.sheltered(p) > 1 ? 10 : 3) + p.coat * 14 + (act && a === 'sleep' ? 4 : 0) + (this.warmBy(p) ? 6 : 0); else if (r < 0 && this.warmBy(p)) e = C.t + 17 + p.coat * 14; else if (r >= 0) e = inside(S, S.w.rooms[r].home >= 0 ? S.w.rooms[r].home : p.home) + 4 + p.coat * 8 + (act && a === 'sleep' ? 3 : 0); else e = C.t - (C.kind === 'snow' ? 1.5 : 0) - (C.blizzard ? 4 : 0) + 4 + p.coat * 14 + (p.anim === 'walk' || a === 'chop' || a === 'dig' ? 3 : 0) + (act && a === 'supper' ? 13 : 0);
      const d = (12 - e) * (e < 12 && p.age > 67 ? 1.35 : 1); p.chill = clamp((p.chill || 0) + (d > 0 ? d * m / 2600 : -Math.min(9, 2 - d) * m / 1500)); if (p.age < 16) { p.chill = Math.min(p.chill, .6); continue; } // children get the blankets
      if (p.chill > .8 && !(p.numb > S.min - 2 * DAY)) { p.numb = S.min; S.remember(p, 'So cold I could not feel my hands', .6, undefined, 'bad'); } if (p.chill >= .97) { p.froze = (p.froze || 0) + m; if (p.froze > 240) { p.hp = (p.hp ?? 1) - m * .0011; if (p.hp <= 0) { this.stats.froze = (this.stats.froze || 0) + 1; this.die(p, 'Froze to death'); const g = this.groupOf(p); if (g) g.lost = (g.lost || 0) + 1; } } } else if (p.froze > 0) p.froze = Math.max(0, p.froze - m * 5);
    }
  },
  /* a clear bit of floor for a fire bowl, near where people sit */
  hearthAt(h) {
    const S = this.S, H = S.homes[h]; const laid = (x, y) => S.P.some(p => !p.off && p.roll && !p.f && hyp(p.roll.x - x, p.roll.y - y) < 1.25); if (H.bowl !== undefined && !(H.bowl && laid(...H.bowl) && !(H.hearth > S.min))) return H.bowl; const w = S.w, N = S.nav, pl = w.homes[h].place, L = (w.places[pl]?.spots || []).filter(s => !s.f), O = [...L.filter(s => s.kind === 'relax'), ...L.filter(s => s.kind !== 'relax')]; const free = (x, y) => N.free(w.cell(x, y, 0)); for (const s of O.slice(0, 14)) { const rm = w.roomAt[0][Math.floor(s.y) * W + Math.floor(s.x)]; for (const [a, b] of [[1.6, 0], [0, 1.6], [-1.6, 0], [0, -1.6], [1.4, 1.4], [-1.4, 1.4], [1.4, -1.4]]) { const x = Math.floor(s.x + a) + .5, y = Math.floor(s.y + b) + .5; if (rm < 0 || w.roomAt[0][Math.floor(y) * W + Math.floor(x)] !== rm || !free(x, y) || laid(x, y)) continue; const n = [[.95, 0], [-.95, 0], [0, .95], [0, -.95]].filter(([c, d]) => w.roomAt[0][Math.floor(y + d) * W + Math.floor(x + c)] === rm && free(x + c, y + d)); if (n.length > 2) return H.bowl = [x, y]; } } return H.bowl = null;
  },
  byFire(p, a) { const S = this.S, c = this.hearthAt(p.home); if (!c) return false; const rm = S.w.roomAt[0][Math.floor(c[1]) * W + Math.floor(c[0])], k = p.id % 6; for (let i = 0; i < 6; i++) { const q = (k + i) * 1.047 + .3, x = c[0] + Math.cos(q) * 1.05, y = c[1] + Math.sin(q) * 1.05; if (S.w.roomAt[0][Math.floor(y) * W + Math.floor(x)] !== rm || !S.nav.free(S.w.cell(x, y, 0)) || S.P.some(o => o !== p && !o.off && !o.f && hyp(o.x - x, o.y - y) < .55)) continue; return S.go(p, S.pseudo(x, y, (Math.atan2(c[1] - y, c[0] - x) * 57.3 + 360) % 360), a); } return false; },
  coldOptions(p, add, home, kid) {
    const S = this.S, C = S.clim, H = S.homes[p.home], F = p.needs.fear || 0, ch = p.chill || 0, lit = H.hearth > S.min, inn = inside(S, p.home); if (this.power || C.t > 7) return;
    if (home && lit && ch > .22) add(.35 + ch * 1.5, () => this.byFire(p, { k: 'warm', min: 35, doing: 'Going to warm up', on: 'Warming up by the fire' })); if (kid) return;
    if (home && (H.logs || 0) >= 1 && (H.hearth || 0) < S.min + 25 && inn < 12 && !S.P.some(q => q !== p && q.home === p.home && !q.off && q.act?.k === 'stoke')) add(.8 + ch * 1.2, () => this.byFire(p, { k: 'stoke', use: 1, min: 4, doing: lit ? 'Putting more wood on' : 'Going to light a fire', on: lit ? 'Putting more wood on the fire' : 'Lighting a fire indoors' }));
    const L = H.logs || 0; if (L < 5 && !S.P.some(q => q !== p && q.home === p.home && !q.off && q.act?.k === 'chop') && F < .75 && C.light && this.mayGo(p, L < 1 ? 1 : 0)) add(.42 + (L < 1 ? .55 : 0) + ch * .3 + (p.role_ === 'wood' ? .8 : 0) + p.T.work * .15, () => { const g = S.w.homes[p.home].gate, T = S.w.trees.filter(t => !t[5] && hyp(t[0] - g[0], t[1] - g[1]) < 46).sort((a, b) => hyp(a[0] - g[0], a[1] - g[1]) - hyp(b[0] - g[0], b[1] - g[1])); const t = T[Math.floor(R() * R() * Math.min(7, T.length))]; return t ? S.go(p, S.pseudo(t[0] + (p.x > t[0] ? 1.1 : -1.1), t[1] + .2, p.x > t[0] ? 180 : 0), { k: 'chop', use: 1, min: 30, doing: 'Going out for firewood', on: 'Cutting firewood' }) : false; });
    if (home && L < 1 && !lit && ch > .5 && (H.burnt || 0) < 6) add(.9 + ch, () => { const s = S.find(p, S.homePlace(p), ['meal', 'read', 'relax', 'desk']); return s ? S.go(p, s, { k: 'smash', use: 1, min: 9, doing: 'Looking for something to burn', on: 'Breaking up furniture for the fire' }) : false; });
  },
  coldDone(p, a) {
    const S = this.S, H = S.homes[p.home]; switch (a.k) {
      case 'stoke': { const n = Math.min(2, Math.floor(H.logs || 0)); if (!n) break; H.logs -= n; H.hearth = Math.max(S.min, H.hearth || 0) + n * 80; this.once('hearth', `${p.name} has lit a fire indoors. People are burning wood to keep warm`, p.id); break; }
      case 'chop': { const n = (p.weapon?.s === 'axe' ? 9 : 5) + Math.floor(R() * 3); H.logs = (H.logs || 0) + n; this.noise(p, 12); S.remember(p, 'Cut firewood in the cold', .35); p.next = [() => { const s = S.find(p, S.homePlace(p), ['relax', 'sink', 'fridge']); return s ? S.go(p, s, { k: 'unpack', min: 2, doing: 'Carrying firewood home', on: 'Stacking the firewood' }) : false; }]; break; }
      case 'smash': H.burnt = (H.burnt || 0) + 1; H.logs = (H.logs || 0) + 3; S.remember(p, 'Broke up the furniture to burn', .6); this.once('furniture', `${p.name} is burning the furniture to stay warm`, p.id); break;
      case 'warm': p.chill = clamp((p.chill || 0) - .25); p.needs.lonely = clamp((p.needs.lonely || 0) - .1); break;
    }
  }
};
