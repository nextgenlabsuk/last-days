"""Furniture, garden and street props. Modelled centred on origin, front facing +y (screen down-left)."""
from core import *
import view,sys
R=random.Random(3)
def rot(k): return Matrix.Rotation(-math.pi/2*k,4,'Z')
def mk(name,fn,rots=(0,),**meta):
    o=[]
    for k in rots:
        it=Item(f'{name}_{k}',**meta); it.T=rot(k); fn(it); o.append(it)
    return o
# palette
def M(n):
    return {'oak':lambda:mat('#8d6b45','wood','#6d5033'),'pine':lambda:mat('#a88a5f','wood','#8c6e48'),'dark':lambda:mat('#4f3928','wood','#3a291c'),'white':lambda:mat('#c8c5bb','plain','#a9a598',1,.3),
     'met':lambda:mat('#8b8f91','plain','#6d7173',1,.3),'blk':lambda:mat('#26262a','plain','#1b1b1e'),'chrome':lambda:mat('#a9aeb0','plain','#83888b',2,.5),'cer':lambda:mat('#d0d1cb','plain','#b9bab3',1,.25),
     'work':lambda:mat('#5d564c','grime','#4a443b',3),'scr':lambda:mat('#15181c','plain','#1d2228',1,.4),'conc':lambda:mat('#8c897f','grime','#737067',1.5),'leaf':lambda:mat('#4a5a34','plain','#34421f',3,.7),'soil':lambda:mat('#4a3a2a','grime','#35291d',3)}[n]()
def legs(it,x,y,h,m,r=.03,ins=.06):
    for a in(-1,1):
        for b in(-1,1): it.box(a*(x-ins)-r,b*(y-ins)-r,0,a*(x-ins)+r,b*(y-ins)+r,h,m,.004)
def sofa(w,c):
    def f(it):
        m=mat(c,'fabric',None,1,.5); h=w/2; it.box(-h,-.42,.1,h,.42,.4,m,.04,2).box(-h,-.42,.28,h,-.2,.86,m,.07,3).box(-h,-.42,.1,-h+.2,.43,.62,m,.07,3).box(h-.2,-.42,.1,h,.43,.62,m,.07,3); n=round((w-.4)/.72); q=(w-.42)/n
        for i in range(n): it.box(-h+.21+i*q,-.22,.38,-h+.21+(i+1)*q-.01,.44,.55,m,.055,3).box(-h+.21+i*q,-.28,.5,-h+.21+(i+1)*q-.01,-.08,.9,m,.07,3)
        if w>1.5: T=Matrix.Translation((-h+.36,.02,.68))@Matrix.Rotation(.5,4,'X'); it.box(-.17,-.05,-.17,.17,.05,.17,mat('#8f6a43','check','#5d4a35',18),.045,3,T=T)
        legs(it,h,.42,.1,M('dark'))
    return f
def coffee(it):
    m=M('oak'); it.box(-.5,-.28,.38,.5,.28,.43,m).box(-.45,-.23,.13,.45,.23,.16,m); legs(it,.5,.28,.38,m); it.box(-.3,-.12,.43,-.08,.16,.45,mat('#8a3f35')).box(-.28,-.1,.45,-.09,.13,.465,mat('#4d6070')).cyl(.2,.05,.43,.52,.04,M('cer'))
def tv(it):
    m=M('dark'); it.box(-.7,-.2,.08,.7,.22,.45,m); 
    for i in(-1,1): it.box(i*.35-.33,.2,.12,i*.35+.33,.235,.42,mat('#5c4431','wood','#46321f'))
    legs(it,.7,.2,.08,m); it.box(-.55,-.06,.52,.55,-.01,1.14,M('blk'),.01).box(-.52,-.012,.55,.52,.0,1.11,M('scr'),0).box(-.2,-.12,.45,.2,.08,.47,M('blk')).box(-.04,-.06,.45,.04,-.02,.56,M('blk')).box(.3,-.05,.45,.6,.14,.5,M('blk'))
BK=['#7a3b32','#3d5266','#6b6a3f','#8f7a52','#4b3a52','#2f4038','#9a8f7a','#5e3d2a','#87663c','#39424c']
def bookcase(it):
    m=M('oak'); r=random.Random(4); it.box(-.45,-.16,0,-.41,.16,1.9,m).box(.41,-.16,0,.45,.16,1.9,m).box(-.45,-.16,0,.45,-.13,1.9,M('dark'),0)
    for z in(0.04,.42,.8,1.17,1.54,1.88):
        it.box(-.43,-.15,z,.43,.16,z+.03,m,.004)
        if z<1.8:
            x=-.4
            while x<.37:
                w=r.uniform(.025,.055)
                if r.random()<.12: x+=.09; continue
                it.box(x,-.12,z+.03,min(x+w-.003,.4),r.uniform(.05,.11),z+.03+r.uniform(.2,.31),mat(r.choice(BK)),.003); x+=w
def lampf(it): it.cyl(0,0,0,.03,.15,M('blk')).cyl(0,0,.03,1.42,.014,M('blk')).cyl(0,0,1.36,1.62,.2,mat('#c9b88f','fabric','#b09d74',1,.4),.13,24)
def fireplace(it):
    m=mat('#a39a86','grime','#8a8170',2); it.box(-.72,-.2,0,-.45,.12,1.1,m).box(.45,-.2,0,.72,.12,1.1,m).box(-.72,-.2,.82,.72,.12,1.1,m).box(-.8,-.2,1.1,.8,.2,1.17,m,.015).box(-.45,-.2,0,.45,-.02,.82,M('blk'),0).box(-.7,.1,0,.7,.42,.05,mat('#59544c','grime'))
    for i in range(6): it.box(-.3+i*.11,-.02,.1,-.27+i*.11,.06,.32,M('blk'),0)
    it.tube((-.28,.0,.16),(.25,.03,.2),.05,M('dark')).tube((-.2,.02,.26),(.28,-.0,.24),.045,mat('#6b4a30','wood')); it.box(-.12,-.1,1.17,.1,.0,1.4,M('oak'),.01).box(-.09,-.0,1.2,.07,.008,1.37,M('cer'),0).cyl(-.5,0,1.17,1.33,.045,mat('#5d7078'),.03).cyl(.5,0,1.17,1.26,.05,mat('#8f5a40'))
