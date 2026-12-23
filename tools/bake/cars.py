"""Vehicles: lofted bodies, boolean wheel arches. Front faces +x (heading 0)."""
from core import *
import view,sys
def ss(a,b,x): t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
def lerp(P,x):
    for (a,u),(b,v) in zip(P,P[1:]):
        if x<=b: t=(x-a)/(b-a) if b>a else 0; t=max(0,t); return u+(v-u)*t
    return P[-1][1]
SPEC=dict(
 hatch=dict(L=4.05,W=.87,top=[(-2.02,.62),(-1.98,.88),(-1.7,.93),(.75,.91),(1.35,.85),(1.82,.74),(1.98,.6),(2.02,.5)],gh=(-1.95,-1.42,.12,.92),H=1.46,pil=(-.98,-.2,.42),wb=(-1.24,1.28),r=.31),
 saloon=dict(L=4.6,W=.89,top=[(-2.3,.6),(-2.26,.86),(-2.1,.93),(-1.4,.96),(.75,.93),(1.5,.86),(2.05,.74),(2.24,.6),(2.3,.48)],gh=(-1.72,-.98,.05,.92),H=1.44,pil=(-.92,-.12,.4),wb=(-1.38,1.42),r=.32),
 estate=dict(L=4.55,W=.89,top=[(-2.27,.62),(-2.22,.9),(-2.0,.95),(.75,.92),(1.5,.86),(2.02,.74),(2.22,.6),(2.27,.48)],gh=(-2.2,-1.85,.05,.92),H=1.5,pil=(-1.02,-.15,.4),wb=(-1.36,1.4),r=.32),
 van=dict(L=5.0,W=.97,top=[(-2.5,.8),(-2.46,1.05),(1.0,1.06),(1.7,1.0),(2.25,.88),(2.44,.7),(2.5,.5)],gh=(-2.47,-2.38,1.02,1.75),H=2.02,pil=(.12,.95),wb=(-1.55,1.62),r=.34))
