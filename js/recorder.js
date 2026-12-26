// Records the picture (never the buttons) to a video file, with the town's sound and music, on the device itself.
export const SHAPES = { full: 0, '16:9': 16 / 9, '9:16': 9 / 16, '2.39': 2.39 };
/* the part of the screen a shape uses, in canvas pixels */
export function crop(w, h, shape) { const r = SHAPES[shape]; if (!r) return [0, 0, w, h]; let cw = w, ch = w / r; if (ch > h) { ch = h; cw = h * r; } return [(w - cw) / 2, (h - ch) / 2, cw, ch]; }
/* a name or an event across the bottom of the frame; the same drawing is used on screen and in the video */
export function caption(g, W, H, c, alpha) {
  if (!c || alpha <= 0) return; const u = Math.min(W, H * .9) / 390, fs = 21 * u, max = W * .88, F = (w, s) => `${w} ${s}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.save(); g.globalAlpha = alpha; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 6 * u; g.shadowOffsetY = u;
  g.font = F(600, fs); const L = []; let l = ''; for (const w of c.t.split(' ')) { if (l && g.measureText(l + ' ' + w).width > max) { L.push(l); l = w; } else l = l ? l + ' ' + w : w; } L.push(l); let y = H - H * .055 - (L.length - 1) * fs * 1.15; const x = W * .06; if (c.s) { g.font = F(500, 14.5 * u); g.fillStyle = '#c9c2a4'; g.fillText(c.s, x, y - fs * 1.1); } g.font = F(600, fs); g.fillStyle = '#f2eee0'; for (const q of L) { g.fillText(q, x, y); y += fs * 1.15; } g.restore();
}
export class Recorder {
  static get ok() { return typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream; }
  start(cv, shape, snd, mus, rate = 12e6) {
    const [, , w, h] = crop(cv.width, cv.height, shape), k = Math.min(1920 / Math.max(w, h), Math.max(1, 1280 / Math.max(w, h))); this.shape = shape; const c = this.c = document.createElement('canvas'); c.width = Math.round(w * k / 2) * 2; c.height = Math.round(h * k / 2) * 2; this.g = c.getContext('2d', { alpha: false }); this.g.imageSmoothingQuality = 'high'; const s = c.captureStream(30);
    this.off = []; const ctx = snd.ctx; if (ctx?.state === 'running' && ctx.createMediaStreamDestination) { const d = ctx.createMediaStreamDestination(); for (const n of [snd.master, mus.lim]) if (n) { n.connect(d); this.off.push(() => { try { n.disconnect(d); } catch { } }); } for (const t of d.stream.getAudioTracks()) s.addTrack(t); }
    const type = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find(t => MediaRecorder.isTypeSupported?.(t)); this.parts = []; this.stream = s; const m = this.m = new MediaRecorder(s, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: rate, audioBitsPerSecond: 16e4 }); m.ondataavailable = e => { if (e.data?.size) this.parts.push(e.data); }; m.start(1000); this.t0 = performance.now(); this.on = true;
  }
  get secs() { return this.on ? (performance.now() - this.t0) / 1000 : 0; }
  /* lift: brightens a night scene, which a phone feed would otherwise show as black.
     over: a canvas of words the same size as the video, drawn on top */
  frame(cv, cap, alpha, over, lift) { if (!this.on) return; const [x, y, w, h] = crop(cv.width, cv.height, this.shape), { c, g } = this; g.drawImage(cv, x, y, w, h, 0, 0, c.width, c.height); if (lift) { g.globalCompositeOperation = 'color-dodge'; g.fillStyle = `rgb(${lift},${lift},${lift})`; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; } caption(g, c.width, c.height, cap, alpha); if (over) g.drawImage(over, 0, 0, c.width, c.height); }
  stop() { return new Promise((res, rej) => { if (!this.on) return res(null); this.on = false; const m = this.m, end = () => { this.off.forEach(f => f()); this.stream.getTracks().forEach(t => t.stop()); const type = (m.mimeType || this.parts[0]?.type || 'video/mp4').split(';')[0]; res(this.parts.length ? new File(this.parts, `alder-road-outbreak.${type.includes('mp4') ? 'mp4' : 'webm'}`, { type }) : null); this.parts = []; }; m.onstop = end; m.onerror = e => rej(e.error || e); m.state === 'inactive' ? end() : m.stop(); }); }
}
