"""Exports the people as skinned 3D meshes: art/people3d.json"""
import people as PP, human as HM, sys, json, struct, math, numpy as np
from human import *
from mathutils.bvhtree import BVHTree

def cutgarment(s,fld,m,off,group='helper-tights',wr=.004,flare=None,seed=0,cover=None,sub=0):
    """garment whose edges are cut exactly where the field crosses zero, so hems and collars are clean lines"""
    F=[f for f,q in zip(BF,BG) if q==group and (fld[f]>0).any() and (fld[f]>-.9).all()]
    if not F: return
    if cover is not None: s.cover|=fld>cover
    N=vnormals(s.V,[f for f,q in zip(BF,BG) if q==group]); o=np.full(len(s.V),off)
    if flare is not None: o=o+flare
    P=s.V+N*o[:,None]; ix=np.unique(np.concatenate(F)); mp={a:k for k,a in enumerate(ix)}; F=[[mp[a] for a in f] for f in F]; V=P[ix]; W=np.concatenate([PW[ix],fld[ix][:,None]],1)
    for _ in range(sub): V,W,F=subdiv(V,W,F)
    n=vnormals(V,F); V=V+n*np.array([wr*mnoise.noise(Vector((p[0]*9+seed,p[1]*9,p[2]*14))) for p in V])[:,None]
    nv=[*V];nw=[*W];out=[];E={}
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in E:
            t=W[a][-1]/(W[a][-1]-W[b][-1]); E[k]=len(nv); nv.append(V[a]+(V[b]-V[a])*t); nw.append(W[a]+(W[b]-W[a])*t)
        return E[k]
    for f in F:
        g=[]
        for k in range(len(f)):
            a,b=f[k],f[(k+1)%len(f)]; ia,ib=W[a][-1]>0,W[b][-1]>0
            if ia: g.append(a)
            if ia!=ib: g.append(cut(a,b))
        if len(g)==3: out.append(g)
        elif len(g)==4: out.append(g)
        elif len(g)==5: out+=[g[:4],[g[0],g[3],g[4]]]
        elif len(g)>5: out+=[[g[0],g[k],g[k+1]] for k in range(1,len(g)-1)]
    nw=np.array(nw)[:,:-1]; s.L.append((np.array(nv),nw,out,m,None))
def dress(p,top=None,sleeve=.95,bottom='#33425c',jacket=None,shoes='#241f1c',skirt=None,topk='fabric',top2=None,tscale=1.0,short=False,tear=0,seed=0,vest=None,hood=False,loose=1.0,dark=None):
    V=p.V; arm=p.arm; leg=p.leg; one=np.ones(len(V)); A=arm>.3; L=leg>.3; NB='#b4b4b4'; H=np.where(p.hd>.45,-1.,1.)
    hem=lambda z:np.where(A,1.,p.zt-z); slv=lambda k:np.where(A&(p.at>.05),(k-p.at),1.); M=lambda *a:np.minimum.reduce(a)
    if skirt: cutgarment(p,np.minimum(V[:,2]-p.zh*(1-skirt[1]),.0-p.zt),mat(NB,'fabric',None,1,.5,mid=4),.010,'helper-skirt',wr=.008,sub=1)
    if bottom: cutgarment(p,M(np.where(L,((.42 if short else .955)-p.lt),1.),.17-p.zt,.5-arm),mat(NB,'fabric',None,1.0,.6,mid=4),.009*loose,flare=np.where(L,np.clip(p.lt-.2,0,1)*.02*loose,0),seed=seed,wr=.005,cover=.05)
    cutgarment(p,M(hem(-.10),slv(sleeve),(.42 if not jacket else .36)-p.nk,H),mat(NB,topk,None,1,.45,mid=3),.008*loose+.003,flare=np.where(A,np.clip(p.at,0,1)*.007-.003,np.clip(.25-p.zt,0,.4)*(.075 if skirt else .02)+np.clip(p.nk-.05,0,.4)*.02),seed=seed+3,wr=.006,cover=.06)
    if jacket:
        front=V[:,1]<p.J['spine02____head'][1]; op=np.where(front&~A,np.abs(V[:,0])-(.028+.05*np.clip((V[:,2]-p.zh)/(p.zn-p.zh)-.55,0,1)),1.)
        cutgarment(p,M(hem(-.15),slv(.97),.56-p.nk,H,op),mat(NB,'fabric',None,.6,.6,mid=5),.017*loose+.003,flare=np.where(A,np.clip(p.at,0,1)*.006-.004,np.clip(.3-p.zt,0,.5)*.03+np.clip(p.nk-.05,0,.5)*.025),wr=.006,seed=seed+9,sub=1)
    if vest:
        cutgarment(p,M(hem(.0),.46-arm,.24-p.nk,H),mat(NB,'plain',None,1,.15,mid=5),.021,wr=.003,seed=seed); zz=p.zh+(p.zn-p.zh)*.33; cutgarment(p,M(.036-np.abs(V[:,2]-zz),.46-arm),mat('#c9cdc6',mid=7),.024,wr=0)
    cutgarment(p,np.where(L,p.lt-.925,-1.),mat(NB,'plain',None,1,.3,mid=6),.010,'body',wr=.0,cover=.04)