def car(kind,wreck=False,police=False):
    S=SPEC[kind]; L=S['L'];W=S['W'];e=L/2; 
    def f(it):
        P=mat('#c2c2be','plain','#b4b4b0',1,.25,paint=True,ao=.55) if not wreck else mat('#54392b','rust','#2a2422',1.1)
        if police: P=mat('#c4c6c6','plain','#b4b6b6',1,.25)
        blk=mat('#1c1c1f','plain','#141416'); pl=mat('#2b2c2f','grime','#212225'); gl=mat('#27323a','plain','#3b4a53',.35,1.0) if not wreck else mat('#0e0e10'); ch=mat('#9ea3a5','plain','#7d8284')
        hl=mat('#c9ccc4','plain','#a7aca8',4,.6) if not wreck else blk; tl=mat('#8c1f1a','plain','#6d1512',4,.5) if not wreck else blk
        def wid(x): t=abs(x)/e; return W*(1-.17*max(0,(t-.72)/.28)**2.2)
        def bot(x): t=abs(x)/e; return .19+.13*ss(.8,1,t)
        top=lambda x:lerp(S['top'],x)
        def ring(x):
            w,b,t=wid(x),bot(x),top(x); h=t-b
            return [(0,b),(w*.5,b),(w-.1,b),(w-.03,b+.04),(w-.005,b+h*.22),(w,b+h*.45),(w-.004,b+h*.62),(w-.02,b+h*.80),(w-.045,t-.05),(w-.09,t-.012),(w-.2,t+.006),(w*.5,t+.02),(0,t+.028)]
        xs=sorted(set([round(v,3) for v in np.linspace(-e,e,46)]+[p[0] for p in S['top']]+[-e+.02,e-.02])); V=[];F=[]; R0=ring(0); n=len(R0); m=2*n-2
        for x in xs:
            r=ring(x); pts=[(y,z) for y,z in r]+[(-y,z) for y,z in r[-2:0:-1]]; V+=[(x,y,z) for y,z in pts]
        for i in range(len(xs)-1):
            for j in range(m): F.append([i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j][::-1])
        F.append(list(range(m))[::1]); F.append([(len(xs)-1)*m+j for j in range(m)][::-1])
        # boolean arches
        me=bpy.data.meshes.new('b'); me.from_pydata(V,[],F); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); bm.to_mesh(me); bm.free()
        o=bpy.data.objects.new('b',me); bpy.context.scene.collection.objects.link(o); me.materials.append(P); me.materials.append(blk)
        cb=bmesh.new()
        for wx in S['wb']: bmesh.ops.create_cone(cb,cap_ends=True,segments=28,radius1=S['r']+.065,radius2=S['r']+.065,depth=3,matrix=Matrix.Translation((wx,0,S['r']+.02))@Matrix.Rotation(math.pi/2,4,'X'))
        cm=bpy.data.meshes.new('c'); cb.to_mesh(cm); cb.free(); c=bpy.data.objects.new('c',cm); bpy.context.scene.collection.objects.link(c); cm.materials.append(P); cm.materials.append(blk); cm.polygons.foreach_set('material_index',[1]*len(cm.polygons))
        md=o.modifiers.new('x','BOOLEAN'); md.object=c; md.operation='DIFFERENCE'; md.solver='EXACT'; dg=bpy.context.evaluated_depsgraph_get(); ev=o.evaluated_get(dg); m2=ev.to_mesh(); vv=[v.co.copy() for v in m2.vertices]
        A=[];B=[];LB=[];TB=[];GR=[]
        for p in m2.polygons:
            q=list(p.vertices); cx,cy,cz=p.center
            if p.material_index==1: B.append(q)
            elif cz<bot(cx)+.09 or (kind=='van' and cz<.42): GR.append(q)
            else: A.append(q)
        # mesh came from recalc'd (blender outward) normals; Item flips on export for y mirroring, so reverse here
        it.add(vv,[q for q in A],P,True); it.add(vv,B,blk); it.add(vv,GR,pl,True)
        ev.to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.objects.remove(c)
        # glasshouse
        ra,rb,rc,rd=S['gh']; H=S['H']; zb=lambda x:top(x)-.03
        if kind=='van': rc,rd=.98,1.78
        def hz(x):
            if x<rb: return zb(x)+(H-.03-zb(x))*math.sin(math.pi/2*(x-ra)/(rb-ra))
            if x>rc: t=(x-rc)/(rd-rc); return zb(x)+(H-zb(x))*(1-t**1.25)
            return H-.03+.03*math.sin(math.pi*(x-rb)/(rc-rb))**.5
        pil=sorted(S['pil']); br=[ra,ra+.02,ra+.05,rb-.05,rb,rb+.08]+[q for p in pil for q in(p-.035,p+.035)]+[rc-.02,rc+.06]+list(np.linspace(rc+.1,rd,9)); br+=list(np.linspace(ra,rb,6))+list(np.linspace(rb,rc,14)); xs=sorted(set(round(b,3) for b in br if ra<=b<=rd)); K=[0,.1,.2,.5,.78,.86]; V=[];F=[];cl=[]
        for x in xs:
            z0=zb(x); z1=max(hz(x),z0+.004); w0=wid(x)-.075; w1=w0-.17*(H-z0)/.55*((z1-z0)/(H-z0))-.02; w1=max(w1,.4)
            pts=[(w0+(w1-w0)*k,z0+(z1-z0)*k) for k in K]+[(w1-.012,z0+(z1-z0)*.95),(w1-.06,z1-.004),(w1-.12,z1),(w1*.4,z1+.014),(0,z1+.018)]; pts+= [(-y,z) for y,z in pts[-2::-1]]; V+=[(x,y,z) for y,z in pts]
        m=len(pts)
        G=[];PF=[]; roofv=[]
        for i in range(len(xs)-1):
            xm=(xs[i]+xs[i+1])/2; solid=any(abs(xm-p)<.034 for p in pil)
            for j in range(m-1):
                q=[i*m+j,i*m+j+1,(i+1)*m+j+1,(i+1)*m+j]; jj=min(j,m-2-j); side=jj<=4 and jj>=1; topq=jj>=8
                g=False
                if side and jj<=3 and rb-.02<xm<rc+(rd-rc)*.62 and not solid: g=True
                if side and jj<=3 and xm<rb-.02 and xm>ra+.25: g=False
                if topq and xm>rc+.05 and xm<rd-.03: g=True
                if topq and xm<rb-.05 and xm>ra+.03 and kind!='van': g=True
                if kind=='van' and side and xm<pil[0]: g=False
                (G if g else PF).append(q)
        fl=lambda Q:[q for q in Q]
        it.add(V,fl(PF),P,True); it.add(V,fl(G),gl,True)
        # wheels
        for wx in S['wb']:
            for sd in(1,-1):
                r=S['r']; yo=W-.015; T=Matrix.Translation((wx,sd*yo,r if not wreck else r-.09))@Matrix.Rotation(-sd*math.pi/2,4,'X'); it.cyl(0,0,-.2,0,r,blk,n=26,T=T).cyl(0,0,-.02,.012,r*.66,ch if not wreck else pl,n=22,T=T).cyl(0,0,.0,.016,r*.2,pl,n=12,T=T)
                for a in range(5): it.box(-.018,.06,.008,.018,r*.6,.018,blk,0,T=T@Matrix.Rotation(a*2*math.pi/5+.3,4,'Z'))
        # trims
        def strip(pts,m,wd=.012,ax=0):
            for a,b in zip(pts,pts[1:]): it.tube(a,b,wd/2,m,4)
        yy=lambda x,z:np.interp(z,[q[1] for q in ring(x)[2:9]],[q[0] for q in ring(x)[2:9]])
        doors=[pil[0]+.05,pil[1],min(rc+.62,S['wb'][1]-.42)] if kind!='van' else [pil[0],pil[1]+.12]
        for sd in(1,-1):
            for x in doors+([] if kind!='van' else [-1.05]): strip([(x,sd*(yy(x,z)-.001),z) for z in np.linspace(.27,top(x)-.05,7)],blk,.01)
            a,b=doors[0],doors[-1]; strip([(x,sd*yy(x,.27),.27) for x in np.linspace(a,b,5)],blk,.01); strip([(x,sd*(wid(x)-.002),.56) for x in np.linspace(S['wb'][0]+.42,S['wb'][1]-.42,6)],pl,.03)
            for x in doors[1:]: it.box(x-.27,sd*(yy(x,.74)-.01)-.008,.75,x-.13,sd*(yy(x,.74)+.012)+.008,.785,P if not police else blk,.006)
            mx=rc+.42 if kind!='van' else 1.3; mz=top(mx)+.09; it.box(mx-.05,sd*(W+.0)-.09,mz-.04,mx+.05,sd*(W+.0)+.07,mz+.08,P,.02,2)
        fx=e-.045
        for sd in(1,-1):
            it.box(fx-.16,sd*.57-.17,.6 if kind!='van' else .72,fx+.0,sd*.57+.15,.72 if kind!='van' else .9,hl,.03,2)
            it.box(-e-.004,sd*.67-.13,.68 if kind!='van' else .75,-e+.16,sd*.67+.11,.86 if kind!='van' else 1.2,tl,.025,2)
        it.box(fx-.05,-.38,.54,fx+.045,.38,.68,blk,.02,2).box(fx-.05,-.62,.27,fx+.05,.62,.4,pl,.03,2).box(fx+.0,-.26,.42,fx+.06,.26,.53,mat('#c9c8be') if not wreck else pl,.004)
        it.box(-e-.02,-.62,.3,-e+.1,.62,.44,pl,.03,2).box(-e-.012,-.26,.6 if kind!='van' else .55,-e+.03,.26,.71 if kind!='van' else .66,mat('#b8a13a') if not wreck else pl,.004)
        for y in(-.35,.35): it.tube((rd-.02,y*.6,top(rd)+.02),(rc+.25,y*1.3,hz(rc+.25)+.03),.009,blk,5)
        if kind=='estate':
            for sd in(1,-1): it.tube((rb+.05,sd*.58,H+.045),(rc-.05,sd*.58,H+.045),.018,ch)
        if police:
            bl=mat('#2c4a86','plain','#243d70'); ye=mat('#b5a93a','plain')
            it.box(-.55,-.52,H+.0,-.3,.52,H+.05,pl,.01).box(-.56,-.55,H+.04,-.28,-.06,H+.14,mat('#2f55a8'),.03,2).box(-.56,.06,H+.04,-.28,.55,H+.14,mat('#2f55a8'),.03,2)
            for sd in(1,-1):
                X=np.linspace(-1.95,1.85,13)
                for k in range(12):
                    for r_ in(0,1):
                        x0,x1=X[k],X[k+1]; z0=.46+r_*.17; z1=z0+.17
                        if any(abs((x0+x1)/2-w)<.42 and z0<.6 for w in S['wb']): continue
                        Q=[(x0,sd*(yy(x0,z0)+.006),z0),(x1,sd*(yy(x1,z0)+.006),z0),(x1,sd*(yy(x1,z1)+.006),z1),(x0,sd*(yy(x0,z1)+.006),z1)]; it.add(Q,[[0,1,2,3]],(bl if (k+r_)%2 else ye)); it.add(Q,[[3,2,1,0]],(bl if (k+r_)%2 else ye))
    return f
