"""Real 3D versions of the scenery, for the first and third person view.
Runs the same model scripts as the sprites, but keeps the shapes instead of taking their picture.
Usage: python3 solid.py names.json ../../view3d/solid.json   (names.json: list of model names wanted)"""
import builtins,sys,json,math,random,gzip,base64,os
import numpy as np
import core
from core import *
SC=1/2000.
# ---- materials become a row in a table that the shader reads
TAB=[];KEY={};PAR={}
KIND=dict(plain=0,grime=1,wood=2,fabric=3,rust=4,stripe=5,check=6,brick=7,pantile=8,slate=9,siding=10,leaf=11,vcol=0)
# which photo texture goes with which material: 1 + its place in photo.json, or 0 for none
ROUGH={'#7a6248','#6e5740','#836a4e','#7d654a','#71593f','#5f4d3b','#4f3928','#6a5540','#8a7454','#75614a','#967f5c'}; BARK={'#5b4a39'}; INNER={'#949c84','#c9c6bc','#8fa3b3','#b39a63','#c4b698','#b59a8c'}
def photo(k,c,bh):
    if k=='brick': return 0 if bh>=.12 and bh<.18 or bh==.2 else 1 if c=='#7d4a3a' else 2
    if k=='pantile': return 3 if c=='#6e4c3e' else 4
    return dict(slate=5,siding=7,wood=10 if c in BARK else 9 if c in ROUGH else 8,fabric=11,rust=12,grime=6 if c in('#b9b09b','#b9b6aa','#c0bdb2') else 12,stripe=7).get(k,7 if c in INNER else 0)
def enc1(h): 
    c=srgb(h)[:3]; return [float(1.055*v**(1/2.4)-.055 if v>.0031308 else v*12.92) for v in c]
def reg(kind,c1,c2,scale=1,amt=.25,paint=0,bw=0,bh=0,mortar=None):
    k=(kind,str(c1),str(c2),round(scale,3),round(amt,2),paint,bw,bh,str(mortar))
    if k not in KEY:
        a=enc1(c1); b=enc1(c2) if c2 else [v*.76 for v in a]; m=enc1(mortar) if mortar else [0,0,0]
        KEY[k]=len(TAB); TAB.append([*a,KIND[kind],*b,round(scale,3),*m,round(amt,3),paint,bw,bh,photo(kind,str(c1),bh)])
    return KEY[k]
def mk_mat(i):
    n='s%d'%i; m=bpy.data.materials.get(n) or bpy.data.materials.new(n); PAR[m.name]=i; return m
def mat(col,kind='plain',col2=None,scale=1.0,amt=.25,paint=False,ao=.5,rot=0,img=None,mid=0): return mk_mat(reg(kind,col,col2,scale,amt,1 if paint else 0))
core.mat=mat
core.reset=lambda:None
# ---- lighter shapes: bevels only where the eye can see them
_box=Item.box;_cyl=Item.cyl;_ball=Item.ball;_add=Item.add
def turn(self,o,m,d):
    if TAB[PAR[m.name]][3]==2:
        k=d.index(max(d)); P=[(0,1,2),(1,0,2),(2,1,0)][k]; self.uvw[o:]=[(u[P[0]],u[P[1]],u[P[2]]) for u in self.uvw[o:]]
    return self
def box(self,x0,y0,z0,x1,y1,z1,m,b=.012,seg=1,T=None,jit=1,smooth=False):
    d=sorted((abs(x1-x0),abs(y1-y0),abs(z1-z0)))
    if b<.02 or d[0]<.06: b=0;seg=1
    o=len(self.uvw); r=_box(self,x0,y0,z0,x1,y1,z1,m,b,min(seg,2),T,jit,smooth or (b>0 and seg>1)); return turn(self,o,m,(abs(x1-x0),abs(y1-y0),abs(z1-z0)))
def cyl(self,x,y,z0,z1,r,m,r2=None,n=20,T=None,smooth=True): o=len(self.uvw); return turn(_cyl(self,x,y,z0,z1,r,m,r2,min(n,5 if r<.035 else 8 if r<.12 else 14 if r<.4 else 24),T,smooth),o,m,(0,0,1))
def ball(self,x,y,z,rx,ry,rz,m,n=3,amp=0,fr=3,seed=0): return _ball(self,x,y,z,rx,ry,rz,m,min(n,1 if max(rx,ry,rz)<.07 else 2),amp,fr,seed)
def add(self,verts,faces,m,smooth=False,uvw=None,T=None,ao=None,nrm=None):
    self.__dict__.setdefault('AO',[]); self.__dict__.setdefault('N',[]); n=len(verts); self.AO+=list(ao) if ao is not None else [1.]*n
    Q=self.T@(T or Matrix.Identity(4)); R=Q.to_3x3(); self.N+=[tuple((R@Vector(v)).normalized()) for v in nrm] if nrm is not None else [None]*n
    return _add(self,verts,faces,m,smooth,uvw,T)
