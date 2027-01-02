"""Forts and the works inside them, for the 3D view: walls of scrap, a gate, a lookout tower, a radio mast, rain barrels and a sick bay."""
from props import *
W1=['#7a6248','#6e5740','#836a4e','#71593f','#8a7454','#5f4b36']
def boards(it,r,x0,x1,h0,h1,y=0,**k):
    """upright planks side by side, each a slightly different length"""
    n=max(1,round((x1-x0)/.15)); w=(x1-x0)/n
    for i in range(n): it.box(x0+i*w+.004,y-.02,r.uniform(0,.03),x0+(i+1)*w-.004,y+.012,r.uniform(h0,h1),mat(r.choice(W1),'wood'),.004)
def sheet(it,x0,x1,h,c,y=0,z0=0):
    """a length of corrugated sheet standing along x"""
    m=mat(c,'rust','#4a3a2e',1.6); n=max(2,round((x1-x0)/.076)); w=(x1-x0)/n; V=[];F=[]
    for i in range(n*2+1):
        x=x0+i*w/2; yy=y+(.018 if i%2 else -.018); V+=[(x,yy,z0),(x,yy,h)]
    for i in range(n*2): F+=[[2*i,2*i+2,2*i+3,2*i+1]]
    it.add(V,F+[f[::-1] for f in F],m); return it
def pal(k):
    def f(it):
        r=random.Random(20+k); w=[mat(c,'wood',d) for c,d in(('#7a6248','#5b4732'),('#6e5740','#50402e'),('#836a4e','#665039'))]
        if k==0:
            for i in range(7): x=-.5+i/7; it.box(x+.004,-.03,0,x+1/7-.006,.02,r.uniform(1.95,2.25),r.choice(w),.004)
        elif k==1: sheet(it,-.5,.5,2.05,'#7a7d78'); it.box(-.5,.03,1.1,.5,.08,1.2,w[0],.004)
        else:
            for i in range(8): z=.03+i*.25; it.box(-.52,-.03+.015*(i%2),z,.52,.02+.015*(i%2),z+.235,r.choice(w),.004,T=Matrix.Translation((0,0,z))@Matrix.Rotation(r.uniform(-.03,.03),4,'Y')@Matrix.Translation((0,0,-z)))
        it.box(-.54,-.11,0,-.44,-.02,2.1,w[1],.006).box(-.5,-.09,.45,.5,-.03,.54,w[1],.004).box(-.5,-.09,1.6,.5,-.03,1.69,w[1],.004); it.tube((-.49,-.06,1.5),(-.49,-.75,0),.035,w[2],6)
    return f
def hgate(it):
    w=mat('#6e5740','wood','#50402e'); d=mat('#4f3f2b','wood'); m=M('met')
    for x in(-1.1,1.1): it.box(x-.09,-.09,0,x+.09,.09,2.5,d,.01)
    for s in(-1,1):
        for i in range(6): a=s*(.04+i*.165); b=s*(.04+i*.165+.155); it.box(min(a,b),-.03,.06,max(a,b),.02,2.15,w,.004)
        for z in(.4,1.75): it.box(min(s*.03,s*1.0),.02,z,max(s*.03,s*1.0),.07,z+.12,d,.004)
    it.box(-.55,.07,1.08,.55,.12,1.2,d,.006).box(-.06,.06,1.0,.06,.14,1.28,m,.004)
def tower(it):
    d=mat('#5d4a35','wood','#42331f'); w=mat('#7a6248','wood','#5b4732')
    for x in(-.85,.85):
        for y in(-.85,.85): it.tube((x*1.15,y*1.15,0),(x,y,4.6),.07,d,8)
    for a,b in(((-1,-1),(1,-1)),((1,-1),(1,1)),((1,1),(-1,1)),((-1,1),(-1,-1))): it.tube((a[0]*.97,a[1]*.97,.4),(b[0]*.9,b[1]*.9,2.5),.035,d,6).tube((b[0]*.97,b[1]*.97,.4),(a[0]*.9,a[1]*.9,2.5),.035,d,6).box(min(a[0],b[0])*.9-.03,min(a[1],b[1])*.9-.03,3.5,max(a[0],b[0])*.9+.03,max(a[1],b[1])*.9+.03,3.58,d,.004).box(min(a[0],b[0])*.9-.02,min(a[1],b[1])*.9-.02,3.05,max(a[0],b[0])*.9+.02,max(a[1],b[1])*.9+.02,3.4,w,.004)
    for i in range(8): it.box(-.95+i*.24,-.95,2.6,-.95+i*.24+.225,.95,2.66,w,.004)
    sheet(it,-1.15,1.15,2.0,'#6d6f69'); n=len(it.V); k=[i for i in range(n-2*(round(2.3/.076)*2+1),n)]
    for i in k: x,y,z=it.V[i]; it.V[i]=(x,(z-1.0)*1.2,4.75+y-(z-1.0)*.18)
    for i in range(9): it.box(-.25,.98+i*.0,.3+i*.28,.25,1.02,.34+i*.28,d,0)
    for x in(-.25,.25): it.box(x-.02,.97,0,x+.02,1.03,3.0,d,0)
