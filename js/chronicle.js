// The record of what happened: every event, each person's own story, and the numbers hour by hour.
// Nothing here is written for effect. Every line is something the simulation did.
const FAM = ['Partner', 'Son', 'Daughter', 'Mother', 'Father', 'Brother', 'Sister', 'Grandchild', 'Gran', 'Grandad'];
const list = L => L.length < 2 ? L.join('') : `${L.slice(0, -1).join(', ')} and ${L.at(-1)}`, cap = s => s ? s[0].toUpperCase() + s.slice(1) : s, low = s => s[0].toLowerCase() + s.slice(1);
const STEMS = [[/^Buried/, / buried /], [/^(Bitten|Scratched)/, / bit | bitten /], [/^Chosen to lead/, / chosen to lead| taken over /], [/^Joined the group/, / joined the group/], [/^Traded/, / traded | gave /], [/^(Killed|Had to kill)/, / put down /], [/^(Became friends|Fell out)/, / become friends| fallen out/], [/^Boarded up the whole/, / boarded up/], [/^Agreed to stick/, / forming a group/], [/^Came down/, / come down with/], [/^Did it/, / achieved /], [/^Took .* arm off/, / arm off/], [/ took my arm off/, / arm off/], [/^Brought in the/, / harvested /], [/^Found .* meals/, / found food/], [/^Took in/, / taken in/], [/ took me in$/, / taken in/], [/^Walked out/, / fell out with/], [/^Saved/, / saved /], [/ let me in at/, / joined the group/], [/ dressed my wounds/, / treated /], [/proper burial/, / buried /], [/^Did not let/, / shut the door/], [/^(Took|Picked up) /, / took | picked up /]];
export class Chronicle {
  constructor(S, d) {
    this.S = S; this.ev = (d?.ev || []).map(([m, t, ids, big, x, y]) => ({ m, t, ids, big, x, y })); this.me = d?.me || {}; this.out = d?.out || {}; this.hist = d?.hist || []; this.from = d?.from ?? Math.floor(S.min); this.next = 0;
    if (!d) { for (const l of S.log) this.ev.push({ ...l }); for (const p of S.P) for (const m of p.mem) if (m.d >= .25 && m.w >= .45) this.note(p, m.t, m.w, m.q, m.k, m.d * 1440); if (this.ev.length) this.from = Math.min(this.from, this.ev[0].m); }
  }
  save() { return { ev: this.ev.map(e => [e.m, e.t, e.ids, e.big ? 1 : 0, e.x, e.y]), me: this.me, out: this.out, hist: this.hist, from: this.from }; }
  event(l) { const p = this.S.P?.[l.ids[0]]; if (p && !p.off) { l.x = +p.x.toFixed(1); l.y = +p.y.toFixed(1); } this.ev.push(l); if (this.ev.length > 2600) { const old = this.ev.slice(0, 900).filter(e => e.big || / dead| buried |leader|lead the/.test(e.t)); this.ev.splice(0, 900, ...old.slice(-600)); } }
  note(p, t, w, q, k, at = this.S.min) {
    t = t.replace(/(\S) A stranger/g, '$1 a stranger');
    if (w < .45) return; const L = this.me[p.id] ??= []; for (let i = L.length - 1; i >= 0 && at - L[i][0] < 720; i--) if (L[i][1] === t) return;
    L.push([Math.floor(at), t, k || '', +w.toFixed(2), q ?? -1]); if (L.length > 70) { let j = 0, lo = 9; for (let i = 0; i < L.length - 8; i++) if (L[i][3] < lo) { lo = L[i][3]; j = i; } L.splice(j, 1); }
  }
  end(p, why) { this.out[p.id] ??= [Math.floor(this.S.min), why, p.off?.left ? 1 : 0]; }
  /* once a sim-hour: a line in the table, and who has gone since */
  sync() { for (const p of this.S.P) if (p.off?.dead && !this.out[p.id]) this.out[p.id] = [Math.floor(p.off.t ?? this.S.min), p.off.why, 0]; const c = this.S.ob.count(), r = [Math.floor(this.S.min), c.alive, c.undead, c.dead, c.left]; return this.hist.at(-1)?.[0] === r[0] ? this.hist : [...this.hist, r]; }
  tick() {
    const S = this.S; if (S.min < this.next) return; this.next = Math.floor(S.min / 60) * 60 + 60; for (const p of S.P) { if (p.off?.dead || p.off?.left) { if (!this.out[p.id] || p.off.dead && this.out[p.id][2]) { if (p.off.left) this.note(p, p.off.why === 'Cut off out of town' ? 'Was out of town when the roads closed' : p.off.why, 1, -1, 'good'); this.out[p.id] = [Math.floor(p.off.t ?? S.min), p.off.why, p.off.left ? 1 : 0]; } } else if (this.out[p.id]) delete this.out[p.id]; }
    const c = S.ob.count(); this.hist.push([Math.floor(S.min), c.alive, c.undead, c.dead, c.left]); if (this.hist.length > 900) this.hist = this.hist.filter((h, i) => i > 450 || i % 2 === 0);
  }
  /* ---- one person's story */
  own(p, t) { // the town's line about someone, turned into their own
    if (!t.startsWith(p.name)) return t; let s = t.slice(p.name.length); const d = s.match(/^, \d+, is dead\. (.*)$/); if (d) return d[1]; if (/^( and|,)/.test(s)) return t; s = s.replace(/^ is the first to die\. /, ' was the first in town to die. ').replace(/^ died, and then got/, ' got').replace(/^ has taken /, ' took ').replace(/^ has come /, ' came ').replace(/^ has /, ' ').replace(/^ is (?=\w+ing )/, ' ').replace(/^ got a missing arm/, ' lost an arm'); return s[0] === ' ' ? cap(s.trim()) : t;
  }
  journal(p) {
    const E = this.ev.filter(e => e.ids?.includes(p.id)), L = E.map(e => ({ m: e.m, t: this.own(p, e.t), big: e.big, k: / dead|Died|bit |bitten|got back up|Got back up/.test(e.t) ? 'bad' : '', x: e.x, y: e.y, who: e.ids.find(i => i !== p.id && i >= 0) }));
    for (const [m, t, k, w, q] of this.me[p.id] || []) { if (/^Keeps a /.test(t)) continue; const st = STEMS.find(s => s[0].test(t)); if (st && E.some(e => Math.abs(e.m - m) < 6 && st[1].test(e.t))) continue; L.push({ m, t, k, big: w >= .95, who: q }); }
    L.sort((a, b) => a.m - b.m); let lost = 0; const out = []; for (const e of L) if (/^Could not find/.test(e.t) && ++lost > 3) continue; else if (!out.some(o => o.t === e.t && e.m - o.m < (/^(Could not|Boarded|Found food|Shut)/.test(e.t) ? 1e9 : 4320))) out.push(e); return out;
  }
  bio(p) {
    const S = this.S, H = S.w.homes[p.home0 ?? p.home], kin = Object.entries(p.rel).filter(([, r]) => FAM.includes(r.tag)).map(([i, r]) => [S.P[i], r]).filter(([q]) => q && (q.home0 ?? q.home) === (p.home0 ?? p.home)).map(([q, r]) => `${({ Son: 'son', Daughter: 'daughter' }[r.tag] || r.tag.toLowerCase())} ${q.first}`), he = p.sex === 'm' ? 'He' : 'She', past = !!(p.off?.dead || p.off?.left), job = p.job?.t || '';
    const s = [`${p.name}, ${p.age}, ${/^(GP|Alder|PC)/.test(job) ? job : low(job || 'resident')}. ${p.from ? `Came from ${p.from} on day ${Math.floor(p.came / 1440) + 1}` : `${past || S.ob.crisis >= 2 ? 'Home was' : 'Lives at'} ${H.addr}`}${kin.length ? ` with ${list(kin.slice(0, 5))}` : ', alone'}.`], o = this.out[p.id], day = m => Math.floor(m / 1440) + 1, st = S.ob.started ? S.ob.first?.infection : null, g = S.ob.groupOf?.(p), n = (S.ob.graves || []).filter(q => q.by === p.id).length;
    if (p.kills) s.push(`${he} ${past ? 'put' : 'has put'} down ${p.kills} of the dead.`); if (n) s.push(`${he} ${past ? 'dug' : 'has dug'} ${n} grave${n > 1 ? 's' : ''}.`); if (g && !past) s.push(`${he} ${g.lead === p.id ? 'leads' : 'belongs to'} ${S.ob.gname(g)}.`);
    if (p.off?.dead && o) { const gr = (S.ob.graves || []).find(q => q.who === p.id), z = S.ob.zeds.some(z => z.who === p.id); s.push(`${he} died on day ${day(o[0])}. ${o[1]}.`); if (z) s.push(`${he} is still walking.`); else if (gr) s.push(`Buried by ${S.P[gr.by]?.name || 'someone'} on day ${day(gr.m)}.`); } else if (p.off?.left && o) s.push(`${he} got out on day ${day(o[0])}. ${o[1]}.`); else if (S.ob.crisis >= 2) s.push(p.inf ? `${he} is infected.` : `Still alive on day ${S.day + 1}.`);
    return s.join(' ');
  }
  /* people whose stories have the most in them */
  best(n = 14) { const S = this.S; return S.P.map(p => { let v = (p.kills || 0) * 1.5; for (const e of this.me[p.id] || []) v += e[3] ** 3; for (const e of this.ev) if (e.ids?.includes(p.id)) v += e.big ? 1.6 : .35; return [p, v]; }).filter(q => q[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, n).map(q => q[0]); }
  /* ---- the town */
  at(m) { let r = null; for (const h of this.hist) { if (h[0] > m) break; r = h; } return r; }
  diary() {
    const S = this.S, days = []; for (let d = 0; d <= S.day; d++) { const a = d * 1440, b = a + 1440; let E = this.ev.filter(e => e.m >= a && e.m < b); if (!E.length && b <= this.from) continue; const h0 = this.at(a) || this.hist.find(h => h[0] >= a && h[0] < b), h1 = this.at(b - 1), num = re => E.filter(e => re.test(e.t)).length, bits = [], add = (n, one, many) => { if (n) bits.push(`${n} ${n > 1 ? many : one}`); }; add(S.P.filter(p => p.came >= a && p.came < b).length, 'person came in from another town', 'people came in from other towns');
      add(num(/, is dead\.|is the first to die/), 'person died', 'people died'); add(num(/ got back up/), 'got back up', 'got back up'); add(num(/ put down /), 'was put down', 'were put down'); add(num(/ buried /), 'was buried', 'were buried'); const gone = h0 && h1 ? h1[4] - h0[4] : 0; if (gone > 0) add(gone, 'left town', 'left town');
      const row = new Set(); E = E.filter(e => { if (!/ argued about /.test(e.t)) return true; const k = [...e.ids].sort().join(); return !row.has(k) && row.add(k); }); const dull = / buried | put down | got back up|come down with|shut the door|broke down|came through|Could not/, keep = E.filter(e => e.big || !dull.test(e.t)), big = keep.length > 70 ? keep.filter((e, i) => e.big || i > keep.length - 30) : keep;
      days.push({ d, alive: d === S.day && S.ob.count ? S.ob.count().alive : h1?.[1], now: d === S.day, bits, big }); } return days;
  }
  causes() { const c = {}; for (const [i, [, why, left]] of Object.entries(this.out)) { if (left) continue; const k = /infection|Turned|Put down/.test(why) ? 'Infection' : /arved|unger/.test(why) ? 'Hunger' : /thirst/i.test(why) ? 'Thirst' : /blood|wound|Bled/i.test(why) ? 'Wounds' : /out of town/.test(why) ? 'Out of town' : /^(Killed|Shot|Beaten|Stabbed) .*by /.test(why) ? (this.byDead(why) ? 'Killed by the dead' : 'Killed by people') : why; c[k] = (c[k] || 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1]); }
  byDead(why) { const n = why.split(' by ')[1]; const p = this.S.P.find(q => q.name === n); return !p || !!p.off?.dead && !/in the raid|fight/.test(why); }
  records() {
    const S = this.S, O = S.ob, P = S.P, top = f => P.reduce((a, p) => { const v = f(p) || 0; return v > (a?.[1] || 0) ? [p, v] : a; }, null), R = [], add = (k, q, t) => { if (q) R.push({ k, id: q[0].id, n: q[0].name, t }); }; if (O.zero >= 0) add('First bitten', [P[O.zero]], `day ${Math.floor((O.first.infection ?? 0) / 1440) + 1}`); const k = top(p => p.kills); add('Put down the most dead', k, k && `${k[1]}`); const by = {}; for (const g of O.graves || []) by[g.by] = (by[g.by] || 0) + 1; const d = top(p => by[p.id]); add('Dug the most graves', d, d && `${d[1]}`);
    const f = top(p => Object.values(p.rel).filter(r => r.v > .5 && !FAM.includes(r.tag)).length); add('Most close friends', f, f && `${f[1]}`); const s = top(p => p.off || !O.started ? 0 : Object.values(p.rel).length && (this.me[p.id] || []).filter(e => /^(Bitten|Scratched|Survived)/.test(e[1])).length); add('Still alive after the most bites and scratches', s, s && `${s[1]} time${s?.[1] > 1 ? 's' : ''}`); return R;
  }
}
