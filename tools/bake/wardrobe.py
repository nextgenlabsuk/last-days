"""Clothes, shoes and hair from the CC0 MakeHuman system assets, fitted to our bodies, plus their recolourable textures."""
import json,os,numpy as np,cv2
H=os.path.dirname(os.path.abspath(__file__))+'/mhc/'; N=512
LAY=['female_casualsuit01','female_elegantsuit01','male_casualsuit02','male_casualsuit03','male_casualsuit05','male_casualsuit06','male_elegantsuit01','male_worksuit01','shoes01','shoes02','shoes03','afro01','bob01','bob02','Braid01','long01','ponytail01','short01','short02','short03','short04']
# which part each piece is, by the first vertex of its connected component: 3 top 4 bottom 5 jacket 6 shoes, 0 leaves it out
MAT=dict(female_casualsuit01={1092:3,1957:4},female_elegantsuit01={240:4,430:3},male_casualsuit02={646:4,1583:3},male_casualsuit03={385:3,2259:4},male_casualsuit05={917:5,1350:5,1630:3,2564:4},male_casualsuit06={1342:3,3468:4},male_elegantsuit01={309:4,7262:5},male_worksuit01={2157:4,2501:4,2550:4,2599:4,3617:3},shoes01={180:6,897:6},shoes02={1300:6,1302:6},shoes03={})
class Piece:
    def __init__(s,n):
        s.n=n; s.lay=LAY.index(n); s.hair=LAY.index(n)>=11; j=json.load(open(f'{H}{n}/{n}.json')); f=j['faces']; i=0; Q=[];U=[]
        while i<len(f):
            t=f[i]; nv=4 if t&1 else 3; Q.append(f[i+1:i+1+nv]); i+=1+nv; i+=1 if t&2 else 0; U.append(f[i:i+nv]); i+=nv
        nV=len(j['ref_vIdxs']); s.ref=np.array(j['ref_vIdxs']); s.w=np.array(j['weights']); o=np.array(j['offsets']); s.off=np.stack([o[:,0],-o[:,2],o[:,1]],1)*.1; s.dele=np.array(j['metadata']['deleteVerts'],bool); uv=np.array(j['uvs'][0]).reshape(-1,2)
        p=list(range(nV))
        def fd(a):
            while p[a]!=a: p[a]=p[p[a]]; a=p[a]
            return a
        for q in Q:
            for k in q[1:]: p[fd(k)]=fd(q[0])
        r=[fd(a) for a in range(nV)]
        def mt(a):
            if s.hair: return 2
            if n=='shoes03': return 6 if r[a] not in(105,1216) else 0
            return MAT[n].get(r[a],0)
        s.V=[];s.uv=[];s.m=[];s.F=[]; key={}
        for q,u in zip(Q,U):
            m=mt(q[0])
            if not m: continue
            g=[]
            for a,b in zip(q,u):
                if (a,b) not in key: key[(a,b)]=len(s.V); s.V.append(a); s.uv.append(uv[b]); s.m.append(m)
                g.append(key[(a,b)])
            s.F.append(g)
        s.V=np.array(s.V); s.uv=np.clip(np.array(s.uv),0,1); s.m=np.array(s.m)
    def fit(s,p,PW,k,puff=0):
        """positions, weights, smooth normals on body p"""
        P=(p.V[s.ref]*s.w[:,:,None]).sum(1)+s.off*k; W=(PW[s.ref]*s.w[:,:,None]).sum(1); W=np.maximum(W,0); W/=np.maximum(W.sum(1,keepdims=True),1e-6)
        n=np.zeros_like(P)
        for f in s.F:
            g=s.V[f]; c=np.cross(P[g[2]]-P[g[0]],P[g[-1]]-P[g[1]]) if len(g)==4 else np.cross(P[g[1]]-P[g[0]],P[g[2]]-P[g[0]]); n[g]+=c
        n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); P=P+n*puff; return P[s.V],W[s.V],n[s.V]
