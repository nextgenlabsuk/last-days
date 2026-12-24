// Getting out: police roadblocks, queues that turn into jams, evacuation buses that do not all make it, and people walking home from the city.
import { W } from './world.js'; import { ALDER, MILL, WHARF, RW, sideOf, roadOf } from './plans.js'; import { lane } from './traffic.js'; import { arm } from './arms.js';
const R = Math.random, hyp = Math.hypot, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), pickR = L => L[Math.floor(R() * L.length)];
const NAME = { [ALDER]: 'Harrowby Road', [WHARF]: 'Kirkfield Road', [MILL]: 'Farm Lane' }, STREET = { [ALDER]: 'Alder Road', [WHARF]: 'Wharf Road', [MILL]: 'Mill Lane' }, BX = 127;
const PC = ['PC Hale', 'PC Birch', 'PC Osman', 'PC Tait', 'PC Rowe', 'PC Malik'], house = (p, L) => L.length > 1 ? `The ${p.last} household has` : `${p.name} has`;
export const Exodus = {
  /* once a game minute */
  roadsMinute() {
    const S = this.S, k = S.rv.out, c = this.crisis; if (this.blocks === undefined && k > 0 && (c === 2 || c === 3)) { this.blockAt ??= S.min + (1 + R() * 5) * 60 / k; if (c === 3) this.blockAt = Math.min(this.blockAt, this.since + 20); if (S.min > this.blockAt) this.block(k > 1 ? [ALDER, WHARF, MILL] : [ALDER, WHARF]); }
    for (const b of this.blocks || []) { if (!b.on) continue; const men = this.troops.filter(t => t.rb === b.road && !t.going); if (!men.length) { b.on = 0; b.lost = 1; this.say(`The roadblock on ${NAME[b.road]} has been overrun`, 1); this.kit(b); } else if (c >= 4 && S.min > (b.until ??= S.min + (2 + R() * 14) * 60)) { b.on = 0; this.say(`The police have given up the roadblock on ${NAME[b.road]}`, 1); for (const t of men) { t.going = 1; t.foe = null; t.doing = 'Leaving'; const q = S.pseudo(W - 1.5, b.road - 1, 0), P = S.nav.route(t.x, t.y, 0, q.x, q.y, 0, q.place); if (P) { t.path = P; t.i = P.length > 1 ? 1 : 0; } } this.kit(b); } }
    this.homeward();
  },
  /* what they leave in the car */
  kit(b) { this.stash?.push({ at: -1, x: b.x - 1.2, y: b.road + 2.6, f: 0, n: `A ${this.S.rv.guns ? 'pistol' : 'baton'} from the police car on ${NAME[b.road]}`, items: this.S.rv.guns ? ['pistol', 'baton'] : ['baton'], guns: this.S.rv.guns ? 1 : 0 }); },
  block(roads) {
    const S = this.S; this.blocks = roads.map(road => ({ road, x: BX, on: 1 })); let n = 0; for (const b of this.blocks) { this.solidBlock(b); for (let i = 0; i < 2; i++) { const s = S.pseudo(BX - 2 + i * 2.6, b.road + 1 + i * 2, 180), t = this.recruit({ name: PC[n], body: [8, 12, 4, 0, 8, 12][n], x: s.x, y: s.y, rb: b.road }); t.doing = 'Turning cars back'; n++; } }
    this.once('roadblock', `Police have closed ${roads.map(r => NAME[r]).join(roads.length > 2 ? ', ' : ' and ').replace(/, ([^,]+)$/, ' and $1')}. Nobody is to leave by car`);
  },
  recruit(o) { const t = this.trooper({ ...o, weapon: { ...arm(this.S.rv.guns ? 'pistol' : 'baton'), ...(this.S.rv.guns ? { ammo: 1e9 } : {}) }, pal: { skin: ['#c99a7e', '#5d3d2c', '#9c6b4c'][o.name.length % 3], hair: '#2b1c12', top: '#22262c', jacket: '#a9a53a', bottom: '#1b1d21', shoes: '#141313' } }); this.troops.push(t); return t; },
  solidBlock(b) { this.S.w.solid(b.x + .4, b.road + 4.4, 3.2, 3); },
  /* the first thing in the way of a car that wants to leave, if anything is */
  stopAt(c) {
    const d = c.side, road = this.S.traffic.road(c), L = lane(road, d), xs = [], b = d > 0 && this.blocks?.find(b => b.road === road && b.on); if (b) xs.push(b.x - 5); for (const w of this.wrecks) if (w.jam && Math.abs(w.y - L) < 1.9 && (w.x - c.px) * d > 4) xs.push(w.x - d * (w.kind === 'bus' ? 9.2 : 5.8)); for (const q of this.queue || []) if (Math.abs(q.c.y - L) < 1.5 && (q.c.x - c.px) * d > 4) xs.push(q.c.x - d * 5.8); if (!xs.length) return null; const x = d > 0 ? Math.min(...xs) : Math.max(...xs); return { x: d > 0 ? Math.max(x, c.px + 3) : Math.min(x, c.px - 3), b: b || null, road };
  },
  /* sitting in the queue */
  queued(p, c, L, stop) { (this.queue ??= []).push({ c, p, L, stop, t: this.t + 9 + R() * 14, horn: this.t + 1 + R() * 3 }); c.path = null; c.s = 0; c.queued = 1; for (const q of L) q.doing = q.off.why = stop.b ? 'Stuck at the roadblock' : 'Stuck in the traffic'; this.once('queue', stop.b ? `${p.name} has been stopped at the roadblock on ${NAME[stop.road]}` : `${p.name} is stuck behind abandoned cars on ${STREET[stop.road]}`, p.id); },
  roadsTick() {
    const S = this.S, Q = this.queue; if (!Q?.length) return; for (const q of [...Q]) {
      if (this.t > q.horn) { q.horn = this.t + 3 + R() * 7; this.sound('horn', { x: q.c.x, y: q.c.y, f: 0 }, .5, 3); this.noise(q.c, 26); } if (this.t < q.t) continue; Q.splice(Q.indexOf(q), 1); const { c, p, L, stop } = q, d = c.side, T = p.T, kids = L.some(o => o.age < 16), held = stop.b?.on, jam = this.wrecks.some(w => w.jam && Math.abs(w.y - c.y) < 1.9 && (w.x - c.x) * d > 0), r = R();
      if (!held && !jam) { this.drivesOff(p, c, L); continue; }
      const near = this.zeds.filter(z => !z.f && hyp(z.x - c.x, z.y - c.y) < 14).length, front = held && !jam && Math.abs(c.x - (stop.b.x - 5)) < 1.5;
      if (front && T.brave * .6 + T.rash * .6 + near * .08 - (kids ? .2 : 0) > .72 && r < .6) { // through the barriers
        if (R() < .5) { stop.b.gap = 1; this.sound('crash', { x: c.x + 5, y: c.y, f: 0 }, .6, 3); this.noise(c, 30); this.say(`${p.name} drove straight through the roadblock on ${NAME[stop.road]}`, 1, p.id); S.remember(p, 'Drove through a police roadblock', .9); this.drivesOff(p, c, L); }
        else { c.x = stop.b.x - 2.6; this.sound('crash', { x: c.x, y: c.y, f: 0 }, .9, 3); this.noise(c, 32); this.leaveCar(c); this.emerge(L, c.x - 3, stop.road - 1, 1); this.say(`${p.name} tried to ram the roadblock on ${NAME[stop.road]} and wrecked the car`, 1, p.id); } continue; }
      const room = !this.wrecks.some(w => w.jam && Math.abs(w.x - c.x) < 7 && Math.abs(w.y - lane(stop.road, -d)) < 1.9); if (room && near < 3 && r < .5 + T.clever * .15 && S.w.homes[p.home].carSpot) { this.turnBack(p, c, L, stop); continue; }
      this.leaveCar(c); const on = T.brave * .6 + T.work * .2 + (kids ? -.1 : .1) + (near ? .15 : 0) > .48 && !L.some(o => o.age > 70); this.emerge(L, c.x, stop.road - 1, 0); this.say(`${house(p, L)} left the car ${held ? 'at the roadblock' : 'in the jam'} and ${on ? 'set off out of town on foot' : 'turned for home on foot'}`, 0, p.id); for (const o of L) { S.remember(o, held ? 'The police would not let us through' : 'The road out was blocked', .75, undefined, 'bad'); if (on) { const e = S.pseudo(d > 0 ? W - 1.5 : 1.5, stop.road - 1, 0); S.go(o, e, { k: 'walkout', min: .5, run: near ? 1 : 0, doing: 'Leaving town on foot' }); } }
    }
  },
  /* an abandoned car stays where it stopped, and the next one stops behind it */
  leaveCar(c) { const d = c.side, road = this.S.traffic.road(c); for (const o of this.S.traffic.own) if (o !== c && o.path && o.out && Math.abs(o.path.at(-1)[1] - c.y) < 1.5 && (c.x - o.x) * d > 0) { const e = o.path.at(-1), x = c.x - d * 5.8; if ((e[0] - x) * d > 0) { e[0] = d > 0 ? Math.max(x, o.x + .2) : Math.min(x, o.x - .2); o.out.held = { x: e[0], b: this.blocks?.find(b => b.road === road && b.on && d > 0) || null, road }; } } c.queued = 0; c.out = null; c.path = null; c.s = 0; c.wreck = 1; c.gone = true; this.wrecks.push({ home: c.home, x: c.x, y: c.y, h: c.h, col: c.col, kind: c.kind, jam: 1 }); this.S.w.solid(c.x, c.y, 4, 1.6); },
  drivesOff(p, c, L) { c.queued = 0; c.out = { p, L }; c.path = [[c.side > 0 ? W + 5 : -5, c.y]]; c.i = 0; c.done = () => c.out?.held ? this.queued(p, c, L, c.out.held) : this.gotAway(p, c, L); for (const q of L) q.doing = q.off.why = 'In the car, leaving'; },
  turnBack(p, c, L, stop) {
    const S = this.S, d = c.side, B = lane(stop.road, -d); c.queued = 0; c.out = null; c.path = [[c.x + 1.6 * d, stop.road + 3], [c.x - 1.5 * d, B], [c.px + 1.9 * d, B], [c.px, B - 1.9 * d], [c.px, c.py]]; c.i = 0; for (const q of L) q.doing = q.off.why = 'In the car, turning back'; this.say(`${house(p, L)} been turned back ${stop.b?.on ? `at the roadblock on ${NAME[stop.road]}` : `by the jam on ${STREET[stop.road]}`}`, 0, p.id);
    c.done = () => { c.path = null; c.s = 0; const s = S.w.homes[p.home].carSpot; this.emerge(L, s.ax, s.ay, 0); S.homes[p.home].go = this.crisis + 1 + R(); for (const q of L) S.remember(q, 'We were turned back on the road out', .75, undefined, 'bad'); };
  },
  gotAway(p, c, L) {
    const S = this.S; c.gone = true; for (const q of L) { q.off = { left: 1, why: 'Escaped by car', until: Infinity }; q.doing = q.off.why; } this.st.left += L.length; const B = S.P.filter(q => q.home === p.home && !q.off && !L.includes(q)), t = `${house(p, L)} escaped by car`; this.once('escape', t, p.id) || this.say(t, 0, p.id);
    for (const q of B) { S.remember(q, `${p.first} drove off without me`, 1, p.id, 'bad'); const r = S.rel(q, p); r.v = clamp(r.v - .5, -1, 1); q.needs.grief = clamp((q.needs.grief || 0) + .4); } if (B.length) this.say(`${B[0].name}${B.length > 1 ? ` and ${B.length - 1} more` : ''} ${B.length > 1 ? 'were' : 'was'} left behind`, 1, B[0].id, p.id);
  },
  /* people climbing out at the roadside. Children are shaken, never hurt */
  emerge(L, x, y, hurt) { const S = this.S; for (const q of L) { if (q.off?.dead) continue; const s = S.pseudo(x + R() * 5 - 2.5, y + R() - .5, 90); Object.assign(q, { off: null, x: s.x, y: s.y, f: 0, z: 0, state: 'idle', wait: .3, anim: 'idle', act: null, path: null, doing: 'Getting out' }); q.needs.fear = Math.max(q.needs.fear || 0, .6); if (hurt && q.age > 15) { q.hp = (q.hp ?? 1) - .1 - R() * .25; if (R() < .6) S.harm(q, pickR(['cuts from the crash', 'a broken wrist', 'a head wound']), .6); } } },
  /* ---- the evacuation buses. Nobody aboard is safe until the bus is out of sight */
  riders(b) { return this.S.P.filter(q => q.off?.ride && q.off.bus === b.side); },
  busLeaves(b) {
    const S = this.S, L = this.riders(b), k = S.rv.out, road = b.side ? WHARF : ALDER; if (!L.length) return; b.done = () => { b.gone = true; for (const q of this.riders(b)) { q.off = { left: 1, why: 'Evacuated by bus', until: Infinity }; q.doing = q.off.why; } this.st.left += L.length; };
    if (!k) return; const J = this.wrecks.filter(w => w.jam && Math.abs(w.y - b.y) < 1.9 && w.x > b.x + 8).map(w => w.x).concat((this.queue || []).filter(q => Math.abs(q.c.y - b.y) < 1.5 && q.c.x > b.x + 8).map(q => q.c.x)), sick = L.find(q => q.inf); if (J.length) { b.path = [[Math.max(b.x + 1, Math.min(...J) - 9.2), b.y]]; b.done = () => this.busDown(b, 'jam'); return; }
    const z = this.zeds.filter(z => !z.f && z.x > b.x && Math.abs(z.y - road - 3) < 7).length; if (sick || R() < Math.min(.34, .07 + z * .025) * k) { { const x = 74 + R() * 42; b.path = [[x - 7, b.y], [x, b.y - 1.3]]; } b.done = () => this.busDown(b, sick ? 'sick' : z > 1 ? 'dead' : 'crash'); }
  },
  busDown(b, why) {
    const S = this.S, road = b.side ? WHARF : ALDER, L = this.riders(b), n = L.length, sick = L.find(q => q.inf); b.gone = true; b.path = null; (this.nobus ??= {})[b.side] = 1; this.wrecks.push({ home: -1, x: b.x, y: b.y, h: 0, col: 0, kind: 'bus', jam: 1, crash: why !== 'jam' ? Math.floor(S.min) : 0 }); S.w.solid(b.x, b.y, 10.6, 2.2); this.emerge(L, b.x, why === 'jam' ? road - 1 : road + 4.4, why !== 'jam'); if (why !== 'jam') { this.sound('crash', { x: b.x, y: b.y, f: 0 }, 1, 4); this.noise(b, 36); } const w = S.nav.place(b.x, b.y) >= 0 ? '' : ` on ${b.x > 124 ? NAME[road] : STREET[road]}`;
    this.say(why === 'jam' ? `The evacuation bus cannot get past the abandoned cars${w}. All ${n} on board have had to get off` : why === 'sick' ? `The evacuation bus has crashed${w}. ${sick.name} was on board, bitten, and had told nobody` : why === 'dead' ? `The evacuation bus has crashed${w}, trying to get through the dead` : `The evacuation bus has crashed${w} with ${n} on board`, 1, ...(sick ? [sick.id] : []), ...L.slice(0, 4).map(q => q.id));
    for (const q of L) S.remember(q, why === 'jam' ? 'The bus could not get us out' : 'The bus crashed on the way out of town', .95, undefined, 'bad'); if (sick) { sick.inf.hide = false; this.die(sick, 'Died of the infection'); const c = this.bodies.at(-1); if (c?.who === sick.id) c.rise = S.min + 1 + R() * 2; }
    for (const q of L) for (const p of S.P) if (!p.off && p.home === q.home && p !== q && !L.includes(p)) { (p.tried ??= {})[q.id] = 0; p.know = 1; } this.say(this.nobus[1 - b.side] ? 'There will be no more buses' : `No more buses will stop on ${STREET[road]}`, 1);
  },
  /* ---- cut off in the city when it fell: some set out for home on foot */
  cutOff() {
    const S = this.S, L = S.rv.out ? S.P.filter(p => p.off && !p.off.dead && !p.off.left && !p.off.ride && !p.off.coming && p.age > 15 && R() < .45) : []; if (!L.length) return; for (const p of L) { p.off = { left: 1, until: Infinity, why: 'Cut off out of town' }; p.doing = p.off.why; this.st.left++; this.strand(p); }
    this.say(L.length > 1 ? `The roads and railway into the city are shut. ${L.length} people from the town are cut off there` : `The roads and railway into the city are shut. ${L[0].name} is cut off there`, 1, ...L.slice(0, 6).map(p => p.id));
  },
  strand(p) { const S = this.S, T = S.P.filter(q => q !== p && !q.off && (q.home === p.home || p.partner === q.id || p.kids.includes(q.id))); if (T.length && p.age > 15 && R() < .45 + p.T.brave * .3) p.off.back = Math.floor(S.min + (7 + R() * 52) * 60); },
  homeward() {
    const S = this.S, h = S.hour, sun = S.clim.sun; if (h < sun[0] || h > sun[1] - 2 || S.clim.blizzard) return; for (const p of S.P) {
      if (!p.off?.back || S.min < p.off.back) continue; p.off.back = 0; const T = S.P.filter(q => !q.off && q !== p && (p.kids.includes(q.id) || q.id === p.partner || q.home === p.home)).sort((a, b) => p.kids.includes(b.id) - p.kids.includes(a.id) || (b.id === p.partner) - (a.id === p.partner)), q = T[0]; if (R() < .22) { p.off = { dead: 1, why: 'Never made it home', until: Infinity, t: Math.floor(S.min) }; p.doing = p.off.why; continue; } const road = sideOf(S.w.homes[p.home].gate[1]) ? WHARF : ALDER, s = S.pseudo(W - 3, road + 1 + R() * (RW - 2), 180); if (q && q.home !== p.home) { S.homes[p.home].n = Math.max(0, S.homes[p.home].n - 1); p.home0 ??= p.home; p.home = q.home; p.bed = -1; S.homes[q.home].n++; if (q.grp) p.grp = q.grp; }
      Object.assign(p, { off: null, x: s.x, y: s.y, f: 0, z: 0, state: 'idle', wait: .3, anim: 'idle', act: null, path: null, know: 1, hp: .7 + R() * .3, wind: .5, doing: 'Walking home', walked: 1 }); Object.assign(p.needs, { hunger: .8, thirst: .8, tired: .75, stress: .7, fear: .3, grubby: .8 }); this.st.left--; if (R() < .6) p.weapon = arm(pickR(['bat', 'knife', 'crowbar', 'wrench'])); S.remember(p, `Walked home from the city${q ? ` to find ${q.first}` : ''}`, 1, q?.id, 'good'); if (R() < .1) { p.inf = { at: Math.floor(S.min - 90), turn: Math.floor(S.min + (5 + R() * 12) * 60 * S.rv.turn), site: pickR(['forearm', 'leg', 'arm']), kind: 'limb', by: -1, hide: true }; S.remember(p, `Bitten on the ${p.inf.site} on the way. Told nobody`, 1, undefined, 'bad'); }
      this.say(`${p.name} has walked back from the city${q ? ` to find ${q.first}` : ''}`, 1, p.id, ...(q ? [q.id] : []));
    }
  }
};