Item.box=box;Item.cyl=cyl;Item.ball=ball;Item.add=add
import build
def brickmat(c1,c2,mortar,bw=.24,bh=.078,v=0): return mk_mat(reg('brick',c1,c2,1,.3,0,bw,bh,mortar))
build.brickmat=brickmat
_WM=build.WM
def WM(n):
    if n=='board': return mk_mat(reg('siding','#c3c1b6','#a09c8c',1.3))
    if n=='blue': return mk_mat(reg('siding','#7f8f98','#69787f',1.3))
    return _WM(n)
build.WM=WM
import props
def leaves(it,x,y,z,rx,rz,n,sz,cols,seed=0,flat=.6,ry=None):
    r=random.Random(seed); pine=cols[0]=='#26331f'; hedge=sz<=.05 and not pine; big=n>100; n=max(5,int(n*(.075 if n>400 and not hedge else .07 if hedge else .10 if big else .15))); sz=sz*(5.6 if sz>.055 else 4.9 if hedge else 5.2) if not pine else .30
    if sz>.3: sz=.30
    ms=[mk_mat(reg('leaf',c,None,1,.2)) for c in cols]; by={}
    for i in range(n):
        d=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))).normalized()*(r.random()**.33); p=Vector((x+d.x*rx,y+d.y*(ry or rx),z+d.z*rz)); q=(d+Vector((r.uniform(-1,1),r.uniform(-1,1),r.uniform(0,1.1)))*flat).normalized()
        u=(d*.8+Vector((r.uniform(-1,1),r.uniform(-1,1),r.uniform(-.2,.9)))); u=(u-q*u.dot(q)).normalized(); a=q.cross(u); s=sz*r.uniform(.75,1.2); w=3 if pine else 2 if hedge or sz<.24 else i%2
        k=min(len(ms)-1,max(0,int((d.z*.5+.5+r.uniform(-.3,.3))*len(ms)))); v,f,ao,N,U=by.setdefault(ms[k],([],[],[],[],[])); o=len(v); m=.10*s; v+=[p-a*s-u*s*.8,p+a*s-u*s*.8,p+a*s+u*s*1.2+q*m,p-a*s+u*s*1.2+q*m]; f.append([o,o+1,o+2,o+3]); U+=[(0,1,w+.5),(1,1,w+.5),(1,0,w+.5),(0,0,w+.5)]
        k=.30+.70*min(1,d.length**1.5*(.70+.30*(d.z*.5+.5))); ao+=[k*.8,k*.8,k,k]; N+=[(d*1.3+q*.5+Vector((0,0,.25))).normalized()]*4
    for m,(v,f,ao,N,U) in by.items(): it.add(v,f,m,uvw=U,ao=ao,nrm=N)
