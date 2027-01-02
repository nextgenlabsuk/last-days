"""Top-down ground textures and decals for the 3D view, from the same recipes as flat.py. Usage: python3 solid_ground.py ../../view3d"""
import sys,json,cv2,numpy as np
src=open('flat.py').read(); a=src.index('M=np.array([[1,-1,S]'); b=src.index('# ---- decals'); c=src.index('O=[]\n'); ns={}; exec(src[:a]+src[b:c],ns); out=sys.argv[1]
L=json.load(open('../../art/index.json'))['g']; T=ns['T']; N=512; im=np.zeros((N*len(L),N,3),'uint8')
for i,k in enumerate(L):
    if k in T: im[i*N:(i+1)*N]=(np.clip(T[k],0,1)*255).round()
cv2.imwrite(out+'/ground.webp',im[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,84])
W=1024; x=y=4; rh=0; R={}; A=np.zeros((1024,W,4),'f')
for k,d in sorted(ns['D'].items(),key=lambda q:-q[1].shape[0]):
    h,w=d.shape[:2]; s=.5 if max(w,h)>80 else 1.; q=cv2.resize(d,(max(1,int(w*s)),max(1,int(h*s))),interpolation=cv2.INTER_AREA); H,V=q.shape[:2]
    if x+V+6>W: x=4;y+=rh+6;rh=0
    A[y:y+H,x:x+V]=q; R[k]=[x,y,V,H,round(w/ns['PX'],3),round(h/ns['PX'],3)]; x+=V+6; rh=max(rh,H)
H=(y+rh+6+63)//64*64; A=A[:H]
m=A[...,3:]; rgb=A[...,:3].copy()
for _ in range(6):   # bleed colour outwards so soft edges do not go dark
    bl=cv2.blur(np.where(m>.004,rgb,0),(5,5)); k=cv2.blur((m>.004).astype('f'),(5,5))[...,None]; g=np.where(k>0,bl/np.maximum(k,1e-4),0); rgb=np.where(m>.004,rgb,g); m=np.maximum(m,(k>0)*.005)
cv2.imwrite(out+'/decals.png',(np.clip(np.dstack([rgb[...,::-1],A[...,3]]),0,1)*255).round().astype('uint8')); json.dump(dict(w=W,h=H,r=R),open(out+'/decals.json','w'),separators=(',',':')); print(len(L),H,len(R))