def leaves(it,x,y,z,rx,rz,n,sz,cols,seed=0,flat=.6,ry=None):
    r=random.Random(seed); V=[];F=[];C=[]
    ms=[mat(c,'plain',None,1,.2,ao=.62) for c in cols]; by={m:([],[]) for m in ms}
    for i in range(n):
        d=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))).normalized()*(r.random()**.4); p=Vector((x+d.x*rx,y+d.y*(ry or rx),z+d.z*rz)); q=(d+Vector((r.uniform(-1,1),r.uniform(-1,1),r.uniform(0,1.4)))*flat).normalized(); a=q.orthogonal().normalized(); b=q.cross(a); t=r.random()*6.3; a,b=a*math.cos(t)+b*math.sin(t),b*math.cos(t)-a*math.sin(t); s=sz*r.uniform(.6,1.25)
        k=min(len(ms)-1,max(0,int((d.z*.5+.5+r.uniform(-.3,.3))*len(ms)))); v,f=by[ms[k]]; o=len(v); v+=[p-a*s,p+b*s*.55,p+a*s,p-b*s*.55]; f.append([o,o+1,o+2,o+3])
    for m,(v,f) in by.items(): 
        if f: it.add(v,f,m)
G1=['#39452a','#46552f','#546338','#637042']; G2=['#33402c','#3d4c33','#48583a']; G3=['#5a5a2e','#6f6a34','#837539','#92803f']
def plant(it): it.cyl(0,0,0,.28,.13,mat('#8a5a42','grime','#6d4431'),.17).cyl(0,0,.26,.285,.15,M('soil')); leaves(it,0,0,.72,.3,.42,170,.12,G1,3)
def dtable(it): m=M('oak'); it.box(-.75,-.45,.7,.75,.45,.75,m).box(-.68,-.38,.6,.68,.38,.7,m); legs(it,.75,.45,.7,m,.035); it.cyl(0,0,.75,.83,.13,mat('#6d7c70'),.17); [it.ball(*p,.045,.045,.045,mat(c),2) for p,c in(((-.05,0,.85),'#8c4a35'),((.05,.03,.85),'#7f8a45'),((0,-.06,.86),'#a07a3a'))]; [it.cyl(x,y,.75,.762,.11,M('cer')) for x,y in((-.45,.2),(.45,.2),(-.45,-.2),(.45,-.2))]
def chair(it): m=M('oak'); it.box(-.21,-.21,.42,.21,.21,.46,m,.01); legs(it,.21,.21,.42,m,.02,.03); [it.box(x-.02,-.21,.42,x+.02,-.17,.92,m,.005) for x in(-.18,.18)]; [it.box(-.18,-.2,z,.18,-.18,z+.07,m,.005) for z in(.58,.7,.83)]
def counter(kind):
    def f(it):
        c=mat('#a9a68f','plain','#928f78',1,.4); w=M('work'); it.box(-.5,-.3,.1,.5,.26,.88,c,.004).box(-.5,-.26,0,.5,.2,.1,M('blk'),0)
        if kind!='cook': it.box(-.5,-.3,.88,.5,.31,.92,w,.006)
        if kind in('drawers','sink','plain'):
            for a,b in((-.49,-.01),(.01,.49)): it.box(a,.25,.13,b,.28,.7 if kind!='plain' else .85,c,.008).box((a+b)/2-.06,.28,.6,(a+b)/2+.06,.295,.62,M('chrome'),.003)
            if kind!='plain': [it.box(a,.25,.72,b,.28,.86,c,.008) for a,b in((-.49,-.01),(.01,.49))]
        if kind=='sink': it.box(-.36,-.18,.905,.36,.2,.926,M('chrome'),.004).box(-.3,-.13,.915,.06,.15,.93,mat('#5d6365'),.01).tube((-.12,-.19,.92),(-.12,-.19,1.14),.013,M('chrome')).tube((-.12,-.19,1.14),(-.12,-.03,1.12),.012,M('chrome')); [it.box(.1+i*.05,-.12,.925,.12+i*.05,.15,.935,mat('#7b8183'),0) for i in range(5)]
        if kind=='drawers': it.box(-.4,-.2,.92,-.12,.1,.94,mat('#a07f52','wood')).cyl(.15,-.1,.92,1.12,.055,M('chrome')).cyl(.33,-.12,.92,1.06,.05,mat('#8a4a3a')); it.box(-.34,-.15,.94,-.2,.02,.985,mat('#b08a55','plain'),.02)
        if kind=='plain': it.box(-.32,-.22,.92,.18,.1,1.18,M('met'),.01).box(-.29,.1,.95,.05,.11,1.15,M('scr'),0).box(.28,-.16,.92,.44,.08,1.08,M('chrome'),.02)
        if kind=='wash': it.box(-.31,.25,.05,.31,.3,.86,M('white'),.01).box(-.31,.3,.72,.31,.305,.85,mat('#a9aaa5')); T=Matrix.Translation((0,.3,.42))@Matrix.Rotation(-math.pi/2,4,'X'); it.cyl(0,0,-.01,.025,.2,M('chrome'),T=T).cyl(0,0,.02,.03,.15,mat('#2c3338'),T=T)
        if kind=='cook':
            it.box(-.32,-.3,.05,.32,.29,.9,M('white'),.008).box(-.5,-.3,.88,-.32,.31,.92,w,.004).box(.32,-.3,.88,.5,.31,.92,w,.004).box(-.32,-.3,.9,.32,.3,.92,M('blk'),.004).box(-.27,.29,.2,.27,.31,.66,mat('#23262a'),.01).box(-.25,.31,.68,.25,.335,.7,M('chrome'),.004).box(-.32,-.3,.9,.32,-.24,1.05,M('white'),.006)
            [it.cyl(x,y,.92,.93,.085,mat('#3c3c3e'),n=16) for x in(-.16,.16) for y in(-.12,.14)]; [it.ball(-.2+i*.1,.31,.8,.02,.02,.02,M('blk'),1) for i in range(5)]; it.cyl(.16,-.12,.93,1.05,.08,M('chrome')).tube((-.16,.14,.96),(-.16,.44,.98),.012,M('blk')).cyl(-.16,.14,.93,.975,.095,M('blk'))
    return f
