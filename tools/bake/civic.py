"""Shop, school, surgery, police, pub, warehouse and park furniture, shopfronts and signs."""
from props import *
from build import WM, SW, FH, TH, brickmat
P=lambda c,c2=None,a=.3:mat(c,'plain',c2,1,a)
GOODS=['#8a3a30','#3f5a78','#a08a3a','#4c6a45','#b5ad98','#7a4a6a','#a5673a','#c0bcae','#35506a','#6d7a3a']
def shelf(it):
    m=P('#a9a79d'); it.box(-1,-.05,0,1,.05,1.55,m,.004).box(-1,-.42,0,1,.42,.14,P('#6d6b64'),.01); r=random.Random(5)
    for z in(.14,.52,.88,1.22):
        if z>.14: it.box(-1,-.36,z-.03,1,.36,z,m,.004)
        for s in(-1,1):
            x=-.97
            while x<.93:
                w=r.uniform(.08,.17); c=r.choice(GOODS); h=r.uniform(.15,.28)
                for k in range(r.randint(1,3)):
                    if x+w>.98: x=9; break
                    if r.random()>.07: it.box(x,s*.10 if s>0 else -.34,z,x+w-.008,.34 if s>0 else -.10,z+h,P(c),.006)
                    x+=w
    for s in(-1,1): it.box(s*1-.02,-.42,0,s*1+.02,.42,1.55,m,.004)
def chiller(it):
    w=P('#c4c4bd'); it.box(-1,-.38,0,1,.38,.35,w,.02).box(-1,-.38,.35,1,-.3,1.95,w,.01).box(-1,-.38,1.85,1,.2,2.0,w,.02).box(-1,.3,.35,1,.38,.5,w,.01); r=random.Random(8)
    for z,d in((.36,.3),(.78,.12),(1.15,.05),(1.5,0)):
        it.box(-.98,-.3,z-.02,.98,d,z,P('#8f9390'),.003); x=-.95
        while x<.88: w2=r.uniform(.09,.15); c=r.choice(['#c5c1b2','#8f4a40','#b8a45a','#5a7a90','#7a8a50','#c9c6bd']); it.box(x,-.26,z,x+w2-.01,d-.03,z+r.uniform(.12,.25),P(c),.01); x+=w2
    for s in(-1,1): it.box(s*1-.025,-.38,0,s*1+.025,.38,2.0,w,.01)
def produce(it):
    m=M('pine'); it.box(-1,-.45,0,1,.45,.55,m,.01); r=random.Random(4)
    for i in range(4):
        for j in range(2):
            x=-.98+i*.49; y=-.43+j*.43; z=.55+(1-j)*.16; it.box(x,y,z,x+.47,y+.41,z+.14,mat('#8f7452','wood'),.006); c=['#7a8a40','#8f3a2c','#a5702c','#6d7a35','#b09a4a','#5a4a2c','#8a5a3a','#a8a56a'][i*2+j]; [it.ball(x+.06+r.random()*.35,y+.06+r.random()*.29,z+.15,.05,.05,.045,P(c),1) for _ in range(14)]
def till(it):
    it.box(-.35,-.9,0,.35,.9,.86,P('#8a8d8a'),.02).box(-.37,-.92,.84,.37,.92,.9,P('#5d605e'),.01).box(-.2,-.1,.9,.2,.8,.915,M('blk'),0).box(-.2,-.75,.9,.18,-.4,1.02,M('blk'),.02).box(-.14,-.7,1.02,.1,-.66,1.3,M('blk'),.01).box(-.12,-.665,1.05,.08,-.655,1.27,M('scr'),0).box(-.1,.1,.915,.05,.25,1.05,P('#8a3a30')).box(-.05,.4,.915,.1,.52,1.1,P('#b5ad98'))
def trolleys(it):
    m=P('#8f9496'); 
    for k in range(4):
        x=-.5+k*.26
        for z in(.5,.68,.86,1.0): it.tube((x-.25,-.25,z),(x+.35,-.22,z),.008,m,4).tube((x-.25,.25,z),(x+.35,.22,z),.008,m,4)
        for y in np.linspace(-.24,.24,6): it.tube((x+.35,y,.5),(x+.4,y,1.0),.008,m,4)
        it.tube((x-.3,-.25,1.05),(x-.3,.25,1.05),.016,P('#8a3a30'),6); [it.tube((x-.25,y,.1),(x-.25,y,1.05),.012,m,5).cyl(x-.22,y,0,.1,.04,M('blk')) for y in(-.24,.24)]
