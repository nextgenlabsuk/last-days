"""Seamless 4x4 m ground textures and soft-edged decals, painted top-down then projected 2:1."""
import numpy as np, cv2, pickle, math, random
S=512; PX=S/4
rng=np.random.default_rng(5)
def hx(h): return np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
def pn(f0,f1=None,seed=0,s=S,aniso=(1,1)):
    """periodic band noise ~N(0,1); f in cycles per tile"""
    r=np.random.default_rng(seed); n=np.fft.fft2(r.standard_normal((s,s))); fy=np.fft.fftfreq(s)*s*aniso[1]; fx=np.fft.fftfreq(s)*s*aniso[0]; f=np.hypot(*np.meshgrid(fx,fy)); f1=f1 or f0*2
    m=np.exp(-((np.log(np.maximum(f,1e-3))-math.log((f0*f1)**.5))/math.log(f1/f0+.4))**2); o=np.fft.ifft2(n*m).real; return (o-o.mean())/o.std()
def base(h): return np.tile(hx(h),(S,S,1))
def mul(a,k): return a*np.asarray(k)[...,None] if np.ndim(k)==2 else a*k
def mixc(a,h,k): k=np.clip(k,0,1)[...,None]; return a*(1-k)+hx(h)*k
X,Y=np.meshgrid(np.arange(S)/PX,np.arange(S)/PX)
T={}
def asphalt(h='#55554f'):
    a=base(h); a=mul(a,1+.10*pn(60,200,1)+.05*pn(2,5,2)); a=mixc(a,'#7d7b72',(pn(120,250,3)>2.1)*.5); a=mixc(a,'#35342f',(pn(90,200,4)>2.2)*.5); return a
T['asphalt']=asphalt()
def slabs(h,w,hh,joint,off=0,seed=3,var=.07,jw=1.5,jc='#4a473f'):
    a=base(h); iy=np.floor(Y/hh).astype(int); xo=X+(iy%2)*off; ix=np.floor((xo%4)/w).astype(int); r=np.random.default_rng(seed).normal(0,var,(64,64)); a=mul(a,1+r[iy%64,ix%64]); a=mul(a,1+.05*pn(40,160,seed)+.05*pn(3,8,seed+1))
    dx=np.minimum((xo%w),w-(xo%w))*PX; dy=np.minimum((Y%hh),hh-(Y%hh))*PX; d=np.minimum(dx,dy); a=mixc(a,jc,np.clip(jw-d,0,1)*.75); return a
T['pave']=mixc(slabs('#8f8b80',.5,.5,1),'#6d6a5c',(pn(5,12,8)>1.2)*.18)
T['patio']=slabs('#9a8f7c',.5,.4,1,.25,9,.10); T['drive']=slabs('#7a5a4c',.2,.1,1,.1,11,.12,.9)
T['conc']=mixc(slabs('#87847b',2,2,1,0,13,.03),'#5f5c53',(pn(4,14,14)>1.1)*.25)
def planks(h,w,seed,k=.10):
    a=base(h); i=np.floor(X/w).astype(int); r=np.random.default_rng(seed); of=r.uniform(0,2,64)[i%64]; L=2.0; j=np.floor(((Y+of)%4)/L).astype(int); t=r.normal(0,k,(64,8)); a=mul(a,1+t[i%64,j]); a=mul(a,1+.07*pn(14,60,seed,aniso=(1,.07))+.03*pn(40,120,seed+1,aniso=(1,.1)))
    dx=np.minimum(X%w,w-X%w)*PX; q=(Y+of)%L; dy=np.minimum(q,L-q)*PX; return mixc(a,'#2c1f14',np.clip(1.2-np.minimum(dx,dy),0,1)*.7)