def wallcab(it): 
    c=mat('#a9a68f','plain','#928f78',1,.4); it.box(-.5,-.17,1.45,.5,.15,2.15,c); [it.box(a,.14,1.47,b,.17,2.13,c,.008).box(b-.08 if a<0 else a+.05,.17,1.52,b-.05 if a<0 else a+.08,.185,1.64,M('chrome'),.003) for a,b in((-.49,-.01),(.01,.49))]
def fridge(it): c=M('white'); it.box(-.31,-.32,.03,.31,.28,1.78,c,.012).box(-.3,.27,.06,.3,.32,.62,c,.015).box(-.3,.27,.65,.3,.32,1.76,c,.015).box(-.26,.32,.45,-.23,.35,.6,M('chrome'),.005).box(-.26,.32,.7,-.23,.35,1.0,M('chrome'),.005).box(.02,.32,1.2,.14,.325,1.36,mat('#c0b25a'),0).box(-.12,.32,1.3,-.02,.325,1.42,mat('#8f5b50'),0)
def bed(w,c1,c2,frame):
    def f(it):
        h=w/2; m=mat(frame,'wood'); it.box(-h-.04,-1.04,0,h+.04,-.97,1.0,m,.015).box(-h-.03,-1,.12,h+.03,1.02,.32,m,.01).box(-h-.04,.98,0,h+.04,1.04,.48,m,.012).box(-h,-.97,.3,h,.98,.5,mat('#b9b5a9','fabric'),.05,3); d=mat(c1,'fabric',c2,.5,.7)
        bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=22,y_segments=26,size=1)
        for v in bm.verts:
            x=v.co.x*(h+.06); y=.33+v.co.y*.69; e=max(0,abs(v.co.x)-.86)/.14; z=.565+.022*mnoise.noise(Vector((x*3,y*3,w)))+.012*mnoise.noise(Vector((x*8,y*7,3)))-.2*e*e-(.16 if v.co.y>.97 else 0); v.co=Vector((x,y,z))
        for fc in bm.faces: fc.normal_flip()
        it.bm(bm,d,True); 
        bm2=[(-h/2*.95,)] if w>1.2 else [(0,)]
        for cx in ((-w*.24,w*.24) if w>1.2 else (0,)): it.box(cx-.3,-.92,.5,cx+.3,-.55,.62,mat('#c2beb2','fabric','#a8a498',1,.4),.06,3)
        it.box(-h-.02,-.5,.5,h+.02,-.3,.6,mat('#c2beb2','fabric','#a8a498',1,.4),.03,2)
    return f
