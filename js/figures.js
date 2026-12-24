// Real-time 3D people: skinned meshes that share the town's light, shadows and depth with the baked scenery.
// Poses blend, so people turn, sit down, fall and get up smoothly instead of swapping pictures.
import { COMMON, LIGHT } from './render.js'; import { FH } from './world.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), NB = 17, ROWS = 220, RAD = Math.PI / 180;
const VERT = COMMON + `
layout(location=0) in vec3 aP; layout(location=1) in float aM; layout(location=2) in vec4 aN; layout(location=3) in uvec4 aB; layout(location=4) in vec4 aW; layout(location=5) in float aL; layout(location=6) in vec2 aU;
uniform sampler2D uBones; uniform int uRow; uniform vec4 uPos; uniform vec3 uTurn, uEye; uniform vec4 uCoat; uniform vec2 uSquash; uniform vec3 uFlat;
out vec3 vR, vN, vP; out float vAO; flat out int vM; flat out int vL; out vec2 vU;
mat3x4 bone(uint i){ int x=int(i)*3; return mat3x4(texelFetch(uBones,ivec2(x,uRow),0),texelFetch(uBones,ivec2(x+1,uRow),0),texelFetch(uBones,ivec2(x+2,uRow),0)); }
void main(){
  vR=aP*4.; vM=int(aM+.5); vL=int(aL+.5); vU=aU; vAO=aN.w*.5+.5; mat3x4 B=bone(aB.x)*aW.x+bone(aB.y)*aW.y+bone(aB.z)*aW.z+bone(aB.w)*aW.w;
  vec3 q=vR; if(uCoat.x>0.&&vM>2&&vM<6){ float hem=uEye.z*uCoat.y; q+=aN.xyz*uCoat.z*smoothstep(hem-.012,hem+.006,vR.z)*(1.+.7*smoothstep(uEye.z*.62,hem,vR.z)); } else if(uCoat.w>0.&&vM==2&&vR.z>uEye.z+.03) q+=aN.xyz*.010;
  vec3 p=(vec4(q,1.)*B)*uTurn.z, n=vec4(aN.xyz,0.)*B; mat2 T=mat2(uTurn.x,uTurn.y,-uTurn.y,uTurn.x); p.xy=T*p.xy; n.xy=T*n.xy; vN=n;
  if(uFlat.z>0.){ p.xy-=uFlat.xy*max(p.z,0.); p.z=.014; } p+=uPos.xyz; vP=p;
  vec2 s=vec2((p.x-p.y)*64.,(p.x+p.y)*32.-p.z*78.384), c=(s-uCam)*uScale/uView*2.; float D=.61237*(p.x+p.y)+.5*p.z+uPos.w;
  gl_Position=vec4(c.x,-c.y,1.-2.*(D+20.)/260.,1.);
}`;
const FRAG = COMMON + LIGHT + `
uniform float uCutA, uGhost; uniform vec3 uPal[6], uEye; uniform vec4 uKind, uLook, uCoat; uniform vec3 uBase; in vec3 vR, vN, vP; in float vAO; flat in int vM; flat in int vL; in vec2 vU; out vec4 o; uniform sampler2DArray uWear;
float n3(vec3 p){ return vn(p.xy+p.z*1.7)*.5+vn(p.yz*1.03+p.x*1.3+9.)*.5; }
float ell(vec2 d, vec2 r, float s){ return 1.-smoothstep(1.-s,1.+s,length(d/r)); }
vec3 dead(vec3 s, vec3 p, float seed){ float l=dot(s,vec3(.3,.59,.11)); vec3 c=mix(vec3(l)*vec3(.88,.93,.78),s,.22)*.92; float m=n3(p*9.+seed*3.); c=mix(c,l*vec3(.50,.47,.52),smoothstep(.50,.78,m)*.75); c=mix(c,l*vec3(.78,.74,.42),smoothstep(.50,.25,m)*.35);
  float v=abs(n3(p*vec3(26.,26.,15.)+seed)-.5), v2=abs(n3(p*vec3(52.,52.,34.)+seed*2.)-.5); return c*(1.-.50*smoothstep(.035,.0,v))*(1.-.25*smoothstep(.03,.0,v2)); }
void main(){
  if(uGhost>0.){ ivec2 g=ivec2(gl_FragCoord.xy); if(vL>10&&vL<30&&texture(uWear,vec3(vU.x,1.-vU.y,float(vL))).g<uCutA) discard; if((g.x+g.y)%2>0) discard; vec3 gn=normalize(vN); float r=1.-abs(dot(gn,V)); o=vec4(mix(vec3(.90,.84,.66),vec3(.95,.30,.20),uKind.x)*(.35+.85*r),1.); return; }
  float fade=uKind.w, zed=uKind.x, seed=uKind.y; if(fade<.99){ivec2 q=ivec2(gl_FragCoord.xy)&3; float b=float((q.x*7+q.y*5+(q.x^q.y)*3)&15)/16.; if(b>=fade) discard;}
  if(uLook.w>0.&&vR.z<uLook.w) discard;                                   // under the covers
  vec3 T=vec3(.5,.5,.5); float detail=1.; if(vL<30){ T=texture(uWear,vec3(vU.x,1.-vU.y,float(vL))).rgb; if(vL>10&&T.g<uCutA) discard; detail=T.r*2.; }
  vec3 n=normalize(vN); if(vL<11){ vec3 d1=dFdx(vP), d2=dFdy(vP); vec2 u1=dFdx(vU), u2=dFdy(vU); vec3 p2=cross(d2,n), p1=cross(n,d1), tt=p2*u1.x+p1*u2.x, bb=p2*u1.y+p1*u2.y; float iv=inversesqrt(max(max(dot(tt,tt),dot(bb,bb)),1e-20)); vec2 q=(T.gb-.502)*2.6; n=normalize(n+tt*iv*q.x+bb*iv*q.y); }
  if(dot(n,V)<0.) n=-n; float px=length(fwidth(vR)), fine=1.-smoothstep(.004,.014,px); vec3 a; float gloss=0., rough=0.; int m=vM; float hem=uEye.z*uCoat.y, cax=abs(vR.x); bool coat=uCoat.x>0.&&((m>2&&m<6&&vR.z>hem)||(m==1&&cax>.17&&cax<uCoat.x&&vR.z<uEye.z-.16&&vR.z>uEye.z*.5)), hat=uCoat.w>0.&&m==2&&vR.z>uEye.z+.030+.012*step(uEye.y+.05,vR.y);
  float hs=uLook.z, blot=n3(vR*7.+seed), spots=n3(vR*23.+seed*3.);
  if(hat){ vec3 wool=fract(seed*3.7)<.35?uPal[4]*.9+.03:fract(seed*3.7)<.6?vec3(.30,.09,.08):fract(seed*3.7)<.8?vec3(.10,.15,.22):vec3(.33,.31,.27); float rib=.5+.5*sin(atan(vR.x,vR.y-uEye.y-.09)*46.); a=wool*mix(.9,.72+.42*rib,fine); a*=mix(1.,.80,smoothstep(.034,.028,abs(vR.z-uEye.z-.052)-.0)*step(vR.z,uEye.z+.066)); }
  else if(coat){ a=uPal[4]*.92+.012; float puff=step(.45,fract(seed*4.3)), z=fract(vR.z*13.5), fold2=n3(vec3(vR.xy*11.,vR.z*6.+seed)); if(puff>.5){ float e=min(z,1.-z); a*=mix(.62,1.06,smoothstep(.0,.20,e)); n=normalize(n+U*(z-.5)*.75); gloss=.05; } else a*=mix(1.,.86+.28*vn(vec2(vR.x*300.+vR.y*230.,vR.z*340.)),fine); a*=mix(.84,1.08,fold2);
    if(cax<.006+px&&vR.y<uEye.y+.1) a*=.45; a*=1.-.35*smoothstep(.012,.0,vR.z-hem); if(vR.z>uEye.z-.205&&cax<.12) a*=.78; a=mix(a,vec3(dot(a,vec3(.3,.59,.11)))*vec3(.92,.86,.74),.42*zed); }
  else if(uCoat.x>0.&&m==1&&vR.z<uEye.z*.5&&cax<.30){ a=uPal[3]*.45+.012; a*=mix(1.,.85+.3*vn(vec2(vR.x*300.+vR.y*230.,vR.z*340.)),fine); }
  else if(m==1||(m==2&&vL>30&&uEye.y-vR.y>.004&&vR.z<uEye.z)){
    a=uPal[0]*vec3(.90,.865,.84); vec2 d=vec2(abs(vR.x)-uEye.x,vR.z-uEye.z)/hs; float mz=(vR.z-uEye.z)/hs+.0705, ax=abs(vR.x)/hs; bool face=vR.y<uEye.y+.026*hs&&vR.z>uEye.z-.14*hs; float s=.12+px*90.;
    a=mix(a,dead(uPal[0],vR,seed),smoothstep(.45,.95,zed)); a*=mix(.94,1.05,n3(vR*40.)); 
    if(face){
      a=mix(a,a*vec3(1.10,.86,.82),ell(vec2(d.x-.004,d.y+.034),vec2(.021,.018),.8)*.5*(1.-zed));
      a*=1.-ell(d-vec2(-.001,.003),vec2(.022,.014)*(1.+.35*zed),.7)*mix(.24,.86,zed); if(zed>.5) a*=1.-.45*ell(vec2(ax-.034,(vR.z-uEye.z)/hs+.038),vec2(.014,.026),.8);
      float open=uLook.y; float lid=ell(d,vec2(.0145,.0062*max(open,.12)),s*1.3); vec3 eye=mix(vec3(.60,.57,.53),vec3(.70,.68,.56),zed); float ir=length((d-vec2(sign(vR.x)*uLook.x*.0045,0.))/vec2(.0066)); 
      eye=mix(eye,mix(uBase,vec3(.80,.82,.74),zed),1.-smoothstep(.85,1.1+px*60.,ir)); eye=mix(eye,vec3(.02),(1.-smoothstep(.38,.55+px*60.,ir))*(1.-zed*.6)); eye+=vec3(.7)*ell(d-vec2(.002,.0028),vec2(.0016),.6)*(1.-zed)*open;
      a=mix(a,open>.3?eye:a*.62,lid); a*=1.-.72*ell(vec2(d.x,d.y-.0060*max(open,.1)+d.x*d.x*18.),vec2(.0168,.0021),.7);
      float br=ell(vec2(d.x-.001,d.y-.0205+d.x*.12+d.x*d.x*9.),vec2(.0195,.0036),.6); a=mix(a,uPal[1]*.8+a*.12,br*.86);
      float lip=ell(vec2(ax,mz),vec2(.0235,.0072),.35); a=mix(a,a*mix(vec3(.90,.60,.58),vec3(.55,.42,.42),zed),lip); a*=1.-.55*ell(vec2(ax,mz-.0004),vec2(.021,.0014),.8);
      a*=1.-.55*ell(vec2(ax-.0068,mz-.0265),vec2(.0042,.0026),.7); a*=1.-.16*ell(vec2(ax-.0125,mz-.031),vec2(.004,.010),.8);
      if(uKind.z>0.){ float b=smoothstep(.030,.012,mz)*smoothstep(-.075,-.05,mz)*(1.-lip)*smoothstep(uEye.y+.075,uEye.y+.05,vR.y); a=mix(a,uPal[1]*.9,b*uKind.z*(.45+.5*n3(vR*160.))); }
    }
    if(vR.z<uEye.z-.4&&m==1){ float w=smoothstep(.0,.3,vAO); a*=mix(.84,1.,w); }
    gloss=mix(.10,.05,zed);
  } else if(m==2&&vL<30){ float st=n3(vec3(vU*vec2(150.,14.),seed)); a=min(uPal[1],vec3(.62,.60,.56))*(.30+.62*min(detail,1.35))*mix(1.,.72+.56*st,fine); a=mix(a,vec3(dot(a,vec3(.33)))*vec3(.8,.74,.64),.45*zed)*(1.-.35*zed); vec3 h=normalize(V+uSunDir); float t=abs(n.z*.55+(detail-1.)*.35-.34); gloss=(.03+.13*dot(uPal[1],vec3(.33)))*smoothstep(.22,.0,t)*min(detail,1.2)*(1.-.8*zed); rough=1.;
  } else if(m==2){
    float g=atan(vR.x,vR.y-uEye.y-.09)*9.; float st=vn(vec2(g*3.2,vR.z*16.+seed))*.6+vn(vec2(g*9.,vR.z*22.))*.4; a=uPal[1]*mix(.62,1.32,mix(.5,st,fine)); vec3 h=normalize(V+uSunDir); float t=abs(n.z*.6+(st-.5)*.5-.32); gloss=(.03+.20*dot(uPal[1],vec3(.33)))*smoothstep(.30,.0,t); rough=1.;
  } else if(m>8){ a=m==9?vec3(.36,.23,.13)*(.75+.5*vn(vec2(vR.x*60.+vR.z*14.,vR.y*60.))):m==10?vec3(.19,.20,.21)*(.75+.5*spots):vec3(.075,.075,.08); gloss=m==9?.06:.55;
  } else {
    a=m==3?uPal[2]:m==4?uPal[3]:m==5?uPal[4]:m==6?uPal[5]:vec3(.79,.80,.77); float arm=smoothstep(.17,.22,abs(vR.x))*step(vR.z,uEye.z-.18);
    if(m==3){ float f=fract(seed*7.31); if(vL!=0&&vL!=2&&vL!=5){} else if(f<.20){ float w=smoothstep(.42,.58+px*20.,abs(fract(vR.z*15.)-.5)*2.); a=mix(a,a*.45+vec3(.34),w*.75); } else if(f<.36){ float u=step(.5,fract(vU.x*34.)), v=step(.5,fract(vU.y*34.)), l=step(.86,fract(vU.x*34.+.18))+step(.86,fract(vU.y*34.+.18)); a*=mix(.80,1.08,(u+v)*.5); a=mix(a,uPal[3]*.7+.08,min(l,1.)*.45); } else if(f<.50){ a=mix(a,mix(a*.5,uPal[3],.5),arm); } else if(f<.64&&vR.y<uEye.y+.1){ float z=vR.z-(uEye.z-.36); a=mix(a,vec3(.82,.80,.74),step(abs(z),.045)*step(abs(vR.x),.075)*step(.42,vn(vec2(vR.x*46.+seed*50.,z*60.)))*.85); } }
    float fold=n3(vec3(vR.xy*13.,vR.z*7.+seed)), f1=n3(vec3((vR.xy+R.xy*.012)*13.,vR.z*7.+seed)), f2=n3(vec3(vR.xy*13.,(vR.z+.012)*7.+seed)); if(vL<30) a*=mix(1.,detail,m==6?.8:1.); if(m!=6&&m!=7&&m<9&&(vL>30||vL==0||vL==2)) n=normalize(n-(R*(f1-fold)+U*(f2-fold))*2.6);
    a*=mix(1.,.88+.24*vn(vec2(vR.x*330.+vR.y*250.,vR.z*380.)),fine*(m==6?.3:1.)); a*=mix(.90,1.06,fold);
    if(m==5&&vL>30){ a=mix(vec3(.62,.60,.05),vec3(.70,.25,.04),step(.5,fract(seed*3.1)))*(.8+.3*fold); float z=abs(vR.x); a*=1.-.35*step(abs(z-.045),.003+px)*step(vR.y,uEye.y+.1); } if(m==6){ a=mix(a,vec3(.55),step(vR.z,.022)*step(.5,fract(seed*3.7))*.7); gloss=.12; }
    if(zed>.2){ float q=n3(vR*8.+seed*5.)*.72+n3(vR*31.+seed)*.28, k=.655-.05*step(m==4?1.:0.,.5)*0.; k-=.05*smoothstep(.10,.0,abs(vR.z-uEye.z*.29))*float(m==4); float t=smoothstep(k,k+.012,q)*step(.5,zed)*float(m!=6&&m!=7), eg=smoothstep(k-.035,k,q)*step(.5,zed)*float(m!=6);
      a*=1.-.55*eg; a=mix(a,dead(uPal[0],vR,seed)*vec3(.62,.50,.46),t); a=mix(a,vec3(dot(a,vec3(.3,.59,.11)))*vec3(.92,.86,.74),.42*zed); a*=mix(1.,.62+.5*spots,zed); a=mix(a,vec3(.075,.058,.040),zed*(.75*smoothstep(.55,.05,vR.z)+.35*smoothstep(.45,.75,blot))*(.45+.55*spots)); }
  }
  if(zed>.05&&m<9){ // blood goes where it would: from the mouth down the front, on the hands, and round one wound
    float ax=abs(vR.x), dz=uEye.z-vR.z, front=step(vR.y,uEye.y+.09), drip=n3(vec3(vR.x*34.+seed*7.,vR.y*20.,vR.z*3.2+seed)), thin=n3(vec3(vR.x*90.,vR.y*60.,vR.z*7.+seed)), Z=min(1.,zed*1.25);
    float mth=smoothstep(.050,.012,length(vec2(vR.x,(dz-.075*hs)*.8))/hs)*front, bib=front*smoothstep(.06,.085,dz)*smoothstep(.62,.16,dz+.30*(drip-.45))*smoothstep(.055+.34*max(dz-.09,0.),.02+.22*max(dz-.09,0.),ax-.05*(drip-.5));
    float hand=smoothstep(.36,.62,ax+.30*(drip-.5)+.10*(spots-.5))*step(.25,dz); float w=fract(seed*5.77); vec3 c0=w<.3?vec3(.10,uEye.y+.05,uEye.z-.17):w<.55?vec3(-.15,uEye.y+.02,uEye.z-.36):w<.8?vec3(.11,uEye.y+.0,uEye.z*.44):vec3(-.05,uEye.y-.0,uEye.z-.55); vec3 dw=vR-c0; dw.y*=.45; float wd=length(dw)+.07*(spots-.5)+.03*(thin-.5), run=smoothstep(.05,.0,abs(dw.x)-.03+.07*(drip-.5))*smoothstep(.02,-.05,dw.z)*smoothstep(-.55,-.05,dw.z+.2*(thin-.5))*front;
    float b=max(max(mth,bib*(.55+.6*step(.42,thin))),max(hand*(.5+.6*step(.4,spots)),run*step(.40,drip))); b=max(b,smoothstep(.16,.09,wd)); b=max(b,smoothstep(.70,.74,spots*.6+thin*.4)*.8); if(m==2) b*=smoothstep(.55,.65,blot)+.0; b=clamp(b,0.,1.)*Z;
    vec3 wet=vec3(.20,.010,.008), dry=vec3(.082,.020,.013); float fr=smoothstep(.35,.75,thin+.25*mth); a=mix(a,mix(dry,wet,fr)*(.7+.6*spots),b*.93); gloss=max(gloss,b*fr*.55);
    float core=smoothstep(.065,.045,wd)*step(.5,zed); a=mix(a,mix(vec3(.16,.012,.010),vec3(.30,.05,.035),step(.55,n3(vR*70.))),core); a*=1.-.7*smoothstep(.02,.0,abs(wd-.066))*step(.5,zed); gloss=max(gloss,core*.7); }
  if(zed>.05&&m!=1&&m<9) a=a*(1.+.12*zed)+vec3(.024,.021,.017)*zed;
  float ao=mix(.38,1.,smoothstep(.05,.95,vAO))*mix(.72,1.,smoothstep(0.,.35,vP.z-floor(vP.z/2.5+.02)*2.5));
  vec3 q=vec3(uPos2.xy,max(vP.z,uPos2.z+.05)); vec3 c=shade(a*ao,q,n,m==1?.42:.24); float rim=pow(1.-max(dot(n,V),0.),3.); vec4 L=texture(uLight,vec2(q.x/uMap.x,(q.y/uMap.y+step(2.46,q.z))*.5));
  c+=(uSky*L.a+L.rgb)*rim*.10*ao; vec3 h=normalize(V+uSunDir); c+=(uSunCol*step(.7,L.a)*.7+L.rgb*.6)*gloss*(rough>0.?1.:pow(max(dot(n,h),0.),22.))*ao; o=vec4(c,1.);
}`.replace('uniform vec3 uBase;', 'uniform vec3 uBase, uPos2;');
const SFRAG = COMMON + LIGHT + `
uniform sampler2DArray uWear; flat in int vL; in vec2 vU;
uniform float uDark, uCut; in vec3 vR, vN, vP; in float vAO; flat in int vM; out vec4 o;
void main(){ if(vL>10&&vL<30&&texture(uWear,vec3(vU.x,1.-vU.y,float(vL))).g<.4) discard; vec2 lu=clamp(vP.xy/uMap,.002,.998); float S=texture(uShadow,lu).r*10., A=texture(uLight,vec2(lu.x,lu.y*.5)).a; float k=(1.-smoothstep(.0,.3,S))*smoothstep(.7,.95,A); if(k<.05) discard; o=vec4(0.,0.,.01,uDark*k); }`;
const EYES = [[.20, .12, .07], [.16, .28, .40], [.22, .30, .18], [.11, .07, .05]];
/* simple weapon models, held in the right hand: [half sizes along, across, thick], offset along, material (9 wood, 10 steel, 11 black) */
const MODEL = { bar: [[.30, .013, .013, .16, 11], [.035, .035, .015, .45, 10]], blade: [[.06, .014, .010, .0, 11], [.115, .020, .004, .17, 10]], bat: [[.13, .016, .016, .02, 11], [.27, .052, .024, .40, 9]], spade: [[.48, .017, .017, .22, 9], [.14, .095, .008, .82, 10], [.02, .06, .018, -.27, 9]], axe: [[.36, .018, .015, .20, 9], [.04, .115, .016, .54, 10]], pistol: [[.095, .020, .013, .10, 11], [.022, .055, .013, .02, 11, -.05]], long: [[.13, .036, .017, -.20, 9], [.20, .024, .018, .10, 9], [.36, .013, .013, .36, 11], [.09, .02, .02, .0, 11]] };
/* the file keeps columns as differences, a byte plane at a time; these put them back */
const col16 = (b, o, n, f) => { let v = 0; for (let i = 0; i < n; i++) { const z = b[o + i] | b[o + n + i] << 8; v = v + (z & 1 ? -((z + 1) >> 1) : z >> 1) & 65535; f(i, v); } };
function verts(buf, at, n) { const b = new Uint8Array(buf, at, n * 24), out = new Uint8Array(n * 24), w = new Uint16Array(out.buffer); [0, 1, 2, 10, 11].forEach((c, k) => col16(b, k * n * 2, n, (i, v) => { w[i * 12 + c] = v; })); for (let k = 0; k < 14; k++) { const o = (10 + k) * n; let v = 0; for (let i = 0; i < n; i++) out[i * 24 + 6 + k] = v = v + b[o + i] & 255; } return out; }
function tris(buf, at, c) { const n = c / 3, b = new Uint8Array(buf, at, c * 2), out = new Uint16Array(c); for (let k = 0; k < 3; k++) col16(b, k * n * 2, n, (i, v) => { out[i * 3 + k] = v; }); return out; }
export class Figures {
  constructor(R) { this.R = R; this.gl = R.gl; this.st = new Map(); this.L = []; this.row = new Float32Array(NB * 12); }
  vao(verts, idx) { const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); const A = (i, s, t, nm, o) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, t, nm, 24, o); }; A(0, 3, gl.SHORT, true, 0); A(1, 1, gl.UNSIGNED_BYTE, false, 6); A(2, 4, gl.BYTE, true, 8); gl.enableVertexAttribArray(3); gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, 24, 12); A(4, 4, gl.UNSIGNED_BYTE, true, 16); A(5, 1, gl.UNSIGNED_BYTE, false, 7); A(6, 2, gl.UNSIGNED_SHORT, true, 20); gl.bindVertexArray(null); return { vao, c: idx.length }; }
  async load() {
    const q = await fetch('art/people3d.json'); if (!q.ok) throw new Error('people ' + q.status); const J = await q.json(), raw = atob(J.z), by = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) by[i] = raw.charCodeAt(i); delete J.z; const z = by.buffer; let buf = z; const h = new Uint8Array(z, 0, 2);
    if (h[0] === 31 && h[1] === 139) { if (typeof DecompressionStream === 'undefined') throw new Error('This browser is too old. Please update it.'); buf = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }
    const gl = this.gl; this.J = J; this.B = J.body.map(b => { const q = new Int16Array(buf, b.pose, b.frames * NB * 12), f = new Float32Array(q.length); for (let i = 0; i < q.length; i++) f[i] = q[i] / (i % 4 === 3 ? 8192 : 32000);
      const vb = b.lod.map(l => verts(buf, l.v, l.n)), lod = b.lod.map((l, i) => ({ ...this.vao(vb[i], tris(buf, l.x, l.c)), o: l.o, h: l.h })), raw = { n: b.lod[0].n, v: new DataView(vb[0].buffer) }; gl.bindVertexArray(null); return { ...b, f, lod, raw }; });
    this.p = this.R.prog(VERT, FRAG); this.ps = this.R.prog(VERT, SFRAG); const t = this.bt = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, NB * 3, ROWS); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); this.data = new Float32Array(NB * 12 * ROWS); 
    const im = await createImageBitmap(await (await fetch('art/wardrobe.webp')).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), w = this.wt = gl.createTexture(), cx = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }).getContext('2d', { willReadFrequently: true }); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, w); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 8, gl.RGBA8, 512, 512, 21); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    for (let i = 0; i < 21; i++) { cx.drawImage(im, i % 5 * 512, (i / 5 | 0) * 512, 512, 512, 0, 0, 512, 512); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 512, 512, 1, gl.RGBA, gl.UNSIGNED_BYTE, cx.getImageData(0, 0, 512, 512).data); } im.close?.(); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.CLAMP_TO_EDGE); this.ready = true;
  }
  /* a weapon fitted to one body's right hand */
  prop(B, k) {
    B.props ??= {}; if (B.props[k]) return B.props[k]; const gl = this.gl, c = [0, 0, 0], e = [0, 0, 0]; let n = 0, m = 0; for (let i = 0; i < B.raw.n; i++) { const o = i * 24, dv = B.raw.v; if (dv.getUint8(o + 12) === 13 && dv.getUint8(o + 16) > 180) { for (let j = 0; j < 3; j++) c[j] += dv.getInt16(o + j * 2, true) / 8192; n++; } else if (dv.getUint8(o + 12) === 12 && dv.getUint8(o + 16) > 180) { for (let j = 0; j < 3; j++) e[j] += dv.getInt16(o + j * 2, true) / 8192; m++; } }
    const nz = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; for (let j = 0; j < 3; j++) { c[j] /= n || 1; e[j] /= m || 1; } const a = nz(c.map((q, j) => q - e[j])), F = [0, -1, 0], d = dot(F, a), f = nz(F.map((q, j) => q - a[j] * d)), gun = k === 'long' || k === 'pistol', X = nz(a.map((q, j) => q * (gun ? .97 : .62) + f[j] * (gun ? .22 : .78))), Z = nz(cr(X, cr(f, a))), Y = cr(Z, X), P = c.map((q, j) => q + f[j] * .018);
    const V = [], I = []; for (const [hx, hy, hz, off, mat, oy = 0] of MODEL[k]) for (let s = 0; s < 6; s++) { const ax = s >> 1, sg = s & 1 ? 1 : -1, H = [hx, hy, hz], N = [X, Y, Z][ax].map(q => q * sg), b = V.length; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = [0, 0, 0]; q[ax] = sg * H[ax]; q[(ax + 1) % 3] = u * H[(ax + 1) % 3]; q[(ax + 2) % 3] = v * H[(ax + 2) % 3]; q[0] += off; q[1] += oy; V.push([P.map((w, j) => w + X[j] * q[0] + Y[j] * q[1] + Z[j] * q[2]), N, mat]); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const D = new DataView(new ArrayBuffer(V.length * 24)); V.forEach(([p, N, mat], i) => { const o = i * 24; for (let j = 0; j < 3; j++) { D.setInt16(o + j * 2, p[j] * 8192, true); D.setInt8(o + 8 + j, N[j] * 127); } D.setUint8(o + 6, mat); D.setUint8(o + 7, 255); D.setInt8(o + 11, 120); D.setUint8(o + 12, 13); D.setUint8(o + 16, 255); }); return B.props[k] = this.vao(new Uint8Array(D.buffer), new Uint16Array(I));
  }
  begin(dt, speed) { this.L.length = 0; this.dt = dt; this.sp = speed; if ((this.gc = (this.gc || 0) + 1) % 600 === 0) for (const [k, s] of this.st) if (s.seen < this.gc - 900) this.st.delete(k); }
  /* which clip, and how far through it */
  clip(b, s) {
    const gun = b.weapon?.gun, long = b.weapon?.s === 'long', cz = this.J.clips; if (!b.zombie) { if (b.act?.k === 'board' && b.state === 'act' || ['breakup', 'chop', 'smash'].includes(b.act?.k) && b.state === 'act') { const q = s.t * 1.7 % 1; return ['hammer', q < .62 ? 0 : 1, q < .62 ? 1 : 0, q < .62 ? Math.max(0, (q - .42) / .2) ** 2 : (q - .62) / .38]; } if (b.anim === 'argue' && b.foe && gun && !(b.grab > 0)) return ['aim', 0, 0, 0]; if (b.anim === 'idle' && long && !(b.freeze > 0) && b.armed_) return ['carry', 0, 0, 0]; }
    const t = s.t, C = this.J.clips; const seq = (n, L, rate) => { const q = t * rate, i = Math.floor(q), f = clamp((q - i - .72) / .28); return [n, L[i % L.length], L[(i + 1) % L.length], f * f * (3 - 2 * f)]; }, cyc = (n, ph) => { const c = C[n][1], q = (ph % 1) * c, i = Math.floor(q); return [n, i % c, (i + 1) % c, q - i]; };
    if (b.zombie) return b.anim === 'walk' ? cyc('zwalk', s.dist / .95) : b.anim === 'atk' ? cyc('zatk', t * .85) : b.anim === 'eat' ? seq('zeat', [0, 1], 1.5) : b.anim === 'dead' ? ['dead', b.fr || 0, b.fr || 0, 0] : seq('zidle', [0, 1, 0, 2], .5);
    switch (b.anim) { case 'walk': return b.act?.run || b.act?.play || b.foe ? cyc('run', s.dist / 2.35) : cyc('walk', s.dist / 1.36); case 'dead': return ['dead', b.fr || 0, b.fr || 0, 0]; case 'use': return seq('use', [0, 1], 1.7); case 'talk': return Math.floor(t * .8) % 3 ? ['talk', 0, 0, 0] : seq('idle', [0, 1], .4); case 'argue': return b.foe || b.grab > 0 ? cyc('fight', t * 1.25) : Math.floor(t * 1.8) % 3 ? ['argue', 0, 0, 0] : ['talk', 0, 0, 0]; case 'sit': return ['sit', 0, 0, 0]; case 'sitw': return seq('sitw', [0, 0, 0, 1], .9); case 'sleep': return ['sleep', 0, 0, 0]; default: return b.freeze > 0 || b.act?.on === 'Hiding' && b.state === 'act' ? ['hide', 0, 0, 0] : seq('idle', [0, 0, 1, 0, 2], .35); }
  }
  /* b: any body. o: { key, k (body), pal, id, age, zed, fade } */
  add(b, o) {
    if (!this.ready || this.L.length >= ROWS) return; let s = this.st.get(o.key); const dt = this.dt * Math.max(.0, Math.min(this.sp, 12)), nw = !s; if (nw) this.st.set(o.key, s = { x: b.x, y: b.y, z: b.z, ox: 0, oy: 0, oz: 0, dist: Math.random() * 3, t: Math.random() * 60, m: new Float32Array(NB * 12), face: b.face, bias: b.bias || 0, w: 0, r: Math.random() });
    const B = this.B[o.k] || this.B[0], dx = b.x - s.x, dy = b.y - s.y, d = Math.hypot(dx, dy); if (b.anim === 'walk') s.dist += Math.min(d, 3) / (o.scale || 1); const gap = this.gc - (s.seen ?? this.gc) > 2;
    if (!nw && !gap && s.a !== b.anim) { if (d > .12 && d < 2.8 && Math.abs(b.z - s.z) < 1.4) { s.ox -= dx; s.oy -= dy; s.oz -= b.z - s.z; } s.w = b.anim === 'dead' ? .55 : s.a === 'dead' ? 1.5 : .38; s.len = s.w; } s.a = b.anim; s.x = b.x; s.y = b.y; s.z = b.z; s.seen = this.gc; s.t += dt; if (gap) { s.ox = s.oy = s.oz = 0; s.w = 0; }
    const e = Math.exp(-dt * 5.5); s.ox *= e; s.oy *= e; s.oz *= e; let q = ((b.face - s.face) % 360 + 540) % 360 - 180; s.face += nw || gap ? q : q * (1 - Math.exp(-dt * 11)); s.bias += ((b.bias || 0) - s.bias) * (nw || gap ? 1 : 1 - Math.exp(-dt * 7));
    const [n, i, j, f] = this.clip(b, s), c = this.J.clips[n][0], F = B.f, A = (c + i) * NB * 12, D = (c + j) * NB * 12, M = s.m; s.w -= dt; const g = nw || gap || s.w <= 0 ? 1 : 1 - Math.exp(-dt * 3.2 / s.len / Math.max(.25, s.w / s.len)), row = this.L.length, at = row * NB * 12; for (let k = 0; k < NB * 12; k++) { const v = F[A + k] + (F[D + k] - F[A + k]) * f; this.data[at + k] = M[k] += (v - M[k]) * g; }
    const blink = b.anim === 'sleep' ? 0 : b.anim === 'dead' ? .5 : (s.t * .31 + s.r) % 1 > .965 ? 0 : 1; this.L.push({ ...o, B, row, x: b.x + s.ox, y: b.y + s.oy, z: b.z + s.oz, bias: s.bias, a: (s.face - 90) * RAD, blink, look: Math.sin(s.t * .7 + s.r * 9) > .6 ? 1 : Math.sin(s.t * .5) < -.7 ? -1 : 0, cut: b.anim === 'sleep' && !b.low ? B.cut : 0, out: !b.f && !b.stair });
  }
  upload() { const gl = this.gl, n = this.L.length; if (!n) return; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.bt); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NB * 3, n, gl.RGBA, gl.FLOAT, this.data); }
  place(u, p) { const gl = this.gl; gl.uniform1i(u.uRow, p.row); gl.uniform4f(u.uPos, p.x, p.y, p.z, p.bias); gl.uniform3f(u.uTurn, Math.cos(p.a), Math.sin(p.a), p.scale || 1); }
  /* the outfit and hairstyle this person has. Both stay the same for life, and after it */
  mesh(m, id, vest) { const gl = this.gl, o = m.o[vest === undefined ? (id * 7 + (id >> 3)) % m.o.length : vest ? 0 : 1], h = m.h[(id * 5 + (id >> 2)) % m.h.length]; gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, o[1], gl.UNSIGNED_SHORT, o[0] * 2); gl.drawElements(gl.TRIANGLES, h[1], gl.UNSIGNED_SHORT, h[0] * 2); return (o[1] + h[1]) / 3; }
  shadows(common, env) {
    if (!this.ready || !this.L.length) return; this.upload(); const gl = this.gl, l = a => a[0] * .3 + a[1] * .59 + a[2] * .11, k = .62 * l(env.sun) / (l(env.sun) + l(env.sky)); if (k < .06) return; const u = common(this.ps), s = env.sunDir, z = Math.max(s[2], .28); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.wt); gl.uniform1i(u.uWear, 7); gl.uniform1i(u.uBones, 3); gl.uniform3f(u.uFlat, s[0] / z, s[1] / z, 1); gl.uniform1f(u.uDark, k); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    for (const p of this.L) if (p.out && p.z < .3) { this.place(u, p); this.mesh(p.B.lod[1], p.id || 0, p.vest); } gl.disable(gl.STENCIL_TEST);
  }
  draw(common, k) {
    if (!this.ready || !this.L.length) return; const gl = this.gl, u = common(this.p); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.wt); gl.uniform1i(u.uWear, 7); gl.uniform1f(u.uCutA, k > 1 ? .42 : .3); gl.uniform1i(u.uBones, 3); gl.uniform3f(u.uFlat, 0, 0, 0); const near = k > .8 && this.L.length <= 30 || k > 1.5, H = this.hex ??= new Map(), rgb = h => { let v = H.get(h); if (!v) { const n = parseInt(h.slice(1), 16); H.set(h, v = [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]); } return v; }, P = new Float32Array(18); this.tris = 0;
    const paint = p => { this.place(u, p); ['skin', 'hair', 'top', 'bottom', 'jacket', 'shoes'].forEach((n, i) => P.set(rgb(p.pal[n]), i * 3)); const B = p.B, e = B.eye, id = p.id || 0; gl.uniform3fv(u.uPal, P); gl.uniform3f(u.uPos2, p.x, p.y, p.z); gl.uniform3f(u.uEye, ...e); gl.uniform4f(u.uCoat, p.coat ? .60 : 0, id % 3 ? .47 : .33, .016, p.coat > 1 ? 1 : 0); gl.uniform4f(u.uKind, p.zed || 0, (id * .6180339) % 1 * 10 + .1, B.beard && id % 3 !== 1 ? B.beard : 0, p.fade ?? 1); gl.uniform4f(u.uLook, p.look, p.blink, (B.top - e[2]) / .118, p.cut); gl.uniform3f(u.uBase, ...EYES[p.dark ? id % 2 * 3 : id % 4]); this.tris += this.mesh(B.lod[near ? 0 : 1], id, p.vest); if (p.held && !p.cut && p.blink) { const w = this.prop(B, p.held); gl.bindVertexArray(w.vao); gl.drawElements(gl.TRIANGLES, w.c, gl.UNSIGNED_SHORT, 0); } };
    gl.uniform1f(u.uGhost, 0); const q = this.focus != null && this.L.find(p => p.key === this.focus); for (const p of this.L) if (p !== q) paint(p);
    if (q) { if (!q.cut) { gl.uniform1f(u.uGhost, 1); gl.depthFunc(gl.GREATER); gl.depthMask(false); paint(q); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.uniform1f(u.uGhost, 0); } paint(q); } // seen through whatever is in the way
  }
}
export const stature = (p, k) => { const a = p.age ?? 30; if (k === 9 || k === 10) return clamp(.78 + .0605 * a, .74, 1.5) / (k === 9 ? 1.28 : 1.18); if (a < 17) return clamp(1.50 + .045 * (a - 12), 1.4, 1.72) / (k === 14 ? 1.64 : 1.70); return .965 + ((p.id ?? 0) * 37 % 11) / 11 * .07; };