def servery(kind):
    def f(it):
        b={'bar':'#4f3426','cafe':'#7d8a80','rec':'#a08a68'}[kind]; it.box(-.5,-.28,0,.5,.25,1.02,mat(b,'wood' if kind!='cafe' else 'plain'),.006).box(-.5,-.33,1.02,.5,.33,1.08,mat('#6d4a30' if kind=='bar' else '#b5ae9c','wood' if kind=='bar' else 'plain'),.012)
        for x0,x1 in((-.46,-.03),(.03,.46)): it.box(x0,.24,.14,x1,.27,.9,mat(b,'wood' if kind!='cafe' else 'plain'),.012)
        if kind=='bar': [it.box(x-.03,-.12,1.08,x+.03,-.04,1.42,P(c),.01).ball(x,-.08,1.46,.035,.035,.05,M('blk'),1) for x,c in((-.25,'#8a3a30'),(-.08,'#a08a3a'),(.09,'#35506a'))]; it.box(.2,-.1,1.08,.45,.18,1.085,mat('#4a5a45','fabric'),0).cyl(.32,.05,1.085,1.22,.035,P('#a5702c'))
        if kind=='cafe': it.box(-.42,-.2,1.08,.1,.2,1.34,P('#9fb0b4','#c0cccc',.6),.01); [it.ball(-.34+i*.11,.0,1.14,.045,.06,.035,P(c),1) for i,c in enumerate(('#a5702c','#8a5a3a','#b09a4a','#8a4a3a'))]; it.box(.18,-.2,1.08,.46,.1,1.42,M('chrome'),.02).box(.2,.1,1.12,.44,.16,1.2,M('blk'),.01)
        if kind=='rec': it.box(-.15,-.14,1.08,.25,-.1,1.38,M('blk'),.01).box(-.4,.02,1.08,-.2,.2,1.1,P('#c9c7bd'),0)
    return f
def backbar(it):
    m=mat('#4f3426','wood'); it.box(-1,-.2,0,1,.2,.9,m,.01).box(-1,-.2,.9,1,-.16,2.1,P('#6d7a80','#8f9c9f',.7),0); r=random.Random(2)
    for z in(.9,1.3,1.65):
        it.box(-1,-.18,z-.03,1,.05,z,m,.004); x=-.93
        while x<.93: it.cyl(x,-.07,z,z+.17,.03,P(r.choice(['#4c5a35','#5a3a24','#8a8a7a','#7a5a2c','#35503f'])),n=8).cyl(x,-.07,z+.17,z+.26,.012,P('#3a3a34'),n=6); x+=r.uniform(.075,.12)
    [it.box(s*1-.03,-.2,0,s*1+.03,.2,2.15,m,.01) for s in(-1,1)]
def stool(it): it.cyl(0,0,.7,.76,.17,mat('#6d3a30','fabric')).cyl(0,0,.03,.7,.025,M('blk')).cyl(0,0,0,.03,.18,M('blk'))
def ptable(it): it.cyl(0,0,.7,.745,.42,mat('#5d4029','wood'),n=28).cyl(0,0,.04,.7,.05,M('blk')).cyl(0,0,0,.04,.24,M('blk')).cyl(.12,.08,.745,.88,.037,P('#a5702c')).cyl(-.14,-.1,.745,.75,.05,P('#c9c7bd'))
def pooltable(it): it.box(-1.1,-.6,.5,1.1,.6,.82,mat('#4f3426','wood'),.02).box(-1,-.5,.815,1,.5,.825,mat('#3f6a4a','fabric'),0); [it.box(x-.07,y-.07,0,x+.07,y+.07,.5,mat('#4f3426','wood')) for x in(-.95,.95) for y in(-.45,.45)]; r=random.Random(6); [it.ball(r.uniform(-.8,.8),r.uniform(-.4,.4),.85,.03,.03,.03,P(c),1) for c in GOODS]
def sdesk(it): # pupil faces -y (north), chair behind
    m=mat('#a08a60','wood'); it.box(-.32,-.24,.66,.32,.2,.7,m,.008); [it.box(x-.015,y-.015,0,x+.015,y+.015,.66,M('met'),0) for x in(-.28,.28) for y in(-.2,.16)]; c=P('#44607a'); it.box(-.19,.42,.40,.19,.78,.43,c,.015).box(-.19,.75,.5,.19,.78,.8,c,.015); [it.box(x-.012,y-.012,0,x+.012,y+.012,.45,M('met'),0) for x in(-.17,.17) for y in(.45,.76)]; it.box(-.2,-.1,.7,.05,.1,.715,P('#c9c7bd'),0)
