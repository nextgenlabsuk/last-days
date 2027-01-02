"""The close-up people for the third and first person views: view3d/people.json, wear.webp, hair.webp and skin.webp.
Same bodies, outfits and poses as people3d.py, but finer, with photographed skin and survivor gear. Skins are the CC0 MakeHuman ones from the npm package ara3d-data.
Usage: ARA=path/to/ara3d-data/assets python gritty.py [body numbers]   (needs the same sources as people3d.py)"""
import os,sys
_a=sys.argv; exec(open('people3d.py').read().split('blob=bytearray()')[0]); import cv2,gzip,base64,wardrobe as WD
TEX=os.environ.get('ARA','ara')+'/textures/'; OUT='../../view3d/'
# --- where each bit of skin sits in the photo, and where it goes in ours: the face gets half the picture, then the hands, then the rest
VT=[];FT=[]
for l in open(MH+'3dobjs/base.obj'):
    if l.startswith('vt '): VT.append([float(x) for x in l.split()[1:3]])
    elif l.startswith('f '): FT.append([int(t.split('/')[1])-1 for t in l.split()[1:]])
VT=np.array(VT); VT[:,1]=1-VT[:,1]; _p=list(range(len(VT)))
def fd(a):
    while _p[a]!=a: _p[a]=_p[_p[a]]; a=_p[a]
    return a
SKF=[i for i,g in enumerate(BG) if g in('body','helper-l-eye','helper-r-eye')]
for i in SKF:
    for k in FT[i][1:]: _p[fd(k)]=fd(FT[i][0])
ISL=np.array([fd(a) for a in range(len(VT))]); BOX=dict(head=(.630,.165,1.,.865),hand=(.355,.835,.785,1.),body=(0.,0.,.755,.865)); TO=dict(head=(0,0,.5,1.),hand=(.5,.65,1.,1.),body=(.5,0,1.,.65)); TUV=np.zeros((len(VT),2)); TILE={}
HA=PW[:,[PARTS.index('haL'),PARTS.index('haR')]].sum(1); fi={}
for i in SKF:
    for v,t in zip(BF[i],FT[i]): fi.setdefault(ISL[t],[]).append((v,t,BG[i]))
for k,L in fi.items():
    t=np.unique([q[1] for q in L]); v=np.unique([q[0] for q in L]); eye=L[0][2]!='body'; c=VT[t].mean(0); n='eye' if eye else 'head' if c[0]>.63 and .17<c[1]<.86 else 'hand' if HA[v].mean()>.4 else 'body'; TILE[k]=n
    if eye: continue
    b,o=BOX[n],TO[n]; q=(VT[t]-[b[0],b[1]])/[b[2]-b[0],b[3]-b[1]]; q=q.clip(.002,.998); TUV[t]=np.stack([o[0]+q[:,0]*(o[2]-o[0]),1-(o[1]+q[:,1]*(o[3]-o[1]))],1)
