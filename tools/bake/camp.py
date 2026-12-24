from props import *
import pickle,random
def grave(it):
    s=mat('#4a3a2a','grime','#33271b',6); r=random.Random(4)
    it.box(-.95,-.34,0,.75,.34,.10,s,.05,3).box(-.8,-.24,.08,.6,.24,.19,s,.06,3)
    for i in range(26): x,y=r.uniform(-.85,.65),r.uniform(-.3,.3); it.ball(x,y,.15-abs(y)*.2,r.uniform(.03,.07),r.uniform(.03,.06),r.uniform(.02,.05),s,2,.3,i)
    w=mat('#7a5b3a','wood') if False else M('oak'); it.box(.78,-.035,0,.84,.035,.86,w,.006).box(.785,-.24,.55,.835,.24,.62,w,.006)
def bedroll(it):
    a=mat('#5b6b58','fabric'); b=mat('#7d6a52','fabric'); it.box(-.95,-.33,0,.95,.33,.05,b,.03,3).box(-.95,-.31,.04,.35,.31,.095,a,.035,3).box(.56,-.24,.04,.9,.24,.14,mat('#b6b0a0','fabric'),.05,3)
def plot(it):
    s=mat('#3b2c1f','grime','#2a1f16',7); it.box(-.95,-.62,0,.95,.62,.10,s,.03,2)
    for y in(-.4,0,.4): it.box(-.88,y-.12,.08,.88,y+.12,.17,s,.05,2)
def crops(it):
    plot(it); 
    for y in(-.4,0,.4):
        for i in range(6): leaves(it,-.74+i*.3,y,.27,.13,.12,16,.10,['#4f6b32','#5f7d3a','#3f5a2a'],int(i*7+y*10+9))
def fire(it):
    st=mat('#6b6761','grime','#4d4a45',5); r=random.Random(2)
    for i in range(10): a=i*.628; it.ball(.36*math.cos(a),.36*math.sin(a),.06,.10,.08,.07,st,2,.25,i)
    k=mat('#241d18','grime','#15110e',6)
    for i in range(5): a=i*1.25; it.box(-.28*math.cos(a)-.03,-.28*math.sin(a)-.03,.03+i*.03,.28*math.cos(a)+.03,.28*math.sin(a)+.03,.09+i*.03,k,.01)
if __name__=='__main__':
    reset(); L=[]
    for n,f,r in(('grave',grave,(0,1)),('bedroll',bedroll,(0,1,2,3)),('plot',plot,(0,)),('crops',crops,(0,)),('firepit',fire,(0,))): q=mk(n,f,r); L+=q if isinstance(q,list) else [q]
    R=render(L,40,W=1500,tag='camp'); P=pickle.load(open('out/civic.pkl','rb')); N={q['name'] for q in R}; P=[q for q in P if q['name'] not in N]+R; save(P,'out/civic.pkl'); view.sheet(R,'/tmp/camp.png',1300,2); print(N)
