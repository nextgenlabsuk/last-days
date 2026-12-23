// Builds the street: tiles, houses, furniture, gardens, lights, navigation. Pure data, no drawing.
import { Renderer, MODE } from './render.js';
export const W = 78, H = 63, FH = 2.5;
const ROAD0 = 29, ROAD1 = 35, SX0 = 61, SX1 = 66;             // main road (along x), side road (along y)
const G = {}; // ground layer ids filled from atlas
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---- floor plans. rooms: [id, x0,y0,x1,y1, floor, wall]; doors/windows: [axis,x,y] where axis h = wall on north edge of tile, v = west edge.
   things: [sprite, x, y, z?] in house-local metres. rot is part of the sprite name: _0 faces south, _1 faces east. */
const PLAN = {
  A: { w: 10, d: 8, ridge: 'x', stair: [4, 4], // front door south
    g: { rooms: [['util', 0, 0, 3, 3, 'btile', 'tile'], ['kit', 3, 0, 10, 3, 'ktile', 'ktile'], ['liv', 0, 3, 4, 8, 0, 0], ['hall', 4, 3, 6, 8, 'oakfl', 'white'], ['din', 6, 3, 10, 8, 1, 1]],
      doors: [['h', 5, 8, 'front'], ['v', 4, 3], ['v', 6, 3], ['h', 5, 3], ['v', 3, 1], ['h', 8, 0, 'back']], wins: [['h', 1, 8], ['h', 2, 8], ['h', 7, 8], ['h', 8, 8], ['v', 0, 5], ['v', 10, 5], ['h', 5, 0], ['h', 6, 0], ['v', 10, 1], ['h', 1, 0]],
      things: [['SOFA_1', .55, 5.6], ['COFFEE_1', 1.75, 5.6], ['tv_3', 3.72, 5.6], ['RUG_1', 1.8, 5.6], ['bookcase_0', .6, 3.3], ['ARM_0', 1.9, 3.75], ['lampf_0', 3.2, 3.5], ['plant_0', .4, 7.5], ['picA_1', .1, 4.4],
        ['dtable_1', 8, 5.6], ['chair_1', 7.25, 5.2], ['chair_1', 7.25, 6], ['chair_3', 8.75, 5.2], ['chair_3', 8.75, 6], ['drawers_0', 8.4, 3.35], ['picB_0', 8.4, 3.1], ['plant_0', 9.5, 3.5], ['RUG_1', 8, 5.6],
        ['c_drawers_0', 3.65, .4], ['c_cook_0', 4.65, .4], ['c_sink_0', 5.65, .4], ['c_wash_0', 6.65, .4], ['fridge_0', 9.55, .45], ['wallcab_0', 3.65, .26], ['wallcab_0', 7, .26], ['c_plain_1', 3.42, 2.2], 
        ['toilet_0', .5, .5], ['basin_0', 1.6, .35], ['mirror_0', 1.6, .12], ['radiator_1', .13, 1.9], ['coat_0', 5.5, 3.12], ['rugC_0', 5.5, 7.3]] },
    u: { rooms: [['bed3', 0, 0, 3, 3, 'carpA', 'sage'], ['bath', 3, 0, 5, 3, 'btile', 'tile'], ['bed2', 5, 0, 10, 3, 'carpB', 'kids'], ['bed1', 0, 3, 4, 8, 2, 2], ['land', 4, 3, 6, 8, 'carpA', 'white'], ['bed4', 6, 3, 10, 8, 3, 3]],
      doors: [['v', 4, 3], ['h', 4, 3], ['h', 5, 3], ['v', 6, 5], ['h', 1, 3]], wins: [['h', 1, 8], ['h', 2, 8], ['h', 5, 8], ['h', 7, 8], ['h', 8, 8], ['v', 0, 5], ['v', 10, 5], ['h', 1, 0], ['h', 3, 0], ['h', 7, 0], ['v', 10, 1]],
      things: [['BED_1', 1.15, 5.7], ['bedside_1', .35, 4.6], ['bedside_1', .35, 6.8], ['wardrobe_0', 2.6, 3.42], ['drawers_1', .35, 7.5], ['rugB_0', 2.8, 6.8], ['toilet_0', 3.5, .5], ['basin_0', 4.4, .35], ['mirror_0', 4.4, .12], ['bath_1', 4.55, 1.95, 0, 'x'], 
        ['bedK_0', 6, 1.12], ['bedL_0', 8.9, 1.12], ['toybox_0', 7.4, .5], ['desk_1', 5.45, 2.3, 0, 'x'], ['rugA_0', 7.5, 1.6], ['desk_0', 1.2, .4], ['chair_2', 1.2, 1.1], ['bookcase_0', 2.4, .3], ['BED2_0', 8, 4.15], ['bedside_0', 6.95, 3.35], ['bedside_0', 9.05, 3.35], ['drawers_1', 6.35, 7.1], ['wardrobe_1', 6.42, 4.4, 0, 'x']] } },
  B: { w: 10, d: 8, ridge: 'x', stair: [4, 1], // front door north, garden to the south
    g: { rooms: [['liv', 0, 0, 4, 5, 0, 0], ['hall', 4, 0, 6, 5, 'oakfl', 'white'], ['din', 6, 0, 10, 5, 1, 1], ['util', 0, 5, 3, 8, 'btile', 'tile'], ['kit', 3, 5, 10, 8, 'ktile', 'ktile']],
      doors: [['h', 5, 0, 'front'], ['v', 4, 0], ['v', 6, 4], ['h', 5, 5], ['v', 3, 7], ['h', 8, 8, 'back']], wins: [['h', 1, 0], ['h', 2, 0], ['h', 7, 0], ['h', 8, 0], ['v', 0, 3], ['v', 10, 2], ['h', 4, 8], ['h', 5, 8], ['v', 10, 6], ['h', 1, 8], ['h', 6, 8]],
      things: [['SOFA_1', .55, 2.9], ['COFFEE_1', 1.75, 2.9], ['tv_3', 3.72, 2.9], ['RUG_1', 1.8, 2.9], ['fire_1', .22, 1.2, 0, 'x'], ['ARM_0', 3.1, .7], ['lampf_0', .5, 4.5], ['plant_0', 3.5, 4.5], ['picA_1', .1, 4.2],
        ['dtable_1', 8, 2.6], ['chair_1', 7.25, 2.2], ['chair_1', 7.25, 3], ['chair_3', 8.75, 2.2], ['chair_3', 8.75, 3], ['bookcase_1', 6.3, 1.6], ['bookcase_1', 6.3, 2.6], ['radiator_0', 7.5, .13], ['RUG_1', 8, 2.6],
        ['c_drawers_1', 3.42, 5.65], ['c_cook_0', 6.6, 5.4], ['c_sink_0', 7.6, 5.4], ['c_wash_0', 8.6, 5.4], ['fridge_0', 9.5, 5.45], ['toilet_1', .5, 6.2], ['basin_0', 1.2, 5.35], ['mirror_0', 1.2, 5.14], ['coat_1', 4.13, .55]] },
    u: { rooms: [['bed1', 0, 0, 4, 5, 2, 2], ['land', 4, 0, 6, 5, 'carpA', 'white'], ['bed4', 6, 0, 10, 5, 3, 3], ['bed3', 0, 5, 3, 8, 'carpA', 'sage'], ['bath', 3, 5, 5, 8, 'btile', 'tile'], ['bed2', 5, 5, 10, 8, 'carpB', 'kids']],
      doors: [['v', 4, 0], ['v', 6, 2], ['h', 4, 5], ['h', 5, 5], ['h', 1, 5]], wins: [['h', 1, 0], ['h', 2, 0], ['h', 5, 0], ['h', 7, 0], ['h', 8, 0], ['v', 0, 3], ['v', 10, 2], ['h', 1, 8], ['h', 3, 8], ['h', 6, 8], ['h', 8, 8], ['v', 10, 6]],
      things: [['BED_1', 1.15, 2.7], ['bedside_1', .35, 1.6], ['bedside_1', .35, 3.8], ['wardrobe_0', .8, .42], ['drawers_0', 2.6, .35], ['rugB_0', 2.6, 4], ['BED2_0', 8, 1.15], ['bedside_0', 6.95, .35], ['bedside_0', 9.05, .35], ['wardrobe_1', 6.42, 4.2, 0, 'x'], ['toilet_0', 3.5, 5.5], ['basin_0', 4.3, 5.35], ['bath_0', 4, 7.55], ['bedK_0', 6.2, 6.12], ['bedL_0', 9, 6.12], ['toybox_0', 7.6, 5.4], ['rugA_0', 7.6, 7], ['desk_0', 1.9, 5.4], ['chair_2', 1.9, 6.1], ['bookcase_1', .3, 6.6]] } },
  C: { w: 8, d: 10, ridge: 'y', stair: [0, 6],
    g: { rooms: [['wc', 0, 0, 3, 2, 'btile', 'tile'], ['util', 0, 2, 3, 5, 'ktile', 'white'], ['kit', 3, 0, 8, 5, 'ktile', 'ktile'], ['hall', 0, 5, 2, 10, 'oakfl', 'white'], ['liv', 2, 5, 8, 10, 0, 0]],
      doors: [['h', 1, 10, 'front'], ['v', 2, 9], ['h', 1, 5], ['v', 3, 3], ['h', 1, 2], ['h', 5, 5], ['h', 4, 0, 'back']], wins: [['h', 4, 10], ['h', 5, 10], ['h', 6, 10], ['v', 8, 6], ['v', 8, 8], ['v', 8, 2], ['h', 6, 0], ['h', 1, 0], ['v', 0, 3]],
      things: [['SOFA_0', 4.1, 5.5], ['COFFEE_0', 4.1, 6.8], ['tv_2', 4.1, 9.6], ['RUG_0', 4.1, 7.1], ['ARM_1', 2.6, 7.4], ['bookcase_0', 7.4, 5.26], ['lampf_0', 2.4, 5.4], ['plant_0', 7.5, 9.5], ['picB_0', 4.1, 5.1], ['ARM_3', 7.3, 7.6],
        ['c_sink_0', 6.4, .4], ['c_cook_1', 3.42, 1.4], ['c_drawers_1', 3.42, 2.4], ['c_plain_0', 7.4, .4], ['fridge_0', 5.5, .42], ['wallcab_1', 3.26, 1.9], ['dtable_1', 6.3, 3], ['chair_1', 5.55, 2.6], ['chair_1', 5.55, 3.4], ['chair_3', 7.05, 2.6], ['chair_3', 7.05, 3.4], ['c_wash_1', .42, 3.6], ['c_plain_1', .42, 2.6], ['toilet_0', .5, .5], ['basin_0', 1.8, .35], ['mirror_0', 1.8, .12], ['rugC_0', 1.5, 9.4]] },
    u: { rooms: [['bath', 0, 0, 3, 4, 'btile', 'tile'], ['land', 0, 4, 2, 10, 'carpA', 'white'], ['bed2', 2, 4, 3, 5, 'carpB', 'kids'], ['bed2', 3, 0, 8, 5, 'carpB', 'kids'], ['bed1', 2, 5, 8, 10, 2, 2]],
      doors: [['h', 1, 4], ['v', 2, 4], ['v', 2, 9]], wins: [['h', 1, 10], ['h', 4, 10], ['h', 5, 10], ['h', 6, 10], ['v', 8, 6], ['v', 8, 8], ['v', 8, 2], ['h', 4, 0], ['h', 6, 0], ['h', 1, 0]],
      things: [['BED_0', 5, 6.15], ['bedside_0', 3.95, 5.35], ['bedside_0', 6.05, 5.35], ['wardrobe_1', 2.42, 6.4, 0, 'x'], ['drawers_0', 7.3, 5.35], ['rugB_0', 5, 8.6], ['ARM_3', 7.3, 9], ['bedK_0', 4, 1.12], ['bedL_0', 7.2, 1.12], ['bedside_0', 5.6, .35], ['toybox_0', 5.2, 4.3], ['desk_1', 3.45, 3.7, 0, 'x'], ['rugA_0', 5.7, 3], ['toilet_0', 2.4, .5], ['basin_0', 1.6, .35], ['bath_1', .45, 1.2], ['mirror_0', 1.6, .12]] } },
};
// [plan, x, y, exterior, upper exterior, roof, front door colour, survivor?]
const HOUSES = [
  ['A', 4, 13, 'brick', 'brick', 'slate', [.30, .16, .14]], ['C', 19, 11, 'render', 'render', 'brown', [.22, .33, .40]], ['A', 32, 13, 'brown', 'board', 'red', [.24, .36, .26], 1], ['C', 48, 11, 'buff', 'buff', 'slate', [.55, .20, .16]],
  ['B', 3, 42, 'brown', 'brown', 'red', [.18, .24, .36]], ['B', 17, 42, 'brick', 'render', 'brown', [.62, .56, .36]], ['B', 31, 42, 'blue', 'blue', 'slate', [.66, .64, .58]], ['B', 45, 42, 'buff', 'buff', 'red', [.20, .30, .22]], ['B', 66, 42, 'brick', 'brick', 'slate', [.45, .22, .20]]];
