"""What a player builds with their own hands: plank fence, gate, barricade, and a log cabin in pieces. Also the stump a tree leaves."""
from hold import *
LOG=['#6b5236','#5d472f','#775c3e','#543f2a']; END='#b08d5e'
def logx(it,x0,x1,y,z,r,c,ends=False):
    it.tube((x0,y,z),(x1,y,z),r,mat(c,'wood'))
    if ends:
        for x in(x0,x1): it.tube((x-.006,y,z),(x+.006,y,z),r*.93,mat(END,'wood'))
def fence(it):
    r=random.Random(31); [it.box(x-.045,-.0,0,x+.045,.09,1.78+r.uniform(0,.06),mat('#4f3f2b','wood'),.006) for x in(-.46,.46)]; boards(it,r,-.5,.5,1.52,1.78); [it.box(-.5,.018,z,.5,.05,z+.1,mat(W1[1],'wood'),.004) for z in(.38,1.2)]
def barr(it):
    r=random.Random(12); m=mat('#5c4a33','wood')
    for x in(-.42,-.14,.14,.42):
        y=r.uniform(-.03,.03); it.tube((x,y+.3,0),(x+r.uniform(-.05,.05),y-.3,1.0+r.uniform(0,.14)),.036,mat(r.choice(LOG),'wood')); 
    for x in(-.38,.38): it.tube((x,-.26,0),(x,.14,.86),.03,m)
    for z,y,t in((.34,.1,.03),(.62,-.06,-.04)): it.add([(-.5,y-.02,z-t),(.5,y-.02,z+t),(.5,y-.02,z+t+.15),(-.5,y-.02,z-t+.15),(-.5,y+.02,z-t),(.5,y+.02,z+t),(.5,y+.02,z+t+.15),(-.5,y+.02,z-t+.15)],[(0,1,2,3),(7,6,5,4),(3,2,6,7),(0,4,5,1),(1,5,6,2),(0,3,7,4)],mat(W1[2 if t>0 else 4],'wood'))
def gposts(it,h=2.0): [it.box(x-.05,-.055,0,x+.05,.055,h,mat('#4f3f2b','wood'),.007) for x in(-.46,.46)]
def leaf(it,h,f):
    r=random.Random(4); w=.82
    for k in range(5): p=k*w/5; it.add([f(a,d,z) for z in(.06,h) for a,d in((p+.004,-.018),(p+w/5-.004,-.018),(p+w/5-.004,.018),(p+.004,.018))],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)],mat(W1[k%5],'wood'))
    for z in(.32,h-.38): it.add([f(a,d,q) for q in(z,z+.11) for a,d in((.02,-.05),(w-.02,-.05),(w-.02,-.018),(.02,-.018))],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)],mat('#574630','wood'))
    it.add([f(a,-.052,q) for a,q in((.05,.4),(.15,.4),(w-.05,h-.34),(w-.15,h-.34))],[(0,1,2,3),(3,2,1,0)],mat('#574630','wood'))
shut_=lambda a,d,z:(-.41+a,d,z)
open_=lambda a,d,z:(-.41+d,a*.98+.03,z)
def gc(it): gposts(it); leaf(it,1.75,shut_)
def go(it): gposts(it); leaf(it,1.75,open_)
def wall(it,h=2.0):
    n=9; 
    for k in range(n): z=.115+k*.222; logx(it,-.5,.5,0,z,.118,LOG[(k*5+1)%4])
def ldoor(it,f):
    for k in range(9):
        z=.115+k*.222
        if k>7: logx(it,-.5,.5,0,z,.118,LOG[(k*5+1)%4])
    [it.box(x-.05,-.12,0,x+.05,.12,1.8,mat('#4a3a27','wood'),.008) for x in(-.45,.45)]; leaf(it,1.72,f)
def lc(it): ldoor(it,shut_)
def lo(it): ldoor(it,open_)
def win(it):
    for k in range(9):
        z=.115+k*.222; c=LOG[(k*5+1)%4]
        if k in(4,5,6): logx(it,-.5,-.36,0,z,.118,c); logx(it,.36,.5,0,z,.118,c)
        else: logx(it,-.5,.5,0,z,.118,c)
    m=mat('#4a3a27','wood'); [it.box(x-.03,-.13,.86,x+.03,.13,1.68,m,.005) for x in(-.35,.35)]; it.box(-.38,-.14,.86,.38,.14,.92,m,.005); it.box(-.38,-.14,1.62,.38,.14,1.68,m,.005); it.box(-.02,-.02,.9,.02,.02,1.64,m,.003)