T['oakfl']=planks('#8a6540',.125,21); T['darkfl']=planks('#5e4230',.125,22)
def carpet(h,seed): a=base(h); return mul(a,1+.07*pn(80,220,seed)+.035*pn(4,10,seed+1))
T['carpA']=carpet('#8a7b63',31); T['carpB']=carpet('#5f6b70',32); T['carpC']=carpet('#7a4f47',33)
def tiles(c1,c2,w,seed,chk=True):
    a=base(c1); k=((np.floor(X/w)+np.floor(Y/w))%2==1); a[k]=hx(c2) if chk else a[k]; a=mul(a,1+.04*pn(30,120,seed)+.03*pn(3,9,seed+1)); d=np.minimum(np.minimum(X%w,w-X%w),np.minimum(Y%w,w-Y%w))*PX; return mixc(a,'#5a564c',np.clip(1.3-d,0,1)*.6)
T['ktile']=tiles('#a59d88','#6d6354',.25,41); T['btile']=tiles('#a9afad','#7f8f93',.2,43)
def grass(seed,cols,blade,dirt=0):
    """hand-painted blades: ~26k short wrapped strokes, light tips on top"""
    a=base(cols[0])*(1+.12*pn(3,9,seed)[...,None]); a=(np.clip(a,0,1)*255).astype('uint8'); r=np.random.default_rng(seed); n=23000; big=np.pad(a,((32,32),(32,32),(0,0)),'wrap')
    P=r.uniform(0,S,(n,2)); pal=[hx(c)*255 for c in cols]; tone=pn(2.5,7,seed+5)
    for i in range(n):
        x,y=P[i]; t=i/n; c=pal[min(len(pal)-1,int(t*len(pal)*.75+r.random()*len(pal)*.35))]*(1+.10*tone[int(y)%S,int(x)%S]+r.normal(0,.07)); ang=math.radians(-135+r.normal(0,28)); l=r.uniform(.5,1.2)*blade; dx,dy=math.cos(ang)*l,math.sin(ang)*l
        for ox in(-S,0,S):
            for oy in(-S,0,S):
                xx,yy=x+ox+32,y+oy+32
                if -10<xx<S+74 and -10<yy<S+74: cv2.line(big,(int(xx*8),int(yy*8)),(int((xx+dx)*8),int((yy+dy)*8)),tuple(float(v) for v in np.clip(c,0,255)),1,cv2.LINE_AA,3)
    a=big[32:-32,32:-32]/255.
    if dirt: k=np.clip((pn(3,9,seed+9)-dirt)*1.4,0,1)*(.6+.4*(pn(60,200,seed+3)>-.3)); a=a*(1-k[...,None])+soil*k[...,None]
    return a
soil=mixc(mul(base('#5e4c37'),1+.12*pn(20,90,51)+.10*pn(4,12,52)),'#8a7a62',(pn(70,180,53)>1.9)*.6)
T['dirt']=soil
T['lawn']=grass(61,['#3f4b2a','#4b5932','#58673a','#657344'],9); T['rough']=grass(71,['#454a2b','#575a33','#6b6a3e','#7d784b'],13,.9); T['meadow']=grass(81,['#3d4728','#4a5430','#5d6239','#717046'],14)
T['gravel']=mixc(mul(base('#87806f'),1+.22*pn(50,110,91)+.1*pn(100,250,92)),'#4e493e',(pn(45,90,93)<-1.3)*.7)
_y=np.arange(S)[:,None]/S*np.ones((1,S)); _w=np.sin((_y*10+.05*pn(2,6,101))*2*math.pi)   # furrows run along x, 40 cm apart
T['plough']=mul(mixc(mul(base('#6a5239'),1+.13*pn(20,90,102)+.12*pn(4,12,103)),'#8a7456',np.clip(_w,0,1)*.45),1+.24*_w)
_g=grass(111,['#5e4d33','#8a7443','#a38c55','#b9a26a'],10); T['stubble']=mixc(_g,'#5b4931',np.clip(np.sin((_y*16+.05*pn(2,6,104))*2*math.pi)*1.3,0,1)*.55)
M=np.array([[1,-1,S],[.5,.5,0]],float)  # top-down px (128/m) -> screen: sx=(x-y)*64/128*2... scaled below
def project(img,alpha=False):
    """top-down image at 128px/m -> dimetric; returns image with origin (0,0)->(ox,0)"""
    h,w=img.shape[:2]; k=64/PX; W=int(math.ceil((w+h)*k)); H=int(math.ceil((w+h)*k/2)); ox=h*k
    ss=3; A=np.array([[k*ss,-k*ss,ox*ss],[k*ss/2,k*ss/2,0]]); big=cv2.warpAffine(img.astype('f'),A,(W*ss,H*ss),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT if alpha else cv2.BORDER_REPLICATE)
    return cv2.resize(big,(W,H),interpolation=cv2.INTER_AREA),ox