def hair(s,style,col,seed=0):
    V=s.V; e=s.eye; k=(s.top-e[2])/.118; c=np.array([0,e[1]+.095*k,e[2]+.02*k]); m=mat('#b4b4b4','fabric',None,1.0,.7,ao=.6,mid=2); p=(V-c)/k; fy=p[:,1]; z=p[:,2]
    line=np.interp(fy,[-.12,-.075,-.03,.01,.045,.09],{'short':[.068,.060,.03,-.01,-.055,-.075],'bald':[9,9,.012,-.005,-.055,-.075],'bob':[.07,.058,.01,-.06,-.09,-.1],'long':[.07,.058,.01,-.05,-.09,-.1],'buzz':[.07,.060,.035,-.005,-.05,-.07],'bun':[.068,.058,.03,-.005,-.06,-.08],'messy':[.055,.052,.02,-.02,-.06,-.08]}[style])
    f=np.minimum(z-line,(s.hd-.3)*.2)
    if style=='bald': f=np.minimum(f,.052-z)
    ax=np.abs(p[:,0]); f=np.where(ax>.062,np.minimum(f,(np.hypot((fy+.002)/.026,(z+.024)/.038)-1)*.03),f); f=np.where(s.hd<.25,-1,f)
    off=dict(short=.012,buzz=.0035,bald=.004,bob=.02,long=.017,bun=.008,messy=.019)[style]*k; fl=np.clip(f*.35,-.006,.009)
    cutgarment(s,f,m,off,'body',wr=dict(messy=.016,short=.006,bob=.004,long=.004).get(style,.002),flare=fl,seed=seed,sub=1)
    H=PW[int(np.argmax(s.hd))]
    def curtain(rows,n=20):
        VV=[];FF=[]
        for r_,(zz,rx,ry,cy) in enumerate(rows):
            for i in range(n):
                a=math.radians(-28+236*i/(n-1)); w=1+.035*mnoise.noise(Vector((i*.8,r_*.4,seed))); VV.append((c[0]+k*rx*w*math.cos(a),c[1]+k*(cy+ry*w*math.sin(a)),c[2]+k*(zz-.012*abs(math.sin(i*1.7))*(r_==len(rows)-1))))
        for r_ in range(len(rows)-1):
            for i in range(n-1): FF.append([r_*n+i,r_*n+i+1,(r_+1)*n+i+1,(r_+1)*n+i])
        VV=np.array(VV); ch=PW[int(np.argmax(PW[:,2]))]; W=np.array([H if v[2]>c[2]-.12*k else H*.55+ch*.45 for v in VV]); s.L.append((VV,W,FF,m,None))
    if style=='long': curtain([(.06,.082,.10,0),(.01,.090,.106,0),(-.04,.092,.107,0),(-.1,.090,.1,.004),(-.16,.087,.09,.012),(-.22,.08,.074,.022),(-.27,.07,.056,.034),(-.31,.056,.036,.045)])
    if style=='bob': curtain([(.06,.084,.10,0),(.01,.093,.107,0),(-.04,.096,.109,0),(-.09,.094,.104,0),(-.13,.086,.09,0)])
    if style=='bun':
        it=Item('b'); it.ball(0,c[1]+.112*k,c[2]+.055*k,.040*k,.038*k,.038*k,m,3,.12,4); s.L.append((np.array(it.V),np.tile(H,(len(it.V),1)),it.F,m,None))