const FLOORS = [['oakfl', 'darkfl', 'carpA', 'carpB'], ['darkfl', 'oakfl', 'carpC', 'carpA'], ['carpA', 'oakfl', 'carpB', 'carpC']], WALLS = [['cream', 'sage', 'rose', 'white'], ['ochre', 'cream', 'kids', 'rose'], ['sage', 'white', 'cream', 'ochre']];
const SETS = [{ SOFA: 'sofaA', ARM: 'armA', RUG: 'rugA', BED: 'bedA', BED2: 'bedB', COFFEE: 'coffee' }, { SOFA: 'sofaB', ARM: 'armB', RUG: 'rugB', BED: 'bedB', BED2: 'bedA', COFFEE: 'coffee' }];
/* footprint [w,d,h] for collision + shadows; 0 = walk through */
const FOOT = { sofa: [2, .85], armA: [.95, .85], armB: [.95, .85], coffee: [1, .56], tv: [1.4, .44], bookcase: [.9, .34], fire: [1.4, .4], lampf: [.3, .3], plant: [.35, .35], dtable: [1.5, .9], chair: [.42, .42], c_: [1, .62], fridge: [.64, .64], bedA: [1.6, 2.1], bedB: [1.6, 2.1], bedK: [1, 2.1], bedL: [1, 2.1], bedside: [.44, .4], wardrobe: [1.2, .6], drawers: [.9, .45], desk: [1.2, .6], toybox: [.7, .44], toilet: [.4, .7], basin: [.5, .4], bath: [1.7, .72], bin: [.6, .7, 1], lamppost: [.2, .2], postbox: [.5, .5, 1.4], shed: [2.2, 1.7, 2.1], washline: 0, parasol: [.9, .9, 0], bench: [1.5, .55], bbq: [.5, .5], pole: [.3, .3], shelter: [3.4, .3, 0], tramp: [2.5, 2.5], slide: [2, .6], bags: [.8, .7], cartons: [.9, .6], suitcase: 0, barrier: [1.9, .3], drum: [.6, .6], barric: [1, .6], hatch: [4, 1.75, 1.35], saloon: [4.6, 1.78, 1.35], estate: [4.5, 1.78, 1.4], van: [5, 1.95, 1.95], police: [4, 1.75, 1.35], wreckA: [4, 1.75, 1.3], wreckB: [4.6, 1.78, 1.3], bus: [10, 2.4, 2.85] };
const foot = n => { for (const k in FOOT) if (n.startsWith(k)) return FOOT[k]; return 0; };
export const CARCOL = [[.42, .13, .12], [.16, .24, .36], [.62, .63, .62], [.17, .18, .19], [.25, .33, .27], [.70, .68, .62], [.45, .38, .27], [.30, .42, .48]];

