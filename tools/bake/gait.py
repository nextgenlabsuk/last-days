"""How people walk, run and creep. Joint angles follow the usual curves from walking studies: heel strike, the knee giving as weight comes on, heel lift and push-off, with the hips and shoulders turning against each other.
Usage: gait.py  re-poses the walk, run, lug and sneak clips inside art/people3d.json without touching the bodies."""
import math,sys
from human import *
r=math.radians
def curve(P,t):
    """smooth closed curve through (time, value) points"""
    t%=1; n=len(P); i=max(k for k in range(n) if P[k][0]<=t); a,b=P[i],P[(i+1)%n]; z,c=P[i-1],P[(i+2)%n]; T=lambda p,ref:p[0]+(1 if p[0]<ref-1e-9 else 0)
    x0=a[0]; x1=T(b,x0) if b[0]>x0 else b[0]+1; xz=z[0] if z[0]<x0 else z[0]-1; xc=c[0]
    while xc<=x1: xc+=1
    h=x1-x0; u=(t-x0)/h; m0=(b[1]-z[1])/(x1-xz)*h; m1=(c[1]-a[1])/(xc-x0)*h; u2,u3=u*u,u*u*u
    return (2*u3-3*u2+1)*a[1]+(u3-2*u2+u)*m0+(-2*u3+3*u2)*b[1]+(u3-u2)*m1
WH=[(0,29),(.10,24),(.20,15),(.30,5),(.40,-4),(.50,-10),(.58,-8),(.68,8),(.78,23),(.87,31),(.94,31)]
WK=[(0,4),(.06,10),(.14,18),(.24,14),(.34,7),(.42,5),(.50,11),(.60,36),(.70,60),(.78,55),(.87,26),(.95,4)]
WA=[(0,0),(.07,-7),(.15,-1),(.30,6),(.44,10),(.52,4),(.61,-18),(.70,-8),(.80,1),(.92,1)]
RH=[(0,34),(.09,29),(.20,13),(.31,-4),(.40,-13),(.48,-9),(.60,14),(.71,37),(.81,47),(.91,42)]
RK=[(0,14),(.08,30),(.15,38),(.25,30),(.36,17),(.43,24),(.54,62),(.64,88),(.73,86),(.84,48),(.93,18)]
RA=[(0,4),(.10,16),(.19,21),(.29,8),(.39,-20),(.48,-14),(.60,0),(.80,5)]
def limb(d,S,sx,h,k,a,ab):
    p=h-k; q=p+a-24; d['ul'+S]=(sx*ab,-math.sin(r(h)),-math.cos(r(h))); d['ll'+S]=(-sx*ab*.45,-math.sin(r(p)),-math.cos(r(p))); d['ft'+S]=(sx*.14,-math.cos(r(q)),math.sin(r(q)))
def arm(d,S,sx,a,e,out,cross,wrist=8):
    d['ua'+S]=(sx*out,-math.sin(r(a)),-math.cos(r(a))); b=a+e; d['la'+S]=(-sx*cross,-math.sin(r(b)),-math.cos(r(b))); d['ha'+S]=(-sx*(cross+.04),-math.sin(r(b+wrist)),-math.cos(r(b+wrist)))
def walk(t,amp=1.,lean=3,swing=1.,sway=3.,hold=.12,creep=0):
    d={}; w=2*math.pi
    for S,ph,sx in(('L',t,1),('R',t+.5,-1)):
        h=(curve(WH,ph)*1.17-1)*amp; k=curve(WK,ph)*(amp if amp<1 else 1); a=curve(WA,ph)*amp
        if creep: h=h*.82+30; k=k*.62+44; a=a*.5+15
        limb(d,S,sx,h,k,a,.035+.02*bool(creep))
        f=-math.cos(w*(ph-.03)); g=.5+.5*f # 1 when this arm is furthest forward, just as the other heel lands
        if creep: arm(d,S,sx,14+10*f*swing,58+8*g,.20,.20,4)
        else: arm(d,S,sx,(-4+19*f)*swing-1,(13+15*(.5-.5*math.cos(w*(ph-.08))))*(.6+.4*swing),hold,.02+.11*g,6+7*math.cos(w*(ph-.18)))
    c,s=math.cos(w*t),math.sin(w*t); b=math.cos(2*w*(t-.06))
    d['root']=(.021*s*(1+.4*(sway>4)),0,0); d['hips']=euler(lean*.4+1.2*b,-sway*s,6*c*amp); d['chest']=euler(lean+(20 if creep else 0)-1.1*b,1.2*s,-6.5*c*amp*swing); d['head']=euler(2+(4 if creep else 0)-.5*b,.6*s,-1.2*c)
    return d