def found(it):
    r=random.Random(5); [it.box(-.99+k*.198+.004,-.98,.03,-.99+k*.198+.194,.98,.07,mat(r.choice(W1),'wood'),.002) for k in range(10)]
    for y in(-.96,.96): it.tube((-1,y,.035),(1,y,.035),.05,mat(LOG[1],'wood'))
    for x in(-.96,.96): it.tube((x,-1,.035),(x,1,.035),.05,mat(LOG[2],'wood'))
def ceil(it):
    r=random.Random(9)
    for y in(-.8,0,.8): it.tube((-1.04,y,2.03),(1.04,y,2.03),.055,mat(LOG[1],'wood'))
    for k in range(10): it.box(-1.03+k*.206+.004,-1.04+r.uniform(-.03,.02),2.08,-1.03+k*.206+.202,1.04+r.uniform(-.02,.03),2.125,mat(r.choice(['#5c4c38','#6b5941','#514331','#75624a']),'wood'),.003)
    for x in(-.62,.55): it.tube((x,-1.02,2.15),(x+.04,1.02,2.15),.03,mat(LOG[2],'wood'))
def bed(it):
    t=mat('#5b6b52','fabric'); it.box(-.42,-.95,.03,.42,.95,.16,mat('#8a7350','fabric'),.03); it.box(-.40,-.93,.16,.40,.45,.24,t,.04); it.box(-.30,.52,.16,.30,.88,.27,mat('#c9c2ae','fabric'),.05)
def crate(it):
    m=mat('#8a7048','wood'); 
    for k in range(4): it.box(-.36,-.26,.02+k*.125,.36,.26,.02+k*.125+.118,mat(W1[k],'wood'),.004)
    for x in(-.36,.3): it.box(x,-.28,0,x+.06,-.26,.54,mat(W1[1],'wood'),.003); 
    it.box(-.38,-.28,.52,.38,.28,.56,m,.005)
def stump(it):
    it.cyl(0,0,0,.34,.21,mat('#5a4a38','wood'),n=20); it.cyl(0,0,.34,.355,.195,mat(END,'wood'),n=20); it.cyl(0,0,.355,.357,.11,mat('#96744a','wood'),n=16); r=random.Random(3)
    for k in range(6): a=k*1.05+r.uniform(-.2,.2); it.tube((math.cos(a)*.17,math.sin(a)*.17,.12),(math.cos(a)*.4,math.sin(a)*.4,.0),.05,mat('#54453a','wood'))
    for k in range(14): a=r.uniform(0,6.28); d=r.uniform(.35,.75); it.box(math.cos(a)*d-.03,math.sin(a)*d-.02,0,math.cos(a)*d+.03,math.sin(a)*d+.02,.02,mat(END,'wood'))
if __name__=='__main__':
    import view
    reset(); L=[]
    for n,f,a in(('yfence',fence,(0,1)),('ybarr',barr,(0,1)),('ygateC',gc,(0,1)),('ygateO',go,(0,1)),('ylog',wall,(0,1)),('yldoorC',lc,(0,1)),('yldoorO',lo,(0,1)),('ywin',win,(0,1)),('yfound',found,(0,1)),('yceil',ceil,(0,1)),('ybed',bed,(0,1)),('ycrate',crate,(0,)),('ystump',stump,(0,))): L+=mk(n,f,a)
    R=render(L,40,W=1800,tag='own')
    for q in R:
        for a,b in(('ygateC','ygate_closed'),('ygateO','ygate_open'),('yldoorC','yldoor_closed'),('yldoorO','yldoor_open')):
            if q['name'].startswith(a): q['name']=b+'_'+'HV'[int(q['name'][-1])]
    P=pickle.load(open('../out/civic.pkl','rb')); N={q['name'] for q in R}; P=[q for q in P if q['name'] not in N]+R; save(P,'../out/civic.pkl'); view.sheet(R,'/tmp/own.png',1500,1); print(sorted(N))