def board(it): it.box(-1.1,-.04,.85,1.1,.02,1.95,M('met'),.01).box(-1.05,.015,.9,1.05,.03,1.9,P('#c9cbc6','#b9bcb8',.5),0); r=random.Random(3); [it.box(-.9,.03,1.75-i*.13,-.9+r.uniform(.5,1.5),.033,1.765-i*.13,P('#3a4a6a'),0) for i in range(5)]
def pinboard(it): it.box(-.6,-.03,1.05,.6,.02,1.85,M('oak'),.01).box(-.56,.015,1.09,.56,.025,1.81,mat('#a5825a','fabric'),0); r=random.Random(7); [it.box(x,.025,z,x+r.uniform(.1,.2),.03,z+r.uniform(.12,.22),P(r.choice(['#c9c7bd','#b8a45a','#7a96a0','#a56a5a'])),0) for x,z in((-.5,1.15),(-.25,1.45),(.02,1.2),(.25,1.5),(-.5,1.5),(.3,1.15),(.02,1.55))]
def lockers(it): [it.box(-.6+i*.4,-.22,.05,-.2+i*.4,.2,1.85,P('#6d7f88'),.01).box(-.57+i*.4,.195,.1,-.23+i*.4,.215,1.8,P('#75888f'),.006).box(-.27+i*.4,.21,.9,-.25+i*.4,.225,1.05,M('blk'),0) for i in range(3)]
def cabinet(it): m=P('#8a8c80'); it.box(-.24,-.3,0,.24,.28,1.3,m,.008); [it.box(-.22,.27,.04+i*.32,.22,.295,.33+i*.32,m,.006).box(-.06,.295,.2+i*.32,.06,.31,.22+i*.32,M('chrome'),0) for i in range(4)]
def couch(it): it.box(-.95,-.32,.6,.95,.32,.72,mat('#3f5f6d','plain'),.04,2).box(.45,-.3,.7,.93,.3,.8,mat('#3f5f6d','plain'),.04,2).box(-.93,-.2,.725,.4,.2,.73,P('#c9cbc6'),0); [it.box(x-.02,y-.02,0,x+.02,y+.02,.6,M('chrome'),0) for x in(-.85,.85) for y in(-.26,.26)]
def cell(it): it.box(-.95,-.36,0,.95,.36,.42,M('conc'),.01).box(-.92,-.34,.42,.92,.34,.5,mat('#4a5a70','plain'),.03,2)
def rack(it):
    b=P('#3f5a78'); o=P('#a5602c'); 
    for x in(-1.4,1.4): [it.box(x-.04,y-.04,0,x+.04,y+.04,2.35,b,0) for y in(-.45,.45)]; [it.tube((x,-.45,z),(x,.45,z+.4),.015,b,4) for z in(.2,.9,1.6)]
    r=random.Random(9)
    for z in(.1,.95,1.75):
        it.box(-1.4,.42,z-.08,1.4,.48,z,o,0).box(-1.4,-.48,z-.08,1.4,-.42,z,o,0)
        for x in(-1.3,-.4,.5):
            if r.random()<.12: continue
            it.box(x,-.42,z,x+.8,.42,z+.1,mat('#8f7452','wood'),.004); h=r.uniform(.3,.55); c=r.choice(['#9a7d58','#8a6e4a','#a58a62','#6d7f88']); [it.box(x+.03+i*.38,-.38+j*.4,z+.1,x+.39+i*.38,.0+j*.4,z+.1+h,P(c),.006) for i in(0,1) for j in(0,1)]
