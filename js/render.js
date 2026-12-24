// WebGL2 sprite renderer. Every sprite carries baked normals and per-pixel depth, so
// people, furniture, cars and trees occlude each other correctly and take real light.
export const TX = 64, TY = 32, ZP = 78.384;
export const toScreen = (x, y, z = 0) => [(x - y) * TX, (x + y) * TY - z * ZP];
export const toWorld = (sx, sy, z = 0) => { const s = (sy + z * ZP) / TY, d = sx / TX; return [(s + d) / 2, (s - d) / 2]; };
export const MODE = { SOLID: 0, PERSON: 1, FLAT: 2, DECAL: 3, GLASS: 4, GLOW: 5, SHADE: 6 };
const STRIDE = 21;

export const COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
uniform vec2 uCam, uView; uniform float uScale; uniform vec4 uHouse[64]; uniform vec4 uHouse2[64];`;
export const LIGHT = `
uniform sampler2D uLight, uShadow; uniform vec2 uMap; uniform vec3 uSunDir, uSunCol, uSky, uBounce; uniform float uWet, uTime, uDecay; uniform vec4 uCar[6]; uniform float uCarN;
const vec3 R=vec3(.70711,-.70711,0.), U=vec3(-.35355,-.35355,.86603), V=vec3(.61237,.61237,.5);
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float edge(vec2 p){ vec2 e=min(p+13.,uMap+13.-p); return smoothstep(0.,10.,min(e.x,e.y)); }
vec3 shade(vec3 alb, vec3 p, vec3 n, float wrap){
  vec2 q=p.xy+n.xy*.32; float up=step(2.46,p.z);
  vec2 lu=clamp(q/uMap,.002,.998); vec4 L=texture(uLight,vec2(lu.x,(lu.y+up)*.5));
  float above=smoothstep(4.95,5.1,p.z); L=mix(L,vec4(L.rgb*.15,1.),above);
  float S=texture(uShadow,lu).r*10.; float sh=smoothstep(-.12,.35,p.z+.12-S);
  float nd=max((dot(n,uSunDir)+wrap)/(1.+wrap),0.);
  vec3 lit=uSunCol*nd*sh*smoothstep(.75,.95,L.a)+uSky*L.a*(.72+.28*n.z)+uBounce*(1.-.6*n.z)*L.a;
  lit+=L.rgb*2.4*(.8+.2*n.z);
  for(int i=0;i<6;i++){ if(float(i)>=uCarN) break; vec2 d=p.xy-uCar[i].xy; float f=dot(d,uCar[i].zw), s=abs(d.x*uCar[i].w-d.y*uCar[i].z), w=.75+f*.34; if(f>0.&&f<8.&&s<w&&L.a>.55) lit+=vec3(1.,.93,.75)*1.5*(1.-f/8.)*(1.-s/w)*(1.-smoothstep(1.,2.4,p.z)); }
  return alb*lit*edge(p.xy);
}`;
const VS = COMMON + `
layout(location=0) in vec2 aQ; layout(location=1) in vec3 iPos; layout(location=2) in vec4 iRect; layout(location=3) in vec4 iOff;
layout(location=4) in vec4 iMisc; layout(location=5) in vec4 iTint; layout(location=6) in vec2 iExt;
out vec2 vUV, vSP; flat out float vPage, vMode, vCut, vFade; flat out vec4 vTint; flat out vec3 vD, vPos; flat out vec2 vExt;
void main(){
  vec3 p=iPos; int g=int(iMisc.y); vec4 H=g>=0?uHouse[g]:vec4(9.,9.,1.,1.); vec4 H2=g>=0?uHouse2[g]:vec4(0.); int c=int(iMisc.z);
  float cut=99., vis=1.;                         // H = ground cut height, upper cut height, upper shown, roof shown
  if(c==1) cut=H.x; else if(c==2) vis=H.z; else if(c==3){cut=2.5+H.y;vis=H.z;} else if(c==4) vis=H.w;
  else if(c==6){p.z=H.x; vis=(H.x>2.48&&H.z>.02)?0.:1.;} else if(c==7) vis=H.z>.02?0.:1.;
  else if(c==8){p.z=2.5+H.y; vis=(H.y>2.48&&H.w>.02)?0.:H.z;} else if(c==9) vis=H.w>.02?0.:H.z;
  vec2 a=vec2((p.x-p.y)*64.,(p.x+p.y)*32.-p.z*78.384);
  vec2 sz=iRect.zw, s=a-iOff.xy*iExt.x+aQ*sz*iExt.x;
  vUV=iRect.xy+aQ*sz; vSP=s; vPage=iMisc.w; vMode=iMisc.x; vTint=iTint; vCut=cut; vFade=vis; vPos=p; vExt=vec2(iExt.y,H2.x);
  if(iMisc.x==4.) vExt.y=p.z>2.4?H2.y:H2.x;
  vD=vec3(.61237*(p.x+p.y)+.5*p.z,iOff.zw);
  vec2 ndc=(s-uCam)*uScale/uView*2.; gl_Position=vis<.01?vec4(9.):vec4(ndc.x,-ndc.y,0.,1.);
}`;
const FS = COMMON + LIGHT + `
uniform sampler2DArray uCol, uAux; uniform vec2 uAtlas; uniform vec3 uGlassDay;
in vec2 vUV, vSP; flat in float vPage, vMode, vCut, vFade; flat in vec4 vTint; flat in vec3 vD, vPos; flat in vec2 vExt; out vec4 o;
void main(){
  vec2 uv=vUV/uAtlas; vec4 c; vec3 n,p; float D; int m=int(vMode+.5);
  if(vFade<.99){ivec2 q=ivec2(gl_FragCoord.xy)&3; float b=float((q.x*7+q.y*5+(q.x^q.y)*3)&15)/16.; if(b>=vFade) discard;}
  if(m==5){ vec2 q=(vSP-vec2((vPos.x-vPos.y)*64.,(vPos.x+vPos.y)*32.-vPos.z*78.384))/vTint.w; float r=length(q); o=vec4(vTint.rgb*pow(max(0.,1.-r),2.2),0.); gl_FragDepth=1.-(vD.x+vExt.x+20.)/260.; return; }
  c=texture(uCol,vec3(uv,vPage));
  if(m==3){ if(c.a<.01) discard; float s=(vSP.y+vPos.z*78.384)/32.; p=vec3((s+vSP.x/64.)*.5,(s-vSP.x/64.)*.5,vPos.z); o=vec4(shade(c.rgb*vTint.rgb,p,vec3(0,0,1),0.),c.a*vTint.a); gl_FragDepth=1.-(.61237*s+.5*vPos.z+.03+20.)/260.; return; }
  if(c.a<.5) discard;
  ivec3 tx=ivec3(ivec2(vUV),int(vPage+.5)); vec3 a=texelFetch(uAux,tx,0).rgb; if(uScale<.8) a=texture(uAux,vec3(uv,vPage)).rgb; D=vD.x+mix(vD.y,vD.z,a.b);
  float s=(vSP.y+156.767*D)/128.; p=vec3((s+vSP.x/64.)*.5,(s-vSP.x/64.)*.5,2.*(D-.61237*s));
  if(p.z>vCut) discard;
  vec2 e=(uScale>1.05?texture(uAux,vec3(uv,vPage)).rg:a.rg)*2.-1.; n=normalize(R*e.x+U*e.y+V*sqrt(max(0.,1.-dot(e,e))));
  gl_FragDepth=1.-(D+vExt.x+20.)/260.;
  if(m==4){ float g=vn(vec2(vSP.x*.02+vSP.y*.05,vSP.y*.012)); vec3 day=uGlassDay*(.55+.75*smoothstep(.45,.62,g)); vec3 warm=vec3(1.,.70,.36)*vExt.y; o=vec4(day*.55+warm*.62,mix(.42,.72,min(1.,vExt.y*1.4))); return; }
  float ta=uScale>1.05?texelFetch(uCol,tx,0).a:c.a, t=smoothstep(.72,.8,ta)*(1.-smoothstep(.84,.95,ta)); vec3 alb=mix(c.rgb,c.rgb*vTint.rgb*1.22,t);
  if(vTint.a>0.&&m==0) alb*=mix(vec3(1.),vTint.rgb,(1.-t)*vTint.a);
  alb=mix(alb,alb*mix(vec3(.82,.80,.74),vec3(1.02),vn(p.xy*1.7+p.z*2.3)),uDecay*.8);
  alb*=1.-uWet*.18*max(n.z,0.);
  o=vec4(shade(alb,p,n,.12),1.);
}`;
const GVS = COMMON + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aM; out vec2 vSP; out vec3 vP; flat out float vL, vFade;
void main(){ vP=aP; vL=aM.x; int g=int(aM.y); vFade=g<0?1.:aM.z>1.5?uHouse[g].w:aM.z>.5?uHouse[g].z:1.; vSP=vec2((aP.x-aP.y)*64.,(aP.x+aP.y)*32.-aP.z*78.384); vec2 n=(vSP-uCam)*uScale/uView*2.; gl_Position=vFade<.01?vec4(9.):vec4(n.x,-n.y,0.,1.); }`;
const GFS = COMMON + LIGHT + `
uniform sampler2DArray uGround; in vec2 vSP; in vec3 vP; flat in float vL, vFade; out vec4 o;
void main(){
  if(vFade<.99){ivec2 q=ivec2(gl_FragCoord.xy)&3; float b=float((q.x*7+q.y*5+(q.x^q.y)*3)&15)/16.; if(b>=vFade) discard;}
  if(vL>95.){ float d=1.-(.61237*(vP.x+vP.y)+.5*vP.z+20.)/260.; gl_FragDepth=d; vec3 g=vec3(vP.xy,0.); vec4 L=texture(uLight,vec2(clamp(g.x/uMap.x,.002,.998),clamp(g.y/uMap.y,.002,.998)*.5));
    if(vL>98.5){ // the river: slow current, broken sky, lamps stretched across the ripples
      vec2 w=vP.xy; float t=uTime, a=vn(w*vec2(.55,1.5)+vec2(-t*.22,0.)), b=vn(w*vec2(1.7,4.6)+vec2(-t*.55,t*.06)), c2=vn(w*vec2(4.5,11.)+vec2(-t*1.1,-t*.1)); float r=a*.45+b*.35+c2*.2, bank=min(w.y-112.,126.-w.y);
      vec3 n=normalize(vec3((b-.5)*.55+(c2-.5)*.4,(a-.5)*.5+(c2-.5)*.5,1.)); vec3 col=shade(mix(vec3(.075,.105,.095),vec3(.125,.145,.105),smoothstep(.0,3.5,3.5-bank)*.6+a*.4)*(.86+.28*b),g,vec3(0,0,1),0.);
      float s=smoothstep(.30,.86,r); col+=uSky*vec3(.92,1.,1.04)*(.07+.20*s+.10*smoothstep(.60,.80,c2*.55+b*.45)); vec3 h=normalize(V+uSunDir); col+=uSunCol*pow(max(dot(n,h),0.),90.)*1.6*smoothstep(.7,.95,L.a); float ls=0.; vec3 lm=vec3(0.); for(int i=0;i<4;i++){ vec2 q=w-vec2(1.,1.)*(float(i)*.8-.4)+vec2((b-.5)*1.6,0.); lm+=texture(uLight,vec2(q.x/uMap.x,q.y/uMap.y*.5)).rgb; } col+=lm*.10*(.35+1.6*smoothstep(.45,.7,b*.6+c2*.4));
      col+=(uSky+L.rgb)*.22*smoothstep(.16,.0,bank-.10*a)*smoothstep(.35,.6,c2); if(uWet>.3){ vec2 rc=floor(w*2.2), rf=fract(w*2.2)-.5; float ph=fract(t*1.3+h21(rc)*7.), rr=length(rf-(h21(rc+3.)-.5)*.5); col+=uSky*.35*uWet*smoothstep(.05,.0,abs(rr-ph*.45))*(1.-ph); } o=vec4(col*edge(clamp(w,vec2(-12.),uMap+12.)),1.); return; }
    float u=vL>97.5||vL<96.5?vP.y:vP.x, z=vP.z; vec2 bk=vec2(u*1.1+step(.5,fract(z*1.67))*.5,z*3.33); vec2 f=fract(bk); float m=smoothstep(.0,.05,f.x)*smoothstep(1.,.95,f.x)*smoothstep(.0,.1,f.y)*smoothstep(1.,.9,f.y); vec3 al=mix(vec3(.13,.12,.11),vec3(.33,.31,.27)*(.78+.4*h21(floor(bk))),m);
    if(vL<96.5) al=z>-.28?vec3(.24,.16,.10)*(.8+.4*vn(vec2(u*3.,z*20.))):vec3(.02,.025,.025); else if(vL>97.5){ float q=abs(fract((u-112.)/4.667)-.5)*4.667; float arch=-.16-.62*(1.-sqrt(max(0.,1.-q*q/4.0)))*1.0; if(q<1.95&&z<arch) al=vec3(.012,.016,.017); }
    al*=mix(.45,1.,smoothstep(-.9,-.35,z)); al=mix(al,vec3(.07,.10,.05),.5*smoothstep(-.55,-.8,z)); o=vec4(shade(al,g,vL>97.5||vL<96.5?vec3(.95,0.,.3):vec3(0.,.95,.3),.1),1.); return; }
  vec3 a=texture(uGround,vec3(vSP.x/512.,(vSP.y+vP.z*78.384)/256.,vL)).rgb;
  float big=vn(vP.xy*.23)*.6+vn(vP.xy*.9+7.)*.4; bool out_=vL<5.||vL>11.5;
  if(out_) a*=vL<4.5?vec3(mix(.92,1.06,big)):mix(vec3(.80,.82,.80),vec3(1.14,1.11,1.02),big);
  float grass=step(12.5,vL)*step(vL,15.5); a=mix(a,a*vec3(1.12,1.0,.72)*mix(.86,1.06,big),uDecay*grass);
  if(!out_) a*=mix(1.,.72+.3*big,uDecay);
  float wet=out_&&vP.z<.1?uWet:0.; a*=1.-.34*wet*(1.-.4*grass);
  vec3 c=shade(a,vP,vec3(0,0,1),0.);
  if(wet>.02&&grass<.5){ vec2 lu=vP.xy/uMap; vec3 L=texture(uLight,vec2(lu.x,lu.y*.5)).rgb; float pd=smoothstep(.60,.84,vn(vP.xy*.9+3.)*.75+vn(vP.xy*4.)*.25); float sp=.55+.45*vn(vec2(vSP.x*.30,vSP.y*.035)+uTime*.25); c+=(L*.75+uSky*.13)*wet*wet*(.22+.78*pd)*sp*edge(vP.xy); }
  o=vec4(c,1.); gl_FragDepth=1.-(.61237*(vP.x+vP.y)+.5*vP.z+20.)/260.;
}`;
const PVS = `#version 300 es
in vec2 aQ; out vec2 v; void main(){ v=aQ; gl_Position=vec4(aQ*2.-1.,0.,1.); }`;
const PFS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uT; uniform vec2 uSz, uOut, uFrac, uCam; uniform float uZ, uTime, uRain, uFog, uNight, uDecay, uFlash; uniform vec3 uFogC;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 px=(v-.5)*uOut/uZ+uSz*.5+uFrac; vec2 w=px; float k=max(uZ,1.);       // sharp-bilinear upscale keeps pixels square
  vec2 f=fract(px-.5); px=floor(px-.5)+.5+clamp((f-.5)*k+.5,0.,1.); vec2 uv=px/uSz;
  vec3 c=texture(uT,uv).rgb; vec3 b=(textureLod(uT,uv,3.).rgb+textureLod(uT,uv,4.).rgb+textureLod(uT,uv,5.).rgb)/3.; c+=max(b-mix(.62,.40,uNight),0.)*(.25+.7*uNight);
  vec2 sp=vec2(w.x,-w.y)+vec2(uCam.x,uCam.y);
  if(uFog>0.){ float n=vn(sp*vec2(.004,.008)+vec2(uTime*.05,0.))*.6+vn(sp*vec2(.011,.02)-vec2(uTime*.08,0.))*.4; c=mix(c,uFogC,uFog*(.35+.65*n)); }
  if(uRain>0.){ for(int i=0;i<3;i++){ float s=1.+float(i)*.45; vec2 q=vec2(sp.x+sp.y*.12,sp.y)*vec2(.16,.011)/s; q.y-=uTime*(2.6+float(i)*.5); vec2 g=floor(q); float r=h(g+float(i)*17.); vec2 l=fract(q); float a=step(.86,r)*smoothstep(.5,.0,abs(l.x-.5)*3.)*smoothstep(0.,.25,l.y)*smoothstep(.75,.4,l.y); c+=vec3(.52,.58,.63)*a*uRain*.17/s*(1.-.55*uNight);} }
  c+=uFlash*vec3(.35,.4,.5)*(.4+c);
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,mix(.76,.86,uNight)-.16*uDecay); c=mix(c,c*vec3(1.03,1.,.93),.6*(1.-uNight)); // muted, slightly warm
  c*=mix(1.16,1.42,uNight); c=c/(1.+max(c-.70,0.)*.9); c=pow(max(c,0.),vec3(1.04)); vec2 q=v-.5; c*=1.-dot(q,q)*.55; c+=(h(v*uOut+fract(uTime)*91.)-.5)*.018; o=vec4(c,1.);
}`;

export class Renderer {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available in this browser');
    this.canvas = canvas; this.house = new Float32Array(256); this.house2 = new Float32Array(256); this.dyn = new Float32Array(STRIDE * 900);
    this.p = { s: this.prog(VS, FS), g: this.prog(GVS, GFS), post: this.prog(PVS, PFS) };
    this.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    this.batches = {}; this.fbo = gl.createFramebuffer(); this.fw = 0;
    this.postVao = gl.createVertexArray(); gl.bindVertexArray(this.postVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); const l = gl.getAttribLocation(this.p.post.p, 'aQ'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  }
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, u };
  }
  arrayTex(unit, w, h, layers, fmt, repeat, plain) {
    const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    const lv = plain ? 1 : repeat ? 5 : 4; gl.texStorage3D(gl.TEXTURE_2D_ARRAY, lv, fmt, w, h, layers); const P = (a, b) => gl.texParameteri(gl.TEXTURE_2D_ARRAY, a, b);
    P(gl.TEXTURE_MIN_FILTER, plain ? gl.NEAREST : gl.LINEAR_MIPMAP_LINEAR); P(gl.TEXTURE_MAG_FILTER, plain ? gl.NEAREST : gl.LINEAR); P(gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE); P(gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE); return t;
  }
  layer(unit, z, img, fmt, type, y = 0) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, y, z, img.width, img.height, 1, fmt, type, img); }
  mips(unit) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }
  setMap(w, h, lw, lh, sw, sh) {
    const gl = this.gl; if (this.lt) { gl.deleteTexture(this.lt); gl.deleteTexture(this.st); } this.map = [w, h]; const mk = (u, a, b, i, f) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, i, a, b, 0, f, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    this.lt = mk(4, lw, lh, gl.RGBA8, gl.RGBA); this.st = mk(5, sw, sh, gl.R8, gl.RED); this.ld = [lw, lh]; this.sd = [sw, sh];
  }
  uploadLightRect(d, x, y, w, h) { const gl = this.gl; gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.lt); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, this.ld[0]); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); }
  setChunks(name, L) { const gl = this.gl; for (const k of Object.keys(this.batches)) if (k.startsWith(name + '#')) { gl.deleteBuffer(this.batches[k].buf); gl.deleteVertexArray(this.batches[k].vao); delete this.batches[k]; } this.chunks ??= {}; this.chunks[name] = L.map((c, i) => { this.setBatch(name + '#' + i, c.a, c.n); const x0 = (c.x - c.y - c.s) * TX - 420, x1 = (c.x + c.s - c.y) * TX + 420; return { k: name + '#' + i, x0, x1, y0: (c.x + c.y) * TY - 760, y1: (c.x + c.y + 2 * c.s) * TY + 220 }; }); }
  uploadLight(d) { const gl = this.gl; gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.lt); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ...this.ld, gl.RGBA, gl.UNSIGNED_BYTE, d); }
  uploadShadow(d) { const gl = this.gl; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.st); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ...this.sd, gl.RED, gl.UNSIGNED_BYTE, d); }
  setGround(arr) { const gl = this.gl; if (!this.gv) { this.gv = gl.createVertexArray(); this.gb = gl.createBuffer(); } gl.bindVertexArray(this.gv); gl.bindBuffer(gl.ARRAY_BUFFER, this.gb); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); } this.gn = arr.length / 6; }
  setBatch(name, arr, count, dynamic) {
    const gl = this.gl; let b = this.batches[name]; if (!b) { b = this.batches[name] = { vao: gl.createVertexArray(), buf: gl.createBuffer(), cap: 0 }; gl.bindVertexArray(b.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); let o = 0; [3, 4, 4, 4, 4, 2].forEach((n, i) => { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, STRIDE * 4, o * 4); gl.vertexAttribDivisor(i + 1, 1); o += n; }); }
    gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferData(gl.ARRAY_BUFFER, dynamic ? arr.subarray(0, count * STRIDE) : arr, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); b.n = count;
  }
  /* write one sprite instance; s = [page,x,y,w,h,ox,oy,dmin,dmax] */
  static put(a, i, s, x, y, z, mode, grp = -1, cls = 0, tint, bias = 0, scale = 1) {
    let o = i * STRIDE; a[o++] = x; a[o++] = y; a[o++] = z; a[o++] = s[1]; a[o++] = s[2]; a[o++] = s[3]; a[o++] = s[4]; a[o++] = s[5]; a[o++] = s[6]; a[o++] = s[7] || 0; a[o++] = s[8] || 0; a[o++] = mode; a[o++] = grp; a[o++] = cls; a[o++] = s[0];
    if (tint) { a[o++] = tint[0]; a[o++] = tint[1]; a[o++] = tint[2]; a[o++] = tint[3] ?? 0; } else { a[o++] = 1; a[o++] = 1; a[o++] = 1; a[o++] = 0; } a[o++] = scale; a[o] = bias;
  }
  static get STRIDE() { return STRIDE; }
  target(w, h) {
    const gl = this.gl; if (w === this.fw && h === this.fh) return; this.fw = w; this.fh = h; if (this.ct) gl.deleteTexture(this.ct); if (this.db) gl.deleteRenderbuffer(this.db);
    this.lv = Math.min(6, 1 + Math.floor(Math.log2(Math.max(w, h)))); this.ct = gl.createTexture(); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, this.ct); gl.texStorage2D(gl.TEXTURE_2D, this.lv, gl.RGBA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.db = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.db); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.ct, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, this.db);
  }
  frame(cam, env, dynN) {
    const gl = this.gl, W = this.canvas.width, H = this.canvas.height; let z = cam.zoom, k = 1;
    { const mp = W * H / (2.1e6 * (this.cap || 1)); k = mp > 1 ? z / Math.sqrt(mp) : z; }                      // draw at the screen's own sharpness, within a pixel budget
    const pz = z / k; const w = Math.ceil(W / pz) + 2, h = Math.ceil(H / pz) + 2; this.target(w + w % 2, h + h % 2);
    const cx = Math.round(cam.x * k) / k, cy = Math.round(cam.y * k) / k, fr = [(cam.x - cx) * k, -(cam.y - cy) * k];
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.fw, this.fh); gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    const common = q => { const u = q.u; gl.useProgram(q.p); gl.uniform2f(u.uCam, cx, cy); gl.uniform2f(u.uView, this.fw, this.fh); gl.uniform1f(u.uScale, k); gl.uniform4fv(u.uHouse, this.house); if (u.uHouse2) gl.uniform4fv(u.uHouse2, this.house2); gl.uniform1i(u.uLight, 4); gl.uniform1i(u.uShadow, 5); gl.uniform2f(u.uMap, ...this.map); gl.uniform3f(u.uSunDir, ...env.sunDir); gl.uniform3f(u.uSunCol, ...env.sun); gl.uniform3f(u.uSky, ...env.sky); gl.uniform3f(u.uBounce, ...env.bounce); gl.uniform1f(u.uWet, env.wet); gl.uniform1f(u.uDecay, env.decay); if (u.uTime) gl.uniform1f(u.uTime, env.t); gl.uniform4fv(u.uCar, env.cars); gl.uniform1f(u.uCarN, env.carN); return u; };
    let u = common(this.p.g); gl.uniform1i(u.uGround, 0); gl.bindVertexArray(this.gv); gl.drawArrays(gl.TRIANGLES, 0, this.gn);
    u = common(this.p.s); gl.uniform1i(u.uCol, 1); gl.uniform1i(u.uAux, 2); gl.uniform2f(u.uAtlas, 4096, this.atlasH); gl.uniform3f(u.uGlassDay, ...env.glass);
    const vw = this.fw / k / 2 + 4, vh = this.fh / k / 2 + 4; this.drawn = 0; const drawC = n => { for (const c of this.chunks[n]) if (c.x1 > cx - vw && c.x0 < cx + vw && c.y1 > cy - vh && c.y0 < cy + vh) { draw(c.k); this.drawn++; } };
    const draw = n => { const b = this.batches[n]; if (b && b.n) { gl.bindVertexArray(b.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n); } };
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); drawC('decals'); draw('shades'); this.fig?.shadows(common, env); u = common(this.p.s); gl.uniform1i(u.uCol, 1); gl.uniform1i(u.uAux, 2); gl.uniform2f(u.uAtlas, 4096, this.atlasH); gl.uniform3f(u.uGlassDay, ...env.glass);
    gl.disable(gl.BLEND); gl.depthMask(true); drawC('solids'); draw('people'); if (this.fig) { this.fig.draw(common, k); common(this.p.s); }
    gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); drawC('glass'); gl.blendFunc(gl.ONE, gl.ONE); draw('glow'); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, this.ct); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); const q = this.p.post, v = q.u; gl.useProgram(q.p); gl.uniform1i(v.uT, 6); gl.uniform2f(v.uSz, this.fw, this.fh); gl.uniform2f(v.uOut, W, H); gl.uniform2f(v.uFrac, ...fr); gl.uniform2f(v.uCam, cx * k, cy * k); gl.uniform1f(v.uZ, pz); gl.uniform1f(v.uTime, env.t % 600); gl.uniform1f(v.uRain, env.rain); gl.uniform1f(v.uFog, env.fog); gl.uniform3f(v.uFogC, ...env.fogC); gl.uniform1f(v.uNight, env.night); gl.uniform1f(v.uDecay, env.decay); gl.uniform1f(v.uFlash, env.flash);
    gl.bindVertexArray(this.postVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
