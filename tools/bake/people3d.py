"""Exports the people as skinned 3D meshes: art/people3d.json. Clothes, shoes and hair come from wardrobe.py"""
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
# farm work. The body faces -y; left is +x
DIG=[pose(hips=euler(6),chest=euler(20,0,-6),head=euler(20,0,2),uaR=(-.12,-.35,-.94),laR=(.30,-.62,-.72),haR=(.2,-.6,-.75),uaL=(.10,-.75,-.66),laL=(-.42,-.62,-.66),haL=(-.3,-.6,-.7),ulL=(.10,-.42,-1),llL=(.02,.22,-1),ulR=(-.10,.22,-1),llR=(-.03,.34,-1)),
 pose(hips=euler(14),chest=euler(36,0,-4),head=euler(14,0,2),uaR=(-.12,-.42,-.92),laR=(.28,-.42,-.86),haR=(.2,-.4,-.9),uaL=(.10,-.80,-.60),laL=(-.42,-.45,-.80),haL=(-.3,-.4,-.85),ulL=(.10,-.62,-1),llL=(.02,.40,-1),ulR=(-.10,.12,-1),llR=(-.03,.50,-1)),
 pose(hips=euler(10,0,8),chest=euler(26,0,22),head=euler(10,0,8),uaR=(-.05,-.62,-.80),laR=(.34,-.98,-.22),haR=(.3,-1,-.1),uaL=(.18,-.85,-.55),laL=(-.30,-1,-.05),haL=(-.3,-1,0),ulL=(.10,-.42,-1),llL=(.02,.26,-1),ulR=(-.10,.20,-1),llR=(-.03,.40,-1)),
 pose(hips=euler(6,0,16),chest=euler(16,0,40),head=euler(12,0,10),uaR=(.05,-.72,-.70),laR=(.42,-.95,.05),haR=(.4,-1,.1),uaL=(.30,-.80,-.55),laL=(-.15,-1,.12),haL=(-.1,-1,.1),ulL=(.10,-.36,-1),llL=(.02,.20,-1),ulR=(-.10,.22,-1),llR=(-.03,.34,-1))]
REAP=[pose(hips=euler(8,0,-20),chest=euler(20,0,-38),head=euler(16,0,24),uaR=(-.42,-.30,-.86),laR=(-.10,-.80,-.58),haR=(0,-.8,-.6),uaL=(-.10,-.80,-.60),laL=(-.45,-.80,-.40),haL=(-.4,-.8,-.4),ulL=(.16,-.36,-1),llL=(.02,.24,-1),ulR=(-.16,-.06,-1),llR=(-.03,.24,-1)),
 pose(hips=euler(9,0,0),chest=euler(24,0,-2),head=euler(18,0,4),uaR=(-.16,-.50,-.86),laR=(.16,-.80,-.58),haR=(.1,-.8,-.6),uaL=(.14,-.62,-.78),laL=(-.34,-.86,-.40),haL=(-.3,-.8,-.4),ulL=(.16,-.24,-1),llL=(.02,.24,-1),ulR=(-.16,-.16,-1),llR=(-.03,.26,-1)),
 pose(hips=euler(8,0,22),chest=euler(20,0,40),head=euler(16,0,-20),uaR=(.10,-.66,-.74),laR=(.42,-.78,-.50),haR=(.4,-.8,-.5),uaL=(.42,-.30,-.86),laL=(.05,-.92,-.36),haL=(0,-.9,-.4),ulL=(.16,-.06,-1),llL=(.02,.24,-1),ulR=(-.16,-.36,-1),llR=(-.03,.24,-1))]
SOW=[pose(chest=euler(9,0,14),head=euler(16,0,4),uaR=(.10,-.55,-.84),laR=(.75,-.70,.05),haR=(.8,-.6,-.2),uaL=(.22,.05,-.97),laL=(-.55,-.85,-.05),haL=(-.7,-.7,0)),
 pose(chest=euler(7,0,-8),head=euler(14,0,-6),uaR=(-.30,-.80,-.52),laR=(-.05,-1,.02),haR=(-.05,-1,-.1),uaL=(.22,.05,-.97),laL=(-.55,-.85,-.05),haL=(-.7,-.7,0)),
 pose(chest=euler(5,0,-24),head=euler(12,0,-10),uaR=(-.85,-.45,-.30),laR=(-.85,-.55,.05),haR=(-.8,-.5,-.2),uaL=(.22,.05,-.97),laL=(-.55,-.85,-.05),haL=(-.7,-.7,0))]