def mast(it):
    m=mat('#8b8f91','rust','#5a5148'); r=mat('#8c3a2c','plain'); P=[(.28*math.cos(a),.28*math.sin(a)) for a in(0,2.094,4.189)]
    for x,y in P: it.tube((x,y,0),(x*.35,y*.35,7.0),.022,m,6)
    for i in range(14):
        z=i*.5; k=1-.65*z/7; q=1-.65*(z+.5)/7
        for j in range(3): a,b=P[j],P[(j+1)%3]; it.tube((a[0]*k,a[1]*k,z),(b[0]*q,b[1]*q,z+.5),.009,r if i//3%2 else m,4)
    it.tube((0,0,6.9),(0,0,7.25),.015,m,6).box(-.32,-.28,0,.32,.28,.06,M('conc'),0).box(.35,-.2,0,.75,.2,.55,mat('#4a5250','plain'),.01)
    for a in(.5,2.6,4.7): it.tube((0,0,5.6),(1.5*math.cos(a),1.5*math.sin(a),0),.006,M('blk'),3)
def butts(it):
    for x,y in((-.42,0),(.42,.05)): b=mat('#3f5a4a','plain','#31473a',1,.3); it.cyl(x,y,0,.9,.33,b,.35,n=18).cyl(x,y,.88,.92,.36,M('blk'),n=18).cyl(x,y,.9,.93,.31,mat('#3b4a50'),n=18); [it.cyl(x,y,z,z+.03,.365,M('blk'),n=18) for z in(.25,.6)]; it.box(x-.03,y+.33,.15,x+.03,y+.4,.2,M('met'),0)
    it.box(-.8,-.42,1.0,.8,-.36,1.06,M('dark'),0); sheet(it,-.8,.8,1.4,'#7a7d78',y=-.38,z0=1.0)
def ward(it):
    c=mat('#b9b6a8','fabric','#9a978a',1,.4); d=mat('#5d4a35','wood'); r=mat('#8c2a22','plain')
    for x in(-1.1,1.1):
        for y in(-.8,.8): it.box(x-.03,y-.03,0,x+.03,y+.03,1.75,d,0)
        it.box(x-.03,-.03,0,x+.03,.03,2.25,d,0)
    it.add([(-1.2,-.95,1.7),(1.2,-.95,1.7),(1.2,0,2.28),(-1.2,0,2.28),(1.2,.95,1.7),(-1.2,.95,1.7)],[[0,1,2,3],[3,2,1,0],[3,2,4,5],[5,4,2,3]],c); it.add([(-1.12,-.82,.1),(1.12,-.82,.1),(1.12,-.82,1.72),(-1.12,-.82,1.72)],[[0,1,2,3],[3,2,1,0]],c)
    it.box(-.9,-.45,.3,.9,.2,.42,mat('#8a8f88','fabric'),.03,2).box(-.9,-.45,.42,-.5,.2,.52,c,.03,2); [it.box(x-.02,y-.02,0,x+.02,y+.02,.32,M('met'),0) for x in(-.85,.85) for y in(-.4,.15)]
    it.box(-.07,-.86,.8,.07,-.84,1.3,r,0).box(-.25,-.86,.98,.25,-.84,1.12,r,0).box(.55,.45,0,1.0,.75,.5,mat('#7a6248','wood'),.006)
def chute(it):
    a=mat('#8f8f7c','fabric'); b=mat('#6f7462','fabric'); R_=1.5; n=12
    for i in range(n):
        t=i*2*math.pi/n;u=(i+1)*2*math.pi/n; L=[(R_*math.sin(p),3.0+1.0*math.cos(p)) for p in(0,.5,1.0,1.45)]
        for (r0,z0),(r1,z1) in zip(L,L[1:]): q=[(r0*math.cos(t),r0*math.sin(t),z0),(r1*math.cos(t),r1*math.sin(t),z1),(r1*math.cos(u),r1*math.sin(u),z1),(r0*math.cos(u),r0*math.sin(u),z0)]; it.add(q,[[0,1,2,3],[3,2,1,0]],a if i%2 else b)
        it.tube((L[-1][0]*math.cos(t),L[-1][0]*math.sin(t),L[-1][1]),(.12*math.cos(t),.12*math.sin(t),.7),.006,M('blk'),3)
def torch(it):
    it.cyl(0,0,0,1.6,.03,mat('#54402b','wood'),.026).cyl(0,0,1.5,1.72,.055,mat('#2b221b','fabric'),.065); it.tube((-.14,0,0),(0,0,.3),.02,mat('#54402b','wood'),5)
def holds():
    o=[]; a=lambda *x:o.extend(mk(*x)); A4=(0,1,2,3)
    for i,k in enumerate('ABC'): a('pal'+k,pal(i),A4)
    for n,f in(('hgate',hgate),('tower',tower),('mast',mast),('butts',butts),('ward',ward),('chute',chute),('torch',torch)): a(n,f)
    return o
