"""Architecture kit: 1 m wall modules, roof strips, gables, doors, windows."""
from core import *
import view,sys
R=random.Random(7)
SW=Matrix(((0,1,0,0),(1,0,0,0),(0,0,1,0),(0,0,0,1)))   # swap x/y : H wall -> V wall
FH=2.5; TH=.07
def brickmat(c1,c2,mortar,bw=.24,bh=.078,v=0):
    key=('brick',c1,c2,mortar,bw,bh,v)
    from core import _m
    if key in _m: return _m[key]
    m=mat(c1,'plain',c2,1.01+len(_m)*1e-6,.3,ao=.5); nt=m.node_tree; N=nt.nodes;L=nt.links
    # find the scale node feeding emission and replace its colour input
    vs=[n for n in N if n.type=='VECT_MATH' and n.operation=='SCALE'][0]
    at=[n for n in N if n.type=='ATTRIBUTE'][0]; sp=N.new('ShaderNodeSeparateXYZ'); L.new(at.outputs['Vector'],sp.inputs[0]); cb=N.new('ShaderNodeCombineXYZ'); ad=N.new('ShaderNodeMath'); L.new(sp.outputs[0],ad.inputs[0]); L.new(sp.outputs[1],ad.inputs[1]); L.new(ad.outputs[0],cb.inputs[0]); L.new(sp.outputs[2],cb.inputs[1])
    b=N.new('ShaderNodeTexBrick'); L.new(cb.outputs[0],b.inputs['Vector']); b.offset=.5
    b.inputs['Color1'].default_value=srgb(c1); b.inputs['Color2'].default_value=srgb(c2); b.inputs['Mortar'].default_value=srgb(mortar)
    b.inputs['Scale'].default_value=1; b.inputs['Brick Width'].default_value=bw; b.inputs['Row Height'].default_value=bh; b.inputs['Mortar Size'].default_value=min(.009,bh*.12); b.inputs['Mortar Smooth'].default_value=.2
    n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=5; n.inputs['Detail'].default_value=6; L.new(cb.outputs[0],n.inputs['Vector'])
    mr=N.new('ShaderNodeMapRange'); L.new(n.outputs[0],mr.inputs[0]); mr.inputs[1].default_value=.3; mr.inputs[2].default_value=.7; mr.inputs[3].default_value=.72; mr.inputs[4].default_value=1.12
    v2=N.new('ShaderNodeVectorMath'); v2.operation='SCALE'; L.new(b.outputs[0],v2.inputs[0]); L.new(mr.outputs[0],v2.inputs['Scale'])
    for l in list(vs.inputs[0].links): L.remove(l)
    L.new(v2.outputs[0],vs.inputs[0]); _m[key]=m; return m
def WM(n):
    return dict(
     brick=lambda:brickmat('#7d4a3a','#643629','#8d8478'), brown=lambda:brickmat('#6d5443','#584234','#857c70'), buff=lambda:brickmat('#a08a68','#8b7455','#9a9284'),
     render=lambda:mat('#b9b09b','grime','#978d78',1), board=lambda:mat('#c3c1b6','grime','#a09c8c',1.3), blue=lambda:mat('#7f8f98','grime','#69787f',1.3),
     cream=lambda:mat('#c4b698','stripe','#b7a785',4.0), sage=lambda:mat('#949c84','plain','#868f77',1,.3), white=lambda:mat('#c9c6bc','plain','#b5b1a4',1,.35), kids=lambda:mat('#8fa3b3','plain','#8297a8',1,.3),
     rose=lambda:mat('#b59a8c','stripe','#a98c7d',5.0), tile=lambda:brickmat('#c5cac8','#b9c0be','#8f9694',.2,.2), ktile=lambda:brickmat('#bdb79f','#b0a98f','#8c8676',.125,.125), ochre=lambda:mat('#b39a63','plain','#a58c56',1,.4))[n]()
EXT=['brick','brown','buff','render','board','blue']; INT=['cream','sage','white','kids','rose','tile','ktile','ochre']
def frame_w(it,m=None):
    f=m or mat('#d3d1c8','plain','#aaa79a',1,.3)
    it.box(.1,-.05,.88,.17,.05,2.12,f,.006).box(.83,-.05,.88,.9,.05,2.12,f,.006).box(.1,-.05,2.05,.9,.05,2.12,f,.006).box(.1,-.06,.88,.9,.1,.94,f,.01).box(.47,-.03,.92,.53,.03,2.08,f,.004).box(.17,-.03,1.62,.83,.03,1.67,f,.004)
