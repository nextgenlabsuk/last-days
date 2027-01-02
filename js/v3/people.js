// The close-up people for the 3D view: finer bodies, photographed skin, and the gear survivors pick up. Poses, outfits and
// hair are the same as overhead, so everyone stays who they were. Built by tools/bake/gritty.py
import { verts, tris } from '../figures.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), h = (id, k) => { const v = Math.sin(id * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
const need = async (f, how) => { const r = await fetch('view3d/' + f); if (!r.ok) throw new Error(f + ' ' + r.status); return how === 'json' ? r.json() : createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
export class Close {
  constructor(fig, small) { this.fig = fig; this.small = small; this.ready = false; this.out = 0; this.was = new Map(); this.cp = [0, 0, 0]; }
  async load() {
    const [J, wear, hair, skin] = await Promise.all([need('people.json', 'json'), need('wear.webp'), need('hair.webp'), need('skin.webp')]), raw = atob(J.z), by = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) by[i] = raw.charCodeAt(i); delete J.z;
    const buf = await new Response(new Blob([by]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), gl = this.fig.gl, K = gl.TEXTURE_2D_ARRAY, S = this.small ? 512 : 1024; this.B = [];
    for (const b of J.body) { this.B[b.k] = b.lod.map(l => ({ ...this.fig.vao(verts(buf, l.v, l.n), tris(buf, l.x, l.c)), o: l.o, h: l.h, g: l.g })); await new Promise(r => setTimeout(r)); }
    const cx = Object.assign(document.createElement('canvas'), { width: S, height: S }).getContext('2d', { willReadFrequently: true }), t = gl.createTexture(), bind = () => { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(K, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }; bind(); gl.texStorage3D(K, Math.log2(S) + 1, gl.RGBA8, S, S, 29);
    for (let i = 0; i < 29; i++) { const [im, n, c, k] = i < 11 ? [wear, 1024, 4, i] : i < 21 ? [hair, 512, 5, i - 11] : [skin, 1024, 4, i - 21]; cx.drawImage(im, k % c * n, (k / c | 0) * n, n, n, 0, 0, S, S); const d = cx.getImageData(0, 0, S, S).data; bind(); gl.texSubImage3D(K, 0, 0, 0, i, S, S, 1, gl.RGBA, gl.UNSIGNED_BYTE, d); await new Promise(r => setTimeout(r)); }
    bind(); gl.generateMipmap(K); const af = gl.getExtension('EXT_texture_filter_anisotropic'); if (af) gl.texParameterf(K, af.TEXTURE_MAX_ANISOTROPY_EXT, 4); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(K, a, b); for (const i of [wear, hair, skin]) i.close?.(); this.wt = t; this.ready = true;
  }
  /* how long this person has been living rough, in days. The dead stop counting */
  rough(p) { if (p.mil) return 4; const id = p.id || 0, dead = (p.zed || 0) >= .5; if (!dead) this.was.set(p.key, this.out); return dead ? this.was.get(p.key) ?? Math.min(this.out, h(id, 9) * 1.5) : this.out; }
  /* gear turns up bit by bit after the outbreak, and always the same pieces for the same person */
  gear(p, d) {
    if (d <= 0 || p.cut) return []; const id = p.id || 0, kid = p.yrs < 14 || p.k === 9 || p.k === 10, L = [], on = (k, n, chance, full) => { if (h(id, n) < chance * clamp(d / full)) L.push(k); }; if (p.mil) return ['glove', 'knee', 'rig', 'belt'];
    if (p.hero) { const day = (k, t) => { if (d > t) L.push(k); }; day('glove', .15); day('belt', .4); day('wrap', 1); day('knee', 2); if (p.pack > 1 || d > 4) L.push('rig'); return L; }
    on('mask', 1, .5, 2); if (kid) return L; on('glove', 2, .75, 2); on('wrap', 3, .4, 3); if (p.yrs > 72) return L; on('belt', 4, .7, 2); on('knee', 5, .45, 4); on('rig', 6, .5, 5); return L;
  }
  low(p) { return this.B[this.fig.B.indexOf(p.B)]?.[2] || p.B.lod[1]; }
  mesh(u, p) {
    const gl = this.fig.gl, d = Math.hypot(p.x - this.cp[0], p.y - this.cp[1]), b = this.B[this.fig.B.indexOf(p.B)], r = this.rough(p), m = b && b[p.hero || d < [1.6, 4, 7][this.gfx] ? 0 : d < [7, 12, 18][this.gfx] ? 1 : 2]; gl.uniform1f(u.uGrime, clamp(r / 6, 0, 1) * .85 + (r > 0 ? .15 : 0));
    const male = p.B.sex === 'male', age = p.yrs > 62 ? 2 : p.yrs > 36 ? 1 : 0; gl.uniform1f(u.uSkinL, m ? 21 + (male ? 0 : 4) + (p.dark ? 3 : age) : -1); if (!m) return this.fig.mesh(p.B.lod[1], p.id || 0, p.vest); let n = this.fig.mesh(m, p.id || 0, p.vest); if (m !== b[2]) for (const k of this.gear(p, r)) { const g = m.g[k]; if (g) { gl.drawElements(gl.TRIANGLES, g[1], gl.UNSIGNED_SHORT, g[0] * 2); n += g[1] / 3; } } return n;
  }
}