G={}
for k,a in T.items():
    g=np.tile(np.clip(a,0,1).astype('f'),(3,3,1)); p,ox=project(g) if 0 else (None,0)
    # sample the periodic plane directly in screen space: 512x256 rect is exactly periodic
    ss=3; sx,sy=np.meshgrid((np.arange(512*ss)+.5)/ss,(np.arange(256*ss)+.5)/ss); u=(sx/64+sy/32)/2; v=(sy/32-sx/64)/2
    im=cv2.remap(np.pad(a,((0,2),(0,2),(0,0)),'wrap').astype('f'),((u%4)*PX).astype('f'),((v%4)*PX).astype('f'),cv2.INTER_LINEAR); im=cv2.resize(im,(512,256),interpolation=cv2.INTER_AREA)
    bl=cv2.GaussianBlur(im,(0,0),1); im=np.clip(im+(im-bl)*.55,0,1); G[k]=(im*255).round().astype('uint8')
# ---- decals (RGBA float top-down, any size, metres)
D={}
def canvas(w,h): 
    n=(int(h*PX),int(w*PX)); return np.zeros((*n,4),'f')
def nz(shape,f,seed):
    r=np.random.default_rng(seed); o=np.zeros(shape,'f')
    for k,a in((1,1),(2.1,.55),(4.3,.32),(9,.2)):
        g=r.standard_normal((max(2,int(shape[0]/PX*f*k))+3,max(2,int(shape[1]/PX*f*k))+3)).astype('f'); o+=a*cv2.resize(g,(shape[1],shape[0]),interpolation=cv2.INTER_CUBIC)
    return o/o.std()
def grid(c): h,w=c.shape[:2]; return np.meshgrid((np.arange(w)-w/2)/PX,(np.arange(h)-h/2)/PX)
def put(c,col,a): a=np.clip(a,0,1)[...,None]; o=c[...,3:]; na=a+o*(1-a); c[...,:3]=(hx(col)*a+c[...,:3]*o*(1-a))/np.maximum(na,1e-5); c[...,3:]=na; return c
def blob(w,h,col,seed,rough=.35,soft=6,k=.85,col2=None):
    c=canvas(w,h); x,y=grid(c); r=np.hypot(x/(w/2),y/(h/2)); n=nz(r.shape,2.2,seed); a=np.clip((.68-r+n*rough*.28)*soft,0,1); put(c,col,a*k)
    if col2: put(c,col2,np.clip((.45-r+n*.2)*4,0,1)*.7)
    return c
def splat(w,seed,n=26):
    c=blob(w,w,'#4a120e',seed,.5,9,.8,'#33100c'); r=random.Random(seed); m=np.zeros(c.shape[:2],'f'); H=c.shape[0]
    for _ in range(n):
        a=r.random()*6.3;d=r.uniform(.2,.48)*H; p=(int(H/2+math.cos(a)*d),int(H/2+math.sin(a)*d)); cv2.circle(m,p,r.randint(1,5),1,-1,cv2.LINE_AA)
    return put(c,'#4a120e',m*.8)