_p={}
def piece(n):
    if n not in _p: _p[n]=Piece(n)
    return _p[n]
def textures(out):
    T=[]
    for n in LAY:
        d=f'{H}{n}/textures/'; fs=os.listdir(d); df=[f for f in fs if 'diff' in f][0]; im=cv2.imread(d+df,cv2.IMREAD_UNCHANGED); im=cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA); al=im[:,:,3] if im.shape[2]==4 else np.full((N,N),255,'u1'); c=im[:,:,:3].astype('f'); L=c@np.array([.114,.587,.299],'f'); P=piece(n)
        if P.hair:
            m=al>60; L=L/max(8,L[m].mean())*.5; L=.5+(L-.5)*.8; bl=cv2.blur(np.where(m,L,0),(31,31))/np.maximum(cv2.blur(m.astype('f'),(31,31)),1e-3); L=np.where(al>8,L,bl); o=np.stack([np.full((N,N),128.),al.astype('f'),np.clip(L*255,0,255)],2)
        else:
            nf=[f for f in fs if 'norm' in f]; nm=cv2.resize(cv2.imread(d+nf[0])[:,:,:3],(N,N),interpolation=cv2.INTER_AREA).astype('f') if nf else np.full((N,N,3),(255,128,128),'f')
            if n in('female_casualsuit01','male_casualsuit02','male_casualsuit06'): # plain tops: take the printed badge and stripes off
                top=np.zeros((N,N),'u1')
                for f in P.F:
                    if P.m[f[0]]==3: q=P.uv[f]*[N,-N]+[0,N]; cv2.fillPoly(top,[q.round().astype('i')],255)
                sat=c.max(2)-c.min(2); med=np.median(L[top>0]); bad=((np.abs(L-med)>med*.10)|(np.abs(sat-np.median(sat[top>0]))>16))&(top>0); bad=cv2.dilate(bad.astype('u1'),np.ones((5,5))); L=np.where((bad>0)&(top>0),med,L).astype('f'); L=np.where(top>0,cv2.GaussianBlur(L,(0,0),2),L)
            R=np.full((N,N),.5,'f'); G=np.full((N,N),128.,'f'); Bc=G.copy(); have=np.zeros((N,N),'u1')
            for mt in(4,3,5,6):
                k=np.zeros((N,N),'u1')
                for f in P.F:
                    if P.m[f[0]]==mt: q=P.uv[f]*[N,-N]+[0,N]; cv2.fillPoly(k,[q.round().astype('i')],1)
                if not k.any(): continue
                k=cv2.dilate(k,np.ones((5,5))); b=k>0; me=max(6.,np.median(L[b])); gain={6:.8}.get(mt,1.)*(.6 if me<45 else 1); R[b]=np.clip(.5*(1+(L[b]/me-1)*gain),.06,1); G[b]=nm[:,:,2][b]; Bc[b]=nm[:,:,1][b]; have|=k
            _,lb=cv2.distanceTransformWithLabels(1-have,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.nonzero(have); mp=np.zeros((lb.max()+1,2),int); mp[lb[ys,xs]]=np.stack([ys,xs],1); I=mp[lb]; o=np.stack([Bc,G,R*255],2)[I[:,:,0],I[:,:,1]]
        T.append(o.clip(0,255).astype('u1'))
    W=np.full((N*5,N*5,3),128,'u1')
    for i,t in enumerate(T): W[i//5*N:i//5*N+N,i%5*N:i%5*N+N]=t
    cv2.imwrite(out,W,[cv2.IMWRITE_WEBP_QUALITY,90]); return W
if __name__=='__main__':
    W=textures('../../art/wardrobe.webp'); cv2.imwrite('/tmp/w.jpg',cv2.resize(W,(1280,1280))); print(os.path.getsize('../../art/wardrobe.webp')//1024,'KB'); [print(n,len(piece(n).V),len(piece(n).F)) for n in LAY]