TORSO=PW[:,[0,1,2]].sum(1)
def skins():
    """skin as a ratio of its own average, so each person keeps their own skin tone"""
    S=1024; out=np.full((S*2,S*4,3),128,'u1')
    m=np.zeros((2048,2048),'u1')
    for i in SKF:
        if BG[i]=='body' and TORSO[BF[i]].mean()>.45: cv2.fillPoly(m,[np.round(VT[FT[i]]*2048).astype('i')],255)
    m=cv2.GaussianBlur(cv2.dilate(m,np.ones((31,31))),(0,0),22).astype('f')[:,:,None]/255
    for j,n in enumerate(['young_caucasian_male','middleage_caucasian_male','old_caucasian_male','middleage_african_male','young_caucasian_female','middleage_caucasian_female','old_caucasian_female','middleage_african_female']):
        im=cv2.imread(TEX+'skin_'+n+'.jpg').astype('f'); T=np.zeros((S,S,3),'f')
        for k in BOX:
            b,o=BOX[k],TO[k]; a=im if k!='body' else im*(1-m)+m*np.median(im[330:420,500:800].reshape(-1,3),0); c=a[int(b[1]*2048):int(b[3]*2048),int(b[0]*2048):int(b[2]*2048)]; me=np.median(c[int(c.shape[0]*.36):int(c.shape[0]*.60),int(c.shape[1]*.50):int(c.shape[1]*.85)].reshape(-1,3),0) if k=='head' else np.median(c.reshape(-1,3),0)
            w,h=int((o[2]-o[0])*S),int(round(o[3]*S))-int(round(o[1]*S)); c=cv2.resize(c,(w,h),interpolation=cv2.INTER_AREA)/me; lo=cv2.GaussianBlur(c,(0,0),2.2); c=c+(c-lo)*.7; T[int(round(o[1]*S)):int(round(o[3]*S)),int(o[0]*S):int(o[0]*S)+w]=c
        out[j//4*S:j//4*S+S,j%4*S:j%4*S+S]=np.clip(T*128,0,255).astype('u1')
    cv2.imwrite(OUT+'skin.webp',out,[cv2.IMWRITE_WEBP_QUALITY,84])
def sheets():
    [piece(n) for n in LAY]
    for L,n,cols,f in((LAY[:11],1024,4,'wear'),(LAY[11:],512,5,'hair')):
        WD.N=n; old=WD.LAY; W=[]
        for a in L:
            WD.LAY=[a]; q=WD.textures('/tmp/_t.webp')[:n,:n]; W.append(q)
        WD.LAY=old; S=np.full((n*-(-len(W)//cols),n*cols,3),128,'u1')
        for i,t in enumerate(W): S[i//cols*n:i//cols*n+n,i%cols*n:i%cols*n+n]=t
        cv2.imwrite(OUT+f+'.webp',S,[cv2.IMWRITE_WEBP_QUALITY,86])
FING=np.zeros(len(BV))
for b,l in W0.items():
    if re.match(r'finger([2-5]-[23]|1-3)\.',b): a=np.array(l); FING[a[:,0].astype(int)]+=a[:,1]
def over(p,L,group):
    """how far the clothes stand off the body, at every vertex"""
    F=[f for f,q in zip(BF,BG) if q==group]; N=vnormals(p.V,F); ix=np.unique(np.concatenate(F)); d=np.zeros(len(p.V))
    for M in L:
        T=BVHTree.FromPolygons(M[0].tolist(),M[3].tolist())
        for k in ix:
            h=T.ray_cast(Vector(p.V[k]+N[k]*.07),Vector(-N[k]),.07)
            if h[0] is not None: d[k]=max(d[k],.07-h[3])
    for _ in range(3): # the highest of the neighbours, then evened out
        e=d.copy()
        for f in F: e[f]=np.maximum(e[f],d[f].max()*.9)
        d=e
    for _ in range(3):
        e=np.zeros(len(d)); c=np.zeros(len(d))
        for f in F: e[f]+=d[f].mean(); c[f]+=1
        d=np.where(c>0,e/np.maximum(c,1),d)
    return d
def box(c,h,R,r=.006):
    """a stitched pouch: a soft-edged box, flat shaded"""
    V=[];F=[]
    for s in(-1,1):
        for ax in range(3):
            u,v=[(1,2),(2,0),(0,1)][ax]; P=[]
            for a,b in((-1,-1),(1,-1),(1,1),(-1,1)): q=np.zeros(3); q[ax]=s*h[ax]; q[u]=a*(h[u]-r); q[v]=b*(h[v]-r); P.append(c+R@q)
            k=len(V); V+=P; F.append([k,k+1,k+2,k+3][::s])
    V0=np.array(V); T=[]
    from scipy.spatial import ConvexHull
    H=ConvexHull(V0); cen=V0.mean(0); V=[];F=[]
    for t in H.simplices:
        a,b,d=V0[t]; n=np.cross(b-a,d-a)
        if n@(a-cen)<0: a,d=d,a
        k=len(V); V+=[a,b,d]; F.append([k,k+1,k+2])
    return np.array(V),F
def gear(p,L,child):
    """what people pick up once they have been out there a while"""
    V=p.V; G={}; dT=over(p,L,'helper-tights'); dB=over(p,L,'body'); A=p.arm>.3; LG=p.leg>.3; k=(p.top-p.eyeL[2])/.118; e=p.eyeL; x,y,z=V[:,0],V[:,1],V[:,2]
    def cut(n,f,mid,off,d=None,group='helper-tights',wr=.0,sub=1,more=()):
        p.L=[]; fl=np.zeros(len(V)) if d is None else d
        for a in((f,mid,off),*more): cutgarment(p,a[0],mat('#b4b4b4','plain',None,1,.1,mid=a[1]),a[2],group,wr=wr,flare=fl,seed=3,sub=sub)
        G.setdefault(n,[]).extend(flat(p.L,lay=254))
    rz=(z-e[2])/k; ry=(y-e[1])/k; line=np.interp(ry,[-.05,-.02,.02,.05,.09,.2],[-.020,-.026,-.036,-.052,-.080,-.085]); soft=.006*np.exp(-((rz+.085)/.03)**2)
    cut('mask',np.minimum.reduce([line-rz,rz+.150+.03*np.clip(ry,0,.1)*10,np.where(p.hd+p.nk>.6,1.,-1.)]),13,.0058*k,soft,'body',wr=.0035,sub=0)
    if child: return G
    cut('glove',np.minimum.reduce([np.where(A,(p.at-.925)*1.2,-1.),(.5-FING)*.05]),15,.0034,dB*.5,'body',sub=0)
    kn=.52; ky=np.where(x>0,p.J['lowerleg01.L____head'][1],p.J['lowerleg01.R____head'][1]); kx=np.where(x>0,p.J['lowerleg01.L____head'][0],p.J['lowerleg01.R____head'][0]); r=np.hypot((p.lt-kn)/.085,(x-kx)/.056)
    cut('knee',np.where(LG&(y<ky+.01),(1-r)*.05,-1.),15,.010,dT,more=((np.where(LG,.010-np.abs(p.lt-kn-.045),-1.),14,.006),(np.where(LG,.010-np.abs(p.lt-kn+.045),-1.),14,.006)))
    ax=np.abs(x); w=.118*(p.zn-p.zh)/.5; no=np.minimum(.42-p.arm,.20-p.nk)
    cut('rig',np.minimum(np.maximum.reduce([np.minimum.reduce([w-ax,(p.zt-.40)*.5,(.86-p.zt)*.5]),np.minimum(.026-np.abs(ax-.078),(p.zt-.70)*.5),np.minimum((p.zt-.43)*.5,(.62-p.zt)*.5)]),no),13,.007,dT,more=((np.minimum(np.minimum(.004-np.abs((p.zt-.53)*.5),w-.01-ax),no),15,.0095),(np.minimum(np.minimum(.004-np.abs((p.zt-.70)*.5),w-.01-ax),no),15,.0095)))
    cut('belt',np.where(LG&(p.lt>.2),-1.,.021-np.abs((p.zt+.045)*.5)),14,.007,dT)
    cut('wrap',np.where(A&(x>0),.075-np.abs(p.at-.80),-1.),12,.0045,dT,wr=.003)
    tights=np.unique(np.concatenate([f for f,q in zip(BF,BG) if q=='helper-tights'])); N=vnormals(V,[f for f,q in zip(BF,BG) if q=='helper-tights'])
    def stick(name,ps,h,mid,out,flap=True):
        """a pouch on the surface nearest ps, seen from the side `out`"""
        c=tights[((V[tights]-ps)**2).sum(1).argsort()[:400]]; c=c[(N[c]@out)>.35]; i=c[((V[c]-ps)**2).sum(1).argmin()]; n=N[i]*[1,1,.15]; n/=np.linalg.norm(n); up=np.array([0,0,1.]); up=up-n*(n@up); up/=np.linalg.norm(up); R=np.stack([np.cross(up,n),n,up],1); c0=V[i]+N[i]*(dT[i]+.010+h[1]); W=PW[i]
        for (q,F,md) in((*box(c0,h,R),mid),)+(((*box(c0+R@np.array([0,.003,h[2]*.55]),(h[0]+.003,h[1]+.002,h[2]*.50),R),mid),) if flap else ()): G[name]+=flat([(q,np.tile(W,(len(q),1)),F,mat('#b4b4b4','plain',None,1,.1,mid=md),None)],lay=254)
    zr=p.zh+(p.zn-p.zh)*.52; f=np.array([0,-1,0.]); yb=V[tights,1].min()
    for q in(-.072,0,.072): stick('rig',np.array([q,yb,zr]),(.030,.015,.050),13,f)
    stick('rig',np.array([.06,yb,zr+.15*(p.zn-p.zh)/.5]),(.034,.010,.028),13,f,False)
    zb=p.zh-.045*(p.zn-p.zh); stick('belt',np.array([-.3,.02,zb-.07]),(.022,.016,.075),14,np.array([-1,0,0.]),False); stick('belt',np.array([.3,.03,zb-.03]),(.040,.020,.045),13,np.array([1,0,0.])); stick('belt',np.array([.07,.4,zb-.02]),(.050,.022,.040),13,np.array([0,1,0.]))
    return G
def make_body(i):
    reset(); MID.clear(); c=PP.CIV[i]; b=dict(mus='min'); b.update(c['b']); p=Person(**b); k=p.top/1.72; masks=[]
    for suit,shoe,_ in WEAR[i]:
        d=np.zeros(len(BV),bool)
        for n in(suit,shoe): e=piece(n).dele; d[:len(e)]|=e if n!=S3 else e&(p.lt[:len(e)]>.985) # this shoe came with socks we leave out
        masks.append(d)
    n=vnormals(p.V,[BF[q] for q in SKF]); hidden=np.logical_and.reduce(masks); ids=[q for q in SKF if not hidden[BF[q]].all()]; pairs={}; tr=[]; own=[]
    for q in ids:
        g=[pairs.setdefault((a,t),len(pairs)) for a,t in zip(BF[q],FT[q])]
        for t in [g[:3]]+([[g[0],g[2],g[3]]] if len(g)>3 else []): tr.append(t); own.append(q)
    pv=np.array([a for a,_ in pairs]); pt=np.array([t for _,t in pairs]); tr=np.array(tr); own=np.array(own); tile=np.array([TILE[ISL[t]] for t in pt]); show=[np.array([not m[BF[q]].all() for q in own]) for m in masks]
    def skin(hd,ha,rest):
        cell=np.where(tile=='eye',.004,np.where(p.hd[pv]>.35,hd,np.where(HA[pv]>.3,ha,rest))); key=np.concatenate([np.floor(p.V[pv]/cell[:,None]).astype(int),(cell*1e5).astype(int)[:,None],(n[pv][:,2:3]>0).astype(int)],1); _,a=np.unique(key,axis=0,return_inverse=True); a=a.ravel(); _,f2,c2=np.unique(np.stack([a,ISL[pt]],1),axis=0,return_index=True,return_inverse=True); c2=c2.ravel()
        av=lambda X,I,m:np.stack([np.bincount(I,X[:,q],m) for q in range(X.shape[1])],1)/np.bincount(I,minlength=m)[:,None]
        m=a.max()+1; P,Nn,Ww=(av(X[pv],a,m)[a[f2]] for X in(p.V,n,PW)); Nn/=np.maximum(np.linalg.norm(Nn,axis=1,keepdims=True),1e-6); U=av(TUV[pt],c2,len(f2)); f=c2[tr]; ok=(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])
        return [P,Nn,Ww,None,np.ones(len(f2),int),np.where(tile[f2]=='eye',253,255),U],[f[ok&s] for s in show]
    def suit(o,c1,c2,hi):
        a=cloth(p,WEAR[i][o][0],k,.0035); b_=cloth(p,WEAR[i][o][1],k,.002); L=[cluster(a,c1,90 if hi>0 else 9 if hi==0 else 2),cluster(b_,c2,50 if hi>0 else 6 if hi==0 else 2)]
        if WEAR[i][o][2]:
            p.L=[]; hem=np.minimum.reduce([p.zt-0.0,.46-p.arm,.24-p.nk,np.where(p.hd>.45,-1.,1.)]); cutgarment(p,hem,mat('#b4b4b4','plain',None,1,.15,mid=5),.034,wr=.003,seed=i); zz=p.zh+(p.zn-p.zh)*.33; cutgarment(p,np.minimum(.030-np.abs(p.V[:,2]-zz),.46-p.arm),mat('#c9cdc6',mid=7),.037,wr=0); L+=flat(p.L)
        return join(L)
    def lock(h,c1):
        if h=='bald': p.L=[]; p.hair('bald','#888888',seed=i); return join(flat(p.L))
        M=cloth(p,h,k,.003)
        if h in('bob01','bob02'):
            e=p.eyeL; C=M[0][M[3]].mean(1); M[3]=M[3][~((C[:,1]<e[1]+.035)&(np.abs(C[:,0])<.064)&(C[:,2]<e[2]+.036+.012*np.sin(C[:,0]*140)))]; u_=np.unique(M[3]); mp=np.full(len(M[0]),-1); mp[u_]=np.arange(len(u_)); M=[mp[M[3]] if q==3 else M[q][u_] for q in range(7)]
        return cluster(M,c1,60 if c1<.01 else 7 if c1<.04 else 2) if len(M[0])>1500 or c1>.02 else M
    O=[suit(o,.0085,.006,1) for o in(0,1)]; G=gear(p,O,i in(9,10)); G={q:join(v) for q,v in G.items()}
    hi=(skin(.0026,.0032,.0078),O,[lock(h,.0075) for h in LOCK[i]]); lo=(skin(.0105,.0150,.0250),[suit(o,.0360,.026,0) for o in(0,1)],[lock(h,.0230) for h in LOCK[i]]); far=(skin(.0330,.0500,.0600),[suit(o,.0850,.060,-1) for o in(0,1)],[lock(h,.0520) for h in LOCK[i]])
    return p,(hi,lo,far),G
blob=bytearray()
def put(b):
    global blob; o=len(blob); blob+=b; blob+=b'\0'*(-len(blob)%4); return o
if __name__=='__main__':
    if 'tex' in _a or len(_a)<2: skins(); sheets()
    if _a[1:]==['tex']: sys.exit()
    J=dict(body=[],gear=['mask','glove','knee','rig','belt','wrap'])
    for i in [int(x) for x in _a[1:] if x!='tex'] or range(18):
        p,LV,G=make_body(i); B=dict(k=i,lod=[])
        for lv,((sk,shows),O,Hs) in enumerate(LV):
            V=[];X=[];nv=ni=0; R=dict(o=[],h=[],g={})
            def tris(f): global ni_; g=tsort(f); X.append(g.astype('<u2').ravel()); return g.size
            W0_=join([[*sk[:3],shows[0],*sk[4:]],O[0]]); aS=occl([*sk[:3],shows[0],*sk[4:]],join([W0_,Hs[0]])); V.append(pack([*sk[:3],shows[0],*sk[4:]],aS)[0]); nv=len(sk[0])
            for f,M in zip(shows,O):
                a=occl(M,join([[*sk[:3],f,*sk[4:]],M,Hs[0]])); V.append(pack(M,a)[0]); c=tris(np.concatenate([f,M[3]+nv])); R['o'].append([ni,c]); ni+=c; nv+=len(M[0])
            for M in Hs: a=occl(M,join([M,W0_])); V.append(pack(M,a)[0]); c=tris(M[3]+nv); R['h'].append([ni,c]); ni+=c; nv+=len(M[0])
            for n,M in(G.items() if lv<2 else()):
                M=cluster(M,.0035,9) if lv==0 and n in('mask','glove') else M if lv==0 else cluster(M,.026,5); a=np.full(len(M[0]),.92); V.append(pack(M,a)[0]); c=tris(M[3]+nv); R['g'][n]=[ni,c]; ni+=c; nv+=len(M[0])
            assert nv<65536,nv; B['lod'].append(dict(v=put(enc_v(b''.join(V))),n=nv,x=put(enc_i(np.concatenate(X))),c=ni,**R))
        J['body'].append(B); print(i,[(l['n'],l['c']//3) for l in B['lod']],{k:v[1]//3 for k,v in B['lod'][0]['g'].items()},len(blob),[l['o'][0][1]//3 for l in B['lod']],[h[1]//3 for l in B['lod'] for h in l['h']],flush=True)
    J['z']=base64.b64encode(gzip.compress(bytes(blob),9,mtime=0)).decode(); json.dump(J,open(OUT+'people.json','w'),separators=(',',':')); print(len(blob),os.path.getsize(OUT+'people.json')//1024,'KB')