Person.hair=hair; PP.dress=dress
_put=HM.solve
def solve(J,P):
    """arms hanging down pull the shoulders in and down a little, as a collarbone would"""
    o=_put(J,P)
    for S,sx in(('L',1),('R',-1)):
        d=np.array(P.get('ua'+S,(sx,0,0)),float); d/=np.linalg.norm(d); dn=max(0,-d[2]); q=o['chest'][0]@np.array((-sx*.020*dn,0,-.014*dn+.03*max(0,d[2])))
        for n in('ua','la','ha'): R,a,b=o[n+S]; o[n+S]=(R,a,b+q)
    return o
HM.solve=solve
MID={}
_m=HM.mat
def mat(*a,**k): r=_m(*a,**k); MID[r.name]=k.get('mid',a[8] if len(a)>8 else 1); return r
HM.mat=mat; PP.mat=mat; globals()['mat']=mat
Person.skinmesh.__globals__['mat']=mat
r=math.radians
def runpose(t):
    d=walkpose(t,arm=42,lean=15,amp=1.0)
    for S,ph,sx in(('L',t,1),('R',t+.5,-1)):
        ph%=1; h=lp([42,30,8,-16,-26,-14,14,40,54,52],ph); k=lp([28,30,22,18,38,78,98,84,56,34],ph); f=lp([-4,0,8,26,44,40,24,8,-8,-8],ph)
        d['ul'+S]=(sx*.05,-math.sin(r(h)),-math.cos(r(h))); d['ll'+S]=(-sx*.01,-math.sin(r(h-k)),-math.cos(r(h-k))); d['ft'+S]=(sx*.1,-math.cos(r(h-k+k*.6-f)),math.sin(r(h-k+k*.6-f))-.25)
        a=-44*math.cos(2*math.pi*ph)-4; b=a+88
        d['ua'+S]=(sx*.2,-math.sin(r(a)),-math.cos(r(a))); d['la'+S]=(-sx*.22,-math.sin(r(b)),-math.cos(r(b))); d['ha'+S]=(-sx*.2,-math.sin(r(b+6)),-math.cos(r(b+6)))
    d['hop']=.045*abs(math.sin(2*math.pi*t+.6)); return d
FIGHT=[pose(hips=euler(4,0,-18),chest=euler(6,0,-34),head=euler(4,0,-8),uaR=(-.5,.35,.75),laR=(.1,-.1,1),haR=(.05,-.3,1),uaL=(.25,-.8,-.6),laL=(-.3,-.8,.4),ulL=(.1,-.3,-1),llL=(.02,.1,-1),ulR=(-.14,.3,-1),llR=(-.03,.45,-1)),
 pose(hips=euler(8,0,8),chest=euler(18,0,16),head=euler(2,0,6),uaR=(-.05,-1,.15),laR=(.15,-1,-.1),haR=(.1,-1,-.2),uaL=(.4,-.1,-.9),laL=(-.1,-.8,-.4),ulL=(.1,-.5,-1),llL=(.02,.15,-1),ulR=(-.12,.35,-1),llR=(-.03,.5,-1)),
 pose(hips=euler(8,0,14),chest=euler(24,0,30),head=euler(-4,0,4),uaR=(.25,-.7,-.7),laR=(.5,-.6,-.6),haR=(.4,-.4,-.8),uaL=(.45,.1,-.8),laL=(0,-.6,-.7),ulL=(.1,-.45,-1),llL=(.02,.15,-1),ulR=(-.12,.3,-1),llR=(-.03,.45,-1))]
