import cv2,numpy as np,json,math,random
N="red_brick yellow_brick clay_roof_tiles_03 roof_09 grey_roof_01 grey_plaster_02 painted_plaster_wall oak_veneer_01 rough_wood bark_brown_02 cotton_jersey brushed_concrete asphalt_04 concrete_pavement concrete_pavers_02 pavement_03 leafy_grass forrest_ground_01 gravel_floor_02 brown_mud_02 wood_floor dark_wooden_planks".split()
S=[1.5,1.85,2.1,1.9,3.3,2.5,2.0,1.1,.9,.9,.45,2.0,3.0,2.7,2.4,2.0,2.2,2.5,1.5,2.0,1.3,1.2]; O='view3d/'; D='/home/claude/dl/tex/'; A=[];M=[];avg=[]
for n in N:
    c=cv2.resize(cv2.imread(D+n+'_diff.jpg'),(1024,1024)).astype('f')/255; 
    lo=cv2.GaussianBlur(np.tile(c,(3,3,1)),(0,0),150)[1024:2048,1024:2048]; m=c.mean((0,1)); k=.75 if n in('leafy_grass','forrest_ground_01','asphalt_04','grey_plaster_02','brown_mud_02','bark_brown_02') else .3; c=np.clip(c*(1-k+k*m/np.maximum(lo,.02)),0,1)
    avg.append([round(float(v),4) for v in c.mean((0,1))[::-1]]); A.append((c*255).round().astype('u1'))
    nn=cv2.resize(cv2.imread(D+n+'_nor_gl.jpg'),(512,512),interpolation=3); r=cv2.resize(cv2.imread(D+n+'_rough.jpg',0),(512,512),interpolation=3).astype('f'); ao=cv2.resize(cv2.imread(D+n+'_ao.jpg',0),(512,512),interpolation=3).astype('f')/255
    M.append(np.hstack([nn[...,2],nn[...,1],np.clip(r,0,255).astype('u1'),(np.clip(ao,0,1)*255).astype('u1')]))
Q=cv2.IMWRITE_WEBP_QUALITY
cv2.imwrite(O+'photo0.webp',np.vstack(A[:11]),[Q,80]); cv2.imwrite(O+'photo1.webp',np.vstack(A[11:]),[Q,80]); m=np.vstack(M); cv2.imwrite(O+'bump.webp',cv2.merge([m]*3),[Q,82]); json.dump(dict(n=N,size=S,avg=avg),open(O+'photo.json','w'),separators=(',',':'))
# ---- sprays of leaves, seen flat. Grey: each tree brings its own colour
Z=4; im=np.zeros((1024,1024,4),'f')
def leaf(c,x,y,a,L,W,b,r):
    T=np.linspace(0,1,14); w=np.sin(np.pi*T**.8)**.9*W; P=[(t*L,v) for t,v in zip(T,w)]+[(t*L,-v) for t,v in zip(T[::-1],w[::-1])]; ca,sa=math.cos(a),math.sin(a); R=lambda u,v:(int((x+u*ca-v*sa)*Z*16),int((y+u*sa+v*ca)*Z*16)); up=np.array([R(*p) for p in P]); half=np.array([R(*p) for p in P[:14]]+[R(L,0),R(0,0)])
    cv2.fillPoly(c,[up],(b*.92,b*.97,b*.90,1),cv2.LINE_AA,4); cv2.fillPoly(c,[half],(b*1.1,b*1.13,b*1.04,1),cv2.LINE_AA,4); cv2.line(c,R(0,0),R(L*.96,0),(b*1.35,b*1.38,b*1.25,1),max(1,int(1.1*Z)),cv2.LINE_AA,4)
    for k in(.25,.45,.65):
        for s in(1,-1): cv2.line(c,R(L*k,0),R(L*(k+.16),s*W*.7),(b*1.2,b*1.23,b*1.1,1),max(1,int(.6*Z)),cv2.LINE_AA,4)
for v in range(4):
    c=np.zeros((512*Z,512*Z,4),'f'); r=random.Random(40+v)
    if v<3:
        L,W,n=[(150,44,15),(125,48,17),(82,30,34)][v]; tw=(.34,.30,.24,1)
        sp=[]
        for b in range([3,3,5][v]):
            a=-math.pi/2+(b-([3,3,5][v]-1)/2)*[.62,.7,.5][v]; x,y=256.,500.; pts=[]
            for s in range(9): x+=math.cos(a)*46*(.95 if v<2 else .92); y+=math.sin(a)*46; a+=r.gauss(0,.12); pts.append((x,y,a))
            cv2.polylines(c,[np.array([[int(256*Z*16),int(500*Z*16)]]+[[int(p[0]*Z*16),int(p[1]*Z*16)] for p in pts[:8]])],False,tw,int(4*Z),cv2.LINE_AA,4); sp+=pts[1:]
        r.shuffle(sp)
        for i,(x,y,a) in enumerate(sp[:n*2]):
            for s in(1,-1):
                aa=a+s*r.uniform(.5,1.15); q=L*r.uniform(.7,1.1); xe,ye=x+math.cos(aa)*q,y+math.sin(aa)*q
                if 8<xe<504 and 8<ye<504: leaf(c,x,y,aa,q,W*r.uniform(.8,1.1),.72*r.uniform(.68,1.2)*(.75+.45*i/(n*2)),r)
    else:
        for b in range(5):
            a=-math.pi/2+(b-2)*.5; x,y=256.,505.
            for s in range(30):
                x+=math.cos(a)*15; y+=math.sin(a)*15; cv2.circle(c,(int(x*Z),int(y*Z)),int(3*Z),(.32,.28,.22,1),-1)
                for _ in range(5):
                    for g in(1,-1): aa=a+g*r.uniform(.35,1.1); q=r.uniform(38,62); k=.72*r.uniform(.6,1.25); cv2.line(c,(int(x*Z),int(y*Z)),(int((x+math.cos(aa)*q)*Z),int((y+math.sin(aa)*q)*Z)),(k,k*1.02,k*.95,1),int(3.2*Z),cv2.LINE_AA)
    c=cv2.resize(c,(512,512),interpolation=cv2.INTER_AREA); c[:3]=c[-2:]=0; c[:,:3]=c[:,-3:]=0; im[(v//2)*512:(v//2)*512+512,(v%2)*512:(v%2)*512+512]=c
a=im[...,3:]; rgb=np.where(a>.01,im[...,:3]/np.maximum(a,.01),0); mm=(a>.01).astype('f')
for s in(3,9,27,81):
    b=cv2.blur(rgb*mm,(s,s)); w=cv2.blur(mm[...,0],(s,s))[...,None]; rgb=np.where(mm>0,rgb,b/np.maximum(w,1e-4)); mm=np.maximum(mm,(w>1e-3)*1.).astype('f')
cv2.imwrite(O+'leaves.png',(np.clip(np.dstack([rgb[...,::-1],a]),0,1)*255).round().astype('u1')); bg=np.array([.75,.8,.85]); cv2.imwrite('/tmp/leaves.png',((np.clip(rgb[...,::-1],0,1)*a+bg*(1-a))*255).astype('u1')); print(avg)