def run(t,lean=9,sway=3.5,hold=.17):
    d={}; w=2*math.pi
    for S,ph,sx in(('L',t,1),('R',t+.5,-1)):
        limb(d,S,sx,curve(RH,ph)*1.16-1,curve(RK,ph)*1.03,curve(RA,ph),.03); f=-math.cos(w*(ph-.02)); g=.5+.5*f; arm(d,S,sx,-13+33*f,86+13*g-10*math.sin(w*ph),hold,.10+.24*g,2)
    c,s=math.cos(w*t),math.sin(w*t); b=math.cos(2*w*(t-.14))
    d['root']=(.012*s,0,0); d['hips']=euler(lean*.7+2*b,-sway*s,9*c); d['chest']=euler(lean+2.5*b,1.5*s,-12*c); d['head']=euler(1-1*b,.5*s,-1.5*c); d['fly']=1
    return d
def lug(t,**k):
    d=walk(t,**k); d['chest']=euler(-3,1.5*math.sin(2*math.pi*t),0); d['head']=euler(6)
    for S,sx in(('L',1),('R',-1)): d['ua'+S]=(sx*.16,-.30,-.94); d['la'+S]=(-sx*.10,-1,-.04); d['ha'+S]=(-sx*.35,-1,.02)
    return d
NW=16
def style(i,sex):
    """nobody walks quite like anybody else: old people take shorter steps, and so on"""
    o=i in(2,3); q=((i*7)%5-2)/2
    return dict(amp=.74 if o else 1.0+.03*q,lean=8 if o else 2.5+q,swing=.55 if o else 1.0+.14*q,sway=2.2 if o else (4.6 if sex=='female' else 2.8)+.4*q,hold=.13 if sex=='female' else .16)
def gaits(i,sex):
    k=style(i,sex); return dict(walk=[walk(f/NW,**k) for f in range(NW)],run=[run(f/NW,lean=9+((i*3)%4)) for f in range(NW)],lug=[lug(f/10,**{**k,'swing':0}) for f in range(10)],sneak=[walk(f/NW,**{**k,'amp':.8,'creep':1}) for f in range(NW)])