props.leaves=leaves
def blades(it,n,rx,h,cols,seed,w=.012):
    r=random.Random(seed); n=int(n*.26); w*=1.35
    for c in cols:
        V=[];F=[];A=[];m=mk_mat(reg('leaf',c,None,1,.1))
        for _ in range(max(3,n//len(cols))):
            a=r.random()*6.3; d=rx*math.sqrt(r.random()); x,y=d*math.cos(a),d*math.sin(a); H=h*r.uniform(.5,1.1)*(1.1-.5*d/rx); b=r.random()*6.3; dx,dy=math.cos(b)*w,math.sin(b)*w; lx,ly=r.gauss(0,.25)*H,r.gauss(0,.25)*H; o=len(V)
            V+=[(x-dx,y-dy,0),(x+dx,y+dy,0),(x+lx*.4+dx*.7,y+ly*.4+dy*.7,H*.55),(x+lx*.4-dx*.7,y+ly*.4-dy*.7,H*.55),(x+lx,y+ly,H)]; F+=[[o,o+1,o+2,o+3],[o+3,o+2,o+4]]; A+=[.45,.45,.8,.8,1.]
        it.add(V,F,m,uvw=[(0,0,9)]*len(V),ao=A,nrm=[(0,0,1)]*len(V))
props.blades=blades
from build import *
def roof(depth,kind,v):
    it=Item(f'roof_{kind}_{depth}_'+'SE'[v]); it.T=SW if v else Matrix.Identity(4)
    c={'red':('#6e4c3e','#573b31'),'slate':('#5a5d61','#474a4f'),'brown':('#5f5147','#4b4039')}[kind]; h=depth/2*math.tan(PT); L=(depth/2+OV)/math.cos(PT)
    B=Matrix.Translation((0,0,h))@Matrix.Rotation(-PT,4,'X'); m=mk_mat(reg('slate' if kind=='slate' else 'pantile',c[0],c[1],1,.3)); u=mat('#b9b6aa','grime','#9b978a')
    it.add([(0,0,.03),(1,0,.03),(1,L,.03),(0,L,.03)],[[0,1,2,3]],m,T=B); it.add([(0,0,-.10),(1,0,-.10),(1,L,-.10),(0,L,-.10)],[[3,2,1,0]],u,T=B); it.add([(0,L,-.10),(1,L,-.10),(1,L,.03),(0,L,.03)],[[0,1,2,3][::-1]],m,T=B)
    it.tube((0,0,h+.03),(1,0,h+.03),.1,mat(c[0],'grime',c[1]),10); ye=depth/2+OV; ze=-OV*math.tan(PT); it.tube((0,ye+.04,ze-.02),(1,ye+.04,ze-.02),.055,mat('#3a3a3a','plain','#2a2a2a'),7); it.box(0,ye-.05,ze-.17,1,ye,ze-.02,u,0)
    return it
build.roof=roof
# ---- walls: one shape for both sides. Slot 65534 / 65535 is filled in with that side's own wallpaper or brick
def shell(kind,v):
    it=Item(f'wall_{kind}_{"V" if v else "H"}'); it.T=SW if v else Matrix.Identity(4); A,B=mk_mat(-2),mk_mat(-1); e=.0
    def panel(x0,x1,z0,z1,ends=True):
        it.add([(x0,TH,z0),(x1,TH,z0),(x1,TH,z1),(x0,TH,z1)],[[3,2,1,0]],A); it.add([(x0,-TH,z0),(x1,-TH,z0),(x1,-TH,z1),(x0,-TH,z1)],[[0,1,2,3]],B)
        for s,m in((1,A),(-1,B)):   # the thickness, half in each colour
            y=TH*s; it.add([(x0,0,z0),(x0,y,z0),(x0,y,z1),(x0,0,z1),(x1,0,z0),(x1,y,z0),(x1,y,z1),(x1,0,z1),(x0,0,z1),(x1,0,z1),(x1,y,z1),(x0,y,z1),(x0,0,z0),(x1,0,z0),(x1,y,z0),(x0,y,z0)],[[0,1,2,3],[7,6,5,4],[8,11,10,9],[12,13,14,15]][::1],m)
    o=.068
    if kind=='plain': panel(-o,1+o,0,FH)
    if kind=='win': panel(-o,.1,0,FH);panel(.9,1+o,0,FH);panel(.1,.9,0,.88);panel(.1,.9,2.12,FH); build.frame_w(it)
    if kind=='door':
        panel(-o,.06,0,FH);panel(.94,1+o,0,FH);panel(.06,.94,2.06,FH); f=mat('#cfccc2','plain','#aaa79a',1,.3)
        for a,b in((.02,.09),(.91,.98)): it.box(a,-.085,0,b,.085,2.06,f,0)
        it.box(.02,-.085,2.03,.98,.085,2.11,f,0)
    if kind=='shop':
        panel(-o,1+o,0,.45);panel(-o,1+o,2.2,FH); f=mat('#3f4a46','plain')
        for a,b in((0,.045),(.955,1.0)): it.box(a,-.05,.45,b,.05,2.2,f,0)
        it.box(0,-.05,2.14,1,.05,2.2,f,0).box(0,-.07,.43,1,.09,.48,f,0).box(0,-.03,1.72,1,.03,1.76,f,0)
    return it
def trim(kind,ext,v):
    it=Item(f'trim_{"out" if ext else "in"}_{kind}_{"V" if v else "H"}'); it.T=SW if v else Matrix.Identity(4); e=.06
    if ext:
        if kind=='win': it.box(.04,.02,.8,.96,.13,.88,mat('#a9a290','plain','#8d8674'),0).box(.05,.0,2.12,.95,.083,2.3,mat('#a99f8c','plain','#8d8674'),0)
        if kind!='door': it.box(-e,TH-.01,0,1+e,TH+.015,.16,mat('#6a655c','grime','#55514a',2),0)
    else:
        s=mat('#d0cec4','plain','#aaa79a',1,.25)
        for a,b in ([(-e,1+e)] if kind!='door' else [(-e,.02),(.98,1+e)]): it.box(a,TH-.01,0,b,TH+.018,.11,s,0)
    return it
_allb=build.allbuild
def allbuild():
    o=build.caps()
    for k in('red','slate','brown'):
        for v in(0,1): o.append(roof(8,k,v))
        o.append(porch(k))
    for v in(0,1):
        o.append(verge(8,'red',v,1))
        for m in EXT: o.append(gable(m,8,v))
    for m in('brick','brown','buff'): o.append(chimney(m))
    for v in(0,1):
        for k in('plain','win','door','shop'): o+=[shell(k,v),trim(k,1,v),trim(k,0,v)]
    return o
import cars
# ---- writing it out
def pack(it):
    V=np.array(it.V,float); U=np.array(it.uvw,float); AO=np.array(it.AO,float); L=np.zeros(len(V),bool); [L.__setitem__(f,True) for f,mi in zip(it.F,it.M) if PAR[it.mats[mi].name]>=0 and TAB[PAR[it.mats[mi].name]][3]==11] if PAR else 0; U[~L]-=np.floor(U[~L].min(0)/4)*4 if (~L).any() else 0
    nv=[];idx=[];seen={}; F=it.F; fn=[]
    for f in F:
        n=np.zeros(3); p=V[f]
        for i in range(len(f)): a,b=p[i],p[(i+1)%len(f)]; n+=np.cross(a,b)
        l=np.linalg.norm(n); fn.append((n/l if l>1e-12 else np.array([0,0,1.]),l))
    sm={}
    for f,s,(n,l) in zip(F,it.S,fn):
        if s:
            for i in f: sm[i]=sm.get(i,0)+n*l
    for f,mi,s,(n,l) in zip(F,it.M,it.S,fn):
        if l<1e-9: continue
        m=PAR[it.mats[mi].name]&65535; loc=[]
        for i in f:
            if it.N[i] is not None: q=np.array(it.N[i])
            elif s: q=sm[i]/(np.linalg.norm(sm[i]) or 1)
            else: q=n
            k=(tuple(np.round(V[i]/SC).astype(int)),tuple(np.round(q*127).astype(int)),m,tuple(np.round(U[i]/SC).astype(int)),int(round(AO[i]*127)))
            j=seen.get(k)
            if j is None: j=seen[k]=len(nv); nv.append(k)
            loc.append(j)
        if len(loc)>4:
            from mathutils.geometry import tessellate_polygon
            T=tessellate_polygon([[Vector(V[i]) for i in f]]); idx+=[(loc[a],loc[b],loc[c]) for a,b,c in T]
        else: idx+=[(loc[0],loc[i],loc[i+1]) for i in range(1,len(loc)-1)]
    a=np.zeros(len(nv),dtype=[('p','<i2',3),('m','<u2'),('n','i1',4),('u','<i2',3),('z','<u2')])
    a['p']=np.clip([k[0] for k in nv],-32767,32767); a['m']=[k[2] for k in nv]; a['n'][:,:3]=[k[1] for k in nv]; a['n'][:,3]=[k[4] for k in nv]; a['u']=np.clip([k[3] for k in nv],-32767,32767)
    assert len(nv)<65536,(it.name,len(nv)); return a.tobytes(),np.array(idx,'<u2').ravel().tobytes(),len(nv),len(idx)*3,[round(float(x),2) for x in(*V.min(0),*V.max(0))]
if __name__=='__main__':
    want=set(json.load(open(sys.argv[1]))); L=allbuild()
    import props as P_
    L+=P_.allprops()+P_.green()
    try:
        import civic
        for n in('wallcivic','allcivic','civic','allc'):
            if callable(getattr(civic,n,None)): L+=getattr(civic,n)(); break
    except Exception as e: print('civic',repr(e))
    import re,hold,own,country,camp,farm,harrowby,homesign
    import open as open_   # tools/bake/open.py: stacks, trailers and the scarecrow
    L+=hold.holds()
    mk_=P_.mk; fl={}
    def put(t,A=(0,)): L.extend(mk_(t[0],t[1],t[2] if len(t)>2 else A))
    import places
    for t in(('pump',places.pump,(0,1)),('canopy',places.canopy),('cpost',places.cpost),('totem',places.totem),('cage',places.cage),('hbed',places.hbed,(0,1)),('drip',places.drip),('screen',places.screen,(0,1)),('timber',places.timber,(0,1)),('tools',places.tools,(0,1)),('paint',places.paint,(0,1)),('cement',places.bags),('belfry',places.tower_),('pew',places.pew,(1,2)),('altar',places.altar,(0,1)),('font',places.font),('stoneA',places.stone(0),(0,1)),('stoneB',places.stone(1),(0,1)),('stoneC',places.stone(2)),('notice',places.notice),('tent',places.tent,(0,1)),('mcrate',places.mcrate),('sandb',places.sandb,(0,1)),('wire',places.wire,(0,1)),('heli',places.heli),('flood',places.flood),('stackA',places.stack(0),(0,1)),('stackB',places.stack(4),(0,1)),('tyres',places.tyres),('skip',places.skip),('tfence',places.tfence,(0,1)),
        ('drywall',country.wall,(0,1)),('gatew',country.gate,(0,1)),('bale',country.bale,(0,1)),('trough',country.trough),('logs',country.logs),('strawst',open_.stack,(0,1)),('trailer',open_.trailer,(0,1)),('scarecrow',open_.crow),('grave',camp.grave,(0,1)),('bedroll',camp.bedroll,(1,2)),('plot',camp.plot),('crops',camp.crops),('firepit',camp.fire),
        ('cross',harrowby.cross),('stall',harrowby.stall('#c8c0ae','#7a3a34',1),(0,1)),('stallB',harrowby.stall('#c8c0ae','#3f5f4a',5),(0,1)),('planter',harrowby.planter,(0,1)),('kiosk',harrowby.kiosk),('yhome',homesign.sign,(0,1)),
        ('yfence',own.fence,(0,1)),('ybarr',own.barr,(0,1)),('ylog',own.wall,(0,1)),('ywin',own.win,(0,1)),('yfound',own.found,(0,1)),('yceil',own.ceil,(0,1)),('ybed',own.bed,(0,1)),('ycrate',own.crate),('ystump',own.stump),('bus',cars.bus)): put(t)
    for n,f in(('ygate_closed',own.gc),('ygate_open',own.go),('yldoor_closed',own.lc),('yldoor_open',own.lo)):
        for i in mk_(n,f,(0,1)): i.name=n+'_'+'HV'[int(i.name[-1])]; L.append(i)
    G0,G1,Y,EA,ST=farm.G0,farm.G1,farm.Y,farm.EA,farm.ST; w=farm.wheat
    for n,f in(('wheat0',w(1,.15,G0,n=60)),('wheat1',w(2,.58,G1,n=80)),('wheat2',w(3,.60,G1,n=80)),('wheat3',w(4,.86,Y,EA,80,.16)),('wheat4',w(5,.84,Y,EA,80,.18)),('wheat5',w(6,.13,ST,n=70,lean=.05))): put((n,f))
    SG={**country.SG,**places.SG,**open_.SG2,**harrowby.SG3}
    for n,q in SG.items(): put((n,country.post(q,1)))
    import civic
    for k in('services','diy','hospital','holiday','army','scrap','stores3','cafe3','pub3','surgery3','school3','stores2','cafe2','pub2','depot2'): put(('sign_'+k,civic.fascia(k)))
    L+=[places.vroof(),places.vgable(),places.vverge(),build.gable('stone',8,0),build.gable('stone',8,1),build.chimney('stone')]
    got={i.name for i in L}; print('not made here:',sorted(want-got)[:80])
    vb=b'';ib=b'';out={}
    for it in L:
        if not it.F: continue
        if it.name not in want and not it.name.startswith(('wall_','trim_','tuft','long')): continue
        v,i,n,c,bb=pack(it); out[it.name]=[len(vb),n,len(ib),c,bb]; vb+=v; ib+=i+(b'\0\0' if len(i)%4 else b'')
    off=len(vb); W_=dict(stone=lambda:brickmat('#8b8472','#776f5f','#5f594c',.46,.19),tin=lambda:mat('#5f6f73','grime','#4e5b5e',1.2),van=lambda:mat('#b9b5a4','grime','#9c9785',.8)); paper={n:PAR[(W_[n]() if n in W_ else build.WM(n)).name] for n in EXT+INT+list(W_)}; z=base64.b64encode(gzip.compress(vb+ib,9,mtime=0)).decode(); json.dump(dict(scale=SC,paper=paper,mats=TAB,ib=off,items=out,z=z),open(sys.argv[2],'w'),separators=(',',':'))
    print(len(out),'models',len(TAB),'materials',len(vb)/1e6,'MB verts',len(ib)/1e6,'MB idx',len(z)/1e6,'MB file'); print(sorted(((v[3]//3,k) for k,v in out.items()),reverse=True)[:24])