def pallet(it): [it.box(-.55,y,.1,.55,y+.16,.13,mat('#8f7452','wood'),0) for y in(-.5,-.27,-.04,.19,.36)]; [it.box(x-.05,-.5,0,x+.05,.5,.1,mat('#8f7452','wood'),0) for x in(-.5,0,.5)]; [it.box(-.5+i*.34,-.45+j*.31,.13+k*.32,-.18+i*.34,-.16+j*.31,.44+k*.32,P(['#9a7d58','#8a6e4a'][(i+j+k)%2]),.006) for i in range(3) for j in range(3) for k in range(2)]
def bench2(it): it.box(-1,-.35,.84,1,.35,.92,mat('#7a6248','wood'),.008); [it.box(x-.05,y-.05,0,x+.05,y+.05,.84,M('met'),0) for x in(-.92,.92) for y in(-.28,.28)]; it.box(-.7,-.2,.92,-.3,.1,1.1,P('#8a3a30'),.02).box(.1,-.15,.92,.5,.1,.98,M('met'),.01).cyl(.75,.1,.92,1.05,.05,P('#a08a3a'))
def sinkbay(it): counter('sink')(it)
def swings(it): m=P('#6d7f88'); [it.tube((x,-.8,0),(x,0,2.2),.035,m).tube((x,.8,0),(x,0,2.2),.035,m) for x in(-1.5,1.5)]; it.tube((-1.5,0,2.2),(1.5,0,2.2),.04,m); [it.tube((x+s*.2,0,2.2),(x+s*.2,.12,.5),.008,M('met'),4) for x in(-.7,.7) for s in(-1,1)]; [it.box(x-.24,.0,.47,x+.24,.24,.5,M('blk'),.01) for x in(-.7,.7)]
def climb(it):
    c=[P('#8a3a30'),P('#3f5a78'),P('#a08a3a')]; [it.tube((x,y,0),(x,y,1.9),.035,c[0]) for x in(-.9,.9) for y in(-.9,.9)]; [it.tube((x0,y0,z),(x1,y1,z),.028,c[1+(i%2)]) for i,z in enumerate((.6,1.2,1.85)) for x0,y0,x1,y1 in((-.9,-.9,.9,-.9),(-.9,.9,.9,.9),(-.9,-.9,-.9,.9),(.9,-.9,.9,.9))]; [it.tube((x,-.9,1.85),(x,.9,1.85),.02,c[2]) for x in(-.5,0,.5)]
def goal(it): w=P('#c4c4bd'); it.tube((-1.5,0,0),(-1.5,0,1.8),.04,w).tube((1.5,0,0),(1.5,0,1.8),.04,w).tube((-1.5,0,1.8),(1.5,0,1.8),.04,w); [it.tube((x,0,1.8),(x,-.8,0),.006,w,4) for x in np.linspace(-1.5,1.5,14)]; [it.tube((-1.5,-.8*(1-z/1.8),z),(1.5,-.8*(1-z/1.8),z),.006,w,4) for z in np.linspace(0,1.7,8)]
def picnic(it): m=mat('#7a6248','wood'); [it.box(-.9,-.36+i*.185,.72,.9,-.2+i*.185,.76,m,.006) for i in range(4)]; [it.box(-.9,y-.13,.42,.9,y+.13,.46,m,.006) for y in(-.75,.75)]; [it.tube((x,-.75,0),(x,.1,.74),.04,m,6).tube((x,.75,0),(x,-.1,.74),.04,m,6).box(x-.03,-.8,.38,x+.03,.8,.42,m,0) for x in(-.65,.65)]
def bikes(it): [it.tube((x,-.3,0),(x,-.3,.7),.025,M('met')).tube((x,.3,0),(x,.3,.7),.025,M('met')).tube((x,-.3,.7),(x,.3,.7),.025,M('met')) for x in(-.7,0,.7)]
def vent(it): it.box(-.7,-.5,0,.7,.5,.7,P('#8a8c88','#74767a',.5),.02).cyl(0,0,.7,.76,.36,M('blk'),n=24); [it.box(-.6+i*.12,.5,.12,-.54+i*.12,.515,.58,M('blk'),0) for i in range(10)]
def litter(it): it.cyl(0,0,0,.85,.24,P('#2f3a34')).cyl(0,0,.85,.95,.27,P('#2f3a34'),.2)
def ambul(it): pass
def text(it,s,x,z,h,m,y=.0,d=.02,align='CENTER'):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.size=h*1.35; c.extrude=d/2; c.align_x=align; o=bpy.data.objects.new('t',c); bpy.context.scene.collection.objects.link(o); dg=bpy.context.evaluated_depsgraph_get(); me=o.evaluated_get(dg).to_mesh()
    V=[(x+v.co.x,y+v.co.z,z+v.co.y) for v in me.vertices]; F=[list(p.vertices) for p in me.polygons]; it.add(V,F+[f[::-1] for f in F],m); bpy.data.objects.remove(o)