AIM=pose(hips=euler(3,0,-14),chest=euler(7,0,-24),head=euler(6,0,12),uaR=(-.10,-1,-.30),laR=(.16,-1,.16),haR=(.08,-1,.02),uaL=(.05,-1,-.38),laL=(-.42,-1,.12),haL=(-.35,-1,.05),ulL=(.10,-.28,-1),llL=(.02,.08,-1),ulR=(-.12,.24,-1),llR=(-.03,.32,-1))
CARRY=pose(chest=euler(2,0,-6),head=euler(3,0,6),uaR=(-.16,-.10,-1),laR=(.16,-1,-.18),haR=(.35,-1,.1),uaL=(.14,-.35,-1),laL=(-.40,-1,.10),haL=(-.4,-1,.1))
HAMMER=[pose(chest=euler(4,0,-14),head=euler(-2,0,4),uaR=(-.30,-.55,.55),laR=(.05,-.45,1),haR=(.05,-.6,.8),uaL=(.12,-1,.05),laL=(-.10,-1,.30),haL=(0,-1,.2)),pose(chest=euler(9,0,8),head=euler(4,0,0),uaR=(-.10,-1,.12),laR=(.10,-1,.20),haR=(.05,-1,.0),uaL=(.12,-1,.05),laL=(-.10,-1,.30),haL=(0,-1,.2))]
HIDE=pose(hips=euler(10),chest=euler(34),head=euler(20),uaL=(.2,-.7,-.7),uaR=(-.2,-.7,-.7),laL=(-.5,-.6,.5),laR=(.5,-.6,.5),ulL=(.16,-1,-.25),ulR=(-.16,-1,-.25),llL=(.02,.55,-1),llR=(-.02,.55,-1))
def clips(i):
    old=i in(2,3); C={}
    C['walk']=[(walkpose(f/10,arm=12 if old else 20,lean=9 if old else 3,amp=.75 if old else 1),None) for f in range(10)]; C['run']=[(runpose(f/12),None) for f in range(12)]
    C['idle']=[(p,None) for p in IDLE]; C['talk']=[(TALK,None)]; C['use']=[(p,None) for p in USE]; C['sit']=[(SIT[0],None)]; C['sitw']=[(p,None) for p in SITW]; C['argue']=[(ARGUE,None)]; C['sleep']=[(LIE,'lie')]; C['fight']=[(p,None) for p in FIGHT]; C['hide']=[(HIDE,None)]; C['aim']=[(AIM,None)]; C['carry']=[(CARRY,None)]; C['hammer']=[(p,None) for p in HAMMER]
    C['zwalk']=[(PP.ZW[int(f*28/14)],None) for f in range(14)]; C['zidle']=[(p,None) for p in ZIDLE]; C['zatk']=[(zatk(f),None) for f in range(4)]; C['zeat']=[(zeat(f),None) for f in range(2)]; C['dead']=[(DEAD[0],'lie'),(DEAD[1],'lief')]
    return C
POST=dict(lie=(np.array([[1,0,0],[0,0,1],[0,-1,0]],float),np.array([0,-.88,0.])),lief=(np.array([[-1,0,0],[0,0,1],[0,1,0]],float),np.array([0,-.88,0.])))
FLIP=np.diag([1.,-1.,1.])
_sk=Person.skinmesh
Person.skinmesh=lambda s,tone,**k:_sk(s,tone,**{**k,'beard':0})
def build(i):
    reset(); MID.clear(); p=PP.make('c',i); VV=[];NN=[];WW=[];FF=[];MM=[];o=0
    for V,W,F,m,c in p.L:
        used=np.unique(np.concatenate([np.array(f) for f in F])); mp=np.full(len(V),-1); mp[used]=np.arange(len(used)); n=vnormals(V,F)
        mid=MID.get(m.name,1); VV.append(V[used]);NN.append(n[used]);WW.append(W[used]);MM.append(np.full(len(used),mid)); 
        for f in F:
            g=[int(mp[k])+o for k in f]; FF+= [(g[0],g[1],g[2])]+([(g[0],g[2],g[3])] if len(g)>3 else [])
        o+=len(used)
    V=np.concatenate(VV);N=np.concatenate(NN);W=np.concatenate(WW);M=np.concatenate(MM);F=np.array(FF)
    # drop slivers, ambient occlusion by rays
    T=BVHTree.FromPolygons(V.tolist(),F.tolist()); rng=np.random.default_rng(3); D=rng.normal(size=(40,3)); D/=np.linalg.norm(D,axis=1,keepdims=True); ao=np.zeros(len(V))
    for k in range(len(V)):
        n=N[k]; h=0; q=Vector(V[k]+n*.012)
        for d in D:
            d=d if d@n>0 else -d; h+=T.ray_cast(q,Vector(d+n*.35),.30)[0] is not None
        ao[k]=1-h/len(D)
    q=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,q,1); w/=np.maximum(w.sum(1,keepdims=True),1e-6)
    return p,V,N,F,M,ao,q,w