def wall(mt,kind,v,ext):
    it=Item(f'w_{mt}_{kind}_{"V" if v else "H"}'); it.T=SW if v else Matrix.Identity(4); m=WM(mt); e=.06
    if mt in('board','blue'):
        def panel(x0,x1,z0,z1):
            it.box(x0,-TH,z0,x1,TH-.03,z1,m,0,jit=0); n=15; h=FH/n
            for i in range(n):
                a=max(z0,i*h);b=min(z1,(i+1)*h)
                if b-a>.01: it.add([(x0,TH-.03,a),(x1,TH-.03,a),(x1,TH+.006,a),(x0,TH+.006,a),(x0,TH-.02,b),(x1,TH-.02,b)],[[0,1,2,3],[3,2,5,4]][::1],m)
    else:
        def panel(x0,x1,z0,z1): it.box(x0,-TH,z0,x1,TH,z1,m,0,jit=0)
    if kind=='plain': panel(-e,1+e,0,FH)
    if kind=='win': panel(-e,.1,0,FH);panel(.9,1+e,0,FH);panel(.1,.9,0,.88);panel(.1,.9,2.12,FH); frame_w(it)
    if kind=='door':
        panel(-e,.06,0,FH);panel(.94,1+e,0,FH);panel(.06,.94,2.06,FH); f=mat('#cfccc2','plain','#aaa79a',1,.3)
        for a,b in((.02,.09),(.91,.98)): it.box(a,-.085,0,b,.085,2.06,f,.006)
        it.box(.02,-.085,2.03,.98,.085,2.11,f,.006)
    if ext and kind=='win':
        l=mat('#a9a290','plain','#8d8674'); it.box(.04,.02,.8,.96,.13,.88,l,.01); 
        if mt in('brick','brown','buff'): it.box(.05,.0,2.12,.95,.083,2.3,mat('#a99f8c','plain','#8d8674'),.006)
    if not ext:
        s=mat('#d0cec4','plain','#aaa79a',1,.25)
        for a,b in ([(-e,1+e)] if kind!='door' else [(-e,.02),(.98,1+e)]): it.box(a,TH-.01,0,b,TH+.018,.11,s,.004)
        if mt=='ktile' : it.box(-e if kind!='door' else 0,TH-.01,1.42,(1+e) if kind=='plain' else .02,TH+.012,1.46,mat('#8f7f5a'),.003)
    if ext: 
        if kind!='door': it.box(-e,TH-.01,0,1+e,TH+.015,.16,mat('#6a655c','grime','#55514a',2),.004)
    return it
