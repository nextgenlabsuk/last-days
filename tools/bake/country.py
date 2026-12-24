"""Countryside: fingerposts, dry stone walls, field gates, bales, a tractor, a trough and a log pile."""
from props import *
from civic import text
import pickle
def wall(it):
    r=random.Random(5); it.box(-.5,-.17,0,.5,.17,.9,mat('#4e4a42','grime','#3a372f',4),0)
    c=[mat(h,'grime',k,4) for h,k in(('#8b8677','#6a6558'),('#7c776a','#5d594e'),('#99927f','#767060'),('#6f6b60','#524f46'))]; z=0
    for row in range(7):
        h=r.uniform(.11,.15); x=-.5-r.uniform(0,.12)
        while x<.5:
            w=r.uniform(.15,.34); a,b=max(x,-.5),min(x+w,.5); x+=w
            if b-a>.04: d=.22-row*.008+r.uniform(-.02,.02); it.box(a+.006,-d,z+.005,b-.006,d,z+h-.005,r.choice(c),.018,2)
        z+=h
    x=-.5
    while x<.49: w=min(r.uniform(.09,.15),.5-x); it.box(x+.004,-.20,z-.01,x+w-.004,.20,z+r.uniform(.13,.2),r.choice(c),.025,2); x+=w
def gate(it):
    m=mat('#8b8f8a','grime','#6b6e69',3); p=mat('#6b5842','wood','#4d3e2d')
    for x in(-1.55,1.55): it.box(x-.09,-.09,0,x+.09,.09,1.35,p,.02)
    for z in(.22,.42,.62,.85,1.12): it.tube((-1.42,0,z),(1.42,0,z),.022,m,8)
    for x in(-1.42,0,1.42): it.tube((x,0,.2),(x,0,1.14),.025,m,8)
    it.tube((-1.42,0,.22),(0,0,1.12),.018,m,6).tube((0,0,.22),(1.42,0,1.12),.018,m,6)
def bale(it):
    a=mat('#b39a5c','wood','#8a7340',1.6); b=mat('#a48b50','grime','#7c6738',9); T=Matrix.Translation((-.6,0,.64))@Matrix.Rotation(math.pi/2,4,'Y')
    it.cyl(0,0,0,1.2,.64,a,n=36,T=T).cyl(0,0,-.012,1.212,.60,b,n=36,T=T).cyl(0,0,-.018,1.218,.34,a,n=30,T=T).cyl(0,0,-.022,1.222,.12,b,n=20,T=T)
    r=random.Random(3); [it.tube((x,y,.01),(x+r.uniform(-.2,.2),y+r.uniform(-.2,.2),.02),.006,a,4) for x,y in [(r.uniform(-.9,.9),r.uniform(-.8,.8)) for _ in range(60)]]
def tractor(it):
    R=mat('#7d2f26','grime','#5d231d',3); K=M('blk'); W=mat('#b5a15a','grime','#8d7c42',3); G=mat('#35434a','plain','#4b5b63',1,.4); D=mat('#3a3a38','grime','#292927',4)
    it.box(-.35,-.32,.75,1.75,.32,1.35,R,.06,3).box(1.72,-.26,.8,1.79,.26,1.28,K,.01).box(-.3,-.25,.55,1.7,.25,.8,D,.03)
    it.box(-1.5,-.62,.72,-.3,.62,1.0,R,.05,2).box(-1.35,-.52,1.0,-.35,.52,1.95,G,.02).box(-1.48,-.64,1.95,-.25,.64,2.06,R,.03,2)
    for x in(-1.38,-.36):
        for y in(-.54,.54): it.box(x-.035,y-.035,1.0,x+.035,y+.035,1.96,K,.01)
    it.tube((1.0,.2,1.35),(1.0,.2,1.95),.035,K)
    def wheel(x,y,r,w):
        T=Matrix.Translation((x,y,r))@Matrix.Rotation(math.pi/2,4,'X'); it.cyl(0,0,-w/2,w/2,r,K,n=32,T=T).cyl(0,0,-w/2-.012,w/2+.012,r*.55,W,n=28,T=T).cyl(0,0,-w/2-.03,w/2+.03,r*.18,D,n=16,T=T)
        for i in range(20): a=i*math.pi/10; it.box(-.05,-w/2+.02,r-.03,.05,w/2-.02,r+.035,K,.006,T=Matrix.Translation((x,y,r))@Matrix.Rotation(a,4,'Y'))
    for y in(-.78,.78): wheel(-.95,y,.78,.38)
    for y in(-.62,.62): wheel(1.3,y,.46,.26)