def bedside(it): m=M('oak'); it.box(-.22,-.2,.08,.22,.2,.52,m); legs(it,.22,.2,.08,m); [it.box(-.19,.19,z,.19,.215,z+.17,m,.006).ball(0,.22,z+.09,.018,.018,.018,M('chrome'),1) for z in(.12,.32)]; it.cyl(-.02,-.03,.52,.66,.045,mat('#6d7c80'),.03).cyl(-.02,-.03,.68,.86,.12,mat('#c9b88f','fabric','#b09d74',1,.4),.08).box(.08,.02,.52,.18,.14,.55,mat('#7a3b32'))
def wardrobe(it): m=M('pine'); it.box(-.6,-.29,.06,.6,.27,1.98,m).box(-.63,-.3,1.98,.63,.31,2.04,m,.01).box(-.6,-.28,0,.6,.24,.06,M('dark'),0); [it.box(a,.26,.12,b,.29,1.94,m,.01).box(a+.08,.285,.22,b-.08,.3,1.84,mat('#9d7f55','wood','#80623e'),.006) for a,b in((-.58,-.01),(.01,.58))]; [it.box(x-.012,.29,.95,x+.012,.32,1.12,M('chrome'),.004) for x in(-.05,.05)]
def drawers(it): m=M('pine'); it.box(-.45,-.22,.05,.45,.2,.85,m).box(-.47,-.23,.85,.47,.24,.89,m); [it.box(-.43,.19,.08+i*.255,.43,.225,.31+i*.255,m,.008).ball(-.2,.235,.2+i*.255,.018,.018,.018,M('chrome'),1).ball(.2,.235,.2+i*.255,.018,.018,.018,M('chrome'),1) for i in range(3)]; it.box(-.3,-.14,.89,-.28,.02,1.25,M('oak'),0).cyl(.2,0,.89,.99,.04,mat('#7a5a6a')).cyl(.3,.05,.89,.97,.03,mat('#a08a5a'))
def desk(it): m=M('oak'); it.box(-.6,-.3,.7,.6,.3,.74,m).box(.25,-.28,.05,.58,.26,.7,m); [it.box(.27,.25,.1+i*.2,.56,.28,.28+i*.2,m,.006) for i in range(3)]; it.box(-.58,-.28,0,-.54,.28,.7,m); it.box(-.28,-.2,.86,.24,-.16,1.2,M('blk')).box(-.26,-.165,.88,.22,-.155,1.18,M('scr'),0).cyl(-.02,-.18,.74,.86,.03,M('blk')).cyl(-.02,-.16,.74,.755,.12,M('blk')).box(-.22,0,.74,.16,.14,.76,M('blk')).cyl(.45,-.1,.74,.84,.04,mat('#5c4a3a'))
def toybox(it): it.box(-.35,-.22,0,.35,.22,.4,mat('#7f8f86','plain'),.01).box(-.32,-.19,.36,.32,.19,.41,M('blk'),0); [it.ball(x,y,.44,.09,.09,.09,mat(c),2) for x,y,c in((-.2,0,'#8c4238'),(0,.06,'#a08a3f'),(.18,-.04,'#4a6480'))]
def toilet(it): c=M('cer'); it.box(-.2,-.34,.38,.2,-.16,.8,c,.03,3).box(-.22,-.35,.78,.22,-.14,.83,c,.02,2); it.ball(0,.05,.33,.19,.26,.12,c,3).box(-.1,-.2,0,.1,.12,.32,c,.05,3).cyl(0,0,.4,.43,1,mat('#c0b9a6'),T=Matrix.Translation((0,.05,0))@Matrix.Diagonal((.2,.27,1,1))).ball(.12,-.17,.72,.03,.02,.02,M('chrome'),1)
def basin(it): c=M('cer'); it.box(-.27,-.22,.72,.27,.2,.86,c,.05,3).box(-.09,-.16,0,.09,.04,.74,c,.04,3).cyl(0,0,.855,.865,1,mat('#a7a9a4'),T=Matrix.Translation((0,.02,0))@Matrix.Diagonal((.18,.12,1,1))); it.tube((0,-.16,.85),(0,-.16,.97),.014,M('chrome')).tube((0,-.16,.97),(0,-.05,.95),.012,M('chrome'))
def bath(it): c=M('cer'); it.box(-.85,-.36,0,.85,.36,.54,c,.05,3).box(-.76,-.27,.5,.76,.27,.555,mat('#9fa3a0'),.08,3).box(-.72,-.23,.52,.7,.23,.56,mat('#b9bcb8'),.1,3).box(-.8,-.1,.54,-.74,.1,.64,M('chrome')).box(.3,.2,.54,.6,.42,.57,mat('#6d8790','fabric'),.01).box(.3,.36,.2,.6,.385,.56,mat('#6d8790','fabric'),.01)
def mirror(it): it.box(-.25,-.06,1.3,.25,.04,1.85,M('white')).box(-.22,.035,1.33,.22,.05,1.82,mat('#8fa0a6','plain','#a9b8bc',1,.6),0)
def picture(a,b):
    def f(it): it.box(-.3,-.02,1.35,.3,.02,1.8,M('dark'),.006).box(-.26,.01,1.39,.26,.025,1.76,mat(a,'grime',b,3),0)
    return f
def radiator(it): it.box(-.45,-.03,.15,.45,.04,.7,M('cer'),.01); [it.box(-.43+i*.09,.03,.18,-.37+i*.09,.055,.67,M('cer'),.01) for i in range(10)]
def stairs(it): # rises toward -y ; 3 m long, 0.95 wide, footprint centred
    m=M('oak'); w=mat('#c0bdb2','plain'); c=mat('#6d4b42','fabric')
    for i in range(12): y=1.5-i*.25; z=(i+1)*2.5/12; it.box(-.46,y-.27,z-.045,.46,y,z,m,.006).box(-.45,y-.06,z-.215,.45,y-.02,z-.04,w,0).box(-.3,y-.26,z-.002,.3,y+.005,z+.012,c,.003)
    V=[(.46,1.5,0),(.46,-1.5,0),(.46,-1.5,2.45),(.46,1.5,.1)]; it.add(V,[[0,1,2,3]],w)
    for i in range(0,12,1): y=1.38-i*.25; z=(i+1)*2.5/12; it.box(.42,y-.02,z,.46,y+.02,z+.85,w,0)
    it.tube((.44,1.4,1.05),(.44,-1.45,3.35),.03,m); it.box(.4,1.42,0,.5,1.52,1.2,m)
def coat(it): it.box(-.4,-.03,1.55,.4,.02,1.65,M('oak')); [it.box(x-.12,-.02,.85,x+.12,.12,1.6,mat(c,'fabric'),.05,2) for x,c in((-.24,'#4b4a3a'),(.05,'#5a3b36'))]; it.box(-.35,.0,0,-.1,.28,.08,M('blk'),.03,2).box(.0,.0,0,.24,.28,.09,mat('#6b4a32'),.03,2)
# ---- outside
def bin_(c):
    def f(it):
        m=mat(c,'plain',None,1,.2); V=[(-.24,-.27,.06),(.24,-.27,.06),(.24,.25,.06),(-.24,.25,.06),(-.29,-.35,.98),(.29,-.35,.98),(.29,.34,.98),(-.29,.34,.98)]; it.add(V,[[0,1,2,3],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0],[4,7,6,5]],m); it.box(-.31,-.38,.97,.31,.37,1.04,m,.02,2).tube((-.24,-.41,1.0),(.24,-.41,1.0),.022,m).cyl(0,0,-.28,.28,.1,M('blk'),T=Matrix.Translation((0,-.24,.1))@Matrix.Rotation(math.pi/2,4,'Y')).box(-.12,.33,.55,.12,.345,.72,mat('#c9c7bd'),0)
    return f