def caps():
    c=mat('#4a4540','plain','#38342f'); o=[]
    for v in(0,1):
        it=Item('cap_'+'HV'[v]); it.T=SW if v else Matrix.Identity(4); it.box(-.068,-.07,-.01,1.068,.07,0,c,0); o.append(it)
        g=Item('glass_'+'HV'[v]); g.T=it.T; g.box(.15,-.01,.93,.85,.01,2.07,mat('#5a666b','plain','#454f54'),0); o.append(g)
        for side in(0,1):
            q=Item(f'curt{side}_'+'HV'[v]); q.T=it.T; y=.12*(1 if side else -1); w=mat('#c9c4b8','fabric','#8f8a80',1,.6,paint=True)
            for a,b in((.02,.27),(.73,.98)):
                n=9; V=[];F=[]
                for i in range(n+1):
                    x=a+(b-a)*i/n; yy=y+.022*math.sin(i*1.9)
                    V+=[(x,yy,.78),(x,yy*1+.0,2.2)]
                for i in range(n): F+=[[2*i,2*i+1,2*i+3,2*i+2]] if 1 else 0
                q.add(V,F,w,True); q.add(V,[f[::-1] for f in F],w,True)
            q.tube((0,y,2.21),(1,y,2.21),.014,mat('#4a4038')); o.append(q)
            p=Item(f'plank{side}_'+'HV'[v]); p.T=it.T; y=.1*(1 if side else -1)
            for i,(z,t) in enumerate(((1.0,.05),(1.27,-.07),(1.52,.03),(1.8,-.04),(2.02,.05))):
                T=Matrix.Translation((.5,y+.012*(i%2),z))@Matrix.Rotation(t,4,'Y'); p.box(-.55,-.014,-.09,.55,.014,.09,mat(['#8a7454','#75614a','#967f5c'][i%3],'wood',['#5c4a34','#4d3e2d','#6b583c'][i%3]),.004,T=T)
            o.append(p)
        # door leaves, hinged at x=.08
        for nm,ang in(('closed',0),('open',78)):
            for ext in(0,1):
                d=Item(f'{"front" if ext else "door"}_{nm}_'+'HV'[v]); d.T=it.T@Matrix.Translation((.09,0,0))@Matrix.Rotation(math.radians(-ang),4,'Z')
                w=mat('#cfcdc6' if ext else '#c4c0b4','plain','#a5a196',1,.3,paint=bool(ext)); d.box(0,-.022,.01,.82,.022,2.03,w,.005)
                for z0,z1 in((.18,.85),(1.0,1.9)):
                    for x0,x1 in((.1,.37),(.45,.72)):
                        mm=w if not(ext and z0>.9) else mat('#4d5a60','plain','#39444a'); d.box(x0,.012,z0,x1,.03,z1,mm,.01); d.box(x0,-.03,z0,x1,-.012,z1,mm,.01)
                b=mat('#8a7a4a'); d.ball(.76,.05,1.02,.022,.022,.022,b,2).ball(.76,-.05,1.02,.022,.022,.022,b,2)
                if ext: d.box(.33,.02,.92,.5,.034,.96,b,.004)
                o.append(d)
    return o
PT=math.radians(41); OV=.35
def roof(depth,kind,v):
    """slope strip facing +y, ridge at y=0 (z=0 is wall-plate height)."""
    it=Item(f'roof_{kind}_{depth}_'+'SE'[v]); it.T=SW if v else Matrix.Identity(4)
    c={'red':('#6e4c3e','#573b31'),'slate':('#5a5d61','#474a4f'),'brown':('#5f5147','#4b4039')}[kind]
    h=depth/2*math.tan(PT); L=(depth/2+OV)/math.cos(PT); n=round(L/.27); e=L/n
    B=Matrix.Translation((0,0,h))@Matrix.Rotation(-PT,4,'X'); it2=it
    base=mat(c[1],'plain',None,2,.5); it.box(0,0,-.12,1,L,-.02,base,0,T=B)
    rr=random.Random(5)
    ms=[mat(c[0],'grime',c[1],1+i*.17) for i in range(4)]
    w=.25 if kind!='slate' else .25
    for j in range(n):
        off=(j%2)*.5*w if kind=='slate' else 0
        for i in range(int(1/w)+(1 if off else 0)):
            x0=max(0,i*w-off); x1=min(1,(i+1)*w-off); t=.028 if kind!='slate' else .014
            T=B@Matrix.Translation((0,j*e,rr.uniform(-.003,.003)))@Matrix.Rotation(-t*1.1/e,4,'X')
            it.box(x0+.002,-.02,0,x1-.002,e+.02,t,rr.choice(ms),.006 if kind!='slate' else .003,T=T)
            if kind!='slate': it.tube(T@Vector((x0+.03,0,t)),T@Vector((x0+.03,e+.02,t)),.022,rr.choice(ms),6)
    it.tube((0,0,h+.02),(1,0,h+.02),.1,ms[0],12)
    ye=depth/2+OV; ze=-OV*math.tan(PT); g=mat('#3a3a3a','plain','#2a2a2a'); it.tube((0,ye+.04,ze-.02),(1,ye+.04,ze-.02),.055,g,8); it.box(0,ye-.05,ze-.17,1,ye,ze-.02,mat('#c0bdb2','grime','#9b978a'),.004)
    return it