SIGNS={'stores2':('WHARF STORES','#3a4f63','#d8cfba',9),'cafe2':('BRIDGE FISH BAR','#2f5f6b','#e2d9c2',5),'pub2':('THE FERRYMAN','#2a2f44','#c0a55a',5),'depot2':("KIRK'S GARAGE",'#7a3a2c','#d8cfba',9),'stores':('ALDER STORES','#2f4a3a','#d2cdb8',9),'cafe':('ROSE CAFE','#7a4a48','#d8cfba',5),'pub':('THE LAMB','#26302c','#c0a55a',5),'surgery':('MILL LANE SURGERY','#c4c4bb','#2f4a6a',7),'police':('POLICE','#26406a','#d0d0c8',4),'school':('ALDER PRIMARY SCHOOL','#7a2f2c','#d2cdb8',9),'depot':('HARGREAVE LOGISTICS','#3f5a78','#d2cdb8',9)}
def fascia(k):
    s,b,c,w=SIGNS[k]
    def f(it): it.box(-w/2,.06,-.3,w/2,.14,.3,P(b,None,.2),.012); text(it,s,0,-.13,.34,P(c),.15)
    return f
def shopwall(mt,v,ext=True):
    it=Item(f'w_{mt}_shop_{"V" if v else "H"}'); it.T=SW if v else Matrix.Identity(4); m=WM(mt); f=P('#3f4a46') if ext else P('#8a8c86')
    it.box(-.06,-TH,0,1.06,TH,.45,m,0,jit=0).box(-.06,-TH,2.2,1.06,TH,FH,m,0,jit=0)
    for a,b in((0,.045),(.955,1.0)): it.box(a,-.05,.45,b,.05,2.2,f,.004)
    it.box(0,-.05,2.14,1,.05,2.2,f,.004).box(0,-.07,.43,1,.09,.48,f,.004).box(0,-.03,1.72,1,.03,1.76,f,.003); return it
def gdoor(v):
    o=[]
    for nm,ang in(('closed',0),('open',80)):
        d=Item(f'glassdoor_{nm}_'+'HV'[v]); d.T=(SW if v else Matrix.Identity(4))@Matrix.Translation((.09,0,0))@Matrix.Rotation(math.radians(-ang),4,'Z'); f=P('#3f4a46'); [d.box(*b,f,.004) for b in((0,-.02,.01,.08,.02,2.03),(.74,-.02,.01,.82,.02,2.03),(.08,-.02,.01,.74,.02,.2),(.08,-.02,1.93,.74,.02,2.03))]; d.box(.08,-.006,.2,.74,.006,1.93,P('#5a6a70','#7a8a90',.6),0).box(.7,.02,.8,.73,.06,1.3,M('chrome'),0); o.append(d)
    return o
def allcivic():
    o=[]; a=lambda *x,**k:o.extend(mk(*x,**k))
    a('shelf',shelf,A2);a('chiller',chiller,A2);a('produce',produce,A2);a('till',till,A2);a('trolleys',trolleys);a('bar',servery('bar'),A4);a('cafec',servery('cafe'),A4);a('recep',servery('rec'),A4);a('backbar',backbar,A2);a('stool',stool);a('ptable',ptable);a('pool',pooltable,A2)
    a('sdesk',sdesk);a('board',board,A2);a('pinboard',pinboard,A2);a('lockers',lockers,A2);a('cabinet',cabinet,A2);a('couch',couch,A2);a('cellbed',cell,A2);a('rack',rack,A2);a('pallet',pallet);a('workbench',bench2,A2)
    a('swings',swings,A2);a('climb',climb);a('goal',goal,A2);a('picnic',picnic,A2);a('bikes',bikes);a('vent',vent);a('litter',litter)
    for k in SIGNS: a('sign_'+k,fascia(k),(0,1) if k in('police','pub','pub2') else (0,))
    for v in(0,1):
        for m in('brick','brown','render','white','ktile','cream'): o.append(shopwall(m,v,m in('brick','brown','render')))
        g=Item('bigglass_'+'HV'[v]); g.T=SW if v else Matrix.Identity(4); g.box(.045,-.01,.48,.955,.01,2.14,P('#5a666b','#454f54'),0); o.append(g)
        p=Item('parapet_'+'HV'[v]); p.T=g.T; p.box(-.06,-.07,0,1.06,.07,.3,WM('render'),0,jit=0).box(-.07,-.1,.3,1.07,.1,.36,M('conc'),.01); o.append(p); o+=gdoor(v)
    it=Item('duct_0'); it.box(-2,-.1,0,2,.1,.12,M('met')); 
    return o
if __name__=='__main__':
    reset(); L=allcivic(); res=[]
    for i in range(0,len(L),40): res+=render(L[i:i+40],40,W=3000,tag='civic')
    save(res,'../out/civic.pkl'); view.sheet(res,'/tmp/civic.png',1900,1); print(sum(s['a'].size for s in res)/1e6,len(res))
