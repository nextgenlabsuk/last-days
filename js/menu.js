// The start menu and the settings sheet. main.js supplies what the buttons do.
import { RULES, PRESETS, tidy, same, presetOf } from './rules.js';
const $ = s => document.querySelector(s);
export class Menu {
  constructor(o) { Object.assign(this, o); this.mode = 'new'; this.fresh = false; // o: rules() -> current choices, town() -> {day, alive} or null, resume, start(rules, fresh), live(rules), sound(toggle) -> bool
    $('#mgo').onclick = () => this.town() ? this.resume() : this.start(this.pick(), false); $('#mnew').onclick = () => this.sheet('new'); $('#mset').onclick = () => this.sheet(this.town() ? 'live' : 'first'); $('#msnd').onclick = () => { this.sound(true); this.paint(); };
    $('#sx').onclick = () => this.close(); $('#sgo').onclick = () => { if (this.mode === 'live') return this.close(); if (this.mode === 'first') { this.keep(this.q); return this.close(); } $('#setup').hidden = true; this.start(this.q, this.fresh); };
    $('#sbody').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) { const keep = this.q; this.q = tidy(PRESETS[+b.dataset.p][2]); if (this.mode === 'live') for (const r of RULES) if (r.new) this.q[r.k] = keep[r.k]; } else if (b.dataset.who) this.fresh = b.dataset.who === '1'; else this.q = { ...this.q, [b.dataset.k]: +b.dataset.i }; if (this.mode === 'live') this.live(this.q); this.draw(); };
  }
  show() { $('#load').hidden = false; requestAnimationFrame(() => $('#load').classList.remove('gone')); $('#load').classList.add('ready'); this.paint(); }
  hide() { const L = $('#load'); L.classList.add('gone'); setTimeout(() => { if (L.classList.contains('gone')) L.hidden = true; }, 500); }
  paint() { const t = this.town(), g = $('#mgo'); g.firstChild.data = t ? 'Continue' : 'Start simulation'; g.lastChild.textContent = t ? `Day ${t.day}, ${t.alive} alive` : ''; $('#mnew').hidden = !t; $('#mset').lastChild.textContent = presetOf(t ? this.rules() : this.pick()); $('#msnd').lastChild.textContent = this.sound() ? 'On' : 'Off'; }
  sheet(mode) { this.mode = mode; this.fresh = false; this.q = { ...(mode === 'live' ? this.rules() : this.pick()) }; $('#setup').hidden = false; $('#setup').classList.toggle('live', mode !== 'new'); this.draw(); $('#sbody').scrollTop = 0; }
  close() { $('#setup').hidden = true; this.paint(); }
  draw() {
    const { q, mode } = this, live = mode === 'live', L = RULES.filter(r => !live || !r.new), on = p => live ? L.every(r => tidy(p[2])[r.k] === q[r.k]) : same(q, tidy(p[2])), P = PRESETS.map((p, i) => [p, i]).filter(([p]) => !live || !('start' in p[2] && Object.keys(p[2]).length === 1)), cur = P.find(([p]) => on(p)), t = this.town(); let g = '';
    $('#stitle').textContent = mode === 'new' ? 'New simulation' : 'Settings'; const top = $('#sbody').scrollTop;
    $('#sbody').innerHTML = `<div class="pre">${P.map(([p, i]) => `<button data-p="${i}" aria-pressed="${cur?.[1] === i}">${p[0]}</button>`).join('')}</div><p class="pnote">${cur ? cur[0][1] : 'Your own mix.'}</p>` + L.map(r => { const h = r.g !== g ? `<h3>${g = r.g}</h3>` : ''; return `${h}<div class="rule"><b>${r.n}</b><span>${r.o[q[r.k]][2]}</span><div class="opt" role="group" aria-label="${r.n}">${r.o.map((o, i) => `<button data-k="${r.k}" data-i="${i}" aria-pressed="${i === q[r.k]}">${o[0]}</button>`).join('')}</div></div>`; }).join('') + (mode === 'new' ? `<div class="rule"><b>Residents</b><span>${this.fresh ? 'New names, families and jobs' : 'The people you already know'}</span><div class="opt"><button data-who="0" aria-pressed="${!this.fresh}">Same people</button><button data-who="1" aria-pressed="${this.fresh}">New people</button></div></div>` : live ? '<p class="pnote">Changes apply straight away. First bites, first cases, food and guns are chosen when a simulation starts.</p>' : '');
    $('#sbody').scrollTop = top; $('#sgo').textContent = mode === 'new' ? 'Start simulation' : 'Done'; const w = $('#swarn'); w.hidden = !(mode === 'new' && t); w.textContent = t ? `This replaces your town on day ${t.day}.` : '';
  }
}
