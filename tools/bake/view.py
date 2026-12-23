import cv2,numpy as np,pickle,sys
from core import to8
def lit(sp,sun=(.15,.55,.82),k=1):
    c,a=to8(sp); f=c[...,:3]/255.; n=a[...,:2]/127.5-1; z=np.sqrt(np.clip(1-(n**2).sum(2),0,1)); L=np.array(sun)/np.linalg.norm(sun)
    d=np.clip(n[...,0]*L[0]+n[...,1]*L[1]+z*L[2],0,1); f=f*(.45+.75*d)[...,None]*k
    return np.dstack([np.clip(f,0,1)*255,(c[...,3]>0)*255]).astype('uint8')
def sheet(sps,path,W=1500,scale=1,bg=(88,96,84)):
    x=y=8;rh=0;pl=[]
    for s in sps:
        h,w=s['a'].shape
        if x+w>W: x=8;y+=rh+8;rh=0
        pl.append((s,x,y)); x+=w+8; rh=max(rh,h)
    im=np.zeros((y+rh+8,W,3),'uint8'); im[:]=bg
    for s,x,y in pl:
        c=lit(s); h,w=c.shape[:2]; m=c[...,3]>0; im[y:y+h,x:x+w][m]=c[...,:3][m]
    im=cv2.resize(im,None,fx=scale,fy=scale,interpolation=0); cv2.imwrite(path,im[...,::-1])
if __name__=='__main__':
    sheet(pickle.load(open(sys.argv[1],'rb')),sys.argv[2],int(sys.argv[3]) if len(sys.argv)>3 else 1500,float(sys.argv[4]) if len(sys.argv)>4 else 1)