def lamppost(it): m=mat('#5d625f','grime','#4b4f4c',2); it.cyl(0,0,0,.9,.085,m,.08).cyl(0,0,.9,5.4,.05,m,.04).tube((0,0,5.38),(0,.95,5.6),.032,m); it.box(-.11,.85,5.52,.11,1.45,5.63,m,.03,2).box(-.08,.92,5.495,.08,1.4,5.53,mat('#d8cfa8'),.01)
def postbox(it): m=mat('#8c2a22','grime','#72211b',2); it.cyl(0,0,0,.12,.27,M('blk')).cyl(0,0,.12,1.35,.24,m).cyl(0,0,1.33,1.42,.29,m,.28).ball(0,0,1.42,.27,.27,.12,m,3).box(-.13,.2,1.12,.13,.255,1.17,M('blk'),.004).box(-.1,.21,.7,.1,.255,.95,mat('#c9c5b8'),.004)
def fence(it): 
    for i in range(6): it.box(-.5+i/6+.004,-.02+.012*(i%2),.06,-.5+(i+1)/6-.004,.0+.012*(i%2),1.55,mat(['#7a6248','#6e5740','#836a4e'][i%3],'wood',['#5b4732','#50402e','#665039'][i%3]),.004)
    it.box(-.5,-.05,.3,.5,-.02,.4,M('dark'),0).box(-.5,-.05,1.2,.5,-.02,1.3,M('dark'),0).box(-.54,-.05,0,-.46,.05,1.62,mat('#6e5740','wood'),.006).box(-.5,-.035,1.54,.5,.045,1.575,mat('#6e5740','wood'),.004)
def lowwall(it):
    from build import WM
    it.box(-.56,-.11,0,.56,.11,.72,WM('brown'),0,jit=0).box(-.57,-.15,.72,.57,.15,.79,mat('#9a9484','grime','#7f7a6c',2),.01)
def hedge(seed):
    def f(it): it.box(-.5,-.2,0,.5,.2,.95,mat('#2a331d'),.1,2); r=random.Random(seed); [leaves(it,-.42+i*.28,0,.6,.24,.62,520,.05,G2,seed*9+i,.5,.33) for i in range(4)]
    return f
def tree(kind,seed):
    def f(it):
        r=random.Random(seed); bk=mat('#5b4a39','wood','#41352a',.6) if kind!='birch' else mat('#b5b0a2','rust','#4a443c',1.2); ends=[]
        def br(p,d,l,rad,dep):
            q=p+d*l; it.tube(p,q,rad,bk,8,rad*.72)
            if dep==0: ends.append(q); return
            if dep<3: ends.append(q)
            az0=r.random()*6.3
            for i in range(3 if dep>1 else 2):
                az=az0+i*2*math.pi/(3 if dep>1 else 2)+r.uniform(-.35,.35); a=Vector((math.cos(az),math.sin(az),r.uniform(-.1,.8))).normalized(); br(q,(d*.75+a*.75+Vector((0,0,.12))).normalized(),l*r.uniform(.62,.82),rad*.66,dep-1)
        if kind=='pine':
            it.tube((0,0,0),(0,0,7.2),.16,bk,8,.03)
            for i in range(17):
                z=1.1+i*.37; w=1.75*(1-i/18.5)+.1
                for k in range(9):
                    a=k*.7+i*1.3+r.random()*.3; e=Vector((math.cos(a)*w,math.sin(a)*w,z-.35*w)); 
                    for t in(.45,.75,1.0): leaves(it,e.x*t,e.y*t,z-.35*w*t,.22+.1*w*t,.12,62,.05,['#26331f','#2f3e26','#3a4a2c'],seed+i*50+k*3+int(t*9),.35)
            return
        H=dict(oak=2.0,birch=2.3,apple=1.1,maple=1.9,dead=1.9)[kind]; br(Vector((0,0,0)),Vector((r.uniform(-.06,.06),r.uniform(-.06,.06),1)).normalized(),H,dict(oak=.18,birch=.095,apple=.09,maple=.15,dead=.17)[kind],3)
        for a in(0,2,4): it.tube((math.cos(a)*.3,math.sin(a)*.3,-.02),(0,0,.35),.07,bk,6)
        if kind=='dead': return
        cols=dict(oak=G1,birch=['#5b6236','#6c7040','#7f7d48','#8f8748'],apple=G1,maple=G3)[kind]; s=dict(oak=.95,birch=.62,apple=.6,maple=.85)[kind]
        for i,e in enumerate(ends): leaves(it,e.x,e.y,e.z+.05,s,s*.62,dict(oak=640,birch=420,apple=460,maple=600)[kind],.056,cols,seed*100+i,.55)
        if kind=='apple':
            for e in ends[::3]: it.ball(e.x+.3,e.y+.4,e.z-.2,.05,.05,.05,mat('#8c3a2c'),1)
    return f
def bush(seed,cols,fl=None):
    def f(it): 
        r=random.Random(seed)
        for i in range(5): leaves(it,r.uniform(-.28,.28),r.uniform(-.28,.28),r.uniform(.3,.5),.34,.34,330,.055,cols,seed*20+i,.5)
        if fl: [it.ball(r.uniform(-.5,.5),r.uniform(-.2,.55),r.uniform(.35,.85),.035,.035,.03,mat(fl),1) for _ in range(22)]
    return f