WATER=[pose(chest=euler(12,0,12),head=euler(20,0,4),uaR=(-.10,-.55,-.82),laR=(.10,-1,-.18),haR=(.1,-1,-.2),uaL=(.20,.10,-.97),laL=(.05,-.35,-.94)),
 pose(chest=euler(13,0,-14),head=euler(20,0,-8),uaR=(-.30,-.55,-.78),laR=(-.20,-1,-.20),haR=(-.2,-1,-.2),uaL=(.20,.10,-.97),laL=(.05,-.35,-.94))]
def lug(t,**k):
    d=walkpose(t,**k); d['chest']=euler(-3); d['head']=euler(6)
    for S,sx in(('L',1),('R',-1)): d['ua'+S]=(sx*.16,-.30,-.94); d['la'+S]=(-sx*.10,-1,-.04); d['ha'+S]=(-sx*.35,-1,.02)
    return d
HIDE=pose(hips=euler(10),chest=euler(34),head=euler(20),uaL=(.2,-.7,-.7),uaR=(-.2,-.7,-.7),laL=(-.5,-.6,.5),laR=(.5,-.6,.5),ulL=(.16,-1,-.25),ulR=(-.16,-1,-.25),llL=(.02,.55,-1),llR=(-.02,.55,-1))
def clips(i):
    old=i in(2,3); C={}
    C['walk']=[(walkpose(f/10,arm=12 if old else 20,lean=9 if old else 3,amp=.75 if old else 1),None) for f in range(10)]; C['run']=[(runpose(f/12),None) for f in range(12)]
    C['idle']=[(p,None) for p in IDLE]; C['talk']=[(TALK,None)]; C['use']=[(p,None) for p in USE]; C['sit']=[(SIT[0],None)]; C['sitw']=[(p,None) for p in SITW]; C['argue']=[(ARGUE,None)]; C['sleep']=[(LIE,'lie')]; C['fight']=[(p,None) for p in FIGHT]; C['hide']=[(HIDE,None)]; C['aim']=[(AIM,None)]; C['carry']=[(CARRY,None)]; C['hammer']=[(p,None) for p in HAMMER]
    C['dig']=[(p,None) for p in DIG]; C['reap']=[(p,None) for p in REAP]; C['sow']=[(p,None) for p in SOW]; C['water']=[(p,None) for p in WATER]; C['lug']=[(lug(f/10,arm=0,lean=1,amp=.85),None) for f in range(10)]
    C['zwalk']=[(PP.ZW[int(f*28/14)],None) for f in range(14)]; C['zidle']=[(p,None) for p in ZIDLE]; C['zatk']=[(zatk(f),None) for f in range(4)]; C['zeat']=[(zeat(f),None) for f in range(2)]; C['dead']=[(DEAD[0],'lie'),(DEAD[1],'lief')]
    return C
POST=dict(lie=(np.array([[1,0,0],[0,0,1],[0,-1,0]],float),np.array([0,-.88,0.])),lief=(np.array([[-1,0,0],[0,0,1],[0,1,0]],float),np.array([0,-.88,0.])))
FLIP=np.diag([1.,-1.,1.])
_sk=Person.skinmesh
Person.skinmesh=lambda s,tone,**k:_sk(s,tone,**{**k,'beard':0})

