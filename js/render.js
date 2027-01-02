// WebGL2 sprite renderer. Every sprite carries baked normals and per-pixel depth, so
// people, furniture, cars and trees occlude each other correctly and take real light.
export const TX = 64, TY = 32, ZP = 78.384;
export const toScreen = (x, y, z = 0) => [(x - y) * TX, (x + y) * TY - z * ZP];
export const toWorld = (sx, sy, z = 0) => { const s = (sy + z * ZP) / TY, d = sx / TX; return [(s + d) / 2, (s - d) / 2]; };
export const MODE = { SOLID: 0, PERSON: 1, FLAT: 2, DECAL: 3, GLASS: 4, GLOW: 5, SHADE: 6, LEAF: 7 };
const STRIDE = 21;

export const COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
uniform vec2 uCam, uView; uniform float uScale; uniform vec4 uHouse[64]; uniform vec4 uHouse2[64];`;
export const LIGHT = `
uniform sampler2D uLight, uShadow; uniform vec2 uMap; uniform vec3 uSunDir, uSunCol, uSky, uBounce; uniform float uWet, uTime, uDecay, uSnow, uIce; uniform sampler2D uTrack, uOpen; uniform vec4 uCar[6]; uniform float uCarN;
const vec3 R=vec3(.70711,-.70711,0.), U=vec3(-.35355,-.35355,.86603), V=vec3(.61237,.61237,.5);
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float edge(vec2 p){ vec2 e=min(p+46.,uMap+46.-p); return smoothstep(0.,30.,min(e.x,e.y)); }
float sky(vec3 p, vec3 n){ vec2 lu=clamp((p.xy+n.xy*.32)/uMap,.002,.998); return smoothstep(.45,.85,mix(texture(uLight,vec2(lu.x,(lu.y+step(2.46,p.z))*.5)).a,1.,step(5.,p.z)))*smoothstep(.45,.6,texture(uOpen,p.xy/uMap).r); }
/* what a shiny surface sees: sky above, a broken skyline, the ground below, and the sun */
vec3 seen(vec3 r, vec3 p){ float az=atan(r.y,r.x)*2.6, k=.05+.17*vn(vec2(az+p.x*.05,p.y*.05))+.07*vn(vec2(az*4.,p.x*.1+3.)), c=vn(vec2(az*1.3+p.x*.03,r.z*4.+p.y*.03)); vec3 s=mix(uSky*1.75,uSky*1.05,smoothstep(.0,.9,r.z))*(.78+.5*c); vec3 g=uBounce*.55+uSky*.10; return mix(g,s,smoothstep(k-.05-.10*uWet,k+.04+.12*uWet,r.z)); }
vec3 flakes(vec3 p){ return vec3(.79,.825,.89)*(.92+.10*vn(p.xy*2.3+p.z))+.09*step(.985,h21(floor(p.xy*70.)+floor(p.z*70.))); }
vec3 shade(vec3 alb, vec3 p, vec3 n, float wrap){
  vec2 q=p.xy+n.xy*.32, qs=p.xy+n.xy*(p.z<2.46?.62:.32); float up=step(2.46,p.z);
  vec2 lu=clamp(q/uMap,.002,.998); vec4 L=texture(uLight,vec2(lu.x,(lu.y+up)*.5));
  float above=smoothstep(4.95,5.1,p.z); L=mix(L,vec4(L.rgb*.15,1.),above);
  float S=texture(uShadow,lu).r*10., w=.05+.035*clamp(S-p.z,0.,7.), sh=0.; for(int i=0;i<4;i++){ vec2 o=(i<2?vec2(1.,.4):vec2(-.4,1.))*(i==0||i==2?w:-w); sh+=smoothstep(-.12,.35,p.z+.12-texture(uShadow,clamp((qs+o)/uMap,.002,.998)).r*10.); } sh*=.25;
  /* a wall meets the light that falls a step out from it, not the gloom at its own foot */
  float ga=max(L.a,texture(uLight,vec2(clamp((p.xy+n.xy*1.15)/uMap,.002,.998).x,(clamp((p.xy+n.xy*1.15)/uMap,.002,.998).y+up)*.5)).a), sk=mix(L.a,ga,.5*(1.-abs(n.z)));
  float nd=max((dot(n,uSunDir)+wrap)/(1.+wrap),0.);
  vec3 lit=uSunCol*nd*sh*smoothstep(.75,.95,ga)+uSky*sk*(.72+.28*n.z)+uBounce*(1.-.6*n.z)*sk;
  float ll=dot(L.rgb,vec3(.4,.4,.2)); if(ll>.012){ vec2 e=1.1/uMap; float gx=dot(texture(uLight,vec2(min(lu.x+e.x,.998),(lu.y+up)*.5)).rgb,vec3(.4,.4,.2))-dot(texture(uLight,vec2(max(lu.x-e.x,.002),(lu.y+up)*.5)).rgb,vec3(.4,.4,.2)), gy=dot(texture(uLight,vec2(lu.x,(min(lu.y+e.y,.998)+up)*.5)).rgb,vec3(.4,.4,.2))-dot(texture(uLight,vec2(lu.x,(max(lu.y-e.y,.002)+up)*.5)).rgb,vec3(.4,.4,.2));
    vec3 ld=normalize(vec3(vec2(gx,gy)*2.2/(ll+.06),1.)); lit+=L.rgb*2.4*(.8+.2*n.z)*clamp(mix(1.,(dot(n,ld)+.22)/(ld.z+.22),.85),.22,1.9); }
  for(int i=0;i<6;i++){ if(float(i)>=uCarN) break; vec2 d=p.xy-uCar[i].xy; float f=dot(d,uCar[i].zw), s=abs(d.x*uCar[i].w-d.y*uCar[i].z), w=.75+f*.34; if(f>0.&&f<8.&&s<w&&L.a>.55) lit+=vec3(1.,.93,.75)*1.5*(1.-f/8.)*(1.-s/w)*(1.-smoothstep(1.,2.4,p.z)); }
  return alb*lit*edge(p.xy);
}`;
const VS = COMMON + `
layout(location=0) in vec2 aQ; layout(location=1) in vec3 iPos; layout(location=2) in vec4 iRect; layout(location=3) in vec4 iOff;
layout(location=4) in vec4 iMisc; layout(location=5) in vec4 iTint; layout(location=6) in vec2 iExt;
out vec2 vUV, vSP; flat out float vPage, vMode, vCut, vFade; flat out vec4 vTint; flat out vec3 vD, vPos; flat out vec2 vExt; uniform vec2 uSway;
void main(){
  vec3 p=iPos; int g=int(iMisc.y); vec4 H=g>=0?uHouse[g]:vec4(9.,9.,1.,1.); vec4 H2=g>=0?uHouse2[g]:vec4(0.); int c=int(iMisc.z);
  float cut=99., vis=1.;                         // H = ground cut height, upper cut height, upper shown, roof shown
  if(c==1) cut=H.x; else if(c==2) vis=H.z; else if(c==3){cut=2.5+H.y;vis=H.z;} else if(c==4){vis=H.w;cut=500.;}
  else if(c==6){p.z=H.x; vis=(H.x>2.48&&H.z>.02)?0.:1.;} else if(c==7) vis=H.z>.02?0.:1.;
  else if(c==8){p.z=2.5+H.y; vis=(H.y>2.48&&H.w>.02)?0.:H.z;} else if(c==9) vis=H.w>.02?0.:H.z;
  vec2 a=vec2((p.x-p.y)*64.,(p.x+p.y)*32.-p.z*78.384);
  vec2 sz=iRect.zw, s=a-iOff.xy*iExt.x+aQ*sz*iExt.x;
  if(iMisc.x>6.5){ float b=uSway.x*(1.15+uSway.y), q=sin(b*1.7+p.x*.55+p.y*.35)+.5*sin(b*3.1+p.x*1.7-p.y*.9)+.8*sin(b*.45-p.x*.12); s.x+=(1.-aQ.y)*sz.y*iExt.x*(.018+.055*uSway.y)*q; }
  vUV=iRect.xy+aQ*sz; vSP=s; vPage=iMisc.w; vMode=iMisc.x>6.5?0.:iMisc.x; vTint=iTint; vCut=cut; vFade=vis; vPos=p; vExt=vec2(iExt.y,H2.x);
  if(iMisc.x==4.) vExt.y=p.z>2.4?H2.y:H2.x;
  vD=vec3(.61237*(p.x+p.y)+.5*p.z,iOff.zw);
  vec2 ndc=(s-uCam)*uScale/uView*2.; gl_Position=vis<.01?vec4(9.):vec4(ndc.x,-ndc.y,0.,1.);
}`;
const FS = COMMON + LIGHT + `
uniform sampler2DArray uCol, uAux, uColH; uniform float uHd; uniform float uFlat, uAuxK; uniform vec2 uAtlas; uniform vec3 uGlassDay;
in vec2 vUV, vSP; flat in float vPage, vMode, vCut, vFade; flat in vec4 vTint; flat in vec3 vD, vPos; flat in vec2 vExt; out vec4 o;
void main(){
  vec2 uv=vUV/uAtlas; vec4 c; vec3 n,p; float D; int m=int(vMode+.5);
  if(vFade<.99){ivec2 q=ivec2(gl_FragCoord.xy)&3; float b=float((q.x*7+q.y*5+(q.x^q.y)*3)&15)/16.; if(b>=vFade) discard;}
  if(m==5){ vec2 q=(vSP-vec2((vPos.x-vPos.y)*64.,(vPos.x+vPos.y)*32.-vPos.z*78.384))/vTint.w; float r=length(q); o=vec4(vTint.rgb*pow(max(0.,1.-r),2.2),0.); gl_FragDepth=1.-(vD.x+vExt.x+70.)/600.; return; }
  c=uHd>.5?texture(uColH,vec3(uv,vPage)):texture(uCol,vec3(uv,vPage));
  if(m==3){ if(c.a<.01) discard; float s=(vSP.y+vPos.z*78.384)/32.; p=vec3((s+vSP.x/64.)*.5,(s-vSP.x/64.)*.5,vPos.z); if(uFlat>.01) c.a*=1.-smoothstep(.05,.45,uFlat)*.93*sky(p,vec3(0.)); o=vec4(shade(c.rgb*vTint.rgb,p,vec3(0,0,1),0.),c.a*vTint.a); gl_FragDepth=1.-(.61237*s+.5*vPos.z+.03+70.)/600.; return; }
  if(c.a<(uScale>.9?.22:.5)) discard;
  ivec3 tx=ivec3(ivec2(vUV*uAuxK),int(vPage+.5)); vec3 a=texelFetch(uAux,tx,0).rgb; if(uScale<.8) a=texture(uAux,vec3(uv,vPage)).rgb; D=vD.x+mix(vD.y,vD.z,a.b);
  float s=(vSP.y+156.767*D)/128.; p=vec3((s+vSP.x/64.)*.5,(s-vSP.x/64.)*.5,2.*(D-.61237*s));
  if(p.z>vCut) discard;
  vec2 e=(uScale>1.05?texture(uAux,vec3(uv,vPage)).rg:a.rg)*2.-1.; n=normalize(R*e.x+U*e.y+V*sqrt(max(0.,1.-dot(e,e))));
  gl_FragDepth=1.-(D+vExt.x+70.)/600.;
  if(m==4){ vec2 gs=vSP-uCam*.42; float g=vn(vec2(gs.x*.02+gs.y*.05,gs.y*.012)), tl=smoothstep(-.12,.42,p.z-floor(p.z/2.5+.02)*2.5-1.02-.42*vn(vec2(gs.x*.035,2.))-.14*vn(vec2(gs.x*.16,7.))), st=smoothstep(.10,.0,abs(fract((gs.x+gs.y*.9)*.0085)-.5)-.10)*.35; vec3 rr=reflect(-V,n); vec3 day=uGlassDay*(.55+.75*smoothstep(.45,.62,g))*mix(.55,1.05,tl)+uGlassDay*st*tl; day+=uSunCol*pow(max(dot(normalize(rr+vec3(0.,0.,.02)*(g-.5)),uSunDir),0.),26.)*1.5*(1.-min(1.,vExt.y)); vec3 warm=vec3(1.,.70,.36)*vExt.y; o=vec4(day*.55+warm*.62,mix(.42,.72,min(1.,vExt.y*1.4))); return; }
  float cr=dot(vTint.rgb,vec3(1.))<2.98&&vTint.a<=0.?1.:0., ta=cr<.5?(uHd>.5?texelFetch(uColH,ivec3(ivec2(vUV*2.),tx.z),0).a:uScale>1.05?texelFetch(uCol,ivec3(ivec2(vUV),tx.z),0).a:c.a):c.a, t=mix(smoothstep(.72,.8,ta)*(1.-smoothstep(.84,.95,ta)),1.-smoothstep(.93,.995,ta),cr); vec3 alb=mix(c.rgb,c.rgb*vTint.rgb*1.22,t);
  if(vTint.a>0.&&m==0) alb*=mix(vec3(1.),vTint.rgb,(1.-t)*vTint.a);
  if(vTint.a>1.5&&m==0){ if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5) discard; alb=(.12+dot(c.rgb,vec3(.4,.45,.15)))*vTint.rgb; } // a plan: see-through, in one colour
  alb=mix(alb,alb*mix(vec3(.82,.80,.74),vec3(1.02),vn(p.xy*1.7+p.z*2.3)),uDecay*.8);
  alb*=1.-uWet*.18*max(n.z,0.);
  if(uSnow>.01){ float q=n.z+(vCut>400.?.22:0.)+.34*smoothstep(.5,.15,p.z)+.30*(vn(p.xy*3.1+p.z*1.7)-.5)+.16*(vn(p.xy*11.+p.z*7.)-.5), k=smoothstep(1.02-.62*uSnow,1.18-.56*uSnow,q)*step(.03,p.z)*(vCut>400.?1.:sky(p,n)); alb=mix(alb,flakes(p),k*min(1.,.55+uSnow)); n=normalize(mix(n,vec3(n.xy*.6,1.),k*.45)); }
  bool car=vTint.a<-.5; float glass=0.; if(car){ glass=(1.-t)*smoothstep(1.04,1.22,c.b/max(c.r,.01))*step(c.r,.42)*step(.45,p.z); alb*=mix(1.,.80,(1.-glass)*smoothstep(.62,.12,p.z)*vn(p.xy*9.+p.z*14.)); }
  vec3 lit=shade(alb,p,n,.12);
  if(car){ // lacquer over paint, dark glass, and rain standing on both
    vec2 lp=(vSP-vec2((vPos.x-vPos.y)*64.,(vPos.x+vPos.y)*32.))/150.; vec3 nn=normalize(n+R*lp.x*.30-U*lp.y*.18); if(uWet>.05){ vec2 bd=vec2(vn(lp*31.+60.),vn(lp*31.+99.))-.5; nn=normalize(nn+(R*bd.x+U*bd.y)*uWet*.07); } float nv=max(dot(nn,V),0.), F=.05+.95*pow(1.-nv,4.); vec3 r=2.*dot(nn,V)*nn-V; vec4 L=texture(uLight,vec2(clamp(p.x/uMap.x,.002,.998),clamp(p.y/uMap.y,.002,.998)*.5)); float S=texture(uShadow,clamp(p.xy/uMap,.002,.998)).r*10., sh=smoothstep(-.3,.2,p.z+.1-S)*smoothstep(.75,.95,L.a), co=mix(.16*(1.-t),.34+.10*uWet,t); co=mix(co,.95,glass);
    vec3 e=seen(r,p)*L.a+L.rgb*1.1*(.3+.7*max(r.z,0.)); lit=mix(lit,lit*.30,glass); e*=mix(1.,.45+.9*smoothstep(-.6,.6,lp.x*1.6+lp.y*2.2+.35*vn(vSP*.03)),glass); lit+=e*co*(F+.16*glass+.055*t)*2.1; float hs=max(dot(normalize(V+uSunDir),nn),0.); lit+=uSunCol*sh*(pow(hs,150.)*2.6*max(t,glass)+pow(hs,22.)*.20*t); if(t>.5&&uScale>.9) lit*=1.+.10*(h21(floor(p.xy*150.)+floor(p.z*150.))-.5); lit*=edge(p.xy); }
  else if(uWet>.02){ float op=sky(p,n)*uWet, u=max(n.z,0.), sk=.5+.5*vn(vec2(vSP.x*.22,vSP.y*.05)); lit+=(uSky*(.05+.15*u*u)+texture(uLight,vec2(clamp(p.x/uMap.x,.002,.998),clamp(p.y/uMap.y,.002,.998)*.5)).rgb*.30*(.3+u))*op*sk*(m==7?.5:1.)*edge(p.xy); }
  o=vec4(lit,1.);
}`;
const GVS = COMMON + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aM; out vec2 vSP; out vec3 vP; flat out float vL, vFade;
void main(){ vP=aP; vL=aM.x; int g=int(aM.y); vFade=g<0?1.:aM.z>1.5?uHouse[g].w:aM.z>.5?uHouse[g].z:1.; vSP=vec2((aP.x-aP.y)*64.,(aP.x+aP.y)*32.-aP.z*78.384); vec2 n=(vSP-uCam)*uScale/uView*2.; gl_Position=vFade<.01?vec4(9.):vec4(n.x,-n.y,0.,1.); }`;
const GFS = COMMON + LIGHT + `
uniform sampler2DArray uGround; in vec2 vSP; in vec3 vP; flat in float vL, vFade; out vec4 o;
void main(){
  if(vFade<.99){ivec2 q=ivec2(gl_FragCoord.xy)&3; float b=float((q.x*7+q.y*5+(q.x^q.y)*3)&15)/16.; if(b>=vFade) discard;}
  if(vL>95.){ float d=1.-(.61237*(vP.x+vP.y)+.5*vP.z+70.)/600.; gl_FragDepth=d; vec3 g=vec3(vP.xy,0.); vec4 L=texture(uLight,vec2(clamp(g.x/uMap.x,.002,.998),clamp(g.y/uMap.y,.002,.998)*.5));
    if(vL>98.5){ // the river: slow current, broken sky, lamps stretched across the ripples
      vec2 w=vP.xy; float t=uTime, a=vn(w*vec2(.55,1.5)+vec2(-t*.22,0.)), b=vn(w*vec2(1.7,4.6)+vec2(-t*.55,t*.06)), c2=vn(w*vec2(4.5,11.)+vec2(-t*1.1,-t*.1)); float r=a*.45+b*.35+c2*.2, bank=min(w.y-112.,126.-w.y);
      vec3 n=normalize(vec3((b-.5)*.55+(c2-.5)*.4,(a-.5)*.5+(c2-.5)*.5,1.)); vec3 col=shade(mix(vec3(.075,.105,.095),vec3(.125,.145,.105),smoothstep(.0,3.5,3.5-bank)*.6+a*.4)*(.86+.28*b),g,vec3(0,0,1),0.);
      float s=smoothstep(.30,.86,r); col+=uSky*vec3(.92,1.,1.04)*(.07+.20*s+.10*smoothstep(.60,.80,c2*.55+b*.45)); vec3 h=normalize(V+uSunDir); col+=uSunCol*pow(max(dot(n,h),0.),90.)*1.6*smoothstep(.7,.95,L.a); float ls=0.; vec3 lm=vec3(0.); for(int i=0;i<4;i++){ vec2 q=w-vec2(1.,1.)*(float(i)*.8-.4)+vec2((b-.5)*1.6,0.); lm+=texture(uLight,vec2(q.x/uMap.x,q.y/uMap.y*.5)).rgb; } col+=lm*.10*(.35+1.6*smoothstep(.45,.7,b*.6+c2*.4));
      col+=(uSky+L.rgb)*.22*smoothstep(.16,.0,bank-.10*a)*smoothstep(.35,.6,c2); if(uWet>.3){ vec2 rc=floor(w*2.2), rf=fract(w*2.2)-.5; float ph=fract(t*1.3+h21(rc)*7.), rr=length(rf-(h21(rc+3.)-.5)*.5); col+=uSky*.35*uWet*smoothstep(.05,.0,abs(rr-ph*.45))*(1.-ph); } if(uIce>.02){ // frozen over: pale plates, dark cracks, snow blown across it
        float pl=vn(w*.55)*.6+vn(w*1.7)*.4, th=smoothstep(.75-.85*uIce,.95-.85*uIce,pl*.55+smoothstep(3.2,.2,bank)*.45), cr=abs(vn(w*vec2(.7,1.1)+2.*vec2(vn(w*.9),vn(w*.9+9.)))-.5); vec3 ic=mix(vec3(.30,.38,.42),vec3(.46,.54,.58),pl); ic=mix(ic,vec3(.12,.17,.20),smoothstep(.022,.0,cr)*.6); float dr=smoothstep(.95-.75*uSnow,1.25-.75*uSnow,vn(w*vec2(.35,1.3)+4.)*.7+vn(w*vec2(1.6,4.))*.5+.12*smoothstep(1.6,.0,bank)); ic=mix(ic,flakes(vec3(w,0.)),dr*min(1.,uSnow*2.));
        vec3 q=shade(ic,g,vec3(0,0,1),0.)+uSky*.05*(1.-dr); col=mix(col,q,th); }
      o=vec4(col*edge(clamp(w,vec2(-45.),uMap+45.)),1.); return; }
    float u=vL>97.5||vL<96.5?vP.y:vP.x, z=vP.z; vec2 bk=vec2(u*1.1+step(.5,fract(z*1.67))*.5,z*3.33); vec2 f=fract(bk); float m=smoothstep(.0,.05,f.x)*smoothstep(1.,.95,f.x)*smoothstep(.0,.1,f.y)*smoothstep(1.,.9,f.y); vec3 al=mix(vec3(.13,.12,.11),vec3(.33,.31,.27)*(.78+.4*h21(floor(bk))),m);
    if(vL<96.5) al=z>-.28?vec3(.24,.16,.10)*(.8+.4*vn(vec2(u*3.,z*20.))):vec3(.02,.025,.025); else if(vL>97.5){ float q=abs(fract((u-112.)/4.667)-.5)*4.667; float arch=-.16-.62*(1.-sqrt(max(0.,1.-q*q/4.0)))*1.0; if(q<1.95&&z<arch) al=vec3(.012,.016,.017); }
    al*=mix(.45,1.,smoothstep(-.9,-.35,z)); al=mix(al,vec3(.07,.10,.05),.5*smoothstep(-.55,-.8,z)); o=vec4(shade(al,g,vL>97.5||vL<96.5?vec3(.95,0.,.3):vec3(0.,.95,.3),.1),1.); return; }
  vec3 a=texture(uGround,vec3(vSP.x/512.,(vSP.y+vP.z*78.384)/256.,vL)).rgb;
  if(uScale>.7){ vec2 ds=normalize(vec2((uSunDir.x-uSunDir.y)*2.,(uSunDir.x+uSunDir.y))+1e-4)*vec2(1./512.,1./256.)*1.1; vec3 a2=texture(uGround,vec3(vec2(vSP.x/512.,(vSP.y+vP.z*78.384)/256.)+ds,vL)).rgb; a*=clamp(1.+(dot(a,vec3(.333))-dot(a2,vec3(.333)))*1.45*smoothstep(.7,1.2,uScale),.8,1.2); }
  float big=vn(vP.xy*.23)*.6+vn(vP.xy*.9+7.)*.4; bool out_=vL<5.||vL>11.5;
  if(out_) a*=vL<4.5?vec3(mix(.92,1.06,big)):mix(vec3(.93,.94,.94),vec3(1.06,1.055,1.035),mix(big,.5,step(vL,.5)*.6));
  float grass=step(12.5,vL)*step(vL,15.5); a=mix(a,a*vec3(1.12,1.0,.72)*mix(.86,1.06,big),uDecay*grass);
  if(!out_) a*=mix(1.,.72+.3*big,uDecay);
  float wet=out_&&vP.z<.1?uWet:0.; a*=1.-.34*wet*(1.-.4*grass);
  vec3 gn=vec3(0,0,1); if(out_&&uSnow>.01){ float s=sky(vP,vec3(0.)), nz=vn(vP.xy*1.3)*.5+vn(vP.xy*4.7+3.)*.3+vn(vP.xy*13.)*.2, k=smoothstep(nz*.75,nz*.75+.22,uSnow*(1.12-.10*(1.-grass)))*s;
    vec2 tu=vP.xy/uMap, px=vec2(.09)/uMap; float tr=all(greaterThan(vP.xy,vec2(0.)))&&all(lessThan(vP.xy,uMap))?texture(uTrack,tu).r:0.; float hard=mix(.80,.42,grass); wet*=1.-k;
    if(k>.01){ vec2 d=vec2(texture(uTrack,tu+vec2(px.x,0.)).r-texture(uTrack,tu-vec2(px.x,0.)).r,texture(uTrack,tu+vec2(0.,px.y)).r-texture(uTrack,tu-vec2(0.,px.y)).r); vec2 w2=vP.xy*.8; float e=.35; d+=.9*vec2(vn(w2+vec2(e,0.))-vn(w2-vec2(e,0.)),vn(w2+vec2(0.,e))-vn(w2-vec2(0.,e)))*.35; gn=normalize(vec3(d*.55*k,1.)); a=mix(a,flakes(vP),k*(1.-tr*hard)); a*=1.-.16*tr*k; } }
  vec3 c=shade(a,vP,gn,0.); float wm=0.;
  if(wet>.02&&grass<.5){ vec2 lu=vP.xy/uMap; vec3 L=texture(uLight,vec2(lu.x,lu.y*.5)).rgb; float pd=smoothstep(.60,.84,vn(vP.xy*.9+3.)*.75+vn(vP.xy*4.)*.25); float sp=.55+.45*vn(vec2(vSP.x*.30,vSP.y*.035)+uTime*.25); c+=(L*.55+uSky*.13)*wet*wet*(.22+.78*pd)*sp*edge(vP.xy); wm=wet*(vL<5.?.34:.20)+wet*wet*.62*pd; }
  o=vec4(c,1.-min(wm,.95)*step(vP.z,.02)); gl_FragDepth=1.-(.61237*(vP.x+vP.y)+.5*vP.z+70.)/600.;
}`;
const PVS = `#version 300 es
in vec2 aQ; out vec2 v; void main(){ v=aQ; gl_Position=vec4(aQ*2.-1.,0.,1.); }`;
const PFS = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 v; out vec4 o; uniform sampler2D uT; uniform vec2 uSz, uOut, uFrac, uCam; uniform float uZ, uTime, uRain, uFall, uFog, uNight, uDecay, uFlash; uniform vec3 uFogC; uniform float uWind; uniform vec2 uMarks; uniform sampler2D uVol, uGlow, uOcc, uRef, uDep; uniform float uAA; uniform float uRefK; uniform float uFx; uniform float uSunK;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float lu(vec3 c){ c=c/(1.+c); return dot(c,vec3(.3,.59,.11)); }
vec3 pic(vec2 uv){ vec3 m=texture(uT,uv).rgb; if(uAA<.5) return m; vec2 e=1./uSz; float d=texture(uDep,uv).r, dn=max(max(abs(texture(uDep,uv+vec2(e.x,0.)).r-d),abs(texture(uDep,uv-vec2(e.x,0.)).r-d)),max(abs(texture(uDep,uv+vec2(0.,e.y)).r-d),abs(texture(uDep,uv-vec2(0.,e.y)).r-d)))*600.;
  vec3 a=texture(uT,uv+vec2(-e.x,-e.y)*.75).rgb, b=texture(uT,uv+vec2(e.x,-e.y)*.75).rgb, c=texture(uT,uv+vec2(-e.x,e.y)*.75).rgb, f=texture(uT,uv+e*.75).rgb;
  if(dn<.16){ vec3 av=(a+b+c+f)*.25, q=m+(m-av)*.42; return clamp(q,min(m,min(min(a,b),min(c,f))),max(m,max(max(a,b),max(c,f)))); }
  float A=lu(a), B=lu(b), C=lu(c), F=lu(f), M=lu(m), mn=min(M,min(min(A,B),min(C,F))), mx=max(M,max(max(A,B),max(C,F))); if(mx-mn<.012) return m; vec2 dir=vec2(-((A+B)-(C+F)),(A+C)-(B+F)); float rd=max((A+B+C+F)*.03,.004); dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+rd),-8.,8.)*e;
  vec3 r1=.5*(texture(uT,uv+dir*(1./3.-.5)).rgb+texture(uT,uv+dir*(2./3.-.5)).rgb), r2=r1*.5+.25*(texture(uT,uv-dir*.5).rgb+texture(uT,uv+dir*.5).rgb); float l2=lu(r2); return l2<mn||l2>mx?r1:r2; }
