// The 3D view's shaders. Light and people follow the overhead game, so colours and faces match it.
import { COMMON, LIGHT } from '../render.js';
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow;
uniform mat4 uVP; uniform vec3 uCamP; const float uScale=1.5;`;
/* the same shade() that the overhead view uses, but with real shadow maps, a free camera and distance haze */
export const LIT = `
uniform sampler2D uLight; uniform vec2 uMap; uniform vec3 uSunDir, uSunCol, uSky, uBounce, uFogC; uniform float uFog, uTime, uSoft, uPost, uWet, uSnow, uIce, uDecay, uNight; uniform vec4 uCar[6]; uniform float uCarN; float gSh=0.;
uniform sampler2DShadow uSM, uDM; uniform mat4 uSMat, uDMat; uniform float uSTex;
vec3 R, U, V;
void setview(vec3 p){ V=normalize(uCamP-p); R=normalize(vec3(V.y,-V.x,1e-5)); U=cross(R,V); }
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float sunAt(vec3 p, vec3 n){
  vec3 q=p+n*.045; vec3 s=(uSMat*vec4(q,1.)).xyz*.5+.5, d=(uDMat*vec4(q,1.)).xyz*.5+.5; float a=1., b=1.;
  if(s.x>0.&&s.y>0.&&s.x<1.&&s.y<1.){ a=0.; float w=uSTex*1.3; s.z-=.0007; if(uSoft>.5){ a=(texture(uSM,s+vec3(-w,-w*.4,0.))+texture(uSM,s+vec3(w*.4,-w,0.))+texture(uSM,s+vec3(w,w*.4,0.))+texture(uSM,s+vec3(-w*.4,w,0.))+texture(uSM,s))*.2; } else a=texture(uSM,s); }
  if(d.x>0.&&d.y>0.&&d.x<1.&&d.y<1.){ d.z-=.0012; b=(texture(uDM,d+vec3(-.0007,-.0003,0.))+texture(uDM,d+vec3(.0007,.0003,0.)))*.5; }
  return a*b;
}
float edge(vec2 p){ return 1.; }
float sky(vec3 p, vec3 n){ vec2 lu=clamp((p.xy+n.xy*.32)/uMap,.002,.998); return smoothstep(.62,.85,mix(texture(uLight,vec2(lu.x,(lu.y+step(2.46,p.z))*.5)).a,1.,step(5.,p.z))); }
vec3 flakes(vec3 p){ return vec3(.79,.825,.89)*(.92+.10*vn(p.xy*2.3+p.z)); }
vec3 seen(vec3 r, vec3 p){ float c=vn(vec2(atan(r.y,r.x)*3.4+p.x*.03,r.z*4.+p.y*.03)); vec3 s=mix(uSky*1.75,uSky*1.05,smoothstep(.0,.9,r.z))*(.78+.5*c); return mix(uBounce*.55+uSky*.10,s,smoothstep(.02,.20,r.z)); }
vec3 shade(vec3 alb, vec3 p, vec3 n, float wrap){
  float up=step(2.46,p.z); vec2 lu=clamp((p.xy+n.xy*.32)/uMap,.002,.998), l2=clamp((p.xy+n.xy*1.15)/uMap,.002,.998); vec4 L=texture(uLight,vec2(lu.x,(lu.y+up)*.5)); float above=smoothstep(4.9,5.05,p.z); L=mix(L,vec4(0.,0.,0.,1.),above);
  float ga=max(L.a,texture(uLight,vec2(l2.x,(l2.y+up)*.5)).a*(1.-above)), sk=mix(L.a,ga,.5*(1.-abs(n.z))); sk*=mix(1.42,1.,smoothstep(.72,.98,sk));
  float nd=max((dot(n,uSunDir)+wrap)/(1.+wrap),0.), sh=nd>0.?sunAt(p,n):0.;
  vec3 lit=uSunCol*nd*sh+uSky*sk*(.70+.30*n.z)+uBounce*(1.-.6*n.z)*sk; gSh=sh*step(0.,dot(n,uSunDir)); lit+=(uSunCol*.10+uBounce*.3)*max(dot(n.xy,uSunDir.xy),0.)*sk; lit+=L.rgb*2.4*(.85+.15*n.z);
  for(int i=0;i<6;i++){ if(float(i)>=uCarN) break; vec2 d=p.xy-uCar[i].xy; float f=dot(d,uCar[i].zw), s=abs(d.x*uCar[i].w-d.y*uCar[i].z), w=.75+f*.34; if(f>0.&&f<16.&&s<w&&L.a>.55) lit+=vec3(1.,.93,.75)*1.7*(1.-f/16.)*(1.-s/w)*(1.-smoothstep(1.,2.8,p.z)); } return alb*lit;
}
vec3 fogCol(vec3 d){ float s=max(dot(d,uSunDir),0.); return uFogC+uSunCol*vec3(.34,.27,.17)*(pow(s,6.)*.8+pow(s,40.)*.5)*(1.-uNight*.85); }
vec3 finish(vec3 c, vec3 p){
  vec3 d=p-uCamP; float l=length(d); c=mix(c,fogCol(d/l),1.-exp(-pow(l*uFog,1.45))); if(uPost>.5) return c;
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.93); c=c*1.06; vec3 k=max(c-.68,0.); c=min(c,.68)+.32*(1.-exp(-k/.32)); return c;
}
/* how a surface shines: r is how rough it is */
vec3 shine(vec3 n, float r, float f0, float sky){ vec3 h=normalize(V+uSunDir); float a=max(r*r,.03), a2=a*a, nh=max(dot(n,h),0.), nl=max(dot(n,uSunDir),0.), nv=max(dot(n,V),.05), d=nh*nh*(a2-1.)+1.; float D=a2/(3.1416*d*d), F=f0+(1.-f0)*pow(1.-max(dot(V,h),0.),5.), G=.25/mix(nl*nv*2.,nl+nv,a+.001); vec3 q=reflect(-V,n); float Fe=f0+(max(1.-r,f0)-f0)*pow(1.-nv,5.);
  return uSunCol*gSh*min(D*F*G*nl*3.,6.)+mix(uBounce*.6,uSky*1.25+uFogC*.15,smoothstep(-.1,.4,q.z))*Fe*(1.-r*.6)*sky; }`;
const PHOTO = `
uniform sampler2DArray uPh, uBp; uniform vec4 uLay[22]; uniform float uFine;
/* tilt a normal by a picture of bumps, whichever way the picture runs */
vec3 tilt(vec3 n, vec2 t, vec2 b, float k){ vec3 p1=dFdx(vP), p2=dFdy(vP); vec2 t1=dFdx(t), t2=dFdy(t); vec3 a=cross(p2,n), c=cross(n,p1), T=a*t1.x+c*t2.x, B=a*t1.y+c*t2.y; float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20)); return normalize(n+(T*b.x-B*b.y)*m*k); }`;
/* walls, trees, furniture, cars. Each shape carries a row number in the table of materials */
export const SVS = HEAD + `
layout(location=0) in vec3 aP; layout(location=1) in uint aM; layout(location=2) in vec4 aN; layout(location=3) in vec3 aU; layout(location=4) in vec4 iPos; layout(location=5) in vec4 iTint; layout(location=6) in vec4 iEx;
uniform float uSc, uTime, uWind; uniform vec2 uPiv; uniform highp sampler2D uMat; out vec3 vP, vN, vU; out float vAO; flat out int vM; flat out float vSlot, vSeed; flat out vec4 vTint;
void main(){
  vec3 q=aP*uSc, n=aN.xyz; q*=vec3(iEx.xy,abs(iEx.x)); n.xy*=sign(iEx.xy); float c=cos(iPos.w), s=sin(iPos.w); mat2 T=mat2(c,s,-s,c); q.xy=T*(q.xy-uPiv)+uPiv; n.xy=T*n.xy;
  vM=aM>=65534u?int(aM==65534u?iEx.z:iEx.w):int(aM); vSlot=aM>=65534u?1.:0.; vAO=aN.w; vU=aU*uSc; vTint=iTint; vSeed=fract(iPos.x*.731+iPos.y*.379); vec3 p=q+iPos.xyz;
  if(texelFetch(uMat,ivec2(0,vM),0).a>10.5){ float w=uTime*1.1, h=min(q.z,5.); p.xy+=vec2(sin(w+p.x*.5+p.y*.3)+.5*sin(w*2.3+p.x*2.1),.6*sin(w*1.3+p.y*.7))*.012*h*uWind*(.5+vAO); p.xy+=vec2(sin(w*3.1+p.y*6.),sin(w*2.7+p.x*6.))*.006*uWind*min(h,1.); }
  vP=p; vN=n; gl_Position=uVP*vec4(p,1.);
}`;
export const SFS = HEAD + LIT + `
uniform highp sampler2D uMat; uniform sampler2D uNz, uLeaf; uniform float uGlass; in vec3 vP, vN, vU; in float vAO; flat in int vM; flat in float vSlot, vSeed; flat in vec4 vTint; out vec4 o;` + PHOTO + `
float nz(vec2 q){ return texture(uNz,q/32.).r; }
void main(){
  setview(vP); vec3 n=normalize(vN); if(dot(n,V)<0.) n=-n; float dist=length(uCamP-vP);
  if(uGlass>.5){ vec3 r=reflect(-V,n); float F=.06+.94*pow(1.-max(dot(n,V),0.),4.); vec3 e=mix(uBounce*.5+uSky*.15,uSky*1.25,smoothstep(-.05,.35,r.z+.25*(vn(r.xy*4.)-.5))); e+=uSunCol*pow(max(dot(r,uSunDir),0.),180.)*2.; o=vec4(finish(e,vP),clamp(.20+F*.75,0.,.92)); return; }
  vec4 A=texelFetch(uMat,ivec2(0,vM),0), B=texelFetch(uMat,ivec2(1,vM),0), C=texelFetch(uMat,ivec2(2,vM),0), D=texelFetch(uMat,ivec2(3,vM),0); int k=int(A.a+.5); float sc=B.a, amt=C.a; vec3 a=A.rgb, u=vU;
  vec3 dx=dFdx(vU), dy=dFdy(vU); vec3 fa=abs(cross(dx,dy)); float hor=abs(n.x)>abs(n.y)?vP.y:vP.x; if(vSlot>.5){ u=vec3(hor,0.,vP.z); fa=vec3(0.,1.,0.); } float hg=0., gl=0.; 
  #define AX(s) (fa.x>fa.y&&fa.x>fa.z?u.yz*(s).yz:fa.y>fa.z?u.xz*(s).xz:u.xy*(s).xy)
  int ly=int(D.a+.5)-1; float rough=.85, cav=1.; vec2 lt=vec2(0.); vec3 nB=n; vec2 q=AX(vec3(1.)); float px=max(length(dFdx(vP)),length(dFdy(vP))), near=1.-smoothstep(5.,22.,dist);
  if(ly>=0){
    if(k==7||k==10||k==5||vSlot>.5) lt=vec2(hor,-vP.z); else if(k==8||k==9) lt=vec2(abs(n.x)>abs(n.y)?vP.y:vP.x,u.y); else if(k==2) lt=(fa.x>fa.y&&fa.x>fa.z?u.zy:fa.y>fa.z?u.zx:u.yx)+vSeed*7.3; else lt=q+vSeed*5.1; if(k==7&&abs(n.z)>.7) lt=vP.xy;
    lt/=uLay[ly].a; vec3 rel=min(texture(uPh,vec3(lt,float(ly))).rgb/uLay[ly].rgb,vec3(2.3)); if(vSlot>.5&&k!=7) rel=mix(vec3(dot(rel,vec3(.333))),rel,.5); vec3 bs=mix(A.rgb,B.rgb,k==7?.30:k==2?.28:.40); float lo=nz(vP.xy*1.3+vP.z*1.1);
    if(k==5){ float w=sin((vSlot>.5?hor:q.x)*20.*sc)*.5+.5; bs=mix(A.rgb,B.rgb,mix(smoothstep(.42,.58,w),.5,smoothstep(.02,.06,px*sc*.25))); rel=mix(vec3(1.),rel,.6); }
    if(k==10){ float h=2.5/15., f=fract(vP.z/h), s=smoothstep(.0,.10+px*6.,f); bs=A.rgb*mix(.55,1.,mix(s,.9,smoothstep(.02,.1,px))); rel=mix(vec3(1.),rel,.8); n=normalize(n+vec3(0.,0.,-.10)); }
    if(k==3) bs=mix(A.rgb,B.rgb,smoothstep(.40,.72,nz(q*4.*sc))*amt); if(k==1) bs=mix(A.rgb,B.rgb,smoothstep(.42,.72,nz(q*2.2*sc))*.45); if(k==4) bs=mix(A.rgb,B.rgb,smoothstep(.46,.58,nz(q*3.*sc)*.6+nz(q*11.*sc)*.4)); if(k==8||k==9) bs=mix(bs*mix(.86,1.12,lo),vec3(.22,.25,.13),smoothstep(.62,.9,nz(vP.xy*.9+vP.z*.5)*.7+nz(vP.xy*4.)*.35)*.55);
    a=bs*rel*(k==7?mix(.88,1.08,lo):1.);
    if(uFine>.5&&dist<45.){ vec4 b=texture(uBp,vec3(lt,float(ly))); float fd=1.-smoothstep(22.,45.,dist); rough=mix(.85,b.b,fd); cav=mix(1.,b.a,.85*fd); nB=tilt(n,lt,b.rg*2.-1.,(k==6||vSlot>.5&&k!=7&&k!=1?.45:1.)*fd); } else nB=n; }
  else if(k==7){ vec2 w=D.yz; bool tl=abs(w.x-w.y)<.001; float row=floor(vP.z/w.y), x=hor/w.x+(tl?0.:.5*mod(row,2.)); if(abs(n.z)>.7){ row=floor(vP.y/w.y); x=vP.x/w.x+.5*mod(row,2.); } vec2 f=vec2(fract(x),abs(n.z)>.7?fract(vP.y/w.y):fract(vP.z/w.y)); vec2 e=min(f,1.-f)*w; float d=min(e.x,e.y), m=smoothstep(.0025-px*.5,.0065+px*.9,d); m=mix(m,.86,smoothstep(.010,.045,px)); float r=h21(vec2(floor(x),row)); vec3 b=mix(A.rgb,B.rgb,r)*(.90+.2*h21(vec2(row,floor(x)+3.)));
    b*=mix(.80,1.14,nz(vec2(hor,vP.z)*9.))*mix(.92,1.06,nz(vec2(hor,vP.z)*60.)); if(tl) b=mix(A.rgb,B.rgb,r*.5)*mix(.96,1.03,nz(vec2(hor,vP.z)*4.)); a=mix(C.rgb*.92,b,m); hg=m*.007; if(tl) rough=.28; }
  else if(k==10){ float h=2.5/15., f=fract(vP.z/h); a=mix(A.rgb,B.rgb,smoothstep(.48,.8,nz(vec2(hor*1.2,vP.z*9.)*1.3))*.55); float s=smoothstep(.0,.10+px*6.,f); a*=mix(.52,1.,mix(s,.9,smoothstep(.02,.1,px))); n=normalize(n+vec3(0.,0.,-.10)); }
  else if(k==8||k==9){ bool sl=k==9; vec2 t=vec2(u.x*4.,u.y/.268); float row=floor(t.y); if(sl) t.x+=.5*mod(row,2.); vec2 f=fract(t); float r=h21(vec2(floor(t.x)+floor(vSeed*90.),row)); a=mix(A.rgb,B.rgb,r*.75)*mix(.84,1.16,nz(vP.xy*5.+vP.z*3.)); float fine=1.-smoothstep(.03,.11,px); float ey=smoothstep(.0,.16,f.y), ex=sl?smoothstep(.0,.05,min(f.x,1.-f.x)):.62+.38*sin(f.x*3.14159); a*=mix(.84,mix(.50,1.,ey)*mix(.62,1.,ex),fine); hg=(sl?.006*ex:.030*sin(f.x*3.14159))*fine+.012*(1.-f.y)*fine; a=mix(a,vec3(.27,.30,.17),smoothstep(.66,.85,nz(vP.xy*2.2+vP.z))*.45); gl=sl?.05:.0; }
  else if(k==2){ vec3 s=vec3(1.2,14.,14.)*3.*sc; vec2 g=AX(s); float v=nz(g+vSeed*17.), v2=nz(g*2.7); a=mix(A.rgb,B.rgb,smoothstep(.30,.72,v*.7+v2*.3)); a*=mix(.90,1.08,nz(q*3.+vSeed*9.)); hg=v*.0016; }
  else if(k==1){ float g=nz(q*2.2*sc+vSeed*(1.-vSlot)*11.)*.6+nz(q*6.1*sc)*.4, h=nz(q*14.*sc); a=mix(A.rgb,B.rgb,smoothstep(.44,.70,g)*mix(1.,.38,vSlot)); a=mix(a,B.rgb,smoothstep(.5,.75,h)*mix(.35,.2,vSlot)); hg=h*.0016; }
  else if(k==3){ float g=nz(q*60.*sc), h=nz(q*4.*sc); a=mix(A.rgb,B.rgb,smoothstep(.3,.7,g)*amt*near); a=mix(a,B.rgb,smoothstep(.45,.75,h)*amt); hg=g*.0012+h*.006; }
  else if(k==4){ float g=nz(q*3.*sc)*.6+nz(q*11.*sc)*.4; a=mix(A.rgb,B.rgb,smoothstep(.46,.58,g)); hg=g*.003; }
  else if(k==5){ float w=sin((vSlot>.5?hor:q.x)*20.*sc)*.5+.5; a=mix(A.rgb,B.rgb,mix(smoothstep(.42,.58,w),.5,smoothstep(.02,.06,px*sc*.25))); a*=mix(.95,1.03,nz(q*6.)); }
  else if(k==6){ vec2 c=floor(q*sc); a=mix(A.rgb,B.rgb,mix(mod(c.x+c.y,2.),.5,smoothstep(.2,.6,px*sc))); a*=mix(.9,1.06,nz(q*30.)); }
  else if(k==11){ if(vU.z<8.5){ vec2 c=vec2(mod(floor(vU.z),2.),floor(vU.z*.5)); vec4 t=texture(uLeaf,(clamp(vU.xy,.004,.996)+c)*.5); if(t.a<.42-min(.27,dist*.007)) discard; a=mix(vec3(dot(a,vec3(.3,.59,.11))),a,.82)*t.rgb*1.75; } a*=mix(.74,1.26,nz(vP.xy*1.1+vP.z*.9))*(.90+.22*vSeed); }
  else { a=mix(A.rgb,mix(A.rgb,B.rgb,amt),smoothstep(.35,.75,nz(q*7.*min(sc,3.)+vSeed*(1.-vSlot)*7.))); if(vSlot>.5) a*=mix(.93,1.03,nz(q*1.7)); }
  if(vTint.a>1.5){ if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5) discard; a=(.2+dot(a,vec3(.4,.45,.15)))*vTint.rgb; } else if(D.x>.5) a*=vTint.rgb*1.22; else if(vTint.a>0.) a*=mix(vec3(1.),vTint.rgb,vTint.a);
  if(ly<0&&hg!=0.&&near>.02){ vec3 p1=dFdx(vP), p2=dFdy(vP), r1=cross(p2,n), r2=cross(n,p1); float det=dot(p1,r1); vec3 g=sign(det)*(dFdx(hg)*r1+dFdy(hg)*r2); n=normalize(abs(det)*n-clamp(g,-abs(det)*.9,abs(det)*.9)*near*.8); }
  n=ly>=0?nB:n; bool leaf=k==11; float fl=vP.z-floor(vP.z/2.5+.02)*2.5; float ao=leaf?vAO:mix(.72,1.,smoothstep(0.,.45,fl)); if(vSlot>.5) ao*=mix(.86,1.,smoothstep(2.5,2.15,fl));
  if(!leaf&&vSlot>.5&&vP.z<2.) a=mix(a,a*vec3(.66,.66,.56),smoothstep(.55,.0,vP.z)*.55*smoothstep(.3,.6,nz(vec2(hor*2.,vP.z*3.))));
  if(uSnow>.01){ float q=n.z+.34*smoothstep(.5,.15,vP.z)+.3*(nz(vP.xy*3.)-.5), ks=smoothstep(1.02-.62*uSnow,1.16-.56*uSnow,q+(leaf?.25:0.))*sky(vP,n); a=mix(a,flakes(vP),ks*min(1.,.55+uSnow)); } if(uWet>.02&&!leaf) a*=1.-.22*uWet*sky(vP,n);
  vec3 c=shade(a*ao*cav,vP,n,leaf?.45:.08); if(!leaf&&uFine>.5){ if(ly<0) rough=rough<.5?rough:k==0?.55:.8; float op=texture(uLight,vec2(vP.x/uMap.x,(vP.y/uMap.y+step(2.46,vP.z))*.5)).a; c+=shine(n,clamp(rough,.12,1.),.04,mix(.25,1.,smoothstep(.55,.95,op))*ao*cav); }
  if(leaf){ float t=pow(max(dot(-V,uSunDir),0.),3.); c+=a*uSunCol*vec3(.55,.62,.20)*t*sunAt(vP,n)*ao; }
  bool glass=k==0&&D.x<.5&&abs(sc-.35)<.01; if(D.x>.5&&A.b>.72&&A.r>.72&&vTint.a<-.5||glass){ float g=glass?1.:.45; vec3 r=reflect(-V,n); float F=(.05+.95*pow(1.-max(dot(n,V),0.),4.))*g; vec3 e=mix(uBounce*.5+uSky*.12,uSky*1.3,smoothstep(-.06,.30,r.z+.2*(vn(r.xy*5.+vP.xy*.2)-.5))); c+=e*(F+.05*g)+uSunCol*sunAt(vP,n)*pow(max(dot(r,uSunDir),0.),glass?220.:60.)*(glass?1.6:.7); }
  o=vec4(finish(c,vP),1.);
}`;
/* seen from the sun: only how far away things are matters */
export const DFS = `#version 300 es
precision highp float; void main(){}`;
export const LFS = `#version 300 es
precision highp float; precision highp int; uniform highp sampler2D uMat; uniform sampler2D uLeaf; in vec3 vU; flat in int vM; void main(){ if(vU.z<8.5&&texelFetch(uMat,ivec2(0,vM),0).a>10.5){ vec2 c=vec2(mod(floor(vU.z),2.),floor(vU.z*.5)); if(textureLod(uLeaf,(clamp(vU.xy,.004,.996)+c)*.5,1.).a<.4) discard; } }`;
export const GVS = HEAD + `
layout(location=0) in vec3 aP; layout(location=1) in float aL; out vec3 vP; flat out float vL; void main(){ vP=aP; vL=aL; gl_Position=uVP*vec4(aP,1.); }`;
export const GFS = HEAD + LIT + `
uniform sampler2DArray uGround; uniform sampler2D uNz; uniform float uGm[20]; in vec3 vP; flat in float vL; out vec4 o;` + PHOTO + `
void main(){
  setview(vP); vec3 n=vec3(0.,0.,1.), a; float d=length(uCamP-vP);
  if(vL>199.){ a=vec3(.70,.69,.64)*(.94+.1*texture(uNz,vP.xy*.1).r); o=vec4(finish(shade(a,vP-vec3(0.,0.,.06),vec3(0.,0.,-1.),0.)+a*uBounce*.35*texture(uLight,vec2(vP.x/uMap.x,(vP.y/uMap.y+step(2.6,vP.z))*.5)).a,vP),1.); return; }
  if(vL>98.5){ vec2 w=vP.xy; float t=uTime; n=normalize(vec3(vn(w*1.7+vec2(-t*.5,0.))-.5+.5*(vn(w*5.-t)-.5),vn(w*vec2(.8,2.6)+vec2(-t*.3,9.))-.5,3.)); vec3 r=reflect(-V,n); float F=.06+.94*pow(1.-max(dot(n,V),0.),4.); a=mix(vec3(.10,.12,.09)*uSky*1.4,uSky*1.1,F*smoothstep(-.1,.3,r.z))+uSunCol*pow(max(dot(r,uSunDir),0.),90.)*.8; if(uIce>.02) a=mix(a,shade(mix(vec3(.42,.50,.54),flakes(vP),uSnow*.7),vP,vec3(0.,0.,1.),0.),smoothstep(.75-.85*uIce,.95-.85*uIce,vn(w*.55)*.6+vn(w*1.7)*.4)); o=vec4(finish(a,vP),1.); return; }
  if(vL>95.){ a=vec3(.33,.31,.27)*(.7+.5*vn(vP.xy*3.+vP.z*9.)); o=vec4(finish(shade(a,vP,vec3(0.,V.y>0.?1.:-1.,0.),.3),vP),1.); return; }
  int ly=int(uGm[int(vL+.5)]); float rough=.9, cav=1.; vec3 c1=texture(uGround,vec3(vP.xy*.25,vL)).rgb; bool grass=vL>12.5&&vL<15.5; float big=texture(uNz,vP.xy*.021).r, mid=texture(uNz,vP.yx*.083+.3).r;
  if(ly>=0){ vec3 bs=textureLod(uGround,vec3(vP.xy*.25,vL),9.).rgb; vec2 t=vP.xy/uLay[ly].a, t2=mat2(.8,.6,-.6,.8)*t*.73+.37; if(ly==21) t=t.yx; bool mixy=grass||vL<.5||vL>11.5; float w=mixy?smoothstep(.38,.62,mid):0.; vec3 ph=texture(uPh,vec3(t,float(ly))).rgb; if(mixy) ph=mix(ph,texture(uPh,vec3(t2,float(ly))).rgb,w); vec3 rel=min(ph/uLay[ly].rgb,vec3(2.4)); if(grass) rel=mix(vec3(dot(rel,vec3(.333))),rel,.45)*1.04; c1=bs*rel;
    if(uFine>.5&&d<40.){ vec4 b=texture(uBp,vec3(t,float(ly))); if(mixy) b=mix(b,texture(uBp,vec3(t2,float(ly))),w); float fd=1.-smoothstep(18.,40.,d); rough=mix(.9,b.b,fd); cav=mix(1.,b.a,.9*fd); n=tilt(n,t,b.rg*2.-1.,(grass?.8:1.)*fd); } }
  else if(d>6.||grass){ vec3 c2=texture(uGround,vec3(mat2(.8,.6,-.6,.8)*vP.xy*.171+.37,vL)).rgb; if(grass||vL<1.5) c1=mix(c1,c2,smoothstep(.35,.65,mid)*.8); }
  a=c1*mix(.84,1.16,big); if(grass) a*=mix(vec3(1.10,1.03,.82),vec3(.88,1.0,.92),mid)*1.05; if(vL<1.5) a=mix(a,a*.78,smoothstep(.55,.8,mid)*.6);
  float lm=dot(c1,vec3(.33)); if(ly<0&&d<14.){ vec3 p1=dFdx(vP), p2=dFdy(vP); float h=lm*(grass?.05:.02); vec2 g=vec2(dFdx(h),dFdy(h)); float det=p1.x*p2.y-p1.y*p2.x; if(abs(det)>1e-9){ vec2 s=vec2(p2.y*g.x-p1.y*g.y,p1.x*g.y-p2.x*g.x)/det; n=normalize(vec3(-clamp(s,-1.2,1.2)*(1.-d/14.),1.)); } }
  float opn=sky(vP,vec3(0.)); float pud=uWet*opn*(grass?0.:smoothstep(.50,.72,mid+.25*(big-.5))); if(uSnow>.01){ float ks=smoothstep(.95-.95*uSnow,1.15-.95*uSnow,.35+.6*mid+.35*texture(uNz,vP.xy*.35).r)*opn; a=mix(a,flakes(vP),ks); rough=mix(rough,.8,ks); n=normalize(mix(n,vec3(0.,0.,1.),ks*.7)); } a*=1.-.30*uWet*opn; rough=mix(rough,.10,pud); n=normalize(mix(n,vec3(0.,0.,1.),pud));
  vec3 c=shade(a*cav,vP,n,grass?.25:.05); if(uFine>.5&&!grass){ float op=texture(uLight,vec2(vP.x/uMap.x,(vP.y/uMap.y+step(2.46,vP.z))*.5)).a; c+=shine(n,clamp(rough*(vL>3.5&&vL<6.5?.75:1.),.15,1.),.04,mix(.3,1.,smoothstep(.55,.95,op))*cav); } if(grass) c+=a*uSunCol*vec3(.30,.34,.10)*pow(max(dot(-V,uSunDir),0.),2.)*gSh; o=vec4(finish(c,vP),1.);
}`;
export const CVS = HEAD + `
layout(location=0) in vec2 aQ; layout(location=1) in vec4 iA; layout(location=2) in vec4 iR; layout(location=3) in vec4 iT; uniform vec2 uAt; out vec2 vT; out vec3 vP; flat out vec4 vC;
void main(){ vT=(iR.xy+aQ*iR.zw)/uAt; vC=iT; vP=vec3(iA.xy+(aQ-.5)*iA.zw,.012); gl_Position=uVP*vec4(vP,1.); gl_Position.z-=.00018*gl_Position.w; }`;
export const CFS = HEAD + LIT + `
uniform sampler2D uDec; in vec2 vT; in vec3 vP; flat in vec4 vC; out vec4 o; void main(){ setview(vP); vec4 c=texture(uDec,vT); float a=c.a*vC.a; if(a<.01) discard; o=vec4(finish(shade(c.rgb*vC.rgb,vP,vec3(0.,0.,1.),.05),vP),a); }`;
export const KVS = `#version 300 es
precision highp float; out vec2 vQ; void main(){ vQ=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.; gl_Position=vec4(vQ,1.,1.); }`;
export const KFS = HEAD + LIT + `
in vec2 vQ; uniform vec3 uR, uU, uF; uniform vec2 uTan; uniform float uOver; out vec4 o; float fb(vec2 p){ float a=0.,k=.5; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<6;i++){ a+=k*vn(p); p=m*p+3.7; k*=.52; } return a; }
void main(){ vec3 d=normalize(uF+uR*vQ.x*uTan.x+uU*vQ.y*uTan.y); float h=max(d.z,0.), s=max(dot(d,uSunDir),0.); vec3 zen=uSky*vec3(.60,.70,.80); vec3 c=mix(uFogC*1.02,mix(zen,uSky*vec3(.80,.84,.88),uOver),smoothstep(.02,.55,h)); vec2 q=d.xy/(h+.16); float cl=fb(q*1.15+uTime*.006), c2=fb(q*1.15+uSunDir.xy*.22+uTime*.006), m=mix(smoothstep(.40,.66,cl),smoothstep(.05,.40,cl),uOver); vec3 cc=mix(uSky*vec3(.92,.90,.88),uSky*1.15+uSunCol*.20,clamp(.55+(cl-c2)*3.2,0.,1.))*mix(1.,.86,uOver)+uSunCol*vec3(.30,.20,.10)*pow(s,5.)*(1.-uNight*.8);
  if(uNight>.2){ vec2 g=floor(q*190.); c+=vec3(.75,.8,.9)*step(.9965,h21(g))*(uNight-.2)*(1.-m)*smoothstep(.1,.35,h)*(.6+.4*sin(uTime*2.+h21(g+3.)*40.)); }
  c=mix(c,cc,m*mix(.82,.94,uOver)*smoothstep(.01,.20,h)); c+=uSunCol*vec3(.9,.72,.45)*(pow(s,350.)*1.2*(1.-m*.7)+pow(s,18.)*.20*(1.-uNight*.8))*(1.-uOver*.9); c=mix(fogCol(d),c,smoothstep(-.01,.20,d.z)); if(uPost<.5) c=min(c,1.)*.99; else c+=uSunCol*pow(s,1800.)*14.*(1.-m*.8)*(1.-uOver)*(1.-uNight*.6); o=vec4(c,1.); }`;
export const PVS = HEAD + `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; uniform float uPx; out vec4 vC; void main(){ vC=aC; gl_Position=uVP*vec4(aP.xyz,1.); gl_PointSize=max(1.,aP.w*uPx/gl_Position.w); }`;
export const PFS = `#version 300 es
precision highp float; in vec4 vC; out vec4 o; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; o=vC.a<0.?vec4(vC.rgb*pow(1.-r,2.2),0.):vec4(vC.rgb*vC.a*(1.-r*r),vC.a*(1.-r*r)); }`;
/* ---- people close up: photographed skin, worn clothes, survivor gear and proper rot. Only people have uWear */
const put = (s, a, b) => { if (!s.includes(a)) throw new Error('a shader this view borrows has changed'); return s.replace(a, () => b); };
const closeV = v => { if (!v.includes('uMorph')) return v; v = put(v, 'abs(vR.x)<.10&&vM<3){', 'abs(vR.x)<.10&&(vM<3||vL==254)){');
  v = put(v, 'out vec3 vR,', 'uniform mat4 uArmM; uniform float uArmOn; out vec2 vArm; out vec3 vR,'); v = put(v, 'vP=p;', 'if(uArmOn>.5){ p=(uArmM*vec4(p,1.)).xyz; n=mat3(uArmM)*n; vN=n; } vP=p; vArm=vec2(0.); for(int i=0;i<4;i++){ uint b=aB[i]; if((b>4u&&b<8u)||(b>10u&&b<14u)){ vArm.x+=aW[i]; if(b!=5u&&b!=11u) vArm.y+=aW[i]; } }');
  return put(v, 'vec3 p=(vec4(q,1.)*B)', `if(vL==254&&vM>11&&uCoat.x>0.&&vR.z>uEye.z*uCoat.y-.01) q+=aN.xyz*uCoat.z*1.5;
  vec3 p=(vec4(q,1.)*B)`); };
const closeF = f => { if (!f.includes('uWear')) return f; f = put(f, 'uniform sampler2DArray uWear;', `uniform sampler2DArray uWear; uniform float uSkinL, uGrime; in vec2 vArm;
float pore(vec2 u){ return dot(texture(uWear,vec3(u.x,1.-u.y,uSkinL)).rgb,vec3(.3,.5,.2)); }`);
  f = put(f, 'if(dot(n,V)<0.) n=-n; float px=', `if(dot(n,V)<0.) n=-n; vec3 ph=vec3(1.); bool pic=uSkinL>0.&&vL==255&&vM==1&&vU.x+vU.y>.004;
  if(uSkinL>0.){ vec2 ux=dFdx(vU), uy=dFdy(vU); vec3 d1=dFdx(vP), d2=dFdy(vP), c0=texture(uWear,vec3(vU.x,1.-vU.y,uSkinL)).rgb; if(pic){ ph=c0*2.; float h0=dot(c0,vec3(.3,.5,.2)); vec3 r1=cross(d2,n), r2=cross(n,d1); float dt=dot(d1,r1); vec3 g=sign(dt)*((pore(vU+ux)-h0)*r1+(pore(vU+uy)-h0)*r2); n=normalize(abs(dt)*n-g*mix(.006,.016,uKind.x)); } }
  float px=`);
  f = put(f, 'a=uPal[0]*vec3(.90,.865,.84);', 'a=uPal[0]*vec3(.90,.865,.84)*(pic?mix(vec3(dot(ph,vec3(.33))),ph,.55):vec3(1.)); if(uSkinL>0.) a=mix(a,vec3(dot(a,vec3(.3,.59,.11)))*vec3(1.06,1.,.93),.22); float soft=pic?.35:1.;');
  f = put(f, 'dead(uPal[0],vR,seed),smoothstep(.45,.95,zed))', 'dead(uPal[0],vR,seed)*(pic?vec3(.35+1.05*dot(ph,vec3(.33))):vec3(1.)),smoothstep(.45,.95,zed))');
  f = put(f, 'vec3(.55,.42,.42),zed),lip)', 'vec3(.55,.42,.42),zed),lip*soft)'); f = put(f, 'a*=1.-.34*old*ell(', 'a*=1.-.34*soft*old*ell('); f = put(f, 'a*=1.-.15*old*smoothstep(', 'a*=1.-.15*soft*old*smoothstep('); f = put(f, 'a*=1.-(.10+.30*old)*ell(', 'a*=1.-(.10+.30*old)*soft*ell('); f = put(f, '.9)*.42*lv*fair)', '.9)*.42*lv*fair*soft)'); f = put(f, '.8)*.36*lv*fair)', '.8)*.36*lv*fair*soft)');
  f = put(f, '} else if(m>8){', `} else if(vL==254){ float f=fract(seed*9.13), wv=vn(vec2((vR.x+vR.y)*420.,vR.z*420.)), wear=n3(vR*19.+seed), big=n3(vR*6.+seed*2.);
    if(m==12){ a=vec3(.60,.55,.46); float b=fract(vR.x*46.+vR.z*8.); a*=mix(1.,.62+.45*smoothstep(0.,.16,b),fine); a=mix(a,vec3(.26,.045,.03),smoothstep(.56,.68,big+.12*wear)*.85); }
    else if(m==13){ a=f<.35?vec3(.27,.275,.17):f<.65?vec3(.44,.365,.245):f<.80?vec3(.15,.155,.16):vec3(.33,.32,.30); a*=mix(1.,.72+.55*wv,fine); a*=mix(.70,1.25,wear); a=mix(a,a*1.5+.02,smoothstep(.62,.80,wear)*.35); }
    else { a=m==14?vec3(.27,.155,.088):vec3(.125,.118,.110); float cr=abs(n3(vR*vec3(46.,46.,60.)+seed)-.5); a*=mix(.72,1.2,wear); a=mix(a*1.9+.015,a,smoothstep(.0,.045,cr)*.5+.5); gloss=.16+.20*wear; }
    a*=mix(.80,1.06,big); n=normalize(n+(vec3(vn(vR.yz*90.),vn(vR.xz*90.+7.),vn(vR.xy*90.+3.))-.5)*.20*fine); if(zed>.5) a*=.72;
  } else if(m>8){`);
  f = put(f, 'c+=(uSky*L.a+L.rgb)*rim*.10*ao;', 'c+=a*ao*(uSky*L.a*(.42+.30*max(n.z,0.))+L.rgb*.30)+(uSky*L.a+L.rgb)*rim*.13*ao;');
  return put(f, 'float ao=mix(.38,1.,smoothstep(.05,.95,vAO))', `if(uGrime>0.&&(m<9||vL==254)){ // months without a washing machine: dust in the folds, mud at the bottom, black hands
    float g=uGrime*(1.-.35*zed), big=n3(vR*5.+seed*1.7), mid=n3(vR*17.+seed*4.1), fin=n3(vR*61.+seed), ax=abs(vR.x), up=smoothstep(uEye.z*.50,.02,vR.z), hands=smoothstep(.42,.66,ax)*float(m==1), fold=smoothstep(.95,.35,vAO);
    float k=smoothstep(.72-.34*g,.90-.20*g,big*.55+mid*.45+.16*up+.16*hands+.14*fold+.10*(fin-.5)); vec3 mud=mix(vec3(.17,.128,.085),vec3(.30,.25,.18),fin);
    if(m>2||vL==254){ float l=dot(a,vec3(.3,.59,.11)); a=mix(a,vec3(l)*vec3(1.02,.96,.86),.30*g); a=a*(1.-.10*g)+vec3(.022,.019,.014)*g; } a=mix(a,mud*mix(1.,dot(a,vec3(.33))*3.2,.35),k*(m==1||m==2?.42:.60)*g); gloss*=1.-.6*k;
    if(m>2&&m<6&&zed<.5){ float s=smoothstep(.72,.80,n3(vR*9.+seed*8.)*.7+fin*.3)*step(.45,fract(seed*6.7)); a=mix(a,vec3(.17,.050,.034),s*.55*g); } }
  if(pic&&zed>.5){ // skin that has split and slipped
    float s=n3(vR*vec3(13.,13.,10.)+seed*6.3), e=n3(vR*58.+seed), k=smoothstep(.615,.640,s+.05*(e-.5)); vec3 fl=mix(vec3(.17,.020,.016),vec3(.30,.085,.055),smoothstep(.35,.7,e)); fl=mix(fl,vec3(.42,.36,.27),smoothstep(.72,.76,s)); a=mix(a*(1.-.5*smoothstep(.575,.62,s)),fl,k*.92); gloss=max(gloss,k*.55); n=normalize(n+(vec3(e,n3(vR*58.+9.),n3(vR*58.+17.))-.5)*.7*k); }
  float ao=mix(.38,1.,smoothstep(.05,.95,vAO))`); };
/* the overhead game's people, cars and animals, redrawn for a free camera */
export const freeVert = v => { const a = v.indexOf('vec2 s=vec2((p.x-p.y)*64.'); if (a < 0) throw new Error('a shader this view borrows has changed'); return closeV(v.slice(0, a)).replace(COMMON, HEAD) + 'gl_Position=uVP*vec4(p,1.); }'; };
export const freeFrag = f => { if (!f.includes(LIGHT)) throw new Error('a shader this view borrows has changed'); return closeF(f).replace(COMMON, HEAD).replace(LIGHT, LIT + '\nuniform float uHead;')
  .replace(/smoothstep\(-\.1,\.4,q\.z\+\.12-texture\(uShadow[^;]*?\)\.r\*10\.\)/, 'sunAt(q,n)').replace(/float S=texture\(uShadow,[^;]*?\)\.r\*10\., sh=smoothstep\(-\.3,\.2,w\.z\+\.1-S\)/, 'float sh=sunAt(w,n)').replace(/void main\(\)\{/, 'void main(){ setview(vP);' + (f.includes('uEye') ? ' if(uHead>.5){ if(uHead>1.5&&uHead<2.5){ if(vArm.y<.30) discard; } else if((vR.z>uEye.z-.30&&vArm.x<.5)||(uHead>2.5&&vArm.x>=.5)) discard; }' : '')).replace(/o=vec4\((c|lit),1\.\);(\s*\})\s*$/, 'o=vec4(finish($1,vP),1.);$2'); };
/* ---- after the picture is drawn: contact shadows, glow, light shafts and the final grade */
const WX = `float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 weather(vec3 c, vec2 u, float z){ if(uRain>.02) for(int i=0;i<3;i++){ float k=1.+float(i)*.8; vec2 q=vec2(u.x*uAsp+u.y*.05,u.y)*vec2(46.,2.6)*k; q.y+=uTime*(5.5-float(i)); float id=hs(floor(vec2(q.x,0.))+float(i)*7.); q.y+=id*9.; vec2 f=fract(q); float a=step(.62,hs(floor(q)+3.))*smoothstep(.10,.0,abs(f.x-.5))*smoothstep(0.,.3,f.y)*smoothstep(1.,.5,f.y); c+=uSkyC*a*.28*uRain*step(3.*k,z); }
  if(uFall>.02) for(int i=0;i<4;i++){ float k=5.+float(i)*5.; vec2 q=vec2(u.x*uAsp+sin(uTime*.6+float(i)*2.+u.y*3.)*.02,u.y)*k; q.y+=uTime*(1.1+float(i)*.35); q.x+=float(i)*3.3; vec2 g=floor(q), f=fract(q)-.5-(vec2(hs(g),hs(g+5.))-.5)*.6; c=mix(c,uSkyC*1.5+.05,smoothstep(.09,.03,length(f))*step(.45,hs(g+9.))*.8*uFall*step(1.5,z)); } return c; }
`;
const Q = `#version 300 es
precision highp float; in vec2 vQ; out vec4 o; `;
export const AOFS = Q + `uniform highp sampler2D uDep; uniform vec2 uTan, uPx; const float N=.06, F=260.; float lin(float d){ return 2.*N*F/(F+N-(d*2.-1.)*(F-N)); } vec3 at(vec2 u){ float z=lin(texture(uDep,u).r); return vec3((u*2.-1.)*uTan*z,z); }
void main(){ vec2 u=vQ*.5+.5; vec3 p=at(u); if(p.z>70.){ o=vec4(1.); return; } vec3 l=p-at(u-vec2(uPx.x,0.)), r=at(u+vec2(uPx.x,0.))-p, d=p-at(u-vec2(0.,uPx.y)), t=at(u+vec2(0.,uPx.y))-p; vec3 dx=abs(l.z)<abs(r.z)?l:r, dy=abs(d.z)<abs(t.z)?d:t; vec3 n=normalize(cross(dy,dx)); if(dot(n,p)>0.) n=-n;
  float g=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))), a=0., R=.55, k=min(R/(p.z*uTan.y)*.5,.22); for(int i=0;i<12;i++){ float f=(float(i)+g)/12., w=f*23.5+g*6.283; vec2 s=u+vec2(cos(w)*uTan.y/uTan.x,sin(w))*k*(f*f+.04); vec3 v=at(s)-p; float e=dot(v,v), b=max(dot(v,n)-.012-p.z*.0025,0.); a+=b/(e+.03)*smoothstep(R*R*1.6,0.,e)*sqrt(e+.0001)*1.0; } o=vec4(clamp(1.-a*.30,0.,1.)); }`;
export const BRFS = Q + `uniform sampler2D uT; uniform vec2 uPx; void main(){ vec2 u=vQ*.5+.5; vec3 c=vec3(0.); for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++) c+=min(texture(uT,u+vec2(i,j)*uPx*1.5).rgb,vec3(8.)); c/=9.; float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(.72,1.5,l),1.); }`;
export const BLFS = Q + `uniform sampler2D uT; uniform vec2 uDir; void main(){ vec2 u=vQ*.5+.5; vec3 c=texture(uT,u).rgb*.16; float W=.16; for(int i=1;i<9;i++){ float w=.16*exp(-float(i*i)*.042); vec2 d=uDir*float(i)*1.4; c+=(texture(uT,u+d).rgb+texture(uT,u-d).rgb)*w; W+=2.*w; } o=vec4(c/W,1.); }`;
export const SHFS = Q + `uniform sampler2D uT; uniform highp sampler2D uDep; uniform vec3 uSun; void main(){ vec2 u=vQ*.5+.5, d=(uSun.xy-u)/22.*.85; float g=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); vec3 c=vec3(0.); float k=1.; vec2 p=u+d*g; for(int i=0;i<22;i++){ if(p.x>=0.&&p.y>=0.&&p.x<=1.&&p.y<=1.) c+=min(texture(uT,p).rgb,vec3(1.6))*step(.99999,texture(uDep,p).r)*k; p+=d; k*=.94; } o=vec4(c/22.*uSun.z,1.); }`;
export const POFS = Q + `uniform sampler2D uT, uAo, uBl, uSh; uniform highp sampler2D uDep; uniform vec2 uPx; uniform float uTime, uRain, uFall, uAsp, uNight; uniform vec3 uSkyC; ` + WX + `float lin(float d){ return 2.*.06*260./(260.06-(d*2.-1.)*259.94); }
void main(){ vec2 u=vQ*.5+.5; vec3 c=texture(uT,u).rgb; float z=lin(texture(uDep,u).r), a=0., W=0.; for(int j=-2;j<=1;j++) for(int i=-2;i<=1;i++){ vec2 q=u+(vec2(i,j)+.5)*uPx*2.; float e=lin(texture(uDep,q).r), w=1./(.02+abs(e-z)/z*12.); a+=texture(uAo,q).r*w; W+=w; } a=mix(a/W,1.,smoothstep(22.,65.,z)); 
  vec3 n=(texture(uT,u+vec2(uPx.x,0.)).rgb+texture(uT,u-vec2(uPx.x,0.)).rgb+texture(uT,u+vec2(0.,uPx.y)).rgb+texture(uT,u-vec2(0.,uPx.y)).rgb)*.25; c=max(c+clamp(c-n,-.06,.06)*.45,0.); c*=mix(vec3(a),vec3(1.),c*.35)*vec3(1.,1.,1.); c+=texture(uBl,u).rgb*.34+texture(uSh,u).rgb*vec3(1.,.90,.72)*.34;
  c=weather(c,u,z); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,mix(.95,.72,uNight))*1.10; c=mix(c*vec3(.95,1.,1.06),c*vec3(1.035,1.,.95),smoothstep(.08,.75,l)); c=c*(1.+.10*c)/(1.+.10); c=mix(c,c*c*(3.-2.*min(c,1.)),.16); vec3 k=max(c-.66,0.); c=min(c,.66)+.34*(1.-exp(-k/.34)); c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.,vec2(12.9898,78.233)))*43758.5)-.5)*.012; o=vec4(c,1.); }`;
export const COFS = Q + `uniform sampler2D uT; uniform highp sampler2D uDep; uniform float uTime, uRain, uFall, uAsp; uniform vec3 uSkyC; ` + WX + `void main(){ vec2 u=vQ*.5+.5; vec3 c=texture(uT,u).rgb; if(uRain+uFall>.02){ float d=texture(uDep,u).r; c=weather(c,u,2.*.06*260./(260.06-(d*2.-1.)*259.94)); } o=vec4(c,1.); }`;