from wardrobe import piece,LAY
from scipy.spatial import cKDTree
S1,S2,S3='shoes01','shoes02','shoes03'; F1,FE,M2,M3,M5,M6,ME,MW='female_casualsuit01','female_elegantsuit01','male_casualsuit02','male_casualsuit03','male_casualsuit05','male_casualsuit06','male_elegantsuit01','male_worksuit01'
# two outfits and up to two hairstyles for every body: (suit, shoes, hi-vis vest)
WEAR=[[(M5,S1,0),(M3,S1,0)],[(M2,S2,0),(F1,S2,0)],[(ME,S3,0),(M3,S1,0)],[(FE,S3,0),(M3,S1,0)],[(M3,S1,0),(MW,S1,0)],[(M5,S1,0),(F1,S2,0)],[(M6,S2,0),(M3,S1,0)],[(F1,S2,0),(FE,S3,0)],[(M2,S3,1),(M3,S1,0)],[(M6,S2,0),(M2,S2,0)],[(F1,S2,0),(M2,S2,0)],[(M3,S1,0),(MW,S1,0)],[(M5,S1,0),(ME,S3,0)],[(M2,S2,0),(M6,S2,0)],[(M6,S2,0),(M3,S2,0)],[(M5,S1,0),(FE,S3,0)],[(FE,S3,0),(F1,S2,0)],[(M6,S1,0),(MW,S1,0)]]
LOCK=[['short02','short01'],['long01','bob02'],['bald'],['bob02','bob01'],['short01','afro01'],['afro01','ponytail01'],['short04','short01'],['long01','bob01'],['short02','short04'],['short03','short02'],['ponytail01','long01'],['short02','short03'],['short01','short04'],['short03','short04'],['Braid01','long01'],['bob01','ponytail01'],['ponytail01','Braid01'],['bald']]
def flat(L,U=None,lay=255):
    """old style layers -> arrays"""
    out=[]
    for V,W,F,m,c in L:
        used=np.unique(np.concatenate([np.array(f) for f in F])); mp=np.full(len(V),-1); mp[used]=np.arange(len(used)); n=vnormals(V,F); FF=[]
        for f in F:
            g=[int(mp[k]) for k in f]; FF+=[g[:3]]+([[g[0],g[2],g[3]]] if len(g)>3 else [])
        out.append([V[used],n[used],W[used],np.array(FF),np.full(len(used),MID.get(m.name,1)),np.full(len(used),lay),np.zeros((len(used),2))])
    return out
def cloth(p,n,k,puff):
    P=piece(n); V,W,N=P.fit(p,PW,k,puff); F=[]
    for f in P.F: F+=[f[:3]]+([[f[0],f[2],f[3]]] if len(f)>3 else [])
    return [V,N,W,np.array(F),P.m,np.full(len(V),P.lay),P.uv]
def cluster(M,cell,uq):
    """merge vertices that share a small cell, material and patch of texture"""
    V,N,W,F,m,l,u=M; key=np.concatenate([np.floor(V/cell).astype(int),m[:,None],l[:,None],np.floor(u*uq).astype(int),(N[:,1:2]>0).astype(int)],1); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); n=inv.max()+1; c=np.bincount(inv,minlength=n)[:,None]
    acc=lambda A:np.stack([np.bincount(inv,A[:,k],n) for k in range(A.shape[1])],1)/c
    f=inv[F]; f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]; first=np.zeros(n,int); first[inv]=np.arange(len(V)); N2=acc(N); N2/=np.maximum(np.linalg.norm(N2,axis=1,keepdims=True),1e-6); return [acc(V),N2,acc(W),f,m[first],l[first],acc(u)]
def join(L):
    o=0; R=[]; F=[]
    for M in L: F.append(M[3]+o); o+=len(M[0])
    return [np.concatenate([M[k] for M in L]) if k!=3 else np.concatenate(F) for k in range(7)]
rng=np.random.default_rng(3); DD=rng.normal(size=(36,3)); DD/=np.linalg.norm(DD,axis=1,keepdims=True)[:] if 0 else np.linalg.norm(DD,axis=1)[:,None]
def occl(M,A):
    T=BVHTree.FromPolygons(A[0].tolist(),A[3].tolist()); ao=np.zeros(len(M[0]))
    for k in range(len(ao)):
        n=M[1][k]; h=0; q=Vector(M[0][k]+n*.010)
        for d in DD: d=d if d@n>0 else -d; h+=T.ray_cast(q,Vector(d+n*.35),.28)[0] is not None
        ao[k]=1-h/len(DD)
    return ao
def top4(W):
    q=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,q,1); return q,w/np.maximum(w.sum(1,keepdims=True),1e-6)
def pack(M,ao):
    V,N,W,F,m,l,u=M; q,w=top4(W); a=np.zeros(len(V),dtype=[('p','<i2',3),('m','u1'),('x','u1'),('n','i1',3),('a','u1'),('b','u1',4),('w','u1',4),('u','<u2',2)]); a['p']=np.round(V*8192).clip(-32767,32767); a['m']=m; a['x']=l; a['n']=np.round(N*127); a['a']=np.round(ao*255); a['b']=q; a['w']=np.round(w*255); a['u']=np.round(u.clip(0,1)*65535); assert len(V)<65536; ix=F.astype('<u2').ravel(); return a.tobytes(),ix.tobytes()+(b'\0\0' if len(ix)%2 else b'')