def trough(it):
    s=mat('#8b8677','grime','#66614f',4); it.box(-.8,-.32,.0,.8,.32,.1,s,.03).box(-.8,-.32,.1,.8,-.22,.52,s,.03,2).box(-.8,.22,.1,.8,.32,.52,s,.03,2).box(-.8,-.24,.1,-.68,.24,.52,s,.03,2).box(.68,-.24,.1,.8,.24,.52,s,.03,2).box(-.7,-.24,.38,.7,.24,.42,mat('#3a4644','plain','#55625f',1,.5),0)
def logs(it):
    b=mat('#5a4735','wood','#3f3124'); c=mat('#b0905f','grime','#8c6f46',8); r=random.Random(7)
    for row in range(5):
        for i in range(7-row): x=-.78+i*.26+row*.13; R=r.uniform(.105,.13); T=Matrix.Translation((x,0,.13+row*.225))@Matrix.Rotation(math.pi/2,4,'X'); L=r.uniform(.46,.54); it.cyl(0,0,-L,L,R,b,n=14,T=T).cyl(0,0,-L-.006,L+.006,R*.88,c,n=14,T=T)
def post(name,east):
    def f(it):
        w=mat('#d2cfc4','plain','#aba89c',1,.3); k=M('blk'); it.cyl(0,0,0,2.75,.055,w,n=16).cyl(0,0,0,.35,.075,k,n=16).ball(0,0,2.78,.08,.08,.08,w,2)
        for (s,d,z) in name:
            L=.30+.105*len(s); a,b=(.03,L) if d>0 else (-L,-.03); it.box(a,-.02,z,b,.02,z+.26,w,.006)
            p=b if d>0 else a; it.add([(p,-.02,z-.02),(p,.02,z-.02),(p,-.02,z+.28),(p,.02,z+.28),(p+.17*d,-.02,z+.13),(p+.17*d,.02,z+.13)],[(1,5,3),(0,2,4),(0,4,5,1),(4,2,3,5),(0,1,3,2)],w)
            text(it,s,(a+b)/2,z+.06,.15,k,.024,.006)
    return f
SG={'signA':[('HARROWBY 6',1,2.32)],'signB':[('KIRKFIELD 9',1,2.32)],'signC':[('MILL FARM',1,2.32)],'signD':[('HARROWBY 4',1,2.40),('MILL LANE 1',-1,2.05)],'signE':[('KIRKFIELD 7',1,2.40),('RIVERSIDE',-1,2.05)]}
if __name__=='__main__':
    import view
    reset(); L=[]
    for n,f,r in(('drywall',wall,(0,1)),('gatew',gate,(0,1)),('bale',bale,(0,1)),('tractor',tractor,(0,1)),('trough',trough,(0,)),('logs',logs,(0,))): L+=mk(n,f,r)
    for n,q in SG.items(): L+=mk(n,post(q,1),(0,))
    R=render(L,40,W=1800,tag='ctry'); P=pickle.load(open('../out/civic.pkl','rb')); N={q['name'] for q in R}; P=[q for q in P if q['name'] not in N]+R; save(P,'../out/civic.pkl'); view.sheet(R,'/tmp/country.png',1300,1.4); print(N)