def blades(it,n,rx,h,cols,seed,w=.012):
    r=random.Random(seed); ms=[mat(c,'plain',None,1,.1,ao=.28) for c in cols]
    for m in ms:
        V=[];F=[]
        for _ in range(n//len(ms)):
            a=r.random()*6.3; d=rx*math.sqrt(r.random()); x,y=d*math.cos(a),d*math.sin(a); H=h*r.uniform(.5,1.1)*(1.1-.5*d/rx); b=r.random()*6.3; dx,dy=math.cos(b)*w,math.sin(b)*w; lx,ly=r.gauss(0,.25)*H,r.gauss(0,.25)*H; o=len(V)
            V+=[(x-dx,y-dy,0),(x+dx,y+dy,0),(x+lx*.4+dx*.7,y+ly*.4+dy*.7,H*.55),(x+lx*.4-dx*.7,y+ly*.4-dy*.7,H*.55),(x+lx,y+ly,H)]; F+=[[o,o+1,o+2,o+3],[o+3,o+2,o+4]]
        it.add(V,F,m)
def tuft(seed,h,cols,n=420,rx=.36): return lambda it: blades(it,n,rx,h,cols,seed)
def flowers(c,seed):
    def f(it):
        blades(it,300,.42,.28,G1,seed,.014); r=random.Random(seed)
        for _ in range(16): x,y,z=r.uniform(-.36,.36),r.uniform(-.36,.36),r.uniform(.18,.34); it.ball(x,y,z,.032,.032,.022,mat(c),1).ball(x,y,z+.015,.012,.012,.012,mat('#a08a3a'),1)
    return f
def shed(it):
    ms=[mat(c,'wood',d) for c,d in(('#7d654a','#5d4933'),('#71593f','#52402d'))]
    for i in range(12): z=i*.165; it.box(-1.1,-.8,z,1.1,.8,z+.16,ms[i%2],.012)
    for s in(1,-1):
        V=[(-1.1,.8,1.95),(-1.1,-.8,1.95),(-1.1,0,2.45),(1.1,.8,1.95),(1.1,-.8,1.95),(1.1,0,2.45)]
    it.add(V,[[0,1,2],[5,4,3]],ms[0]); f=mat('#3f4441','grime','#333734',2)
    for s in(1,-1): it.add([(-1.2,.92*s,1.9),(1.2,.92*s,1.9),(1.2,0,2.5),(-1.2,0,2.5)],[[0,1,2,3] if s>0 else [3,2,1,0]],f)
    it.box(-.45,.8,.05,.35,.84,1.8,mat('#6a5540','wood'),.008).box(-.4,.84,.4,.3,.86,.5,ms[0]).box(-.4,.84,1.3,.3,.86,1.4,ms[0]).box(.2,.84,.95,.26,.88,1.05,M('blk')).box(.6,.8,1.1,1.0,.83,1.6,mat('#3f4a4e'),.006)
def washline(it): m=M('met'); [it.cyl(x,0,0,1.95,.025,m).box(x-.02,-.35,1.93,x+.02,.35,1.97,m) for x in(-1.8,1.8)]; [it.tube((-1.8,y,1.95),(1.8,y,1.92),.006,M('white'),5) for y in(-.3,0,.3)]; [it.box(x,y-.012,1.93-h,x+w,y+.012,1.93,mat(c,'fabric'),.01) for x,y,w,h,c in((-1.4,.3,.55,.7,'#c0bdb4'),(-.7,.3,.5,.62,'#6e8390'),(0,.3,.9,.95,'#a9a08d'),(-1.1,0,.8,.8,'#8a5a52'),(.6,0,.4,.8,'#454d5e'),(1.1,.3,.4,.5,'#8c8a5a'))]
def patio(it): m=mat('#4d5a50','plain'); it.cyl(0,0,.68,.71,.5,m,n=28).cyl(0,0,0,2.2,.025,M('white')); [it.tube((math.cos(a)*.42,math.sin(a)*.42,0),(0,0,.68),.018,m) for a in(.8,2.4,4,5.5)]; n=8
def parasol(it):
    patio(it); a=mat('#a39a80','fabric'); b=mat('#6f7a5c','fabric')
    for i in range(8): t=i*math.pi/4;u=t+math.pi/4; it.add([(1.15*math.cos(t),1.15*math.sin(t),1.85),(1.15*math.cos(u),1.15*math.sin(u),1.85),(0,0,2.3)],[[0,1,2]],a if i%2 else b)
def bench(it): m=M('oak'); [it.box(-.75,-.2+i*.13,.42,.75,-.09+i*.13,.45,m,.006) for i in range(4)]; [it.box(-.75,-.27,.55+i*.13,.75,-.24,.65+i*.13,m,.006) for i in range(3)]; [it.box(x-.04,-.27,0,x+.04,.28,.42,M('blk'),.006).box(x-.03,-.29,.4,x+.03,-.25,.95,M('blk')) for x in(-.65,.65)]
def bbq(it): it.ball(0,0,.72,.28,.28,.2,M('blk'),3).ball(0,0,.78,.285,.285,.18,mat('#3a3a3c'),3); [it.tube((math.cos(a)*.3,math.sin(a)*.3,0),(math.cos(a)*.14,math.sin(a)*.14,.6),.014,M('met')) for a in(.5,2.6,4.7)]; it.box(-.05,-.02,.96,.05,.02,1.0,M('oak'))
def sign(it): it.cyl(0,0,0,2.1,.03,M('met')); it.box(-.02,-.03,1.6,.02,.03,2.1,M('met')); T=Matrix.Translation((0,.05,2.15))@Matrix.Rotation(-math.pi/2,4,'X'); it.cyl(0,0,0,.02,.3,mat('#a3332a'),T=T,n=28).cyl(0,0,.02,.025,.24,mat('#cfcdc4'),T=T,n=28); it.box(-.14,.075,2.04,-.03,.082,2.26,M('blk'),0).box(.03,.075,2.04,.14,.082,2.26,M('blk'),0)
def nameplate(it): [it.box(x-.03,-.03,0,x+.03,.03,.72,M('blk'),.004) for x in(-.45,.45)]; it.box(-.55,.03,.42,.55,.05,.68,mat('#c9c7bd'),.004); r=random.Random(2); x=-.46; 
def sale(it): it.box(-.03,-.03,0,.03,.03,2.0,M('white')); it.box(.03,-.015,1.25,.75,.015,1.9,mat('#3f5a4a'),.004).box(.08,.012,1.62,.7,.02,1.8,mat('#cfcdc4'),0).box(.15,.012,1.35,.62,.02,1.45,mat('#cfcdc4'),0)
def pole(it): m=mat('#5f4d3b','wood','#46382a',.7); it.cyl(0,0,0,7.4,.14,m,.1); it.box(-.8,-.06,6.9,.8,.06,7.02,m); [it.cyl(x,0,7.02,7.16,.035,mat('#7a8a84')) for x in(-.7,-.25,.25,.7)]; it.box(-.12,.1,4.6,.12,.24,5.1,M('met'))
def shelter(it): f=mat('#4a5250','plain'); g=mat('#7f8d90','plain','#6d7b7f'); [it.box(x-.04,y-.04,0,x+.04,y+.04,2.3,f) for x in(-1.6,1.6) for y in(-.6,.55)]; it.box(-1.75,-.75,2.3,1.75,.75,2.42,f,.02).box(-1.3,-.5,.45,1.3,-.2,.5,mat('#8a4a3a')).box(-1.6,-.62,1.95,1.6,-.58,2.3,f); [it.box(x,-.62,.25,x+.02,-.58,2.0,f) for x in(-.55,.5)]; it.box(-1.6,-.62,.2,1.6,-.58,.27,f)
def ball(it): it.ball(0,0,.11,.11,.11,.11,mat('#b9b5a8','check','#3a3a3c',14),3)
def tramp(it): it.cyl(0,0,.62,.66,1.25,mat('#4a5f73'),n=32).cyl(0,0,.655,.67,1.02,M('blk'),n=32); [it.cyl(1.15*math.cos(a),1.15*math.sin(a),0,.62,.025,M('met')) for a in(.4,1.45,2.5,3.5,4.6,5.6)]
def slide(it): it.box(-.9,-.3,1.0,-.45,.3,1.05,mat('#8c4238')); [it.tube((x,y,0),(-.65,y,1.0),.025,mat('#a58d3c')) for x in(-1.1,-.4) for y in(-.27,.27)]; it.add([(-.45,-.25,1.03),(-.45,.25,1.03),(1.1,.25,.12),(1.1,-.25,.12)],[[0,1,2,3],[3,2,1,0]],mat('#4f6b80')); [it.tube((-.45,y,1.1),(1.1,y,.2),.03,mat('#4f6b80')) for y in(-.27,.27)]; [it.tube((-1.05+i*.09,-.27,.2+i*.2),(-1.05+i*.09,.27,.2+i*.2),.02,M('met')) for i in range(4)]
def bags(it): r=random.Random(8); [it.ball(x,y,.22,.27,.25,.24,mat(c,'plain','#0f0f11',2),4,.35,2.2,i).ball(x,y,.46,.05,.05,.08,M('blk'),2,.4) for i,(x,y,c) in enumerate(((-.3,0,'#232327'),(.25,.12,'#1e1e22'),(.05,-.32,'#2b2b2f')))]; it.box(.3,.35,0,.55,.55,.02,mat('#a9a596'),0)
def cartons(it): c=mat('#8f7452','plain','#745c3f',1,.4); it.box(-.45,-.3,0,.05,.12,.38,c,.008).box(-.38,-.24,.38,-.02,.06,.68,c,.008,T=Matrix.Rotation(.15,4,'Z')).box(.12,-.1,0,.5,.3,.3,c,.008,T=Matrix.Rotation(-.3,4,'Z')).box(-.22,-.302,.0,-.17,.125,.385,mat('#b5a27c'),0)
def suitcase(it): T=Matrix.Rotation(.4,4,'Z'); it.box(-.35,-.24,0,.35,.24,.2,mat('#5a3f38','fabric'),.03,2,T=T).box(-.3,-.24,.19,.36,-.2,.62,mat('#5a3f38','fabric'),.03,2,T=T); [it.box(-.25+i*.17,-.15,.17,-.1+i*.17,.15,.25,mat(c,'fabric'),.03,2,T=T) for i,c in enumerate(('#7d8a92','#a39a86','#6d4541'))]; it.box(.5,.1,0,.8,.45,.04,mat('#7d8a92','fabric'),.02).box(-.8,.2,0,-.45,.4,.05,mat('#4c5a48','fabric'),.02)
def cone(it): m=mat('#a8552a','plain'); it.box(-.17,-.17,0,.17,.17,.03,M('blk')).cyl(0,0,.03,.5,.12,m,.03).cyl(0,0,.24,.34,.083,mat('#c9c7bd'),.062)
def barrier(it): [it.box(x-.03,-.25,0,x+.03,.25,.05,M('blk')).box(x-.025,-.025,0,x+.025,.025,1.0,M('met')) for x in(-.8,.8)]; [it.box(-.95+i*.19,-.02,z,-.95+(i+1)*.19,.02,z+.2,mat('#a3372c' if i%2 else '#c9c7bd'),0) for i in range(10) for z in(.75,.35)]
def drum(it): it.cyl(0,0,0,.85,.28,mat('#6a4a34','rust','#3d3129',1.5),n=24).cyl(0,0,.8,.86,.26,mat('#1b1512'),n=24); [it.cyl(0,0,z,z+.03,.29,mat('#5a4231','rust','#3d3129',1.5),n=24) for z in(.28,.56)]; [it.box(-.18+i*.09,-.1,.7,-.13+i*.09,.12,.98,M('dark')) for i in range(4)]
def rug(a,b,w,l,k='check',sc=5):
    def f(it): it.box(-w/2,-l/2,0,w/2,l/2,.015,mat(a,'fabric',b,1,.5),.005).box(-w/2+.1,-l/2+.1,.012,w/2-.1,l/2-.1,.018,mat(b,'fabric',a,1,.4),0).box(-w/2+.2,-l/2+.2,.014,w/2-.2,l/2-.2,.02,mat(a,k,b,sc),0)
    return f
def wreckage(it): r=random.Random(3); [it.box(-.1,-.03,0,.3*r.random()+.1,.03,.03,M('dark'),0,T=Matrix.Translation((r.uniform(-.6,.6),r.uniform(-.6,.6),0))@Matrix.Rotation(r.random()*6,4,'Z')) for _ in range(16)]; [it.box(-.05,-.04,0,.07,.05,.05,mat('#7d4a3a','grime'),.01,T=Matrix.Translation((r.uniform(-.6,.6),r.uniform(-.6,.6),0))@Matrix.Rotation(r.random()*6,4,'Z')) for _ in range(14)]
def barric(it): # furniture pushed against a door
    m=M('oak'); T=Matrix.Rotation(.25,4,'Z'); it.box(-.5,-.2,0,.45,.22,.8,M('pine'),T=T); it.box(-.4,-.1,.8,.3,.3,.86,m,T=Matrix.Rotation(-.2,4,'Z')); it.box(-.55,.2,.5,.55,.25,.62,m,T=Matrix.Rotation(.12,4,'Y')).box(-.55,.2,1.1,.55,.25,1.22,m,T=Matrix.Rotation(-.1,4,'Y'))
A4=(0,1,2,3); A2=(0,1)
def allprops():
    o=[]; a=lambda *x,**k:o.extend(mk(*x,**k))
    a('sofaA',sofa(2.0,'#6b5a48'),A4);a('sofaB',sofa(2.0,'#56636b'),A4);a('armA',sofa(.95,'#6b5a48'),A4);a('armB',sofa(.95,'#7a4d42'),A4);a('coffee',coffee,A2);a('tv',tv,A4);a('bookcase',bookcase,A2);a('lampf',lampf);a('fire',fireplace,A2);a('plant',plant);a('dtable',dtable,A2);a('chair',chair,A4)
    for k in('sink','drawers','plain','wash','cook'): a('c_'+k,counter(k),A2)
    a('wallcab',wallcab,A2);a('fridge',fridge,A2);a('bedA',bed(1.5,'#74828c','#5d6973','#5a4230'),A2);a('bedB',bed(1.5,'#8d7a62','#75644f','#7c6040'),A2);a('bedK',bed(.95,'#7a4d45','#4f5f70','#a88a5f'),A2);a('bedL',bed(.95,'#5f7364','#4d5f52','#a88a5f'),A2)
    a('bedside',bedside,A2);a('wardrobe',wardrobe,A2);a('drawers',drawers,A2);a('desk',desk,A2);a('toybox',toybox);a('toilet',toilet,A2);a('basin',basin,A2);a('bath',bath,A2);a('mirror',mirror,A2);a('picA',picture('#6d7f86','#8f8a66'),A2);a('picB',picture('#7f6a4d','#4d5a45'),A2);a('radiator',radiator,A2);a('stairs',stairs,(0,));a('coat',coat,A2)
    a('rugA',rug('#6d4038','#8f7d62',2.2,1.5),A2);a('rugB',rug('#4d5a63','#8a8574',2.0,1.4),A2);a('rugC',rug('#6b6a50','#9a9078',1.1,.7),A2)
    a('binG',bin_('#3a4a34'),A2);a('binB',bin_('#2b2c30'),A2);a('binR',bin_('#54402f'),A2);a('lamppost',lamppost,(0,2));a('postbox',postbox);a('fence',fence,A2);a('lowwall',lowwall,A2);a('hedgeA',hedge(1),A2);a('hedgeB',hedge(2),A2)
    a('shed',shed,A2);a('washline',washline);a('parasol',parasol);a('bench',bench,A4);a('bbq',bbq);a('sign20',sign);a('sale',sale);a('pole',pole);a('shelter',shelter,(0,));a('ball',ball);a('tramp',tramp);a('slide',slide)
    a('bags',bags);a('cartons',cartons,A2);a('suitcase',suitcase,A2);a('cone',cone);a('barrier',barrier,A2);a('drum',drum);a('debris',wreckage);a('barric',barric,A2)
    return o
def green():
    o=[]; a=lambda *x,**k:o.extend(mk(*x,**k))
    a('oak1',tree('oak',3));a('oak2',tree('oak',8));a('birch',tree('birch',5));a('maple',tree('maple',4));a('apple',tree('apple',6));a('pine',tree('pine',2));a('deadtree',tree('dead',9))
    a('bushA',bush(1,G1));a('bushB',bush(2,G2));a('bushR',bush(3,G1,'#94525a'));a('bushW',bush(4,G2,'#b9b6a2'));a('bushY',bush(6,G3))
    a('flA',flowers('#8f4a52',1));a('flB',flowers('#a3934a',2));a('flC',flowers('#7a6b90',3))
    LG=['#6a7044','#7a7c50','#8f8b5c','#5c653c']; SG=['#566538','#637240','#717e4a']
    for i in range(3): a(f'long{i}',tuft(i,.62,LG,520,.42)); a(f'tuft{i}',tuft(i+5,.2,SG,240,.3))
    a('fern',tuft(9,.5,G1,380,.4))
    return o
if __name__=='__main__':
    reset(); n=sys.argv[1]; L={'props':allprops,'green':green}[n](); res=[]
    for i in range(0,len(L),70): res+=render(L[i:i+70],40,W=3000,tag=n)
    save(res,f'out/{n}.pkl'); view.sheet(res,f'/tmp/{n}.png',1900,1); print(sum(s['a'].size for s in res)/1e6,len(res))