for i in range(3): D[f'blood{i}']=splat(1.0+.35*i,100+i)
def drag(w,h,seed):
    c=canvas(w,h); x,y=grid(c); n=nz(x.shape,3,seed); f=nz(x.shape,1,seed+1); st=cv2.resize(np.random.default_rng(seed).standard_normal((x.shape[0]//3,6)).astype('f'),(x.shape[1],x.shape[0])); a=np.clip((h*.36-np.abs(y+.08*np.sin(x*2)))*9,0,1)*np.clip(.55+.35*st+.25*n,0,1)*np.clip((w/2-np.abs(x))*2.5,0,1); return put(c,'#4d140f',a*.8)
D['drag0']=drag(3,.7,120); D['drag1']=np.rot90(drag(3,.7,121)).copy()
D['oil0']=blob(1.3,1.0,'#26241f',130,.5,3,.55); D['oil1']=blob(.8,.9,'#26241f',131,.5,3,.5)
D['dirt0']=blob(2.4,1.8,'#5c4a35',135,.7,2.5,.7); D['dirt1']=blob(1.6,2.2,'#55452f',136,.7,2.5,.65)
D['puddle0']=blob(2.0,1.4,'#3b4248',140,.5,7,.55); D['puddle1']=blob(1.3,1.7,'#3b4248',141,.5,7,.55)
D['shadow']=None
def shadow():
    c=canvas(1,1); x,y=grid(c); return put(c,'#0b0d10',np.clip(1-np.hypot(x,y)/.48,0,1)**1.3*.62)
D['shadow']=shadow()
def crack(w,h,seed):
    c=canvas(w,h); m=np.zeros(c.shape[:2],'f'); r=random.Random(seed)
    def go(x,y,a,n,t):
        for _ in range(n):
            a+=r.gauss(0,.35); x2,y2=x+math.cos(a)*9,y+math.sin(a)*9; cv2.line(m,(int(x),int(y)),(int(x2),int(y2)),t,2 if t>.6 else 1,cv2.LINE_AA); x,y=x2,y2
            if r.random()<.10 and n>6: go(x,y,a+r.choice((-1,1))*.9,n//2,t*.8)
    go(6,h*PX/2,0,int(w*PX/9)-1,1); return put(c,'#2b2a26',m*.75)
D['crack0']=crack(3,1.6,1);D['crack1']=np.rot90(crack(3,1.6,2)).copy();D['crack2']=crack(2,1.4,5)
def mark(w,h,col='#c4c1b3',wear=.35,seed=3): c=canvas(w,h); n=nz(c.shape[:2],7,seed); return put(c,col,np.clip((n+1.75-wear*1.6)*1.6,0,1)*.86)
D['dash']=mark(1.9,.1,seed=3); D['edge']=mark(2,.09,'#a8923e',seed=4); D['zeb']=mark(.5,2.4,seed=5,wear=.5)
D['dashv']=np.rot90(mark(1.9,.1,seed=6)).copy(); D['zebx']=mark(2.4,.52,seed=7,wear=.45)
def patch(w,h,seed): c=canvas(w,h); x,y=grid(c); n=nz(x.shape,8,seed); a=np.clip((np.minimum(w/2-np.abs(x),h/2-np.abs(y))-.03)*30,0,1); put(c,'#42413c',a*.8); return put(c,'#6b6a62',(n>1.3)*a*.25)
D['patch0']=patch(2.2,1.2,7); D['patch1']=patch(1.2,2.8,8)
def man(): 
    c=canvas(.8,.8); x,y=grid(c); r=np.hypot(x,y); put(c,'#3a3935',(r<.37)*1.); put(c,'#5a5953',((r<.33)&(((np.floor(x*14)+np.floor(y*14))%2)==0))*.9); return c
D['manhole']=man()
def drain(): c=canvas(.6,.4); x,y=grid(c); put(c,'#33322e',(np.abs(x)<.28)*(np.abs(y)<.18)*1.); put(c,'#5f5e57',((np.abs(x)<.25)*(np.abs(y)<.15)*((x*18)%1<.5))*1.); return c
D['drain']=drain()
def bits(w,h,n,cols,seed,sz,shape='leaf'):
    c=canvas(w,h); r=random.Random(seed); H,Wd=c.shape[:2]
    for _ in range(n):
        x=Wd/2+r.gauss(0,.2)*Wd;y=H/2+r.gauss(0,.2)*H; s=sz*PX*r.uniform(.6,1.3); a=r.random()*6.3; q=[(1,0),(.2,.45),(-1,0),(.2,-.45)] if shape=='leaf' else ([(-.7,-.5),(.7,-.5),(.7,.5),(-.7,.5)] if shape=='paper' else [(r.uniform(-1,1),r.uniform(-1,1)) for _ in range(3)])
        pts=np.array([[x+s*(u*math.cos(a)-v*math.sin(a)),y+s*(u*math.sin(a)+v*math.cos(a))] for u,v in q]); m=np.zeros((H,Wd),'f'); cv2.fillPoly(m,[(pts*8).astype(int)],1,cv2.LINE_AA,3); put(c,r.choice(cols),m*(.9 if shape!='glass' else .55))
    return c
D['leaves0']=bits(2,2,70,['#6d5a2c','#7d6a34','#5a4a2a','#6b4427'],1,.055); D['leaves1']=bits(2.4,1.6,60,['#6d5a2c','#8a7034','#5a4a2a','#74492a'],2,.055)
D['paper0']=bits(2,1.6,9,['#b9b5a6','#a8a493','#c4c1b5'],3,.13,'paper'); D['paper1']=bits(1.6,2,7,['#b9b5a6','#8f9698','#a99a74'],4,.13,'paper'); D['glass']=bits(1.2,1.0,60,['#a9b8ba','#c4cdca','#7f8f93'],5,.035,'glass')
def skid(w,h): c=canvas(w,h); x,y=grid(c); n=nz(x.shape,3,9); 
D['skid']=(lambda c:put(c,'#23221f',sum(np.clip((.085-np.abs(grid(c)[1]-o-.10*np.sin(grid(c)[0]*.9)))*30,0,1) for o in(-.42,.42))*np.clip((2-np.abs(grid(c)[0]))*1.2,0,1)*np.clip(.6+.3*nz(c.shape[:2],4,9),0,1)*.6))(canvas(4,1.4))
def fringe(seed):  # grass creeping over an edge along x, growing toward +y
    c=canvas(1.0,.34); H,Wd=c.shape[:2]; r=random.Random(seed); big=np.zeros((H,Wd,4),'f')
    for _ in range(230):
        x=r.random()*Wd; l=r.uniform(.15,1)**1.4*H*.8; m=np.zeros((H,Wd),'f'); cv2.line(m,(int(x*8),0),(int((x+r.gauss(0,4))*8),int(l*8)),1,2,cv2.LINE_AA,3); put(c,r.choice(['#4b5932','#58673a','#657344','#3f4b2a']),m)
    return c
D['frS']=fringe(1); D['frS2']=fringe(2); D['frE']=np.transpose(fringe(3),(1,0,2)).copy(); D['frE2']=np.transpose(fringe(4),(1,0,2)).copy()
D['frN']=np.flipud(fringe(5)).copy(); D['frW']=np.fliplr(np.transpose(fringe(6),(1,0,2))).copy()
O=[]
for k,c in D.items():
    h,w=c.shape[:2]; pm=c.copy(); pm[...,:3]*=pm[...,3:]; p,ox=project(np.pad(pm,((2,2),(2,2),(0,0))),True); a=p[...,3:]; rgb=np.where(a>1e-3,p[...,:3]/np.maximum(a,1e-3),0); im=(np.clip(np.dstack([rgb,a[...,0]]),0,1)*255).round().astype('uint8')
    # anchor = centre of the decal
    O.append(dict(name='d_'+k,img=im,ox=(h+4)*.5,oy=0,meta=dict(decal=1,cx=0),w=w/PX,h=h/PX)); O[-1]['ox']=ox+(w-h)/2*.5; O[-1]['oy']=(w+h+8)/4*.5
pickle.dump(dict(ground=G,decals=O),open('../out/flat.pkl','wb'))
rows=[np.hstack([np.tile(G[k],(1,1,1)) for k in list(G)[i:i+3]]) for i in range(0,len(G)//3*3,3)]; cv2.imwrite('/tmp/ground.png',np.vstack(rows)[...,::-1]); print(list(G))
im=np.full((900,1500,3),105,'f'); x=y=5; rh=0
for o in O:
    h,w=o['img'].shape[:2]
    if x+w>1500: x=5;y+=rh+5;rh=0
    if y+h<900: a=o['img'][...,3:]/255.; im[y:y+h,x:x+w]=im[y:y+h,x:x+w]*(1-a)+o['img'][...,:3]*a
    x+=w+5;rh=max(rh,h)
cv2.imwrite('/tmp/decals.png',im[...,::-1])
