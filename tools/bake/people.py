from human import *; import view,sys,time,pickle
SKIN=dict(l='#cfa288',m='#b98766',d='#6f4a35',b='#4c3226',a='#c69a72')
def P(**k):
    b={x:k.pop(x) for x in('sex','age','mus','wt','race','height') if x in k}; b.setdefault('mus','min'); return Person(**b),k
CIV=[ # name, body, dress, skin, hair
 dict(b=dict(sex='male',height=1.80),d=dict(top='#8b9499',jacket='#3c3a34',bottom='#39445a',sleeve=.7),s=dict(tone=SKIN['l'],beard=.4),h=('short','#2b1c12')),
 dict(b=dict(sex='female',height=1.66),d=dict(top='#7d4541',bottom='#2a2c33',shoes='#5a4030'),s=dict(tone=SKIN['l'],lips='#9a4d48'),h=('long','#4a2f1b')),
 dict(b=dict(sex='male',age='old',wt='max',height=1.73),d=dict(top='#66705a',bottom='#6a5f4b',shoes='#3a2c20'),s=dict(tone=SKIN['l'],hair='#8d8a84',beard=.25),h=('bald','#8d8a84')),
 dict(b=dict(sex='female',age='old',height=1.60),d=dict(top='#7f7391',bottom=None,skirt=('#4a4d55',.55),shoes='#2b2724'),s=dict(tone=SKIN['l'],hair='#a9a59c'),h=('bob','#a7a298')),
 dict(b=dict(sex='male',mus='average',race='african',height=1.83),d=dict(top='#3f5a6d',bottom='#55524a',vest='#a8952f',shoes='#5b4326',sleeve=.95),s=dict(tone=SKIN['b'],lips='#5a342c',hair='#15100d',beard=.5),h=('buzz','#17110e')),
 dict(b=dict(sex='female',race='african',height=1.69),d=dict(top='#a39a86',bottom='#3b4a63',jacket='#5a3f35',sleeve=.7),s=dict(tone=SKIN['d'],lips='#7a4038',hair='#17110e'),h=('bun','#1b1410')),
 dict(b=dict(sex='male',race='asian',height=1.74),d=dict(top='#c4c2bb',bottom='#2b2d33',shoes='#1b1918',tscale=1),s=dict(tone=SKIN['a'],hair='#14110f'),h=('messy','#17130f')),
 dict(b=dict(sex='female',race='asian',height=1.62),d=dict(top='#4c6b62',bottom='#8a8272',sleeve=.5,shoes='#7a7873'),s=dict(tone=SKIN['a'],lips='#a2534c',hair='#16110f'),h=('long','#1a1411')),
 dict(b=dict(sex='male',mus='average',height=1.82),d=dict(top='#2a3038',bottom='#23262b',vest='#6f7d2a',shoes='#141313'),s=dict(tone=SKIN['l'],hair='#4b3a28'),h=('buzz','#4b3a28')),
 dict(b=dict(sex='male',age='child',height=1.28),d=dict(top='#8a3b34',bottom='#4b4f58',sleeve=.95,shoes='#2a2a2c'),s=dict(tone=SKIN['l'],hair='#6a4a2c'),h=('messy','#6a4a2c')),
 dict(b=dict(sex='female',age='child',height=1.18),d=dict(top='#5e6f8e',bottom=None,skirt=('#5b5d66',.45),shoes='#241f1f'),s=dict(tone=SKIN['l'],hair='#8a6538'),h=('long','#80592f')),
 dict(b=dict(sex='male',wt='max',mus='average',height=1.77),d=dict(top='#51402f',top2='#7a6a50',topk='check',tscale=26,bottom='#3b4254'),s=dict(tone=SKIN['m'],hair='#2a1c12',beard=.8),h=('short','#2a1c12')),
 dict(b=dict(sex='male',height=1.81),d=dict(top='x',jacket='x',bottom='x',shoes='x',sleeve=.7,loose=.8),s=dict(tone='x'),h=('short','x')),
 dict(b=dict(sex='male',height=1.70),d=dict(top='x',bottom='x',loose=1.35),s=dict(tone='x'),h=('messy','x')),
 dict(b=dict(sex='female',height=1.61),d=dict(top='x',bottom='x',loose=.8,sleeve=.5),s=dict(tone='x'),h=('long','x')),
 dict(b=dict(sex='female',wt='max',height=1.65),d=dict(top='x',jacket='x',bottom='x',sleeve=.7),s=dict(tone='x'),h=('bob','x')),
 dict(b=dict(sex='female',height=1.71),d=dict(top='x',bottom=None,skirt=('x',.62),sleeve=.25),s=dict(tone='x'),h=('bun','x')),
 dict(b=dict(sex='male',mus='average',height=1.78),d=dict(top='x',bottom='x',sleeve=.42),s=dict(tone='x',beard=.6),h=('bald','x')),
]
ZT=['#8c9078','#83896f','#93907c','#7b8270','#6a6d58','#8a8d7a','#7f8570','#555a48']
ZOM=[
 dict(b=dict(sex='male',height=1.76),d=dict(top='#7f7d70',bottom='#454b57',tear=.60),h=('messy','#2a231c')),
 dict(b=dict(sex='female',height=1.66),d=dict(top='#6d4b46',bottom='#33343a',tear=.58,sleeve=.5),h=('long','#3a2a1c')),
 dict(b=dict(sex='male',wt='max',height=1.75),d=dict(top='#8d8a80',bottom='#4d4537',tear=.62),h=('bald','#6d685f')),
 dict(b=dict(sex='male',mus='average',height=1.81),d=dict(top='#33404a',bottom='#2c2e33',vest='#7f7a2a',tear=.6),h=('buzz','#2b241d')),
 dict(b=dict(sex='female',age='old',height=1.61),d=dict(top='#6d6675',bottom=None,skirt=('#494a4c',.6),tear=.62),h=('bob','#8f8b82')),
 dict(b=dict(sex='male',height=1.78),d=dict(top='#8f9296',jacket='#35332f',bottom='#2f3035',tear=.6,sleeve=.7),h=('short','#1f1813')),
 dict(b=dict(sex='female',height=1.70),d=dict(top='#9a9d98',bottom='#5a6d70',tear=.6),h=('bun','#5a4128')),
 dict(b=dict(sex='male',race='african',height=1.80),d=dict(top='#5c5238',top2='#383a34',topk='check',tscale=26,bottom='#3a4150',tear=.6),h=('buzz','#17120f')),
]
def make(kind,i):
    c=(CIV if kind=='c' else ZOM)[i]; b=dict(mus='min'); b.update(c['b']); p=Person(**b); 
    if kind=='c': dress(p,seed=i,**c['d']); p.skinmesh(seed=i,**c['s'])
    else:
        dress(p,seed=i+20,**c['d']); p.skinmesh(ZT[i],zombie=1,seed=i,hair='#2a2520')
        # blood soaked into clothing
        N=[]
        sk=[l for l in p.L if l[4] is not None]
        for (V,W,F,m,col) in [l for l in p.L if l[4] is None]:
            nz=np.array([mnoise.noise(Vector(V[f].mean(0)*5.5)+Vector((i*3.1,0,1)))+.5*mnoise.noise(Vector(V[f].mean(0)*17)) for f in F]); fr=np.array([V[f].mean(0)[1]<0 for f in F])
            hot=nz>np.where(fr,.40,.62); N+=[(V,W,[f for f,k in zip(F,hot) if not k],m,col),(V,W,[f for f,k in zip(F,hot) if k],mat('#b4b4b4','grime','#7a7a7a',2,mid=8),col)]
        p.L=[l for l in N if l[2]]+sk
    p.hair(*c['h'],seed=i); return p
