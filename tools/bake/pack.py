"""Packs baked sprites into texture atlases + JSON index."""
import pickle,json,numpy as np,cv2,sys,glob,os,rectpack
from PIL import Image
from core import to8
OUT='../../art/'; idx={'s':{},'g':[],'p':{},'pages':{}}
only=set(json.load(open('used.json'))) if os.path.exists('used.json') else None
def shelf(rects,size,pad):
    '''height-sorted shelves with gap reuse: dense for thousands of similar people frames'''
    order=sorted(range(len(rects)),key=lambda i:(-rects[i][1],-rects[i][0])); sh=[]; H=[0]; r={}
    for i in order:
        w,h=rects[i][0]+pad,rects[i][1]+pad; best=None
        for s in sh:
            if s[3]+w<=size and s[2]>=h and (best is None or s[2]<best[2]): best=s
        if best is None:
            b=next((k for k,v in enumerate(H) if v+h<=size),None)
            if b is None: H.append(0); b=len(H)-1
            best=[b,H[b],h,0]; H[b]+=h; sh.append(best)
        r[i]=(best[0],best[3]+1,best[1]+1); best[3]+=w
    return r
def place(rects,size,maxbins,pad=3):
    if len(rects)>900: return shelf(rects,size,pad)
    p=rectpack.newPacker(rotation=False,pack_algo=rectpack.MaxRectsBssf if len(rects)<900 else rectpack.SkylineMwfl,sort_algo=rectpack.SORT_SSIDE if len(rects)<900 else rectpack.SORT_AREA)
    for i,(w,h) in enumerate(rects): p.add_rect(w+pad,h+pad,i)
    p.add_bin(size,size,count=maxbins); p.pack(); r={i:(b,x+1,y+1) for b,x,y,w,h,i in p.rect_list()}
    assert len(r)==len(rects),f'atlas overflow {len(r)}/{len(rects)}'; return r
def bleed(img):  # colour under transparent texels, for clean mipmaps
    a=img[...,3]>0; 
    if not a.any(): return img
    _,lab=cv2.distanceTransformWithLabels((~a).astype('uint8'),cv2.DIST_L2,3,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.nonzero(a); lut=np.zeros((lab.max()+1,3),'uint8'); lut[lab[ys,xs]]=img[ys,xs,:3]; o=img.copy(); o[~a,:3]=lut[lab[~a]]; return o
def statics():
    S=[]
    for f in('build','props','green','cars'):
        for sp in pickle.load(open(f'out/{f}.pkl','rb')):
            if only and sp['name'] not in only: continue
            A=sp['a']; ys,xs=np.nonzero(A); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; c=np.s_[y0:y1,x0:x1]; q={k:sp[k][c] for k in('a','rgb','nv','d','m')}
            dm,dM=float(q['d'][q['a']].min()),float(q['d'][q['a']].max()); dM=max(dM,dm+.05); col,aux=to8(q,.45); aux[...,2]=(np.clip((q['d']-dm)/(dM-dm),0,1)*255).round(); S.append((sp['name'],bleed(col),aux,sp['ox']-x0,sp['oy']-y0,dm,dM))
    for d in pickle.load(open('out/flat.pkl','rb'))['decals']: im=d['img']; S.append((d['name'],bleed(im),None,d['ox'],d['oy'],0,0))
    print('static area',sum(s[1].shape[0]*s[1].shape[1] for s in S)/1e6)
    r=place([s[1].shape[1::-1] for s in S],4096,2); n=max(v[0] for v in r.values())+1; C=np.zeros((n,4096,4096,4),'uint8'); X=np.zeros((n,4096,4096,3),'uint8'); H=[0]*n
    for i,(nm,c,a,ox,oy,dm,dM) in enumerate(S):
        b,x,y=r[i]; h,w=c.shape[:2]; C[b,y:y+h,x:x+w]=c; H[b]=max(H[b],y+h)
        if a is not None: X[b,y:y+h,x:x+w]=a
        idx['s'][nm]=[b,x,y,w,h,round(ox,2),round(oy,2),round(dm,3),round(dM,3)]
    for b in range(n):
        h=(H[b]+7)//4*4; Image.fromarray(C[b,:h]).save(OUT+f'world{b}.webp',quality=90,method=4,exact=True); Image.fromarray(X[b,:h]).save(OUT+f'world{b}n.webp',lossless=True,quality=60,method=3); print('page',b,h)
    idx['pages']['world']=n
def ground():
    G=pickle.load(open('out/flat.pkl','rb'))['ground']; idx['g']=list(G); Image.fromarray(np.vstack(list(G.values()))).save(OUT+'ground.webp',quality=92,method=5)
def people():
    P=[]
    for k in [f'c{i}' for i in range(12)]+[f'z{i}' for i in range(8)]:
        f=f'out/p_{k}.pkl'
        if os.path.exists(f): P+=pickle.load(open(f,'rb'))
    print('people area',sum(p['img'].shape[0]*p['img'].shape[1] for p in P)/1e6,len(P))
    r=place([p['img'].shape[1::-1] for p in P],4096,3,2); n=max(v[0] for v in r.values())+1; C=np.zeros((n,4096,4096,4),'uint8'); H=[0]*n
    for i,p in enumerate(P):
        b,x,y=r[i]; h,w=p['img'].shape[:2]; C[b,y:y+h,x:x+w]=bleed(p['img']); H[b]=max(H[b],y+h); m=p['meta']; idx['p'].setdefault(p['name'],{}).setdefault(m['anim'],{})[f"{m['f']},{m['a']//45}"]=[b,x,y,w,h,p['ox'],p['oy']]
    for b in range(n): h=(H[b]+7)//4*4; Image.fromarray(C[b,:h]).save(OUT+f'people{b}.webp',quality=88,method=4,exact=True)
    idx['pages']['people']=n
statics();ground();people()
json.dump(idx,open(OUT+'index.json','w'),separators=(',',':'),default=lambda o:o.item()); os.system(f'ls -la {OUT}')
