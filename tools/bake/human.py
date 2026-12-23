"""Rigged, clothed people from the CC0 MakeHuman base mesh. Blender space (z up, facing -y), metres."""
from core import *
import re
MH=os.environ.get('MAKEHUMAN_DATA','makehuman/makehuman/data')+'/'
def _load():
    V=[];F=[];G=[];g=''
    for l in open(MH+'3dobjs/base.obj'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '): g=l.split()[1]
        elif l.startswith('f '): F.append([int(t.split('/')[0])-1 for t in l.split()[1:]]); G.append(g)
    return np.array(V),F,np.array(G)
BV,BF,BG=_load()
_t={}
def target(p):
    if p not in _t:
        a=[l.split() for l in open(MH+'targets/'+p+'.target') if l.strip() and l[0]!='#']
        _t[p]=(np.array([int(r[0]) for r in a],int),np.array([[float(x) for x in r[1:4]] for r in a]).reshape(-1,3))
    return _t[p]
SK=json.load(open(MH+'rigs/default.mhskel')); W0=json.load(open(MH+'rigs/default_weights.mhw'))['weights']
PARTS=['hips','spine','chest','neck','head']+[p+s for s in('L','R') for p in('ua','la','ha','ul','ll','ft')]
def part(b):
    s='L' if b.endswith('.L') else 'R'
    for k,p in(('upperarm','ua'),('lowerarm','la'),('wrist','ha'),('finger','ha'),('metacarpal','ha'),('upperleg','ul'),('lowerleg','ll'),('foot','ft'),('toe','ft')):
        if b.startswith(k): return p+s
    if b=='root' or b.startswith('pelvis') or b=='spine05': return 'hips'
    if b in('spine04','spine03'): return 'spine'
    if b in('spine02','spine01') or b[:5] in('clavi','shoul','breas'): return 'chest'
    if b in('neck01','neck02'): return 'neck'
    return 'head'
PW=np.zeros((len(BV),len(PARTS)),'f')
for b,l in W0.items():
    i=PARTS.index(part(b)); a=np.array(l); PW[a[:,0].astype(int),i]+=a[:,1]
PW/=np.maximum(PW.sum(1,keepdims=True),1e-6)
NOW=PW.sum(1)<.5
conv=lambda v:np.stack([v[...,0],-v[...,2],v[...,1]],-1)*.1
def body(sex='male',age='young',mus='average',wt='average',race='caucasian',mix=1.0,height=None,extra=()):
    V=BV.copy()
    def ap(p,k):
        i,d=target(p); V[i]+=d*k
    ap(f'macrodetails/{race}-{sex}-{age}',1.0); ap(f'macrodetails/universal-{sex}-{age}-{mus}muscle-{wt}weight',1.0)
    for p,k in extra: ap(p,k)
    V=conv(V); 
    J={k:V[v].mean(0) for k,v in SK['joints'].items() if 'plane' not in k}
    bodyv=np.unique(np.concatenate([f for f,g in zip(BF,BG) if g=='body']))
    z0=V[bodyv,2].min(); h=V[bodyv,2].max()-z0; k=(height or h)/h
    V=(V-[0,0,z0])*k; J={a:(b-[0,0,z0])*k for a,b in J.items()}
    return V,J
# --- poses: directions for limb segments + frames for hips/chest/head
def frame(lat,up):
    lat=np.array(lat,float); up=np.array(up,float); up/=np.linalg.norm(up); lat-=up*(lat@up); lat/=np.linalg.norm(lat); return np.stack([lat,np.cross(up,lat),up],1)
def swing(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); return np.array(Vector(a).rotation_difference(Vector(b)).to_matrix())
def euler(x=0,y=0,z=0): # degrees; x>0 leans forward (towards -y), y tilts, z turns
    r=math.radians; return np.array((Matrix.Rotation(r(z),3,'Z')@Matrix.Rotation(r(y),3,'Y')@Matrix.Rotation(r(x),3,'X')))
SEG=dict(ua=('upperarm01.%s____head','lowerarm01.%s____head'),la=('lowerarm01.%s____head','wrist.%s____head'),ha=('wrist.%s____head','finger3-1.%s____head'),ul=('upperleg01.%s____head','lowerleg01.%s____head'),ll=('lowerleg01.%s____head','foot.%s____head'),ft=('foot.%s____head','foot.%s____tail'))
def solve(J,P):
    """P: hips,spine,chest,neck,head 3x3; limb dirs uaL.. ; root offset. Returns part -> (R, pivot_rest, pivot_posed)."""
    out={}
    hipc=(J['upperleg01.L____head']+J['upperleg01.R____head'])/2
    root=hipc*P.get('hscale',1)+np.array(P.get('root',(0,0,0)))
    def put(n,R,pr,pp): out[n]=(R,pr,pp)
    def at(n,p): R,a,b=out[n]; return R@(p-a)+b
    H=P.get('hips',np.eye(3)); C=P.get('chest',H); put('hips',H,hipc,root)
    S=np.array(Matrix(H).to_quaternion().slerp(Matrix(C).to_quaternion(),.5).to_matrix()); p=J['spine04____head']; put('spine',S,p,at('hips',p))
    p=J['spine02____head']; put('chest',C,p,at('spine',p))
    Hd=P.get('head',C); N=np.array(Matrix(C).to_quaternion().slerp(Matrix(Hd).to_quaternion(),.5).to_matrix()); p=J['neck01____head']; put('neck',N,p,at('chest',p))
    p=J['neck03____head']; put('head',Hd,p,at('neck',p))
    for s in 'LR':
        prev='chest'
        for seg in('ua','la','ha'):
            a,b=(J[q%s] for q in SEG[seg]); par=C if seg=='ua' else out[prev][0]; d=P.get(seg+s)
            R=par if d is None else swing(par@(b-a),np.array(d,float))@par
            put(seg+s,R,a,at(prev,a)); prev=seg+s
        prev='hips'
        for seg in('ul','ll','ft'):
            a,b=(J[q%s] for q in SEG[seg]); par=out[prev][0]; d=P.get(seg+s)
            R=par if d is None else swing(par@(b-a),np.array(d,float))@par
            put(seg+s,R,a,at(prev,a)); prev=seg+s
    return out
def skin(V,J,P):
    o=solve(J,P); r=np.zeros_like(V)
    for i,n in enumerate(PARTS):
        R,a,b=o[n]; w=PW[:,i]; k=w>0; r[k]+=((V[k]-a)@R.T+b)*w[k,None]
    r[NOW]=V[NOW]; return r
# --- BVH
class BVH:
    def __init__(s,path):
        T=open(path).read().split('\n'); s.J=[];st=[];i=0
        while 'MOTION' not in T[i]:
            t=T[i].split()
            if t:
                if t[0] in('ROOT','JOINT','End'): s.J.append(dict(n=t[1],p=st[-1] if st else -1,c=[])); st.append(len(s.J)-1)
                elif t[0]=='OFFSET': s.J[st[-1]]['o']=np.array([float(x) for x in t[1:4]])*.1
                elif t[0]=='CHANNELS': s.J[st[-1]]['c']=t[2:]
                elif t[0]=='}': st.pop()
            i+=1
        s.F=[[float(x) for x in l.split()] for l in T[i+3:] if l.strip()]; s.ix={j['n']:k for k,j in enumerate(s.J)}
    def glob(s,f):
        k=0;R=[];P=[]
        for j in s.J:
            r=Matrix.Identity(3); t=j['o'].copy() if j['p']>=0 else np.zeros(3)
            for c in j['c']:
                v=f[k];k+=1
                if 'pos' in c: t['XYZ'.index(c[0])]=v*.1 if j['p']<0 else t['XYZ'.index(c[0])]
                else: r=r@Matrix.Rotation(math.radians(v),3,c[0])
            r=np.array(r)
            if j['p']>=0: P.append(R[j['p']]@t+P[j['p']]); R.append(R[j['p']]@r)
            else: P.append(t);R.append(r)
        return R,P
    def poses(s):
        res=[];ix=s.ix;f0=None; g=[s.glob(f) for f in s.F]
        n=lambda P,k:P[ix[k]]
        names=[j['n'] for j in s.J]
        hz=np.mean([(n(P,'UpLeg_L')+n(P,'UpLeg_R'))[2]/2 for R,P in g])
        rt=np.array([(n(P,'UpLeg_L')+n(P,'UpLeg_R'))/2 for R,P in g]); s.travel=rt[-1]-rt[0]
        t=np.linspace(0,1,len(rt))[:,None]; base=rt[0]+(rt[-1]-rt[0])*t
        for q,(R,P) in enumerate(g):
            d={}
            d['root']=np.array([*(rt[q]-base[q])[:2],rt[q][2]-hz]); 
            d['hips']=frame(n(P,'UpLeg_L')-n(P,'UpLeg_R'),n(P,'Spine2')-rt[q]); d['chest']=frame(n(P,'UpArm_L')-n(P,'UpArm_R'),n(P,'Neck')-n(P,'Spine2')); 
            d['chestR']=R[ix['Spine3']]; d['head']=R[ix['Head']]
            for S in 'LR':
                for a,b,c in(('ua','UpArm_','LoArm_'),('la','LoArm_','Hand_'),('ha','Hand_','Middle1_'),('ul','UpLeg_','LoLeg_'),('ll','LoLeg_','Foot_'),('ft','Foot_','Toe_')):
                    if c+S in ix: d[a+S]=n(P,c+S)-n(P,b+S)
            d['hips']=R[ix['Root']]; d['chest']=R[ix['Spine3']]
            res.append(d)
        return res
# --- dressing
def vnormals(V,F):
    n=np.zeros_like(V); 
    A=np.array([f[:4] if len(f)>=4 else f+[f[-1]] for f in F]); fn=np.cross(V[A[:,2]]-V[A[:,0]],V[A[:,3]]-V[A[:,1]])
    for k in range(4): np.add.at(n,A[:,k],fn)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def subdiv(V,W,F,vals=()):
    """linear quad subdivision, returns V,W,F"""
    e={};nv=[*V];nw=[*W];nf=[]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in e: e[k]=len(nv); nv.append((V[a]+V[b])/2); nw.append((W[a]+W[b])/2)
        return e[k]
    for f in F:
        c=len(nv); nv.append(V[f].mean(0)); nw.append(W[f].mean(0)); m=[mid(f[i],f[(i+1)%len(f)]) for i in range(len(f))]
        for i in range(len(f)): nf.append([f[i],m[i],c,m[i-1]])
    return np.array(nv),np.array(nw),nf
class Person:
    """layers: list of (V_rest, Weights, Faces, material, vcol|None)"""
    def __init__(s,**b):
        s.V,s.J=body(**b); s.L=[]; J=s.J; V=s.V; W=PW
        g=lambda *k:sum(W[:,PARTS.index(p)] for p in k)
        s.arm=g('uaL','laL','haL','uaR','laR','haR'); s.leg=g('ulL','llL','ftL','ulR','llR','ftR'); s.hd=g('head'); s.nk=g('neck')
        def t(a,b,c,side):
            A,B,C=J[a%side],J[b%side],J[c%side]; l1=np.linalg.norm(B-A);l2=np.linalg.norm(C-B)
            u=((V-A)@(B-A))/l1; v=((V-B)@(C-B))/l2; return np.where(v>0,l1+v,np.minimum(u,l1))/(l1+l2)
        L=V[:,0]>0
        s.at=np.where(L,t('upperarm01.%s____head','lowerarm01.%s____head','wrist.%s____head','L'),t('upperarm01.%s____head','lowerarm01.%s____head','wrist.%s____head','R'))
        s.lt=np.where(L,t('upperleg01.%s____head','lowerleg01.%s____head','foot.%s____head','L'),t('upperleg01.%s____head','lowerleg01.%s____head','foot.%s____head','R'))
        s.zh=J['upperleg01.L____head'][2]; s.zn=J['neck01____head'][2]; s.zt=(V[:,2]-s.zh)/(s.zn-s.zh); s.cover=np.zeros(len(V),bool); s.extra=[]
        s.hc=(J['head____head']+J['head____tail'])/2; ex=[V[i] for i in np.unique(np.concatenate([f for f,q in zip(BF,BG) if q.endswith('eye')]))]; s.eye=np.mean(ex,0); s.eyeL=np.mean([e for e in ex if e[0]>0],0)
        top=V[[i for f,q in zip(BF,BG) if q=='body' for i in f],2].max(); s.top=top
    def faces(s,group,pred): 
        return [f for f,q in zip(BF,BG) if q==group and pred[f].all()]
    def garment(s,pred,m,off=.012,group='helper-tights',wr=.006,flare=None,tear=0,seed=0,cover=True,sub=1,keep=None):
        F=s.faces(group,pred); 
        if not F: return
        if cover: s.cover|=pred
        N=vnormals(s.V,[f for f,q in zip(BF,BG) if q==group]); o=np.full(len(s.V),off); 
        if flare is not None: o=o+flare
        P=s.V+N*o[:,None]; ix=np.unique(np.concatenate(F)); mp={a:i for i,a in enumerate(ix)}; F=[[mp[i] for i in f] for f in F]
        V,W=P[ix],PW[ix]
        for _ in range(sub): V,W,F=subdiv(V,W,F)
        if keep is not None: F=[f for f in F if keep(V[f].mean(0))]
        n=vnormals(V,F); V=V+n*np.array([wr*mnoise.noise(Vector((p[0]*9+seed,p[1]*9,p[2]*17)))+wr*.6*mnoise.noise(Vector((p[0]*22,p[1]*22+seed,p[2]*34))) for p in V])[:,None]
        if tear: F=[f for f in F if mnoise.noise(Vector(V[f].mean(0)*7)+Vector((seed*5.3,2,seed)))<1-tear]
        s.L.append((V,W,F,m,None))
    def skinmesh(s,tone,lips='#8a4a42',hair='#2a1d14',beard=0,zombie=0,seed=0):
        V=s.V; F=[f for f,q in zip(BF,BG) if q in('body','helper-l-eye','helper-r-eye') and not s.cover[f].all()]
        c=np.tile(np.array(srgb('#b4b4b4')),(len(V),1)); h=np.array(srgb('#4a4a4a')); grp=np.zeros(len(V),int); e=s.eyeL; ax=np.abs(V[:,0]); y=V[:,1]; z=V[:,2]; fr=(y<e[1]+.02)&(s.hd>.3)
        def bl(mask,col,k): c[mask]=c[mask]*(1-k)+np.array(srgb(col) if isinstance(col,str) else col)*k
        d=np.hypot((ax-e[0])/1.0,(z-e[2])*1.35); bl(fr&(d<.021),'#1c1c1c',.55 if not zombie else .8); bl(fr&(d>=.021)&(d<.034),'#3a3a3a',.22 if not zombie else .6)
        bl(fr&(np.abs(z-e[2]-.022)<.0065)&(ax>.012)&(ax<.052),h,.75); mz=s.J['mouth'][2] if 'mouth' in s.J else e[2]-.072
        bl(fr&(np.abs(z-mz)<.007)&(ax<.024),'#7c7c7c',.8); bl(fr&(np.abs(z-(e[2]-.043))<.006)&(ax<.012),'#6a6a6a',.35); bl(s.hd*(z<mz+.05)*(y<e[1]+.03)>0,'#a0a0a0',.05)
        if beard: BM=(s.hd>.2)&(z<mz+.018)&(z>mz-.075)&(y<e[1]+.075)&~((np.abs(z-mz)<.006)&(ax<.02)); grp[BM]=1 if beard>.4 else 0; bl(BM,'#8a8a8a',.35)
        if zombie:
            nz=np.array([mnoise.noise(Vector(p*9)+Vector((seed,3,1))) for p in V]); bl(nz>.12,'#7d7d7d',.45); bl(nz<-.2,'#5a5a5a',.45)
            grp[(s.hd>.2)&(z<mz+.02+.03*nz)&(y<e[1]+.05)&(nz>-.25)]=2; grp[(s.arm>.5)&(s.at>.9+.12*nz)&(nz>-.1)]=2
        fg=[int(np.bincount(grp[f]).argmax()) for f in F]
        for g,i,ck in((0,1,c),(1,2,c),(2,8,np.tile(np.array(srgb('#b4b4b4')),(len(V),1)))):
            q=[f for f,k in zip(F,fg) if k==g]
            if q: s.L.append((V,PW,q,mat('#ffffff','vcol',ao=.45,mid=i),ck))
        ey=[f for f,q in zip(BF,BG) if q in('helper-l-eye','helper-r-eye')]
    def hair(s,style,col,seed=0):
        V=s.V; e=s.eye; c=np.array([0,e[1]+.095,e[2]+.02]); m=mat('#b4b4b4','fabric',None,1.0,.7,ao=.6,mid=2)
        p=V-c; fy=p[:,1]; z=p[:,2]
        line=np.interp(fy,[-.12,-.075,-.03,.01,.045,.09],{'short':[.068,.062,.03,-.01,-.055,-.075],'bald':[9,9,.02,-.0,-.055,-.075],'bob':[.07,.06,.01,-.06,-.09,-.1],'long':[.07,.06,.01,-.05,-.09,-.1],'buzz':[.07,.062,.035,-.005,-.05,-.07],'bun':[.068,.06,.03,-.005,-.06,-.08],'messy':[.055,.055,.02,-.02,-.06,-.08]}[style])
        pr=(s.hd>.35)&(z>line); 
        if style=='bald': pr&=(z<.065)
        ear=(np.abs(V[:,0])>.074)&(z<.0)&(np.abs(fy)<.03); pr&=~ear
        off=dict(short=.014,buzz=.004,bald=.006,bob=.024,long=.02,bun=.01,messy=.022)[style]
        fl=np.clip((z+.02)*.12,0,.012) if style in('short','messy','bob') else None
        s.garment(pr,m,off,'body',wr=dict(messy=.022,short=.012,bob=.012,long=.012).get(style,.004),flare=fl,cover=False,seed=seed)
        H=PW[int(np.argmax(s.hd))]
        def tubehair(rows,n=14):  # curved curtain behind/around the head
            VV=[];FF=[]
            for r,(zz,rx,ry,cy) in enumerate(rows):
                for i in range(n):
                    a=math.radians(-32+(244)*i/(n-1)); w=1+.07*mnoise.noise(Vector((i*.9,r*.5,seed))); VV.append((c[0]+rx*w*math.cos(a),c[1]+cy+ry*w*math.sin(a),c[2]+zz))
            for r in range(len(rows)-1):
                for i in range(n-1): FF.append([r*n+i,r*n+i+1,(r+1)*n+i+1,(r+1)*n+i])
            VV=np.array(VV); ch=PW[int(np.argmax(PW[:,2]))]; W=np.array([H if v[2]>c[2]-.12 else H*.55+ch*.45 for v in VV]); s.L.append((VV,W,FF,m,None))
        if style=='long': tubehair([(.05,.088,.105,0),(-.03,.094,.108,.0),(-.1,.092,.1,.005),(-.18,.088,.085,.015),(-.26,.078,.06,.03),(-.31,.06,.035,.045)])
        if style=='bob': tubehair([(.05,.09,.105,0),(-.03,.098,.11,.0),(-.1,.094,.1,.0),(-.135,.08,.08,.0)])
        if style=='bun':
            it=Item('b'); it.ball(0,c[1]+.115,c[2]+.055,.042,.04,.04,m,3,.15,4); s.L.append((np.array(it.V),np.tile(H,(len(it.V),1)),it.F,m,None))
    def solid(s,it,part):
        """attach an Item (blender coords) rigidly to a part"""
        w=np.zeros(len(PARTS)); w[PARTS.index(part)]=1
        for mi,m in enumerate(it.mats): s.L.append((np.array(it.V),np.tile(w,(len(it.V),1)),[f for f,k in zip(it.F,it.M) if k==mi],m,None))
    def mesh(s,P,ang=0,post=None):
        """posed bpy mesh facing game angle `ang` degrees; returns (mesh, game-space verts)"""
        VV=[];FF=[];MI=[];mats=[];UV=[];CC=[];o=0; sol=solve(s.J,P)
        for V,W,F,m,c in s.L:
            r=np.zeros_like(V)
            for i,n in enumerate(PARTS):
                w=W[:,i]
                if not w.any(): continue
                R,a,b=sol[n]; r+=((V-a)@R.T+b)*w[:,None]
            VV.append(r);UV.append(V);CC.append(c if c is not None else np.ones((len(V),4))); FF+=[[i+o for i in f] for f in F]; mats.append(m) if m not in mats else 0; MI+=[mats.index(m)]*len(F); o+=len(V)
        V=np.concatenate(VV); 
        if post: V=post(V)
        used=np.unique(np.concatenate(FF)); 
        if P.get('ground',True): V=V-[0,0,V[used,2].min()]
        a=math.radians(90-ang); ca,sa=math.cos(a),math.sin(a); V=V@np.array([[ca,sa,0],[-sa,ca,0],[0,0,1]])
        mp=np.full(len(V),-1); mp[used]=np.arange(len(used)); V=V[used]
        me=bpy.data.meshes.new('p'); me.from_pydata(V.tolist(),[],[[int(mp[i]) for i in f] for f in FF])
        for m in mats: me.materials.append(m)
        me.polygons.foreach_set('material_index',MI); me.polygons.foreach_set('use_smooth',[True]*len(FF))
        u=me.attributes.new('uvw','FLOAT_VECTOR','POINT'); u.data.foreach_set('vector',np.concatenate(UV)[used].astype('f').ravel())
        u=me.attributes.new('col','FLOAT_COLOR','POINT'); u.data.foreach_set('color',np.concatenate(CC)[used].astype('f').ravel()); me.update()
        return me,V*[1,-1,1]
# --- outfit pieces
NB='#b4b4b4'
def dress(p,top=None,sleeve=.95,bottom='#33425c',jacket=None,shoes='#241f1c',skirt=None,topk='fabric',top2=None,tscale=1.0,short=False,tear=0,seed=0,vest=None,hood=False,loose=1.0,dark=None):
    A=p.arm>.5;L=p.leg>.5;T=~A&~L&(p.hd<.3)
    if skirt: 
        p.garment(p.V[:,2]>p.zh*(1-skirt[1]),mat(NB,'fabric',None,1,.5,mid=4),.012,'helper-skirt',wr=.012,cover=False,sub=2); bottom2=None
    if bottom: p.garment((L&(p.lt<(.42 if short else .965)))|(~A&~L&(p.zt<.16)),mat(NB,'fabric',None,1.0,.6,mid=4),.011*loose,flare=np.where(L,np.clip(p.lt-.2,0,1)*.02*loose,0),tear=tear,seed=seed,wr=.011)
    p.garment((T&(p.zt>-.06)&(p.nk<.45))|(L&(p.lt<.07))|(A&(p.at<sleeve)),mat(NB,topk,'#7e7e7e' if topk=='check' else None,tscale,.45,mid=3),.010*loose+.004,flare=np.where(A,-.004+np.clip(p.at,0,1)*.010,0),tear=tear*.8,seed=seed+3,wr=.013)
    if jacket: 
        p.garment((T&(p.zt>-.08)&(p.nk<.6))|(L&(p.lt<.1))|(A&(p.at<.97)),mat(NB,'fabric',None,.6,.6,mid=5),.026*loose,wr=.013,seed=seed+9,keep=lambda c:not(abs(c[0])<.035+.02*max(0,(c[2]-p.zh)) and c[1]<p.J['spine02____head'][1]))
    if vest: 
        p.garment((T&(p.zt>.02)&(p.nk<.3)),mat(NB,'plain',None,1,.15,mid=5),.03,wr=.006,seed=seed); zz=p.zh+(p.zn-p.zh)*.33
        s2=(np.abs(p.V[:,2]-zz)<.045)&T; p.garment(s2,mat('#c9cdc6',mid=7),.036,wr=.0,cover=False)
    F=(p.lt>.93)&L; p.garment(F,mat(NB,'plain',None,1,.3,mid=6),.012,'body',wr=.0)
# --- hand-made poses
I3=np.eye(3)
def pose(**k):
    d=dict(uaL=(.16,.02,-1),uaR=(-.16,.02,-1),laL=(.05,-.18,-1),laR=(-.05,-.18,-1),haL=(0,-.2,-1),haR=(0,-.2,-1),ulL=(.05,0,-1),ulR=(-.05,0,-1),llL=(0,.04,-1),llR=(0,.04,-1),ftL=(.25,-1,-.45),ftR=(-.25,-1,-.45)); d.update(k); return d

def lp(t,x): n=len(t); i=int(x*n)%n; f=x*n-int(x*n); return t[i]*(1-f)+t[(i+1)%n]*f
HIP=[28,25,16,6,-4,-12,-6,12,26,30]; KN=[5,16,14,8,6,14,40,58,46,14]; FT=[-16,0,0,0,8,24,50,30,6,-10]
def walkpose(t,arm=20,lean=3,amp=1.0,carry=None):
    d={}; r=math.radians
    for S,ph,sx in(('L',t,1),('R',t+.5,-1)):
        ph%=1; h=lp(HIP,ph)*amp; k=lp(KN,ph)*amp; f=lp(FT,ph)*amp
        d['ul'+S]=(sx*.035,-math.sin(r(h)),-math.cos(r(h))); d['ll'+S]=(-sx*.01,-math.sin(r(h-k)),-math.cos(r(h-k))); d['ft'+S]=(sx*.12,-math.cos(r(f)),-math.sin(r(f))-.35)
        a=-arm*math.cos(2*math.pi*ph)-2; b=a+16+8*math.cos(2*math.pi*(ph+.5)); 
        d['ua'+S]=(sx*.13,-math.sin(r(a)),-math.cos(r(a))); d['la'+S]=(-sx*.03,-math.sin(r(b)),-math.cos(r(b))); d['ha'+S]=(-sx*.1,-math.sin(r(b+8)),-math.cos(r(b+8)))
    y=math.cos(2*math.pi*t)*5*amp; d['hips']=euler(lean*.4,math.sin(2*math.pi*t)*2,y); d['chest']=euler(lean,0,-y*1.1); d['head']=euler(lean*.3,0,-y*.2)
    if carry: d.update(carry)
    return d
IDLE=[pose(chest=euler(1,0,0),head=euler(4,0,0)),pose(chest=euler(1,1.5,4),head=euler(2,0,28),hips=euler(0,-2,0)),pose(chest=euler(2,-1.5,-4),head=euler(10,0,-22),laR=(-.02,-.5,-.8))]
USE=[pose(chest=euler(10,0,0),head=euler(24,0,0),uaL=(.12,-.45,-.9),uaR=(-.12,-.45,-.9),laL=(-.15,-1,-.12),laR=(.15,-1,-.12),haL=(-.1,-1,-.1),haR=(.1,-1,-.1)),
     pose(chest=euler(10,0,7),head=euler(26,0,6),uaL=(.12,-.2,-.95),uaR=(-.1,-.7,-.7),laL=(-.2,-1,.05),laR=(.2,-1,-.02),haL=(-.1,-1,-.2),haR=(.1,-1,-.3))]
TALK=pose(chest=euler(1,0,5),head=euler(2,0,6),uaR=(-.2,-.25,-.95),laR=(.05,-.8,.45),haR=(.05,-.5,.7),laL=(.05,-.35,-.9))
_l=dict(ulL=(.1,-1,-.05),ulR=(-.1,-1,-.05),llL=(.03,-.12,-1),llR=(-.03,-.12,-1))
SIT=[pose(**_l,hips=euler(-8),chest=euler(-4),head=euler(4),uaL=(.18,-.35,-.9),uaR=(-.18,-.35,-.9),laL=(-.1,-1,-.25),laR=(.1,-1,-.25))]
LIE=pose(uaL=(.35,0,-1),uaR=(-.3,0,-1),laL=(-.2,-.4,-.9),laR=(.1,-.1,-1),head=euler(6,0,14))
DEAD=[pose(uaL=(1,.1,.35),laL=(.5,0,1),uaR=(-.7,.1,-.7),laR=(-.9,0,-.2),ulL=(.35,0,-1),llL=(-.1,.1,-1),ulR=(-.12,-.3,-1),llR=(-.3,.4,-1),head=euler(0,0,50),chest=euler(0,6,8)),
      pose(uaL=(.8,0,-.5),laL=(.2,-.3,.9),uaR=(-.5,0,-.8),laR=(-.1,0,-1),ulL=(.5,-.2,-1),llL=(.5,.5,-1),ulR=(-.1,0,-1),head=euler(0,10,-60),chest=euler(0,-8,-8))]
ZIDLE=[pose(hips=euler(3,-3,0),chest=euler(16,6,-5),head=euler(26,14,12),uaL=(.12,-.3,-1),uaR=(-.16,-.12,-1),laL=(.02,-.4,-1),laR=(-.02,-.1,-1),ulL=(.12,-.08,-1),ulR=(-.1,.06,-1),llR=(-.02,.2,-1)),
       pose(hips=euler(3,2,4),chest=euler(20,-6,8),head=euler(18,-18,-14),uaL=(.16,-.4,-1),uaR=(-.14,-.22,-1),laL=(.02,-.5,-1),laR=(-.02,-.3,-1),ulL=(.1,.05,-1),ulR=(-.12,-.08,-1),llL=(.02,.2,-1)),
       pose(hips=euler(3,-1,-3),chest=euler(12,2,3),head=euler(-8,16,20),uaL=(.12,-.24,-1),uaR=(-.2,-.2,-1),laL=(.02,-.4,-1),laR=(-.02,-.4,-1),ulL=(.12,-.08,-1),ulR=(-.1,.08,-1),llR=(-.02,.2,-1))]
def zatk(k):
    q=[(8,.2,.0),(22,-.25,.25),(30,-.45,-.1),(18,-.1,-.3)][k]
    return pose(hips=euler(6),chest=euler(q[0],0,(-1)**k*7),head=euler(q[0]*.2-8,10,0),uaL=(.2,-1,q[1]+.1),uaR=(-.22,-1,q[1]),laL=(-.15,-1,q[2]),laR=(.12,-1,q[2]+.15),haL=(0,-1,-.5),haR=(0,-1,-.5),ulL=(.08,-.5,-1),llL=(.02,.12,-1),ulR=(-.08,.3,-1),llR=(-.02,.5,-1))
def zeat(k): return pose(hips=euler(34),chest=euler(58+k*8),head=euler(66+k*12,0,8*k),uaL=(.15,-.6,-.9),uaR=(-.15,-.55,-.9),laL=(-.2,-.75,-.5-.2*k),laR=(.2,-.8,-.6+.2*k),ulL=(.3,-.85,-.5),llL=(0,.95,-.35),ulR=(-.3,-.6,-.8),llR=(0,1,-.2),ftL=(0,.3,-1),ftR=(0,.3,-1))
def lie(V): return np.stack([V[:,0],V[:,2]-.88,-V[:,1]],1)
def lief(V): return np.stack([-V[:,0],V[:,2]-.88,V[:,1]],1)

SITW=[pose(**_l,hips=euler(-3),chest=euler(5),head=euler(20),uaL=(.16,-.4,-.9),uaR=(-.16,-.4,-.9),laL=(-.12,-1,-.02),laR=(.12,-1,-.02),haL=(0,-1,-.15),haR=(0,-1,-.15)),
      pose(**_l,hips=euler(-3),chest=euler(6,0,3),head=euler(16,0,6),uaL=(.16,-.4,-.9),uaR=(-.16,-.55,-.8),laL=(-.12,-1,-.02),laR=(.1,-.8,.5),haL=(0,-1,-.15),haR=(.1,-.5,.7))]
ARGUE=pose(hips=euler(3),chest=euler(9,0,-6),head=euler(-4,0,4),uaR=(-.25,-.8,-.55),laR=(.05,-1,.28),haR=(0,-1,.1),uaL=(.45,.1,-.9),laL=(-.4,-.5,-.6),ulL=(.1,-.12,-1),ulR=(-.08,.15,-1))