ZW=BVH(MH+'animations/zombie/zombieWalk1.bvh').poses()[2:30]
D8=[k*45 for k in range(8)]; D4=[0,90,180,270]
def anims(kind,i):
    if kind=='c':
        for f in range(10):
            for a in D8: yield 'walk',f,a,walkpose(f/10,arm=20 if i not in(2,3) else 12,lean=3 if i not in(2,3) else 9,amp=1 if i not in(2,3) else .75),None
        for f in range(3):
            for a in D8: yield 'idle',f,a,IDLE[f],None
        for a in D8: yield 'talk',0,a,TALK,None
        for f in range(2):
            for a in D4: yield 'use',f,a,USE[f],None
        for a in D4: yield 'sit',0,a,SIT[0],None
        for f in range(2):
            for a in D4: yield 'sitw',f,a,SITW[f],None
        for a in D8: yield 'argue',0,a,ARGUE,None
        for a in D4: yield 'sleep',0,a,LIE,lie
    else:
        for f in range(12):
            for a in D8: yield 'walk',f,a,ZW[int(f*28/12)],None
        for f in range(3):
            for a in D8: yield 'idle',f,a,ZIDLE[f],None
        for f in range(4):
            for a in D8: yield 'atk',f,a,zatk(f),None
        for f in range(2):
            for a in D4: yield 'eat',f,a,zeat(f),None
        for f in range(2):
            for a in(0,90): yield 'dead',f,a,DEAD[f],lie if f==0 else lief
def compact(sp):
    c,_=to8(sp); n=sp['nv']; z=np.sqrt(np.clip(1-(n**2).sum(2),0,1)); L=np.array((-.25,.62,.74)); d=np.clip(n[...,0]*L[0]+n[...,1]*L[1]+z*L[2],0,1)
    v=np.clip(c[...,:3].astype('f').mean(2)*(.80+.32*d)*.92,0,255); i=sp['mi']; c=np.dstack([v,i,sp['a']*255]).round().astype('uint8')
    ys,xs=np.nonzero(sp['a']); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    return dict(img=c[y0:y1,x0:x1].copy(),ox=sp['ox']-x0,oy=sp['oy']-y0,name=sp['name'],meta=sp['meta'])
def bake(kind,i,flt=None,sm=40,chunk=36):
    reset(); p=make(kind,i); its=[]; L=p.L; out=[]
    def flush():
        if not its: return
        r=render(its,sm,W=2048,tag=f'{kind}{i}'); out.extend(r if flt else [compact(q) for q in r])
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
        its.clear()
    for n,f,a,Ps,post in anims(kind,i):
        if flt and not flt(n,f,a): continue
        if n=='sleep':
            zc=p.zh+(p.zn-p.zh)*.45; p.L=[(V,W,[q for q in F if V[q].mean(0)[2]>zc],m,c) for V,W,F,m,c in L]; p.L=[l for l in p.L if l[2]]
        else: p.L=L
        me,V=p.mesh(Ps,a,post); its.append((f'{kind}{i}',me,V,dict(anim=n,f=f,a=a)))
        if len(its)>=chunk: flush()
    flush(); return out
if __name__=='__main__':
    for a in sys.argv[1:]:
        t=time.time(); save(bake(a[0],int(a[1:])),f'out/q_{a}.pkl'); print('DONE',a,time.time()-t,flush=True)