if __name__=='__main__':
    import json,gzip,base64,numpy as np
    import people as PP
    F='../web/art/people3d.json'; J=json.load(open(sys.argv[1] if len(sys.argv)>1 else F)); blob=bytearray(gzip.decompress(base64.b64decode(J['z']))); old=J['clips']; FLIP=np.diag([1.,-1.,1.]); NB=17; names=list(old)+(['sneak'] if 'sneak' not in old else []); out=[]
    def verts(o,n):
        b=np.frombuffer(bytes(blob[o:o+n*24]),np.uint8); u=lambda k:np.cumsum([0])
        def col(k): z=b[k*n*2:k*n*2+n].astype(np.int32)|b[k*n*2+n:k*n*2+2*n].astype(np.int32)<<8; d=np.where(z&1,-((z+1)>>1),z>>1); return np.cumsum(d)&65535
        by=lambda k:np.cumsum(b[(10+k)*n:(11+k)*n].astype(np.int64))&255
        V=np.stack([((col(k)+32768)%65536-32768)/8192 for k in range(3)],1); return V,np.stack([by(6+k) for k in range(4)],1),np.stack([by(10+k) for k in range(4)],1)/255.
    pace={}
    for i,B in enumerate(J['body']):
        p=PP.make('c',i); A=np.frombuffer(bytes(blob[B['pose']:B['pose']+B['frames']*NB*24]),'<i2').reshape(B['frames'],NB,3,4).astype(float); A=A/np.array([32000,32000,32000,8192.]); V,q,w=verts(B['lod'][1]['v'],B['lod'][1]['n']); w/=np.maximum(w.sum(1,keepdims=True),1e-6); H=np.concatenate([V,np.ones((len(V),1))],1); G=gaits(i,B['sex']); fr=[]; C={}; foot={}
        for n in names:
            C[n]=[len(fr),0]
            if n not in G: a,c=old[n]; fr+=list(A[a:a+c]); C[n][1]=c; continue
            lo=[]; L=[]; fz=[]
            for P in G[n]:
                sol=solve(p.J,P); R=np.zeros((NB,3,4))
                for j,m in enumerate(PARTS): Q,a,b=sol[m]; R[j,:,:3]=Q; R[j,:,3]=b-Q@a
                R=np.stack([FLIP@m@np.diag([1.,1.,1.,1.]) for m in R]) ; L.append(R); v=np.einsum('vk,vkij,vj->vi',w,R[q],H); lo.append(v[:,2].min()); fz.append(v)
            lo=np.array(lo); N=len(L)
            if n=='run': # both feet leave the ground twice a stride. The body's own path is a smooth rise and fall
                t=np.arange(N)/N; top=np.array([(sol_z:=0) for _ in t]); z=np.zeros(N); st=[(x%.5)<.36 for x in t]; z=np.where(st,-lo,np.nan); u=np.concatenate([t-1,t,t+1]); Z=np.concatenate([z]*3); ok=~np.isnan(Z); air=np.interp(t,u[ok],Z[ok]); f=((t%.5)-.36)/.14; z=np.where(st,-lo,np.maximum(air+.035*np.sin(np.pi*np.clip(f,0,1)),-lo+.012)); z=(np.roll(z,1)+2*z+np.roll(z,-1))/4; z=np.maximum(z,-lo-.006)
            else: z=-lo; s=(np.roll(z,1)+2*z+np.roll(z,-1))/4; z=np.maximum(s,z-.004)
            for R,h in zip(L,z): R[:,2,3]+=h
            fr+=L; C[n][1]=N
            # how far the planted foot slides back over a stride: what the feet must cover to stay put. In the file the body faces -y
            heel=(q[:,0]==PARTS.index('ftL'))&(w[:,0]>.9); y=np.array([v[heel][:,1].mean() for v in fz]); hz=np.array([v[heel][:,2].min()+h for v,h in zip(fz,z)]); dy=(np.roll(y,-1)-y)*N; on=(hz<.03)&(np.roll(hz,-1)<.03); foot[n]=(round(float(np.median(np.abs(dy[on]))),3),int(on.sum()),round(float(z.max()-z.min()),3))
        J['clips']=C; A=np.array(fr); Q=np.zeros(A.shape,'<i2'); Q[...,:3]=np.round(A[...,:3]*32000).clip(-32767,32767); Q[...,3]=np.round(A[...,3]*8192); out.append(Q.tobytes()); B['frames']=len(fr); B['pace']={k:round(v[0]/(1.8/1.8),3) for k,v in foot.items()}; print(i,B['sex'],foot,flush=True)
    # poses go at the end; where the old ones were is closed up
    old=sorted((B['pose'],k) for k,B in enumerate(J['body'])); 
    size={k:len(out[k]) for k in range(len(out))}; print('old poses',old[:3])
    import copy; cuts=[]
    for B,o in zip(J['body'],out): cuts.append((B['pose'],None))
    keep=[]; pos=0; mp=[]; LEN={k:J0 for k,J0 in enumerate(json.load(open(sys.argv[1] if len(sys.argv)>1 else F))['body'])}
    nb=bytearray()
    for a,k in old:
        n=LEN[k]['frames']*NB*24; n+=-n%4; mp.append((pos,a,len(nb)-pos)); nb+=blob[pos:a]; pos=a+n
    mp.append((pos,len(blob),len(nb)-pos)); nb+=blob[pos:]
    mv=lambda o:next(o+d for a,b,d in mp if a<=o<=b)
    for k,B in enumerate(J['body']):
        for l in B['lod']: l['v']=mv(l['v']); l['x']=mv(l['x'])
        B['pose']=len(nb); nb+=out[k]; nb+=b'\0'*(-len(nb)%4)
    J['z']=base64.b64encode(gzip.compress(bytes(nb),9,mtime=0)).decode(); json.dump(J,open(F,'w'),separators=(',',':')); print(J['clips'],len(nb),'was',len(blob))
