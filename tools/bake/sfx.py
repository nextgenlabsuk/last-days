# Builds audio/real.mp3: every recorded sound, one after another, plus js/sounds.js, the list of where each one starts.
# Sources: the npm package game-sound-effects (CC0: Kenney, OpenGameArt, FSD50K/Freesound). Usage: sfx.py <package/public/sounds> <web>
import sys,json,subprocess,glob,os,numpy as np
SRC,WEB=sys.argv[1:3]; SR=32000; syn=json.load(open('syn.json')); rng=np.random.default_rng(7); used=set()
def load(n,rate=1.0,hp=0,lp=0,a=0,b=None):
    f=glob.glob(f'{SRC}/*/{n}.mp3'); assert f,n; used.add(os.path.relpath(f[0],SRC)); af=[f'asetrate={int(44100*rate)}'] if rate!=1 else []
    af.append(f'aresample={SR}'); 
    if hp: af.append(f'highpass=f={hp}')
    if lp: af.append(f'lowpass=f={lp}')
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f[0],'-af',','.join(af),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(np.float64); x=x[int(a*SR):int(b*SR) if b else None]; return x
def trim(x,db=-42):
    k=np.abs(x).max()*10**(db/20); i=np.nonzero(np.abs(x)>k)[0]; x=x[max(0,i[0]-40):i[-1]+1].copy(); n=min(len(x)//4,int(.03*SR)); x[-n:]*=np.linspace(1,0,n); m=min(24,len(x)); x[:m]*=np.linspace(0,1,m); return x
def mix(*p):
    n=max(int(o*SR)+len(x) for x,_,o in p); y=np.zeros(n)
    for x,g,o in p: i=int(o*SR); y[i:i+len(x)]+=x/ (np.abs(x).max()+1e-9)*g
    return y
def act(x):
    w=int(SR*.05); E=np.sort([np.mean(x[i:i+w]**2) for i in range(0,max(1,len(x)-w+1),w)])[::-1]; return np.sqrt(np.mean(E[:max(1,int(np.ceil(len(E)*.4)))]))
def drive(x,k): x=x/np.abs(x).max(); return np.tanh(x*k)
def loop(x,f=.8):
    n=int(f*SR); t=np.linspace(0,1,n); y=x[:-n].copy(); y[:n]=y[:n]*np.sqrt(t)+x[-n:]*np.sqrt(1-t); return y
S={}; LOOP={}
steps=lambda k,**o:[trim(load(f'footstep_{k}_00{i}',**o)) for i in range(5)]
S['step_pave']=steps('concrete'); S['step_grass']=steps('grass'); S['step_snow']=steps('snow'); S['step_wood']=steps('wood'); S['step_soft']=steps('carpet')
S['step_gravel']=[trim(mix((load(f'footstep_grass_00{i}',rate=1.12),.8,0),(load(f'footstep_concrete_00{i}',hp=900),.5,.01))) for i in range(5)]
S['door']=[trim(load(n)) for n in ['doorOpen_1','doorOpen_2']]+[trim(mix((load('doorOpen_1'),1,0),(load(c),.3,.1))) for c in ['creak1','creak3']]; S['shut']=[trim(load(f'doorClose_{i}')) for i in (1,2,3,4)]
S['cardoor']=[trim(mix((load(f'impactSoft_heavy_00{i}',rate=.9),1,0),(load('metalLatch'),.4,.0),(load(f'impactTin_medium_00{i}',rate=.7,lp=1800),.35,.01))) for i in (0,1,2)]
S['glass']=[trim(mix((load(f'impactGlass_heavy_00{i}'),1,0),(load(f'impactGlass_medium_00{(i+2)%5}'),.6,.07),(load(f'impactGlass_light_00{i}'),.45,.19),(load(f'impactGlass_light_00{(i+1)%5}'),.35,.34))) for i in range(4)]
S['smash']=[trim(mix((load(f'impactWood_heavy_00{i}',rate=.8),1,0),(load(f'impactPlank_medium_00{i}'),.9,.05),(load(f'impactPlank_medium_00{i+1}',rate=.85),.7,.17),(load('wood_chop-1'),.7,.02))) for i in range(3)]
S['bang']=[trim(load(f'impactWood_heavy_00{i}',rate=.78)) for i in range(5)]; S['thud']=[trim(load(f'impactSoft_heavy_00{i}',rate=.9)) for i in range(5)]
S['hit']=[trim(mix((load(f'impactPunch_heavy_00{i}'),1,0),(load(f'squish-{i%5+1}'),.4,.015))) for i in range(5)]; S['swing']=[trim(load(n)) for n in ['whoosh-2','whoosh-5']]+[trim(load('whoosh-5',rate=.85))]
S['hammer']=[trim(load(f'hammer-{i}')) for i in (1,2,3,4,5)]
S['axe']=[trim(load(f'wood_chop-{i}')) for i in (2,3,4)]+[trim(mix((load('wood_chop-3',rate=.9),1,0),(load('chop'),.6,.0)))]; S['tree']=[trim(mix((load(c,rate=.55),.55,0),(load('twig_snap-1',rate=.6),.8,.75),(load('leaves-4',rate=.8),.8,.9),(load(f'impactWood_heavy_00{i}',rate=.5),1,1.7),(load(f'leaves-{i+1}',rate=.75),.9,1.72)),-48) for i,c in ((1,'creak1'),(2,'creak3'))]
S['shot']=[trim(mix((load(n),1,0),(load(c,hp=1500),.10,.55)),-50) for n,c in (('gunshot-2','casing-1'),('gunshot-3','casing-2'))]+[trim(load('gunshot-3',rate=1.07),-50)]
S['shotgun']=[trim(mix((load(n,rate=.84),1,0),(load('impactPunch_heavy_001',rate=.6),.6,0)),-50) for n in ('gunshot-1','gunshot-4')]
S['reload']=[trim(load(f'reload-{i}')) for i in (1,2,3,4)]
S['crash']=[trim(mix((load(f'tire_skid-{i}',b=1.0),.5,0),(load(f'car_crash-{i}'),1,.75),(load(f'impactMetal_heavy_00{i}',rate=.6),.6,.76),(load(f'impactGlass_heavy_00{i}'),.4,.9))) for i in (1,2)]
S['horn']=[trim(loop(load('car_horn-1',rate=.86),.08).repeat(1))]; h=S['horn'][0]; S['horn']=[trim(np.concatenate([h[:int(.3*SR)],h[int(.1*SR):int(.3*SR)],h[int(.1*SR):]]))]
S['siren']=[trim(load('siren-1',a=0,b=6))]; S['alarm']=[trim(load('alarm-1'))]; S['plane']=[trim(load('airplane-1'),-34)]; S['flare']=[trim(mix((load('spray-1',rate=.8),.6,0),(load('firework-1'),1,.0)))]
S['bite']=[trim(mix((load(f'squish-{i}'),1,0),(load(f'eat-{i}',rate=.8),.6,.05))) for i in (1,2,3,4,5)]; S['chew']=[trim(mix((load(f'eat-{i}',rate=.75,lp=6000),1,0),(load(f'squish-{6-i}',rate=.8),.55,.22))) for i in (1,2,3,4,5)]
S['drag']=[trim(load(f'cloth{i}',rate=.75)) for i in (1,2,3,4)]
Z=lambda i,r=1,**o:load(f'zombie-{i}',rate=r,**o)
S['moan']=[trim(Z(1,.82)),trim(Z(2,.8)),trim(Z(5,.7)),trim(Z(4,.72))]; S['groan']=[trim(Z(2,.92)),trim(Z(4,.84)),trim(Z(5,.82)),trim(Z(3,.8))]
S['wail']=[trim(mix((Z(1,.7),1,0),(Z(5,.6),.4,.7))),trim(mix((Z(1,.76),1,0),(Z(2,.66),.5,.5)))]; S['hunger']=[trim(mix((Z(3,.9),1,0),(Z(5,.86),.8,.55))),trim(mix((Z(5,.95),1,0),(Z(3,.82),.8,.45))),trim(Z(3,.74))]
S['lunge']=[trim(load('roar-4',rate=.95)),trim(load('roar-5')),trim(Z(4,1.05)),trim(mix((Z(3,1.08),1,0),(load('roar-5',rate=.9),.7,.03)))]
S['snarl']=[trim(load('roar-1',rate=1.05,b=1.5)),trim(mix((Z(3),1,0),(load('roar-4',rate=.8),.8,.06))),trim(mix((Z(5,1.1),1,0),(load('roar-1',rate=.9,a=.3,b=1.3),.6,.05)))]
S['shriek']=[trim(drive(mix((load('scream-1',rate=.9),1,0),(load('roar-1',rate=1.25),.6,.02)),2.2)),trim(drive(mix((load('scream-1',rate=1.05),1,0),(load('roar-4',rate=1.2),.7,0)),2.6))]
S['rattle']=[trim(load(f'snore-{i}',rate=.72,b=2.2)) for i in (1,2,3)]; S['rasp']=[trim(mix((load('breath-3',rate=.7,b=3.0),1,0),(load('snore-1',rate=.6,b=2),.35,.1))),trim(load('gasp-3',rate=.7,b=2.4))]
S['gurgle']=[trim(mix((Z(5,.7),1,0),(load(f'bubbles-{i}',rate=.7,b=1.2),.5,.05))) for i in (1,3)]
S['scream_f']=[trim(load('scream-1')),trim(load('scream-1',rate=1.07)),trim(load('scream-1',rate=.93))]; S['scream_m']=[trim(load('scream-1',rate=r,lp=5000)) for r in (.68,.73)]
S['grunt_f']=[trim(load('gasp-1',rate=1.12)),trim(load('gasp-2',rate=1.25)),trim(load('breath-1',rate=1.05))]; S['grunt_m']=[trim(load('gasp-1',rate=.86)),trim(load('gasp-2',rate=.92)),trim(load('breath-1',rate=.85))]
S['thunder']=[trim(load('thunder-1'),-50),trim(load('thunder-1',rate=.82),-50)]; S['sparrow']=[trim(load('bird-5')),trim(load('bird-4',rate=1.15))]; S['robin']=[trim(load('bird-1',b=3.4)),trim(load('bird-2',b=3.4)),trim(load('bird-3'))]
S['owl']=[trim(load('owl-2')),trim(load('owl-1',b=3.6))]; S['dog']=[trim(load(f'dog-{i}')) for i in (1,3,4)]; S['crow']=[trim(load('crow-1')),trim(load('crow-1',rate=.9))]
S['baa']=[trim(load('sheep-1',b=2.4)),trim(load('sheep-2',b=2.4)),trim(load('sheep-1',rate=1.12,b=2.2)),trim(load('sheep-2',rate=.9,b=2.4))]; S['cluck']=[trim(load(f'chicken-{i}',b=2.0)) for i in (1,2,3,4)]
S['church']=[trim(load('impactBell_heavy_000',rate=.42),-46)]; S['shopbell']=[trim(load('bell-3')),trim(load('bell-3',rate=1.08))]
S['hiss']=[trim(load(f'hiss-{i}')) for i in (2,3)]; S['keys']=[trim(load('typing-1',b=2.2))]; S['box']=[trim(load(f'impactSoft_medium_00{i}')) for i in (0,1,2)]+[trim(load(f'impactGeneric_light_00{i}')) for i in (0,1)]
S['water']=[trim(load('water_flow-1',b=2.6)),trim(load('pour-1',b=2.6))]; S['flush']=[trim(load(f'toilet_flush-{i}')) for i in (1,3)]; S['plates']=[trim(load(f'dishes-{i}')) for i in (1,2,3,4)]; S['page']=[trim(load(f'page_turn-{i}')) for i in range(1,6)]
S['eat']=[trim(load(f'eat-{i}')) for i in (1,2,4)]; S['drink']=[trim(load(f'drink-{i}',hp=60)) for i in (1,3,5)]; S['heart']=[trim(load('heartbeat-1')),trim(load('heartbeat-2'))]; S['take']=[trim(load(n)) for n in ('handleSmallLeather','handleSmallLeather2','clothBelt','dropLeather')]
LOOP['rain']=loop(load('rain-1',hp=90)); LOOP['crowd']=loop(load('crowd-1')); LOOP['sizzle']=loop(load('frying_sizzle-2',hp=120)); LOOP['hum']=loop(load('traffic-4',lp=1500),1.5)
LOOP['fire']=loop(mix((load('campfire-1',hp=260),1,0),(load('campfire-2',hp=180),.7,3),(load('campfire-3',hp=180),.7,8.5))[:15*SR],1)
w=load('wind-4'); n=np.convolve(rng.standard_normal(len(w)+400),np.hanning(60),'same')[:len(w)]; e=np.abs(np.convolve(w,np.ones(9000)/9000*1,'same')); e=np.convolve(np.abs(w),np.ones(16000)/16000,'same'); LOOP['wind']=loop(w/np.abs(w).max()*.45+n/np.abs(n).max()*e/e.max()*.9,1.5)
L=14*SR; y=np.zeros(L+3*SR)
for i in range(46): x=trim(Z(int(rng.integers(1,6)),float(rng.uniform(.62,.98)),lp=2600)); o=int(rng.uniform(0,L)); y[o:o+len(x)]+=x[:len(y)-o]/act(x)*rng.uniform(.3,1)
y[:3*SR]+=y[L:]; LOOP['horde']=y[:L]
idx={}; out=b''; N=0
def put(k,x,lp):
    global out,N
    r=syn.get(k,{'rms':.12})['rms']; x=x*(r/act(x)); p=np.abs(x).max(); n0=len(x)
    if p>.97: x=np.where(np.abs(x)>.7,np.sign(x)*(.7+.27*np.tanh((np.abs(x)-.7)/.27)),x)
    if lp: q=int(.3*SR); x=np.concatenate([x[-q:],x,x[:q]]) # wraps round, so where exactly the player cuts does not matter
    d=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','72k' if lp or len(x)>SR*3 else '88k','-write_xing','0','-id3v2_version','0','-f','mp3','-'],input=x.astype(np.float32).tobytes(),capture_output=True,check=True).stdout; idx.setdefault(k,[]).append([len(out),len(d),round(n0/SR,4)]+([1] if lp else [])); out+=d; N+=1
for k,v in S.items():
    for x in v: put(k,x,0)
for k,x in LOOP.items(): put(k,x,1)
open(WEB+'/audio/real.mp3','wb').write(out); open(WEB+'/js/sounds.js','w').write('// Where each recorded sound starts inside audio/real.mp3: [first byte, bytes, seconds, loops]. Written by bake/sfx.py. All CC0; see audio/credits.txt.\nexport const REAL = '+json.dumps(idx,separators=(',',':'))+';\n')
open(WEB+'/audio/credits.txt','w').write('''The recorded sounds in real.mp3 are all CC0 1.0 (public domain dedication): free to use, no credit required. Thank you anyway to:

- Kenney (kenney.nl): Impact Sounds and RPG Audio
- The authors on OpenGameArt (opengameart.org)
- Freesound (freesound.org) authors, through the CC0 clips of the FSD50K dataset

They came through the npm package game-sound-effects 0.2.6, whose README states CC0 1.0 for every sound. Here they are trimmed, layered, re-pitched and levelled by bake/sfx.py.

Source files used:
'''+'\n'.join(sorted(used))+'\n')
json.dump(sorted(used),open('used.json','w')); print(N,'clips',len(out)//1024,'KB',len(used),'sources; replaced',len([k for k in idx if k in syn]),'of',len(syn),'still made in code:',[k for k in syn if k not in idx])