def build(i):
    """[outfits], [hair] for both levels of detail. Every outfit carries the skin that shows with it"""
    reset(); MID.clear(); c=PP.CIV[i]; b=dict(mus='min'); b.update(c['b']); p=Person(**b); base,_=PP.Person(**b),0; k=p.top/1.72 if i in(9,10) else p.top/1.72; bf=[f for f,q in zip(BF,BG) if q in('body','helper-l-eye','helper-r-eye')]; O=[];Hs=[]
    masks=[]
    for suit,shoe,vest in WEAR[i]:
        d=np.zeros(len(BV),bool)
        for n in(suit,shoe): e=piece(n).dele; d[:len(e)]|=e
        masks.append(d)
    # one copy of the skin; each outfit lists the faces of it that show
    p.cover=np.logical_and.reduce(masks); sf=[f for f in bf if not p.cover[f].all()]; used=np.unique(np.concatenate(sf)); mp=np.full(len(BV),-1); mp[used]=np.arange(len(used)); n=vnormals(p.V,bf); lip=p.hd[used]>.35
    def tri(F): return np.array([t for f in F for t in ([mp[f[0]],mp[f[1]],mp[f[2]]],)+(([mp[f[0]],mp[f[2]],mp[f[3]]],) if len(f)>3 else ())],int).reshape(-1,3)
    SK=[p.V[used],n[used],PW[used],tri(sf),np.ones(len(used),int),np.full(len(used),255),np.zeros((len(used),2))]
    cell=np.where(lip,.0036,.0078); key=np.concatenate([np.floor(SK[0]/cell[:,None]).astype(int),lip[:,None].astype(int),(SK[1][:,2:3]>0).astype(int)],1); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); nn=inv.max()+1; cc=np.bincount(inv,minlength=nn)[:,None]; av=lambda A:np.stack([np.bincount(inv,A[:,q],nn) for q in range(A.shape[1])],1)/cc
    def red(F): f=inv[F]; return f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
    N2=av(SK[1]); N2/=np.maximum(np.linalg.norm(N2,axis=1,keepdims=True),1e-6); skin=[av(SK[0]),N2,av(SK[2]),red(SK[3]),np.ones(nn,int),np.full(nn,255),np.zeros((nn,2))]; Sf=[red(tri([f for f in bf if not m[f].all()])) if 1 else None for m in masks]
    for (suit,shoe,vest),sfc in zip(WEAR[i],Sf):
        a=cloth(p,suit,k,.0035); a=cluster(a,.0135 if len(a[0])>2600 else .008,70); b_=cluster(cloth(p,shoe,k,.002),.0075,40); L=[a,b_]
        if vest:
            p.L=[]; hem=np.minimum.reduce([p.zt-0.0,.46-p.arm,.24-p.nk,np.where(p.hd>.45,-1.,1.)]); cutgarment(p,hem,mat('#b4b4b4','plain',None,1,.15,mid=5),.034,wr=.003,seed=i); zz=p.zh+(p.zn-p.zh)*.33; cutgarment(p,np.minimum(.030-np.abs(p.V[:,2]-zz),.46-p.arm),mat('#c9cdc6',mid=7),.037,wr=0); L+=flat(p.L)
        O.append((sfc,join(L)))
    for h in LOCK[i]:
        if h=='bald': p.L=[]; p.hair('bald','#888888',seed=i); Hs.append(join(flat(p.L)))
        else:
            M=cloth(p,h,k,.003); 
            if h in('bob01','bob02'): # the long fringe hides the face from above: cut it above the eyes
                e=p.eyeL; C=M[0][M[3]].mean(1); M[3]=M[3][~((C[:,1]<e[1]+.035)&(np.abs(C[:,0])<.064)&(C[:,2]<e[2]+.036+.012*np.sin(C[:,0]*140)))]; u_=np.unique(M[3]); mp=np.full(len(M[0]),-1); mp[u_]=np.arange(len(u_)); M=[mp[M[3]] if q==3 else M[q][u_] for q in range(7)]
            Hs.append(cluster(M,.0115,40) if len(M[0])>2600 else M)
    return p,skin,O,Hs
def planes(D,widths):
    """columns stored as differences, one byte plane at a time: the same data, far smaller once zipped"""
    out=[]
    for k,w in enumerate(widths):
        c=D[k].astype(np.int64); d=np.diff(c,prepend=0)&(0xffff if w==2 else 0xff); 
        if w==2: z=np.where(d<32768,d*2,(65536-d)*2-1); out+=[(z&255).astype('u1'),(z>>8).astype('u1')]
        else: out.append(d.astype('u1'))
    return np.concatenate(out).tobytes()
