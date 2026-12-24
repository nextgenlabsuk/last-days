// The start menu's track. It plays only while the menu is open, and hands over to the game's own score.
const SRC = 'audio/menu.mp3';
export class Theme {
  constructor() { this.want = false; this.g = 0; this.goal = 0; }
  load() { if (this.el || this.busy) return; this.busy = 1; fetch(SRC).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => { const e = this.el = new Audio(); e.loop = true; e.playsInline = true; e.onerror = () => { e.onerror = null; if (e.src.startsWith('blob:')) { e.src = SRC; this.held = 0; this.play(); } }; e.src = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' })); this.play(); }).catch(() => { this.busy = 0; this.again = performance.now() + 15e3; }); }
  /* phones only allow a first play straight after a touch, so this is also called from one */
  play() { const e = this.el; if (!e || !this.want || !e.paused || this.held) return; this.held = 1; e.play().then(() => { this.held = 0; if (!this.want && this.g < .01) e.pause(); }, () => { this.held = 0; this.wait = performance.now() + 1500; }); }
  /* ctx: the game's sound output once it is running. level: 0 when the menu is shut or the sound is off */
  update(ctx, level) {
    this.want = level > 0; if (this.want && ctx) { if (!this.el && !this.busy && !(this.again > performance.now())) this.load(); if (this.el && !this.v) { const s = ctx.createMediaElementSource(this.el), v = this.v = ctx.createGain(); v.gain.value = 0; s.connect(v); v.connect(ctx.destination); } if (!(this.wait > performance.now())) this.play(); }
    if (!this.v) return; const T = ctx.currentTime; if (level !== this.goal) { this.goal = level; this.v.gain.cancelScheduledValues(T); this.v.gain.setTargetAtTime(level, T, level ? 1.1 : .55); this.off = level ? 0 : T + 3; } if (this.off && T > this.off) { this.off = 0; this.el.pause(); this.el.currentTime = 0; }
  }
}