def lod(V,N,F,M,ao,q,w,W,cell):
    key=np.concatenate([np.floor(V/cell).astype(int),M[:,None]],1); u,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); n=len(u); c=np.bincount(inv,minlength=n)[:,None]
    acc=lambda A:np.stack([np.bincount(inv,A[:,k],n) for k in range(A.shape[1])],1)/c
    f=inv[F]; f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]; f=np.unique(np.array([np.roll(t,-int(np.argmin(t))) for t in f]),axis=0)
    first=np.zeros(n,int); first[inv]=np.arange(len(V)); n2=acc(N); n2/=np.maximum(np.linalg.norm(n2,axis=1,keepdims=True),1e-6); return acc(V),n2,f,M[first],acc(ao[:,None])[:,0],q[first],w[first]
def pack(V,N,F,M,ao,q,w):
    a=np.zeros(len(V),dtype=[('p','<i2',3),('m','u1'),('x','u1'),('n','i1',3),('a','u1'),('b','u1',4),('w','u1',4)]); a['p']=np.round(V*8192).clip(-32767,32767); a['m']=M; a['n']=np.round(N*127); a['a']=np.round(ao*255); a['b']=q; a['w']=np.round(w*255); assert len(V)<65536; ix=F.astype('<u2').ravel(); return a.tobytes(),ix.tobytes()+(b'\0\0' if len(ix)%2 else b'')
blob=bytearray(); J=dict(parts=PARTS,clips={},body=[])
def put(b):
    global blob; o=len(blob); blob+=b; blob+=b'\0'*(-len(blob)%4); return o
for i in range(18):
    p,V,N,F,M,ao,q,w=build(i); W=None; e=p.eyeL; B=dict(eye=[round(float(x),4) for x in e],top=round(float(p.top),3),cut=round(float(p.zh+(p.zn-p.zh)*.45),3),beard=PP.CIV[i]['s'].get('beard',0),sex=PP.CIV[i]['b']['sex'],lod=[])
    for L in((V,N,F,M,ao,q,w),lod(V,N,F,M,ao,q,w,W,.042)):
        v,x=pack(*L); B['lod'].append([put(v),len(L[0]),put(x),len(L[2])*3])
    C=clips(i); fr=[]; k=0
    for nme,L in C.items():
        J['clips'][nme]=[k,len(L)]; k+=len(L)
        for P,post in L:
            sol=solve(p.J,P); R=np.zeros((17,3,4)); 
            for j,n in enumerate(PARTS): A,a,b=sol[n]; R[j,:,:3]=A; R[j,:,3]=b-A@a
            if post: PR,pt=POST[post]; R=np.stack([np.concatenate([PR@m[:,:3],(PR@m[:,3]+pt)[:,None]],1) for m in R])
            v=np.einsum('vk,vkij,vj->vi',w,R[q],np.concatenate([V,np.ones((len(V),1))],1)); z=v[:,2].min() if post is None or True else 0; R[:,2,3]-=z-P.get('hop',0)
            fr.append(np.stack([FLIP@m for m in R]))
    A=np.array(fr); Q=np.zeros(A.shape,'<i2'); Q[...,:3]=np.round(A[...,:3]*32000); Q[...,3]=np.round(A[...,3]*8192); B['pose']=put(Q.tobytes()); B['frames']=len(fr); J['body'].append(B); print(i,B['lod'],len(fr),len(blob),flush=True)
import gzip,base64; J['z']=base64.b64encode(gzip.compress(bytes(blob),9,mtime=0)).decode(); print(len(blob)); json.dump(J,open('../../art/people3d.json','w'),separators=(',',':'))