def enc_v(b):
    a=np.frombuffer(b,'u1').reshape(-1,24); h=a.reshape(-1,24)[:,[0,1,2,3,4,5]].copy().view('<u2'); u=a[:,20:24].copy().view('<u2'); return planes([h[:,0],h[:,1],h[:,2],u[:,0],u[:,1]]+[a[:,k] for k in range(6,20)],[2]*5+[1]*14)
def enc_i(x): return planes([x[0::3],x[1::3],x[2::3]],[2,2,2])
def tsort(f): f=np.array([np.roll(t,-int(np.argmin(t))) for t in f]); return f[np.lexsort((f[:,2],f[:,1],f[:,0]))]
blob=bytearray(); J=dict(parts=PARTS,clips={},body=[],stride=24)
def put(b):
    global blob; o=len(blob); blob+=b; blob+=b'\0'*(-len(blob)%4); return o
import os
ONLY=[int(x) for x in sys.argv[1:]] or range(18)
for i in ONLY:
    p,skin,O,Hs=build(i); e=p.eyeL; B=dict(eye=[round(float(x),4) for x in e],top=round(float(p.top),3),cut=round(float(p.zh+(p.zn-p.zh)*.45),3),beard=PP.CIV[i]['s'].get('beard',0),sex=PP.CIV[i]['b']['sex'],lod=[])
    def whole(o): f,M=O[o]; q=list(skin); q[3]=f; return join([q,M])
    W0_=whole(0); aS=occl(skin,join([W0_,Hs[0]])); aO=[occl(O[o][1],join([whole(o),Hs[0]])) for o in range(len(O))]; aH=[occl(M,join([M,W0_])) for M in Hs]
    for lv in(0,1):
        V=[];X=[];nv=0;ni=0;R=dict(o=[],h=[])
        def add(M,a):
            global nv_
            V.append(pack(M,a)[0]); return len(M[0])
        if lv==0:
            nv+=add(skin,aS)
            for (f,M),a in zip(O,aO): g=np.concatenate([f,M[3]+nv]); nv+=add(M,a); g=tsort(g); X.append(g.astype('<u2').ravel()); R['o'].append([ni,g.size]); ni+=g.size
        else:
            for o in range(len(O)): A=whole(o); a=np.concatenate([aS,aO[o]]); M=cluster(A,.034,9); a=a[cKDTree(A[0]).query(M[0])[1]]; g=M[3]+nv; nv+=add(M,a); g=tsort(g); X.append(g.astype('<u2').ravel()); R['o'].append([ni,g.size]); ni+=g.size
        for H_,a in zip(Hs,aH):
            M=H_
            if lv: M=cluster(H_,.024,9); a=a[cKDTree(H_[0]).query(M[0])[1]]
            g=M[3]+nv; nv+=add(M,a); g=tsort(g); X.append(g.astype('<u2').ravel()); R['h'].append([ni,g.size]); ni+=g.size
        assert nv<65536; B['lod'].append(dict(v=put(enc_v(b''.join(V))),n=nv,x=put(enc_i(np.concatenate(X))),c=ni,**R))
    C=clips(i); fr=[]; k=0; M=whole(0); q,w=top4(M[2]); V=M[0]
    for nme,L in C.items():
        J['clips'][nme]=[k,len(L)]; k+=len(L)
        for P,post in L:
            sol=solve(p.J,P); R=np.zeros((17,3,4)); 
            for j,n in enumerate(PARTS): A,a,b=sol[n]; R[j,:,:3]=A; R[j,:,3]=b-A@a
            if post: PR,pt=POST[post]; R=np.stack([np.concatenate([PR@m[:,:3],(PR@m[:,3]+pt)[:,None]],1) for m in R])
            v=np.einsum('vk,vkij,vj->vi',w,R[q],np.concatenate([V,np.ones((len(V),1))],1)); z=v[:,2].min() if post is None or True else 0; R[:,2,3]-=z-P.get('hop',0)
            fr.append(np.stack([FLIP@m for m in R]))
    A=np.array(fr); Q=np.zeros(A.shape,'<i2'); Q[...,:3]=np.round(A[...,:3]*32000); Q[...,3]=np.round(A[...,3]*8192); B['pose']=put(Q.tobytes()); B['frames']=len(fr); J['body'].append(B); print(i,[(l['n'],l['o'],l['h']) for l in B['lod']],len(fr),len(blob),flush=True)
import gzip,base64; J['z']=base64.b64encode(gzip.compress(bytes(blob),9,mtime=0)).decode(); print(len(blob)); json.dump(J,open('../web/art/people3d.json','w'),separators=(',',':'))