void main(){
  vec2 px=(v-.5)*uOut/uZ+uSz*.5+uFrac; vec2 w=px; float k=max(uZ,1.);       // sharp-bilinear upscale keeps pixels square
  vec2 f=fract(px-.5); px=floor(px-.5)+.5+clamp((f-.5)*k+.5,0.,1.); vec2 uv=px/uSz;
  vec3 c=pic(uv); if(uRefK>.5){ vec4 q=texture(uRef,uv); c=c*(1.-q.a)+q.rgb; } if(uFx>.5){ vec4 q=texture(uVol,uv); vec2 oc=texture(uOcc,uv).rg; c*=mix(1.,oc.r,.92)*mix(1.,oc.g,uSunK); c=c*q.a+q.rgb+texture(uGlow,uv).rgb*mix(.55,1.05,uNight); }
  vec2 sp=vec2(w.x,-w.y)+vec2(uCam.x,uCam.y);
  if(uFog>0.){ float n=vn(sp*vec2(.004,.008)+vec2(uTime*.05,0.))*.6+vn(sp*vec2(.011,.02)-vec2(uTime*.08,0.))*.4; c=mix(c,uFogC,uFog*(.35+.65*n)*(uFx>.5?.62:1.)); }
  if(uRain>0.){ for(int i=0;i<3;i++){ float s=1.+float(i)*.45; vec2 q=vec2(sp.x+sp.y*.12,sp.y)*vec2(.16,.011)/s; q.y-=uTime*(2.6+float(i)*.5); vec2 g=floor(q); float r=h(g+float(i)*17.); vec2 l=fract(q); float a=step(.86,r)*smoothstep(.5,.0,abs(l.x-.5)*3.)*smoothstep(0.,.25,l.y)*smoothstep(.75,.4,l.y); c+=vec3(.52,.58,.63)*a*uRain*.17/s*(1.-.55*uNight);} }
  if(uFall>0.){ for(int i=0;i<5;i++){ float s=.55+float(i)*.42, t=uTime*(1.-.09*float(i)); vec2 q=vec2(sp.x+uTime*uWind*34.+sin(uTime*.7+float(i)*2.1+sp.y*.004)*13.,sp.y)/(26.*s); q.y-=t*(2.1+.25*float(i)); vec2 g=floor(q), l=fract(q)-.5; float r=h(g+float(i)*31.), r2=h(g+float(i)*31.+7.); vec2 d=l-vec2(r-.5,r2-.5)*.62; float a=step(.52-.14*uWind,fract(r*7.+r2))*smoothstep(.115,.03,length(d))*(.35+.65*r2); c=mix(c,vec3(.84,.88,.95)*mix(1.,.36,uNight),a*uFall*.85); } }
  c+=uFlash*vec3(.35,.4,.5)*(.4+c);
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,mix(.96,.90,uNight)-.18*uDecay);  { float q=clamp(l*1.6,0.,1.); c*=mix(mix(vec3(.96,.985,1.07),vec3(.95,.985,1.06),uNight),vec3(1.02,1.,.975),q); } // shadows lean cool, highlights warm
  c*=mix(1.26,1.50,uNight); { float pk=max(c.r,max(c.g,c.b)), q=pk>.74?(.74+(1.-exp(-(pk-.74)/.40))*.29)/pk:1.; vec3 h=c*q, w=c/(1.+max(c-.74,0.)*.85); c=mix(h,w,.55); c=mix(c,vec3(max(c.r,max(c.g,c.b))),smoothstep(.75,1.9,pk)*.45); } c=pow(max(c,0.),vec3(1.05)); if(uFx>.5){ vec3 k1=clamp(c,0.,1.); c=mix(c,k1*k1*(3.-2.*k1),.22*(1.-.6*uNight)); } vec2 q=v-.5; c*=1.-dot(q,q)*.55; c+=(h(v*uOut+fract(uTime)*91.)-.5)*.018; 
  if(uMarks.x>0.&&textureLod(uT,uv,4.).a>0.){ float a0=texture(uT,uv).a, m=0., r=max(1.,uMarks.y/uZ); for(int i=0;i<8;i++){ float t=float(i)*.7854; m=max(m,texture(uT,(px+vec2(cos(t),sin(t))*r)/uSz).a); } // people and the dead behind walls: an outline
    float in_=smoothstep(.12,.38,a0), ed=smoothstep(.12,.38,m)*(1.-in_); vec3 mc=mix(vec3(.96,.92,.78),vec3(.93,.16,.10),smoothstep(.6,.85,max(m,a0))); c=mix(c,mc,max(ed*.95,in_*uMarks.x)); }
  o=vec4(c,1.);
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
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, u, src: [v, f] };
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
  setTile(i, l) { const gl = this.gl, a = new Float32Array([l]); gl.bindBuffer(gl.ARRAY_BUFFER, this.gb); for (let k = 0; k < 6; k++) gl.bufferSubData(gl.ARRAY_BUFFER, (i * 36 + k * 6 + 3) * 4, a); }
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
    const gl = this.gl; if (w === this.fw && h === this.fh) return; this.fw = w; this.fh = h; if (this.ct) gl.deleteTexture(this.ct); if (this.db) gl.deleteTexture(this.db);
    this.lv = Math.min(6, 1 + Math.floor(Math.log2(Math.max(w, h)))); this.ct = gl.createTexture(); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, this.ct); gl.texStorage2D(gl.TEXTURE_2D, this.lv, this.fx?.fmt || gl.RGBA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.db = gl.createTexture(); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, this.db); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH24_STENCIL8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.ct, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.TEXTURE_2D, this.db, 0);
  }
  frame(cam, env, dynN) {
    const gl = this.gl, W = this.canvas.width, H = this.canvas.height; let z = cam.zoom, k = 1;
    { const mp = W * H / (2.1e6 * (this.cap || 1)); k = mp > 1 ? z / Math.sqrt(mp) : z; }                      // draw at the screen's own sharpness, within a pixel budget
    this.k = k; const pz = z / k; const w = Math.ceil(W / pz) + 2, h = Math.ceil(H / pz) + 2; this.target(w + w % 2, h + h % 2);
    const cx = Math.round(cam.x * k) / k, cy = Math.round(cam.y * k) / k, fr = [(cam.x - cx) * k, -(cam.y - cy) * k];
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.fw, this.fh); gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    const common = q => { const u = q.u; gl.useProgram(q.p); gl.uniform2f(u.uCam, cx, cy); gl.uniform2f(u.uView, this.fw, this.fh); gl.uniform1f(u.uScale, k); gl.uniform4fv(u.uHouse, this.house); if (u.uHouse2) gl.uniform4fv(u.uHouse2, this.house2); gl.uniform1i(u.uLight, 4); gl.uniform1i(u.uShadow, 5); gl.uniform2f(u.uMap, ...this.map); gl.uniform3f(u.uSunDir, ...env.sunDir); gl.uniform3f(u.uSunCol, ...env.sun); gl.uniform3f(u.uSky, ...env.sky); gl.uniform3f(u.uBounce, ...env.bounce); gl.uniform1f(u.uWet, env.wet); if (u.uSnow) gl.uniform1f(u.uSnow, env.snow || 0); if (u.uIce) gl.uniform1f(u.uIce, env.ice || 0); if (u.uTrack) gl.uniform1i(u.uTrack, 8); if (u.uOpen) gl.uniform1i(u.uOpen, 9); gl.uniform1f(u.uDecay, env.decay); if (u.uTime) gl.uniform1f(u.uTime, env.t); gl.uniform4fv(u.uCar, env.cars); gl.uniform1f(u.uCarN, env.carN); return u; };
    let u = common(this.p.g); gl.uniform1i(u.uGround, 0); gl.bindVertexArray(this.gv); { /* only the strips of ground on screen: one run of tiles from each row */
      const [MW, MH] = this.map, hw = this.fw / k / 2, hh = this.fh / k / 2, a = (cx - hw) / TX, b = (cx + hw) / TX, c = (cy - hh) / TY, d = (cy + hh) / TY; let s0 = -1, s1 = -1; const go = () => { if (s1 > s0) gl.drawArrays(gl.TRIANGLES, s0 * 6, (s1 - s0) * 6); s0 = s1 = -1; };
      for (let y = 0; y < MH; y++) { const x0 = Math.max(0, Math.floor(Math.max(y + a, c - y) - 3)), x1 = Math.min(MW, Math.ceil(Math.min(y + b, d - y) + 9)); if (x1 <= x0) continue; if (s1 !== y * MW + x0) { go(); s0 = y * MW + x0; } s1 = y * MW + x1; } go(); const rest = MW * MH * 6; gl.drawArrays(gl.TRIANGLES, rest, this.gn - rest);
    }
    u = common(this.p.s); gl.uniform1i(u.uCol, 1); gl.uniform1i(u.uAux, 2); gl.uniform1i(u.uColH, this.hd ? 15 : 1); gl.uniform1f(u.uHd, this.hd && k > .55 ? 1 : 0); gl.uniform2f(u.uAtlas, 4096, this.atlasH); gl.uniform1f(u.uAuxK, this.auxK || 1); gl.uniform2f(u.uSway, env.t % 6283, env.wind || 0); gl.uniform3f(u.uGlassDay, ...env.glass);
    const vw = this.fw / k / 2 + 4, vh = this.fh / k / 2 + 4; this.drawn = 0; const drawC = n => { for (const c of this.chunks[n]) if (c.x1 > cx - vw && c.x0 < cx + vw && c.y1 > cy - vh && c.y0 < cy + vh) { draw(c.k); this.drawn++; } };
    const draw = n => { const b = this.batches[n]; if (b && b.n) { gl.bindVertexArray(b.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n); } };
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.uniform1f(u.uFlat, env.snow || 0); if (k > .16) drawC('decals'); gl.uniform1f(u.uFlat, 0); draw('shades'); this.fig?.shadows(common, env); this.wild?.shadows(common, env); this.cars?.shadows(common, env); u = common(this.p.s); gl.uniform1i(u.uCol, 1); gl.uniform1i(u.uAux, 2); gl.uniform1i(u.uColH, this.hd ? 15 : 1); gl.uniform1f(u.uHd, this.hd && k > .55 ? 1 : 0); gl.uniform2f(u.uAtlas, 4096, this.atlasH); gl.uniform1f(u.uAuxK, this.auxK || 1); gl.uniform2f(u.uSway, env.t % 6283, env.wind || 0); gl.uniform3f(u.uGlassDay, ...env.glass);
    gl.disable(gl.BLEND); gl.depthMask(true); drawC('solids'); if (this.chunks.own) drawC('own'); draw('crops'); draw('people'); if (this.fig) { this.fig.draw(common, k); this.wild?.draw(common); this.cars?.draw(common); common(this.p.s); }
    gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); drawC('glass'); gl.blendFunc(gl.ONE, gl.ONE); draw('glow'); gl.disable(gl.BLEND); gl.depthMask(true); const refl = !!this.fx?.on && env.wet > .04; if (refl) { this.fx.wet(common, env, this.fw, this.fh, this.cap || 1); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.fw, this.fh); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); } if (env.marks && !this.fig?.marks(common)) env.marks = null;
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, this.ct); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, env.marks ? this.lv - 1 : 0); if (env.marks) gl.generateMipmap(gl.TEXTURE_2D); this.fx?.run(common, env, this.fw, this.fh, this.cap || 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); const q = this.p.post, v = q.u; gl.useProgram(q.p); gl.uniform1i(v.uT, 6); gl.uniform1i(v.uVol, 11); gl.uniform1i(v.uGlow, 12); gl.uniform1i(v.uOcc, 13); gl.uniform1i(v.uRef, 14); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, this.db); gl.uniform1i(v.uDep, 10); gl.uniform1f(v.uAA, this.aa === false ? 0 : 1); gl.uniform1f(v.uRefK, refl ? 1 : 0); { const l = a => a[0] * .3 + a[1] * .59 + a[2] * .11; gl.uniform1f(v.uSunK, .8 * l(env.sun) / (l(env.sun) + l(env.sky))); } gl.uniform1f(v.uFx, this.fx?.on ? 1 : 0); gl.uniform2f(v.uSz, this.fw, this.fh); gl.uniform2f(v.uOut, W, H); gl.uniform2f(v.uFrac, ...fr); gl.uniform2f(v.uCam, cx * k, cy * k); gl.uniform1f(v.uZ, pz); gl.uniform1f(v.uTime, env.t % 600); gl.uniform1f(v.uRain, env.rain); gl.uniform1f(v.uFall, env.fall || 0); gl.uniform1f(v.uWind, env.wind || 0); gl.uniform2f(v.uMarks, env.marks ? env.marks[0] : 0, env.marks ? env.marks[1] : 0); gl.uniform1f(v.uFog, env.fog); gl.uniform3f(v.uFogC, ...env.fogC); gl.uniform1f(v.uNight, env.night); gl.uniform1f(v.uDecay, env.decay); gl.uniform1f(v.uFlash, env.flash);
    gl.bindVertexArray(this.postVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