export class World {
  constructor(atlas, after) {
    this.A = atlas; this.after = after; atlas.g.forEach((n, i) => G[n] = i); this.r = rng(77); this.S = []; this.D = []; this.GL = []; this.used = new Set();
    this.lights = []; this.spots = []; this.houses = []; this.doors = []; this.trees = []; this.boxes = []; this.bulbs = []; this.emit = [];
    this.wallH = [new Uint8Array((W + 1) * (H + 1)), new Uint8Array((W + 1) * (H + 1))]; this.wallV = [new Uint8Array((W + 1) * (H + 1)), new Uint8Array((W + 1) * (H + 1))]; // 1 solid, 2 window, 3 door
    this.tile = new Uint8Array(W * H); this.roomAt = [new Int16Array(W * H).fill(-1), new Int16Array(W * H).fill(-1)]; this.rooms = [];
    this.nw = W * 2; this.nh = H * 2; this.block = [new Uint8Array(this.nw * this.nh), new Uint8Array(this.nw * this.nh).fill(1)]; this.links = new Map();
    this.ground(); HOUSES.forEach((h, i) => this.house(h, i)); this.street(); this.gardens(); if (after) this.aftermath(); this.finish();
  }
  sp(n) { const s = this.A.s[n]; this.used.add(n); if (!s && !this.A.dry) console.warn('missing sprite', n); return s || [0, 0, 0, 1, 1, 0, 0, 0, 0]; }
  put(n, x, y, z = 0, o = {}) { this.S.push({ n, x, y, z, m: o.mode ?? MODE.SOLID, g: o.g ?? -1, c: o.c ?? 0, t: o.t, b: o.b || 0 }); return this; }
  decal(n, x, y, a = 1, t = [1, 1, 1]) { if (this.after && n.startsWith('fr')) t = [1.22, 1.02, .68]; this.D.push({ n: 'd_' + n, x, y, z: 0.0, m: MODE.DECAL, g: -1, c: 0, t: [...t, a], b: 0 }); }
  solid(x, y, w, d, f = 0, h = 0) { for (let j = Math.floor((y - d / 2) * 2 + .3); j < (y + d / 2) * 2 - .3; j++)for (let i = Math.floor((x - w / 2) * 2 + .3); i < (x + w / 2) * 2 - .3; i++)if (i >= 0 && j >= 0 && i < this.nw && j < this.nh) this.block[f][j * this.nw + i] = 1; if (h && !f) this.boxes.push([x, y, w, d, h]); }
  prop(n, x, y, o = {}) { const f = foot(n), q = +n.split('_').pop() || 0, car = f && f[0] >= 4; if (f) { const sw = car ? (q % 4 === 2 ? 1 : q % 2 ? .5 : 0) : q % 2; let [w, d, h] = f; if (sw === 1) [w, d] = [d, w]; else if (sw === .5) w = d = 3.1; this.solid(x, y, w, d, o.f || 0, h); } return this.put(n, x, y, (o.f || 0) * FH + (o.z || 0), o); }
  spot(kind, x, y, dir, o = {}) { this.spots.push({ kind, x, y, dir, f: 0, house: -1, ...o }); }
  ground() {
    const { r, after } = this, lawn = after ? 'rough' : 'lawn';
    for (let y = 0; y < H; y++)for (let x = 0; x < W; x++) {
      let g = lawn; if (y < 4 || y >= 58 || (x >= 70 && y < 27)) g = 'meadow'; if (y >= ROAD0 && y < ROAD1 || (x >= SX0 && x < SX1 && y < ROAD0)) g = 'asphalt'; else if (y >= ROAD0 - 2 && y < ROAD0 && !(x >= SX0 && x < SX1) || y >= ROAD1 && y < ROAD1 + 2 || ((x >= SX0 - 2 && x < SX0 || x >= SX1 && x < SX1 + 2) && y < ROAD0)) g = 'pave'; this.tile[y * W + x] = G[g];
    }
  }
  setTile(x0, y0, x1, y1, g) { for (let y = y0; y < y1; y++)for (let x = x0; x < x1; x++)this.tile[y * W + x] = G[g]; }
  house(def, id) {
    const [pn, X, Y, ext, ext2, roof, col, safe] = def, P = PLAN[pn], after = this.after, w = P.w, d = P.d, set = SETS[id % 2], FL = FLOORS[id % 3], WL = WALLS[id % 3], r = rng(id * 99 + 5); const boarded = after && (safe || id % 3 === 1);
    const h = { id, plan: pn, x: X, y: Y, w, d, ridge: P.ridge, beds: [], safe: !!safe, stair: [X + P.stair[0], Y + P.stair[1]], label: `${[2, 4, 6, 8, 1, 3, 5, 7, 11][id]} Alder Road` }; this.houses.push(h);
    for (const [f, L] of [[0, P.g], [1, P.u]]) {
      const cell = new Int16Array((w + 2) * (d + 2)).fill(-1), at = (x, y) => x < 0 || y < 0 || x >= w || y >= d ? -1 : cell[(y + 1) * (w + 2) + x + 1], ids = {};
      for (const [nm, x0, y0, x1, y1, fl, wl] of L.rooms) { let q = ids[nm]; if (q === undefined) { q = ids[nm] = this.rooms.length; this.rooms.push({ id: q, name: nm, house: id, f, x0: X + x0, y0: Y + y0, x1: X + x1, y1: Y + y1, wall: typeof wl === 'number' ? WL[wl] : wl }); } for (let y = y0; y < y1; y++)for (let x = x0; x < x1; x++) { cell[(y + 1) * (w + 2) + x + 1] = q; this.roomAt[f][(Y + y) * W + X + x] = q; const fk = typeof fl === 'number' ? FL[fl] : fl; const hole = f && x === P.stair[0] && y >= P.stair[1] && y < P.stair[1] + 3; if (!f) this.tile[(Y + y) * W + X + x] = G[fk]; else if (!hole) this.floors.push([X + x, Y + y, G[fk], id]); if (f && !hole) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) this.block[1][((Y + y) * 2 + b) * this.nw + (X + x) * 2 + a] = 0; } }
      const door = new Map(L.doors.map(q => [q[0] + q[1] + ',' + q[2], q[3] || 'in'])), win = new Set(L.wins.map(q => q[0] + q[1] + ',' + q[2])), e = f ? ext2 : ext;
      const edge = (ax, x, y, a, b) => { // a = north/west cell, b = south/east cell
        if (a === b) return; const V = ax === 'v' ? 'V' : 'H', key = ax + x + ',' + y, k = door.has(key) ? 'door' : win.has(key) ? 'win' : 'plain', mat = b < 0 ? e : this.rooms[b].wall, back = a < 0;
        const cls = back ? (f ? 2 : 0) : (f ? 3 : 1), z = f * FH, wx = X + x, wy = Y + y; this.put(`w_${mat}_${k}_${V}`, wx, wy, z, { g: id, c: cls }); if (k !== 'door' || back) this.put('cap_' + V, wx, wy, back ? (f + 1) * FH : 0, { g: id, c: back ? (f ? 9 : 7) : (f ? 8 : 6), b: .04 });
        (ax === 'v' ? this.wallV : this.wallH)[f][wy * (W + 1) + wx] = k === 'plain' ? 1 : k === 'win' ? 2 : 3;
        if (k === 'win') { const broken = after && !boarded && r() < .45; if (!broken) this.GL.push({ n: 'glass_' + V, x: wx, y: wy, z, m: MODE.GLASS, g: id, c: cls, b: 0 }); if (r() < .85) this.put(`curt${back ? 1 : 0}_${V}`, wx, wy, z, { g: id, c: cls, t: [[.62, .60, .55], [.50, .34, .30], [.38, .44, .48], [.52, .50, .36]][(id + (b < 0 ? a : b)) % 4] }); if (boarded && !f) { if (!back) this.put('plank1_' + V, wx, wy, z, { g: id, c: cls, b: .02 }); else this.put('plank1_' + V, wx, wy, z, { g: id, c: cls, b: .02 }); } (this.winList ??= []).push({ ax, x: wx, y: wy, f, house: id, room: b < 0 ? a : b, back }); }
        if (k === 'door') { const kind = door.get(key), exd = kind !== 'in'; const D = { ax, x: wx, y: wy, f, house: id, cls, kind, ext: exd, open: after && !boarded && exd ? 1 : 0, stuck: after && (exd || r() < .5), col: kind === 'front' ? col : [.62, .61, .57] }; if (after && !exd && D.stuck) D.open = 1; this.doors.push(D); if (exd && boarded) { this.put('plank1_' + V, wx, wy, z, { g: id, c: cls, b: .05 }); D.open = 0; } }
      };
      for (let y = 0; y <= d; y++)for (let x = 0; x <= w; x++) { if (x < w) edge('h', x, y, at(x, y - 1), at(x, y)); if (y < d) edge('v', x, y, at(x - 1, y), at(x, y)); }
      for (const [raw, tx, ty, tz, skip] of L.things) {
        if (skip === 'x') continue; const [a, q] = raw.split('_').length > 2 ? [raw.slice(0, -2), raw.slice(-1)] : raw.split('_'); const n = (set[a] || a) + '_' + q; if (after && r() < .06) continue;
        const wx = X + tx, wy = Y + ty, rug = n.startsWith('rug'), hung = /^(pic|mirror|coat|wallcab|radiator)/.test(n) && (q === '0' ? ty : tx) > .3; this.prop(n, wx, wy, { f, g: id, c: hung ? (f ? 3 : 1) : f ? 2 : 0, b: rug ? -.0 : 0 }); this.interact(n, +q, wx, wy, f, h);
      }
      for (const rm of this.rooms.filter(q => q.house === id && q.f === f)) { const cx = (rm.x0 + rm.x1) / 2, cy = (rm.y0 + rm.y1) / 2; rm.light = this.lights.length; this.lights.push({ x: cx, y: cy, f, rad: 7, col: [1, .72, .42], pow: rm.name === 'kit' || rm.name === 'bath' ? .95 : .8, room: rm.id, house: id, on: 0 }); }
    }
    const [sx, sy] = P.stair; this.put('stairs_0', X + sx + .5, Y + sy + 1.5, 0, { g: id, c: 0 }); this.solid(X + sx + .5, Y + sy + 1.5, 1, 3, 0); this.link(X + sx + .5, Y + sy + 3.25, 0, X + sx + .5, Y + sy - .25, 1); this.block[0][(Y + sy + 3) * 2 * this.nw + (X + sx) * 2] = 0;
    // roof
    const RH = 2 * FH, ro = { g: id, c: 4 };
    if (P.ridge === 'x') { const ry = Y + d / 2; for (let i = 0; i < w; i++)this.put(`roof_${roof}_8_S`, X + i, ry, RH, ro); this.put(`roof_${roof}_8_S`, X - .35, ry, RH, { ...ro, b: -.02 }); this.put(`roof_${roof}_8_S`, X + w - .65, ry, RH, { ...ro, b: -.02 }); this.put(`gable_${ext2}_8_E`, X + w, ry, RH, ro); this.put('verge_8_S', X + w + .35, ry, RH, ro); this.put(`chimney_${/brick|brown|buff/.test(ext) ? ext : 'brick'}`, X + 1.4, ry, RH + 3.2, ro); }
    else { const rx = X + w / 2; for (let i = 0; i < d; i++)this.put(`roof_${roof}_8_E`, rx, Y + i, RH, ro); this.put(`roof_${roof}_8_E`, rx, Y - .35, RH, { ...ro, b: -.02 }); this.put(`roof_${roof}_8_E`, rx, Y + d - .65, RH, { ...ro, b: -.02 }); this.put(`gable_${ext2}_8_S`, rx, Y + d, RH, ro); this.put('verge_8_E', rx, Y + d + .35, RH, ro); this.put(`chimney_${/brick|brown|buff/.test(ext) ? ext : 'brick'}`, rx, Y + 1.6, RH + 3.2, ro); }
    const fd = L => L.doors.find(q => q[3] === 'front'), q = fd(P.g); h.front = [X + q[1] + .5, Y + q[2] + (q[2] ? .75 : -.75)]; h.south = q[2] > 0; if (h.south) this.put(`porch_${roof}`, X + q[1] + .5, Y + q[2], 0, { g: id, c: 1 });
    const b = P.g.doors.find(q => q[3] === 'back'); h.back = [X + b[1] + .5, Y + b[2] + (b[2] ? .75 : -.75)];
  }
  floors = [];
  link(x0, y0, f0, x1, y1, f1) { const a = this.cell(x0, y0, f0), b = this.cell(x1, y1, f1); this.links.set(a, { to: b, x0, y0, x1, y1 }); this.links.set(b, { to: a, x0: x1, y0: y1, x1: x0, y1: y0 }); }
  cell(x, y, f) { return f * this.nw * this.nh + Math.min(this.nh - 1, Math.max(0, Math.floor(y * 2))) * this.nw + Math.min(this.nw - 1, Math.max(0, Math.floor(x * 2))); }
  interact(n, q, x, y, f, h) {
    const dir = [90, 0, 270, 180][q], dx = [0, 1, 0, -1][q], dy = [1, 0, -1, 0][q], o = { f, house: h.id };
    if (n.startsWith('sofa')) for (const s of [-.45, .45]) this.spot('sit', x + dx * .08 + Math.abs(dy) * s, y + dy * .08 + Math.abs(dx) * s, dir, { ...o, seat: .1, relax: 1, ax: x + dx * .9 + Math.abs(dy) * s, ay: y + dy * .9 + Math.abs(dx) * s }); else if (n.startsWith('arm')) this.spot('sit', x + dx * .08, y + dy * .08, dir, { ...o, seat: .1, relax: 1, ax: x + dx * .9, ay: y + dy * .9 });
    else if (n.startsWith('chair')) this.spot('sit', x + dx * .02, y + dy * .02, dir, { ...o, seat: 0, eat: h.rooms !== 0, ax: x - dx * .5, ay: y - dy * .5 }); else if (/^c_(cook|sink|drawers)/.test(n)) this.spot(n.startsWith('c_cook') ? 'cook' : 'wash', x + dx * .62, y + dy * .62, (dir + 180) % 360, { ...o, use: 1 });
    else if (n.startsWith('bookcase') || n.startsWith('fridge') || n.startsWith('wardrobe') || n.startsWith('drawers')) this.spot('browse', x + dx * .6, y + dy * .6, (dir + 180) % 360, { ...o, use: n.startsWith('fridge') || n.startsWith('drawers') });
    else if (n.startsWith('basin')) this.spot('washup', x + dx * .55, y + dy * .55, (dir + 180) % 360, { ...o, use: 1 });
    else if (/^bed[ABKL]_/.test(n)) { const dbl = /^bed[AB]/.test(n); for (const s of dbl ? [-.38, .38] : [0]) { const B = { kind: 'bed', x: x + Math.abs(dy) * s - dx * .0, y: y + Math.abs(dx) * s, dir, ...o, ax: x + (q ? 0 : (dbl ? 1.15 : .75) * (s <= 0 ? -1 : 1)), ay: y + (q ? (dbl ? 1.15 : .75) * (s <= 0 ? -1 : 1) : 0) }; this.spots.push(B); h.beds.push(B); } }
  }
  street() {
    const { r, after } = this; 
    for (let x = 1; x < W - 2; x += 3.6) this.decal('dash', x + 1, 32, after ? .6 : .9);
    for (let y = 2; y < ROAD0 - 1; y += 3.6) this.decal('zeb', 63.5, y, 0);
    for (let x = 1; x < W; x += 2) { if (x < 58 || x > 68) this.decal('edge', x, ROAD0 + .28, .55); }
    for (const [n, x, y] of [['patch0', 12, 30.4], ['patch1', 40.5, 32.6], ['patch0', 55, 33.6], ['crack0', 20, 31], ['crack1', 34, 33.4], ['crack2', 48.4, 30.5], ['crack0', 70, 32], ['crack1', 63, 12], ['oil0', 9, 20], ['oil1', 27, 32.7], ['oil0', 52, 31], ['manhole', 25, 30.6], ['manhole', 58, 33.4], ['manhole', 63, 20], ['drain', 15.5, 29.35], ['drain', 44, 29.35], ['drain', 30, 34.65], ['drain', 56, 34.65], ['crack2', 6, 27.8], ['crack2', 38, 36], ['patch1', 64.7, 7]]) this.decal(n, x, y, .85);
    for (let x = 0; x < W; x += 1) { if (!(x >= SX0 && x < SX1)) this.kerb(x, ROAD0, 0); this.kerb(x, ROAD1, 1); } for (let y = 0; y < ROAD0; y++) { this.kerb(SX0, y, 2); this.kerb(SX1, y, 3); }
    for (const [x, s] of [[8, 0], [24, 0], [40, 0], [56, 0], [16, 1], [33, 1], [49, 1], [70, 1]]) { const y = s ? ROAD1 + .45 : ROAD0 - .45; this.prop(s ? 'lamppost_2' : 'lamppost_0', x, y); if (!after) { this.lights.push({ x, y: y + (s ? -1.1 : 1.1), f: 0, rad: 9, col: [1, .66, .32], pow: 1.25, street: 1, on: 0, both: 1 }); this.bulbs.push([x, y + (s ? -1.15 : 1.15), 5.45, this.lights.length - 1]); } }
    this.prop('postbox_0', 29.3, 27.7).prop('sign20_0', 59.4, 28.5).prop('shelter_0', 53, 27.6).prop('pole_0', 13.8, 36.6).prop('pole_0', 43, 36.6).prop('pole_0', 68.6, 36.6).prop('bench_0', 71.2, 26.2).prop('bench_0', 69.7, 12);
    this.spot('sit', 71, 26.2, 90, { seat: .05, ax: 71, ay: 27, pub: 1 }); this.spot('sit', 71.5, 26.2, 90, { seat: .05, ax: 71.5, ay: 27, pub: 1 }); this.spot('stand', 52.2, 28.2, 90, { pub: 1 }); this.spot('stand', 53.6, 28.3, 90, { pub: 1 }); this.spot('sit', 53, 27.35, 90, { seat: 0, ax: 53, ay: 28.1, pub: 1 });
    for (const [n, x, y] of [['oak1', 72, 20], ['maple', 74.5, 10], ['birch', 69.6, 5], ['pine', 75.5, 3], ['oak2', 3, 1.6], ['pine', 9, 1], ['birch', 15, 2.4], ['pine', 21, 1.4], ['oak1', 28, 2], ['maple', 36, 1.6], ['pine', 42, 2.3], ['oak2', 49, 1.2], ['birch', 55.5, 2.4], ['oak1', 5, 61], ['pine', 13, 60.2], ['oak2', 22, 61.4], ['maple', 30, 60.4], ['pine', 37, 61.6], ['oak1', 44, 60.6], ['birch', 52, 61], ['pine', 58, 60], ['oak2', 63, 61.6], ['maple', 71, 60.6], ['pine', 76, 58.4], ['oak1', 59.5, 52], ['birch', 61.5, 45]]) this.tree(n, x, y);
    for (let i = 0; i < 150; i++) { const a = r(), x = r() * W, y = a < .4 ? r() * 4 : a < .75 ? 58 + r() * 5 : r() * 26; if (a >= .75 && x < 70) continue; const n = r(); this.put(n < .7 ? `long${Math.floor(r() * 3)}_0` : n < .85 ? 'fern_0' : ['bushA_0', 'bushB_0', 'bushY_0'][Math.floor(r() * 3)], x, y); }
    for (let i = 0; i < 46; i++) this.decal('leaves' + (i & 1), r() * W, r() * H, .75);
    this.roof = 0;
  }
  kerb(x, y, s) { (this.kerbs ??= []).push([x, y, s]); }
  tree(n, x, y) { this.put(n + '_0', x, y); this.solid(x, y, .6, .6); this.trees.push([x, y, n === 'pine' ? 1.7 : n === 'apple' ? 1.5 : n === 'birch' ? 1.9 : n === 'deadtree' ? .5 : 2.5, n === 'pine' ? 6.8 : n === 'apple' ? 3.1 : 5.4, n === 'pine' ? 1 : 0]); }
  run(n, x0, y0, x1, y1, skip = [], h = 1) { // fence/hedge/wall between two points on the grid lines
    const v = x0 === x1; for (let k = v ? y0 : x0; k < (v ? y1 : x1); k++) { if (skip.some(([a, b]) => k >= a && k < b)) continue; const nm = Array.isArray(n) ? n[k % n.length] : n; this.put(nm + (v ? '_1' : '_0'), v ? x0 : k + .5, v ? k + .5 : y0); (v ? this.wallV : this.wallH)[0][(v ? k : y0) * (W + 1) + (v ? x0 : k)] ||= 4; this.boxes.push([v ? x0 : k + .5, v ? k + .5 : y0, v ? .16 : 1, v ? 1 : .16, h]); }
  }
  gardens() {
    const { r, after } = this, HED = ['hedgeA', 'hedgeB'], plots = [[2, 16], [16, 30], [30, 45], [45, 59], [1, 15], [15, 29], [29, 43], [43, 57], [64, 78]], cars = after ? [] : [['hatch', 0, 0], ['saloon', 1, 1], ['estate', 2, 2], 0, ['saloon', 4, 4], ['hatch', 5, 5], ['van', 6, 2], ['estate', 7, 7], ['hatch', 8, 3]];
    this.houses.forEach((h, i) => {
      const [x0, x1] = plots[i], N = i < 4, fy = N ? 27 : 37, hy = N ? h.y + h.d : h.y, dx = N ? h.x + h.w + (i === 1 ? .4 : .4) : h.x + h.w + .3, a = Math.min(fy, hy), b = Math.max(fy, hy), dw = Math.floor(dx), dr = [dw, Math.min(dw + 3, x1)];
      this.setTile(dr[0], N ? h.y + 1 : fy, dr[1], N ? fy : h.y + 7, i % 3 === 1 ? 'gravel' : i % 3 ? 'conc' : 'drive'); const px = Math.floor(h.front[0]); this.setTile(px, a, px + 1, b, 'patio');
      const by0 = N ? 4 : h.y + h.d, by1 = N ? h.y : 58; const pt = N ? by1 - 3 : by0; this.setTile(h.x + 1, pt, h.x + Math.min(h.w, 9), pt + 3, 'patio');
      const kind = [HED, 'lowwall', 'lowwall', HED, 'lowwall', HED, 'lowwall', HED, 'lowwall'][i]; this.run(kind, x0, fy, x1, fy, [[px, px + 1], dr], kind === 'lowwall' ? .8 : 1); if (x0 > 1) this.run(i % 2 ? HED : 'lowwall', x0, a, x0, b, [], .9);
      if (x0 > 1) this.run('fence', x0, by0, x0, by1, [], 1.6); if (N && i === 3) this.run('fence', x1, 4, x1, 27, [], 1.6); if (i === 7) this.run('fence', x1, h.y, x1, 58, [], 1.6); if (i === 8) this.run('fence', x0, 37, x0, 58, [], 1.6);
      if (N) this.run('fence', x0, 4, x1, 4, [[x0 + 6, x0 + 7]], 1.6); else this.run('fence', x0, 58, x1 > 77 ? 77 : x1, 58, [[x0 + 6, x0 + 7]], 1.6);
      if (cars[i]) { const [m, , c] = cars[i], cy = N ? h.y + h.d - .3 : 41; this.prop(m + '_' + (N ? 2 : 6), (dr[0] + dr[1]) / 2, N ? 22.6 : cy, { t: CARCOL[c] }); this.spot('tinker', dr[0] - .2, N ? 23.6 : cy, 0, { use: 1, house: i, out: 1 }); }
      const gx = q => x0 + 1 + q * (x1 - x0 - 2), gy = q => by0 + 1 + q * (by1 - by0 - 2);
      // back garden features
      const F = [() => { this.prop('shed_0', x0 + 2, by0 + 1.6); this.put('washline_0', x0 + 8, by0 + 2.6); this.spot('garden', x0 + 7.4, by0 + 3.4, 270, { use: 1, house: i, out: 1 }); }, () => { this.prop('tramp_0', x0 + 9.5, by0 + 2.2); this.prop('slide_0', x0 + 3.5, by0 + 2.6); this.put('ball_0', x0 + 6.3, by0 + 3.6); this.spot('play', x0 + 6.4, by0 + 3, 90, { house: i, out: 1 }); this.spot('play', x0 + 5.5, by0 + 2.2, 0, { house: i, out: 1 }); }, () => { this.prop('shed_1', x0 + 2, by1 - 2.2); this.tree('apple', x0 + 9, by0 + 2.4); }, () => { this.tree('apple', x0 + 4, by0 + 2.5); this.put('washline_0', x0 + 9, by0 + 3); }][i % 4]; F();
      const py = pt + 1.4; this.prop('parasol_0', h.x + 3, py); this.prop('chair_1', h.x + 2, py); this.prop('chair_3', h.x + 4, py); this.spot('sit', h.x + 2, py, 0, { seat: 0, house: i, out: 1, ax: h.x + 2, ay: py + .7 }); this.spot('sit', h.x + 4, py, 180, { seat: 0, house: i, out: 1, ax: h.x + 4, ay: py + .7 }); this.prop('bbq_0', h.x + 6, py - .3);
      // front garden planting
      const wy = N ? h.y + h.d + .45 : fy + .55; for (let x = x0 + .8; x < dr[0] - .3; x += .95) if (Math.abs(x - px - .5) > 1) this.put(['bushR_0', 'flA_0', 'bushA_0', 'flB_0', 'bushW_0', 'flC_0'][Math.floor(r() * 6)], x, wy + r() * .2);
      if (i === 0 || i === 6) this.tree('birch', x0 + 2.2, N ? 24 : 39.5); if (i === 3) this.tree('maple', x0 + 1.6, 24.4); this.spot('garden', px - 1.2, wy + (N ? .9 : .9), 270, { use: 1, house: i, out: 1 }); this.spot('stand', px + .5, N ? 26.4 : 37.6, N ? 90 : 270, { house: i, out: 1, gate: 1 });
      if (i === 5) this.put('sale_0', x0 + 1.4, fy + .8); const bx = dr[1] - .5, bsy = N ? h.y + 1.6 : h.y + 6; this.prop('binG_0', bx - .1, bsy).prop('binB_0', bx - .85, bsy); if (i % 2) this.prop('binR_0', bx - 1.6, bsy);
      for (let k = 0; k < 26; k++) { const x = gx(r()), y = r() < .6 ? gy(r()) : a + r() * (b - a), t = this.tile[Math.floor(y) * W + Math.floor(x)]; if (t === G.lawn || t === G.rough) this.put(after && r() < .75 ? `long${Math.floor(r() * 3)}_0` : `tuft${Math.floor(r() * 3)}_0`, x, y); }
      if (after) for (let k = 0; k < 30; k++) { const x = x0 + r() * (x1 - x0), y = r() < .5 ? gy(r()) : a + r() * (b - a), t = this.tile[Math.floor(y) * W + Math.floor(x)]; if (t === G.rough) this.put(`long${Math.floor(r() * 3)}_0`, x, y); }
    });
    if (!after) { this.prop('police_4', 67.4 + 5.6, 30.2 + 3); this.prop('saloon_2', 65.2, 14, { t: CARCOL[3] }); }
    // grass creeping over hard edges
    const soft = t => t === G.lawn || t === G.rough || t === G.meadow; for (let y = 1; y < H - 1; y++)for (let x = 1; x < W - 1; x++) { const t = this.tile[y * W + x]; if (soft(t) || this.roomAt[0][y * W + x] >= 0) continue; const f = after ? 1 : .8; if (soft(this.tile[(y - 1) * W + x])) this.decal(r() < .5 ? 'frS' : 'frS2', x + .5, y + .16, f); if (soft(this.tile[y * W + x - 1])) this.decal(r() < .5 ? 'frE' : 'frE2', x + .16, y + .5, f); if (soft(this.tile[(y + 1) * W + x])) this.decal('frN', x + .5, y + .84, f); if (soft(this.tile[y * W + x + 1])) this.decal('frW', x + .84, y + .5, f); }
  }
  aftermath() {
    const { r } = this, C = CARCOL, d = (...a) => this.decal(...a);
    this.prop('bus_4', 53, 32.9); this.prop('saloon_3', 45.2, 31.2, { t: C[1] }); this.prop('hatch_1', 28.6, 31.4, { t: C[0] }); this.prop('wreckA_5', 20.8, 32.4); this.prop('estate_7', 11, 30.8, { t: C[4] }); this.prop('wreckB_0', 69.5, 33.6); this.prop('police_1', 60.2, 31.4); this.prop('van_2', 63.2, 22, { t: C[5] }); this.prop('saloon_5', 64.4, 13, { t: C[3] }); this.prop('hatch_3', 15.2, 24.6, { t: C[7] }); this.prop('hatch_6', 42.6, 41.5, { t: C[2] });
    this.prop('barrier_1', 57, 29.9).prop('barrier_1', 57, 31.4); for (const [x, y] of [[57.3, 32.6], [58, 34.2], [56.8, 28.6], [62, 28.4]]) this.put('cone_0', x, y);
    this.prop('drum_0', 37.5, 28); this.lights.push({ x: 37.5, y: 28.1, f: 0, rad: 8, col: [1, .52, .18], pow: 1.25, fire: 1, on: 1 }); this.bulbs.push([37.5, 28, 1.05, this.lights.length - 1, 1]);
    for (const [n, x, y] of [['suitcase_0', 13.3, 28], ['suitcase_1', 43.2, 33.5], ['bags_0', 9.6, 27.9], ['bags_0', 34.4, 36], ['cartons_0', 26.2, 27.8], ['cartons_1', 47.8, 36], ['debris_0', 22.8, 31], ['debris_0', 61.8, 30.2], ['debris_0', 27, 30.3], ['bags_0', 58, 36.2], ['barric_0', 37.5, 21.9], ['suitcase_0', 70.5, 31.2]]) this.prop(n, x, y);
    d('skid', 25.6, 31, .9); d('skid', 8, 31.2, .8); d('skid', 48.8, 32.3, .9); for (const [n, x, y] of [['blood2', 30.6, 33], ['blood1', 14.3, 29.8], ['blood0', 47.4, 30.6], ['blood2', 60.2, 33.6], ['blood1', 38, 36], ['blood0', 21, 27.8], ['blood1', 66, 31.4], ['drag0', 33, 33.1], ['drag1', 14.2, 31.6], ['drag0', 64, 33.8], ['drag1', 38.2, 37.6], ['blood0', 24, 22.6], ['blood2', 9.6, 22.4], ['blood1', 51, 39.6], ['blood1', 20, 39.2]]) d(n, x, y, .95);
    for (let i = 0; i < 34; i++) d(['paper0', 'paper1', 'glass', 'dirt0', 'dirt1', 'leaves0', 'leaves1'][i % 7], r() * W, 27 + r() * 10, i % 7 > 2 && i % 7 < 5 ? .6 : .95);
    for (let i = 0; i < 60; i++) { const x = r() * W, y = r() < .5 ? ROAD0 - 2 + r() * 2.1 : ROAD1 - .1 + r() * 2.1; this.put(r() < .3 ? `long${Math.floor(r() * 3)}_0` : `tuft${Math.floor(r() * 3)}_0`, x, y); }
    this.houses.forEach(h => { if (!h.safe) for (let k = 0; k < 3; k++)d('blood' + k, h.x + 1 + r() * (h.w - 2), h.y + 1 + r() * (h.d - 2), .8); for (let k = 0; k < 2; k++)d('paper' + k, h.x + 1 + r() * (h.w - 2), h.y + 1 + r() * (h.d - 2), .9); });
    this.corpses = [[31, 33.2, 0, 0, 0], [14.6, 29.4, 1, 1, 1], [47, 30, 3, 0, 1], [60.6, 34, 5, 1, 0], [21.2, 27.5, 4, 0, 0], [66.4, 31.8, 2, 1, 1], [38.2, 35.6, 6, 0, 1], [24.2, 22.2, 7, 1, 0], [51.4, 39.4, 1, 0, 0]];
  }
  outskirts() { // woods and road beyond the playable map, scenery only
    const r = rng(9), M = 13, L = ['oak1', 'oak2', 'maple', 'birch', 'pine', 'pine']; this.outer = [];
    for (let y = -M; y < H + M; y++)for (let x = -M; x < W + M; x++) { if (x >= 0 && y >= 0 && x < W && y < H) continue; const cx = Math.min(W - 1, Math.max(0, x)), cy = Math.min(H - 1, Math.max(0, y)), t = this.tile[cy * W + cx], road = t === G.asphalt || t === G.pave; this.outer.push([x, y, road ? t : G.meadow]); if (road) continue; const front = y >= H || x >= W, q = r(); if (q < (front ? .05 : .17)) this.put(L[Math.floor(r() * 6)] + '_0', x + r(), y + r()); else if (q < .42) this.put(q < .3 ? `long${Math.floor(r() * 3)}_0` : ['fern_0', 'bushA_0', 'bushB_0', 'bushY_0'][Math.floor(r() * 4)], x + r(), y + r()); }
  }
  finish() {
    // merge lookups to instance buffers
    const N = Renderer.STRIDE, key = o => o.x + o.y + o.z * .8, mk = L => { const a = new Float32Array(L.length * N); L.forEach((o, i) => Renderer.put(a, i, this.sp(o.n), o.x, o.y, o.z, o.m, o.g, o.c, o.t, o.b)); return [a, L.length]; };
    this.outskirts();
    this.S.sort((a, b) => key(b) - key(a)); this.solids = mk(this.S); this.decals = mk(this.D); this.GL.sort((a, b) => key(a) - key(b)); this.glass = mk(this.GL);
    const v = []; const q = (x, y, z, l, g, up, x1 = x + 1, y1 = y + 1) => v.push(x, y, z, l, g, up, x1, y, z, l, g, up, x1, y1, z, l, g, up, x, y, z, l, g, up, x1, y1, z, l, g, up, x, y1, z, l, g, up);
    for (let y = 0; y < H; y++)for (let x = 0; x < W; x++)q(x, y, 0, this.tile[y * W + x], -1, 0); for (const [x, y, l] of this.outer) q(x, y, 0, l, -1, 0); for (const [x, y, l, h] of this.floors) q(x, y, FH, l, h, 1); const c = G.conc; // kerbs: 12 cm stone line
    for (const [x, y, s] of this.kerbs) { if (s === 0) q(x, y - .14, .012, c, -1, 0, x + 1, y); if (s === 1) q(x, y, .012, c, -1, 0, x + 1, y + .14); if (s === 2) q(x - .14, y, .012, c, -1, 0, x, y + 1); if (s === 3) q(x, y, .012, c, -1, 0, x + .14, y + 1); }
    this.groundArr = new Float32Array(v); for (const n of Object.keys(this.A.s)) if (/^(front|door)_|shadow/.test(n)) this.used.add(n); for (const n of ['hatch', 'saloon', 'estate']) for (const q of [0, 4]) this.used.add(n + '_' + q);
  }
}
