"""Wheat in the big fields, from shoots to stubble, and the tractor from all four sides."""
from props import *
from country import tractor
import pickle
def wheat(seed,h,cols,ear=None,n=230,lean=.10):
    def f(it):
        r=random.Random(seed); C=[mat(c,'plain',c,1,.8) for c in cols]; E=[mat(c,'plain',c,1,.8) for c in (ear or [])]
        for i in range(n):
            x=r.uniform(-.52,.52); y=-.375+.25*r.randrange(4)+r.gauss(0,.030); H=h*r.uniform(.78,1.1); a=r.uniform(0,6.283); L=h*lean*r.uniform(.2,1.3); dx,dy=math.cos(a)*L,math.sin(a)*L; w=.007+.005*min(1,h); b=r.uniform(0,3.14); ux,uy=math.cos(b)*w,math.sin(b)*w; m=r.choice(C)
            it.add([(x-ux,y-uy,0),(x+ux,y+uy,0),(x+dx*.4+ux*.8,y+dy*.4+uy*.8,H*.6),(x+dx*.4-ux*.8,y+dy*.4-uy*.8,H*.6),(x+dx,y+dy,H)],[(0,1,2,3),(3,2,4)],m)
            if E: # a nodding ear
                e=r.choice(E); q=.018; z=H; k=(dx*.35,dy*.35)
                it.add([(x+dx-q,y+dy,z-.02),(x+dx+q,y+dy,z-.02),(x+dx+q+k[0]*.6,y+dy+k[1]*.6,z+.07),(x+dx-q+k[0]*.6,y+dy+k[1]*.6,z+.07),(x+dx+k[0],y+dy+k[1],z+.13),(x+dx,y+dy-q,z-.02),(x+dx,y+dy+q,z-.02),(x+dx+k[0]*.6,y+dy+q+k[1]*.6,z+.07),(x+dx+k[0]*.6,y+dy-q+k[1]*.6,z+.07)],[(0,1,2,3),(3,2,4),(5,6,7,8),(8,7,4)],e)
            if ear is None and h>.3 and i%2==0:
                a=r.uniform(0,6.28); s=.16*h/.6; it.add([(x,y,H*.35),(x+math.cos(a)*s*.6,y+math.sin(a)*s*.6,H*.35+s*.8),(x+math.cos(a)*s*1.3,y+math.sin(a)*s*1.3,H*.35+s*.55),(x+.012,y+.012,H*.42)],[(0,1,2,3)],m)
    return f
G0=['#5f8a3a','#6f9a45','#4f7a33']; G1=['#5b7f38','#6b9040','#7a9a4a','#4c6e30']; Y=['#b89a50','#c9ab5e','#a98a45','#d2b96f']; EA=['#cfae5a','#dcc078','#bd9a48']; ST=['#a58c55','#b59b62','#8f7846']
if __name__=='__main__':
    import view
    reset(); L=[]
    for n,f in(('wheat0',wheat(1,.15,G0,n=150)),('wheat1',wheat(2,.58,G1,n=230)),('wheat2',wheat(3,.60,G1,n=230)),('wheat3',wheat(4,.86,Y,EA,250,.16)),('wheat4',wheat(5,.84,Y,EA,250,.18)),('wheat5',wheat(6,.13,ST,n=170,lean=.05))): L+=mk(n,f,(0,))
    L+=mk('tractor',tractor,(0,1,2,3))
    R=render(L,40,W=1800,tag='farm'); P=pickle.load(open('../out/civic.pkl','rb')); N={q['name'] for q in R}; P=[q for q in P if q['name'] not in N]+R; save(P,'../out/civic.pkl'); view.sheet(R,'/tmp/farm.png',1300,1.6); print(N)