def bus(it):
    red=mat('#8a3a30','plain','#7d342b',1,.3); cr=mat('#b9b29c','plain'); gl=mat('#27323a','plain','#3f4f58',.35,1); b=mat('#1c1c1f'); L=5.0
    it.box(-L,-1.2,.35,L,1.2,1.25,red,.08,3).box(-L+.02,-1.18,1.2,L-.02,1.18,2.75,cr,.1,3).box(-L+.1,-1.1,2.7,L-.1,1.1,2.9,cr,.08,3).box(-L+.05,-1.15,.22,L-.05,1.15,.4,b,.02)
    for sd in(1,-1):
        for i in range(7): it.box(-L+.35+i*1.3,sd*1.18-.015,1.35,-L+1.5+i*1.3,sd*1.18+.015,2.4,gl,.03)
        for x in(-2.9,2.9): T=Matrix.Translation((x,sd*1.21,.46))@Matrix.Rotation(-sd*math.pi/2,4,'X'); it.cyl(0,0,-.3,0,.46,b,n=26,T=T).cyl(0,0,-.02,.02,.26,mat('#8a8f90'),n=20,T=T)
        it.box(-L+.1,sd*1.2-.01,1.2,L-.1,sd*1.2+.012,1.27,b,0)
    it.box(3.7,1.17,.45,4.7,1.215,2.35,gl,.02).box(4.18,1.2,.45,4.22,1.23,2.35,b,0)
    it.box(L-.02,-1.05,1.3,L+.02,1.05,2.4,gl,.05).box(L-.01,-.7,2.45,L+.03,.7,2.68,b,.01).box(L+.02,-.5,2.5,L+.035,.35,2.63,mat('#b9902f'),0); [it.box(L-.03,s*.9-.15,.6,L+.03,s*.9+.15,.8,mat('#c9ccc4'),.02).box(-L-.02,s*.95-.1,.6,-L+.03,s*.95+.1,1.0,mat('#8c1f1a'),.02) for s in(1,-1)]; it.box(-L-.02,-.9,1.5,-L+.02,.9,2.3,gl,.04)
def allcars():
    o=[]
    def a(n,fn,ds):
        for d in ds: it=Item(f'{n}_{d}'); it.T=Matrix.Rotation(math.radians(d*45),4,'Z'); fn(it); o.append(it)
    A8=range(8)
    for k in('hatch','saloon','estate'): a(k,car(k),A8)
    a('van',car('van'),(0,2,4,6)); a('police',car('hatch',police=True),(0,1,4,3)); a('wreckA',car('hatch',True),(1,5)); a('wreckB',car('saloon',True),(0,3)); a('bus',bus,(0,4))
    return o
if __name__=='__main__':
    reset(); L=allcars(); 
    if len(sys.argv)>1: L=[i for i in L if i.name in('hatch_1','hatch_0','saloon_3','van_0','police_1','estate_6','wreckA_1','bus_0')]
    res=[]
    for i in range(0,len(L),12): res+=render(L[i:i+12],40,W=2600,tag='cars')
    if len(sys.argv)<2: save(res,'out/cars.pkl')
    view.sheet(res,'/tmp/cars.png',1700,1); print(sum(s['a'].size for s in res)/1e6)