def verge(depth,kind,v,s):
    """white bargeboard closing the strip end: s=1 at far end"""
    it=Item(f'verge_{depth}_'+'SE'[v]); it.T=SW if v else Matrix.Identity(4); h=depth/2*math.tan(PT); L=(depth/2+OV)/math.cos(PT); w=mat('#c0bdb2','grime','#9b978a')
    for sg in(1,-1):
        B=Matrix.Translation((0,0,h))@(Matrix.Diagonal((1,sg,1,1)))@Matrix.Rotation(-PT,4,'X'); it.box(-.03,0,-.2,.02,L,.02,w,.004,T=B)
    return it
def gable(mt,depth,v):
    """triangular wall facing +x (v=0) for a ridge running along x; origin at ridge line, z=0 plate"""
    it=Item(f'gable_{mt}_{depth}_'+'ES'[v]); it.T=SW if v else Matrix.Identity(4); m=WM(mt); h=depth/2*math.tan(PT); d=depth/2+.07
    P=[(TH,-d,0),(TH,d,0),(TH,0,h)]; Q=[(-TH,y,z) for _,y,z in P]; U=lambda p:(p[1]+40,0,p[2]+(FH*2)%.156)
    it.add(P+Q,[[0,1,2],[5,4,3],[1,0,3,4]],m,uvw=[U(p) for p in P+Q])
    if mt in('board','blue'):
        k=int(h/(FH/15))
        for i in range(k):
            z=i*FH/15; w=d*(1-z/h)-.03; w2=d*(1-(z+FH/15)/h)-.03
            if w2>0: it.add([(TH+.03,-w,z),(TH+.03,w,z),(TH+.004,w2,z+FH/15),(TH+.004,-w2,z+FH/15),(TH,-w,z),(TH,w,z)],[[0,1,2,3],[4,5,1,0]],m,uvw=[(-w,z,i),(w,z,i),(w2,z,i),(-w2,z,i),(-w,z,i),(w,z,i)])
    it.box(TH,-.22,h*.42,TH+.03,.22,h*.42+.34,mat('#c0bdb2'),.01); 
    for i in range(5): it.box(TH+.03,-.18,h*.42+.04+i*.055,TH+.04,.18,h*.42+.07+i*.055,mat('#6d6a62'),0)
    return it
def chimney(mt):
    it=Item('chimney_'+mt); m=WM(mt); it.box(-.32,-.42,-.9,.32,.42,1.05,m,0,jit=0); it.box(-.37,-.47,.85,.37,.47,.97,m,.01,jit=0).box(-.3,-.4,1.05,.3,.4,1.1,mat('#77736a','grime'),.02)
    for y in(-.2,.2): it.cyl(0,y,1.08,1.45,.11,mat('#8a5a42','grime','#5f4030'),.09).cyl(0,y,1.4,1.46,.105,mat('#6f4634'))
    return it
def porch(kind):
    it=Item('porch_'+kind); w=mat('#c0bdb2','grime','#9b978a'); c={'red':'#6e4c3e','slate':'#5a5d61','brown':'#5f5147'}[kind]
    T=Matrix.Translation((0,.07,2.75))@Matrix.Rotation(-.45,4,'X'); 
    for j in range(4):
        for i in range(7): it.box(-.85+i*.243,j*.24,0,-.85+i*.243+.238,j*.24+.27,.03,mat(c,'grime',None,1+.2*((i+j)%3)),.005,T=T@Matrix.Rotation(-.03,4,'X'))
    it.box(-.85,.07,2.28,.85,.95,2.38,w,.01)
    for x in(-.75,.75): it.tube((x,.1,1.9),(x,.82,2.3),.035,w); it.box(x-.04,.07,1.8,x+.04,.13,2.4,w,.005)
    return it
def allbuild():
    o=[]
    for m in EXT+INT:
        for k in('plain','win','door'):
            for v in(0,1): o.append(wall(m,k,v,m in EXT))
    o+=caps()
    for k in('red','slate','brown'):
        for v in(0,1): o.append(roof(8,k,v))
        o.append(porch(k))
    for v in(0,1):
        o.append(verge(8,'red',v,1))
        for m in EXT: o.append(gable(m,8,v))
    for m in('brick','brown','buff'): o.append(chimney(m))
    return o
if __name__=='__main__':
    reset(); o=render(allbuild(),40,tag='build'); save(o,'out/build.pkl'); view.sheet(o,'/tmp/build.png',2000,1); print(sum(s['a'].size for s in o)/1e6)
