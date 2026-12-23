"""Sprite baker core: builds meshes, renders them in 2:1 dimetric projection and
returns colour + (view normal, depth) sprites. Game axes: x -> screen right/down,
y -> screen left/down, z up. Blender y = -game y. All sizes in metres."""
import bpy, bmesh, os as _os
_os.makedirs('out',exist_ok=True)
import bpy, bmesh, math, numpy as np, os, json, random
from mathutils import Matrix, Vector, noise as mnoise
PPM=128/math.sqrt(2); ZPX=PPM*math.cos(math.radians(30))
DR=6.0  # depth offset encoded over [-DR,DR] metres
s=math.sqrt(.5); c30=math.cos(math.radians(30))
RIGHT=Vector((s,s,0)); FWD=Vector((-s*c30, s*c30, -.5)); UP=Vector((-s*.5, s*.5, c30)) # blender space
def srgb(h):
    if isinstance(h,str):
        h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    else: v=h
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in v)+(1,)
_m={}
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); _m.clear()
def mat(col,kind='plain',col2=None,scale=1.0,amt=.25,paint=False,ao=.5,rot=0,img=None,mid=0):
    """Procedural emissive material: albedo * AO * hemispheric shade."""
    key=(col,kind,col2,scale,amt,paint,ao,rot,img,mid)
    if key in _m: return _m[key]
    m=bpy.data.materials.new('m%d'%len(_m)); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; N.clear()
    def nd(t,**k):
        n=N.new(t)
        for a,b in k.items(): setattr(n,a,b)
        return n
    def math2(op,a,b):
        n=nd('ShaderNodeMath',operation=op)
        for i,v in enumerate((a,b)):
            if hasattr(v,'node'): L.new(v,n.inputs[i])
            else: n.inputs[i].default_value=v
        return n.outputs[0]
    def mix(f,a,b,mode='MIX'):
        n=nd('ShaderNodeMix',data_type='RGBA',blend_type=mode,clamp_factor=True)
        for i,v in ((0,f),(6,a),(7,b)):
            if hasattr(v,'node'): L.new(v,n.inputs[i])
            else: n.inputs[i].default_value=v
        return n.outputs[2]
    def ramp(x,lo,hi):
        n=nd('ShaderNodeMapRange'); L.new(x,n.inputs[0]); n.inputs[1].default_value=lo; n.inputs[2].default_value=hi; return n.outputs[0]
    A=srgb(col); B=srgb(col2) if col2 else tuple(x*.55 for x in A[:3])+(1,)
    tc=nd('ShaderNodeAttribute',attribute_name='uvw'); vec=tc.outputs['Vector']
    if rot:
        mp=nd('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(rot if isinstance(rot,tuple) else (0,0,rot)); L.new(vec,mp.inputs[0]); vec=mp.outputs[0]
    def noi(sc,det=3,v=None,stretch=None):
        v=v or vec
        if stretch:
            mp=nd('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch; L.new(v,mp.inputs[0]); v=mp.outputs[0]
        n=nd('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=det; L.new(v,n.inputs['Vector']); return n.outputs[0]
    base=A
    if kind=='plain':
        base=mix(ramp(noi(7*scale),.35,.75),A,mix(amt,A,B)); 
    elif kind=='wood':
        g=noi(3*scale,4,stretch=(1.2,14,14)); base=mix(ramp(g,.35,.68),A,B)
    elif kind=='fabric':
        g=noi(60*scale,1); h=noi(4*scale,2); base=mix(math2('MULTIPLY',ramp(g,.3,.7),amt),A,B); base=mix(math2('MULTIPLY',ramp(h,.45,.75),amt),base,B)
    elif kind=='grime':
        g=noi(2.2*scale,6); h=noi(14*scale,5); base=mix(ramp(g,.45,.7),A,B); base=mix(math2('MULTIPLY',ramp(h,.5,.7),.35),base,B)
    elif kind=='rust':
        g=noi(3*scale,8); base=mix(ramp(g,.48,.56),A,B)
    elif kind=='stripe':
        n=nd('ShaderNodeTexWave',bands_direction='X'); n.inputs['Scale'].default_value=scale; L.new(vec,n.inputs[0]); base=mix(ramp(n.outputs[0+1] if len(n.outputs)>1 else n.outputs[0],.45,.55),A,B)
    elif kind=='check':
        n=nd('ShaderNodeTexChecker'); n.inputs['Scale'].default_value=scale; n.inputs[1].default_value=A; n.inputs[2].default_value=B; L.new(vec,n.inputs[0]); base=n.outputs[0]
    elif kind=='vcol':
        a=nd('ShaderNodeAttribute',attribute_name='col'); base=a.outputs['Color']
    aon=nd('ShaderNodeAmbientOcclusion',samples=6,only_local=True); aon.inputs['Distance'].default_value=.55
    geo=nd('ShaderNodeNewGeometry'); sep=nd('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'],sep.inputs[0])
    aov=math2('POWER',aon.outputs['AO'],1.25)
    sh=math2('ADD',math2('MULTIPLY',aov,ao*1.0),1-ao)
    hem=math2('ADD',math2('MULTIPLY',sep.outputs[2],.12),.90)
    tot=math2('MULTIPLY',sh,hem)
    col3=nd('ShaderNodeVectorMath',operation='SCALE'); 
    if hasattr(base,'node'): L.new(base,col3.inputs[0])
    else: col3.inputs[0].default_value=base[:3]
    L.new(tot,col3.inputs['Scale'])
    em=nd('ShaderNodeEmission'); L.new(col3.outputs[0],em.inputs[0])
    out=nd('ShaderNodeOutputMaterial'); L.new(em.outputs[0],out.inputs[0])
    o1=nd('ShaderNodeOutputAOV',aov_name='nrm'); vm=nd('ShaderNodeVectorMath',operation='MULTIPLY_ADD'); vm.inputs[1].default_value=(.5,.5,.5); vm.inputs[2].default_value=(.5,.5,.5)
    L.new(geo.outputs['Normal'],vm.inputs[0]); L.new(vm.outputs[0],o1.inputs['Color'])
    o2=nd('ShaderNodeOutputAOV',aov_name='msk'); o2.inputs['Color'].default_value=(1 if paint else 0,)*3+(1,)
    m.pass_index=mid; _m[key]=m; return m

class Item:
    """Accumulates mesh parts in GAME coordinates (y flipped on export)."""
    def __init__(self,name,**meta): self.name=name; self.meta=meta; self.V=[]; self.F=[]; self.M=[]; self.S=[]; self.mats=[]; self.C=None; self.uvw=[]; self.T=Matrix.Identity(4)
    def _mi(self,m):
        if m not in self.mats: self.mats.append(m)
        return self.mats.index(m)
    def add(self,verts,faces,m,smooth=False,uvw=None,T=None):
        o=len(self.V); T=self.T@(T or Matrix.Identity(4)); flip=T.determinant()<0
        self.uvw+= [tuple(v) for v in (uvw if uvw is not None else verts)]
        self.V+=[tuple(T@Vector(v)) for v in verts]; mi=self._mi(m)
        for f in faces:
            f=[i+o for i in f]
            if flip: f=f[::-1]
            self.F.append(f); self.M.append(mi); self.S.append(smooth)
        return self
    def bm(self,bm,m,smooth=False,T=None,jit=0):
        bm.verts.ensure_lookup_table(); bm.verts.index_update()
        off=(self.name.__hash__()%97+len(self.V)*.37)%50 if jit else 0
        self.add([v.co.copy() for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces],m,smooth,[(v.co.x+off,v.co.y+off,v.co.z) for v in bm.verts],T); bm.free(); return self
    def box(self,x0,y0,z0,x1,y1,z1,m,b=.012,seg=1,T=None,jit=1,smooth=False):
        bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
        for v in bm.verts: v.co=Vector(((x0+x1)/2+v.co.x*(x1-x0),(y0+y1)/2+v.co.y*(y1-y0),(z0+z1)/2+v.co.z*(z1-z0)))
        b=min(b,.45*min(abs(x1-x0),abs(y1-y0),abs(z1-z0)))
        if b>0: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=b,segments=seg,profile=.5,affect='EDGES')
        return self.bm(bm,m,smooth or seg>2,T,jit)
    def cyl(self,x,y,z0,z1,r,m,r2=None,n=20,T=None,smooth=True):
        r2=r if r2 is None else r2; V=[];F=[]
        for k,(z,rr) in enumerate(((z0,r),(z1,r2))):
            for i in range(n): a=2*math.pi*i/n; V.append((x+rr*math.cos(a),y+rr*math.sin(a),z))
        self.add(V,[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)],m,smooth,T=T)
        self.add(V,[list(range(n,2*n)),list(range(n-1,-1,-1))],m,False,T=T); return self
    def tube(self,p,q,r,m,n=8,r2=None):
        p=Vector(p);q=Vector(q); d=q-p; T=Matrix.Translation(p)@d.to_track_quat('Z','Y').to_matrix().to_4x4()
        return self.cyl(0,0,0,d.length,r,m,r2,n,T)
    def ball(self,x,y,z,rx,ry,rz,m,n=3,amp=0,fr=3,seed=0):
        bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=n,radius=1)
        for v in bm.verts:
            k=1+amp*mnoise.noise(v.co*fr+Vector((seed*7.1,seed*3.3,seed)))
            v.co=Vector((x+v.co.x*rx*k,y+v.co.y*ry*k,z+v.co.z*rz*k))
        return self.bm(bm,m,True)
    def obj(self):
        me=bpy.data.meshes.new(self.name)
        me.from_pydata([(x,-y,z) for x,y,z in self.V],[],[f[::-1] for f in self.F])
        for m in self.mats: me.materials.append(m)
        me.polygons.foreach_set('material_index',self.M); me.polygons.foreach_set('use_smooth',self.S)
        a=me.attributes.new('uvw','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',np.array(self.uvw,'f').ravel())
        if self.C is not None:
            c=me.attributes.new('col','FLOAT_COLOR','POINT'); c.data.foreach_set('color',np.array(self.C,'f').ravel())
        me.update(); return me

def proj(V):
    V=np.asarray(V,float); return (V[:,0]-V[:,1])*64,(V[:,0]+V[:,1])*32-V[:,2]*ZPX
def render(items,samples=32,W=4096,pad=4,tag='t'):
    """items: list of Item (or (name,mesh,verts,meta)). Returns list of sprite dicts."""
    sc=bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    recs=[]
    for it in items:
        if isinstance(it,Item): me=it.obj(); V=np.array(it.V); name,meta=it.name,it.meta
        else: name,me,V,meta=it
        sx,sy=proj(V); x0,y0=math.floor(sx.min())-1,math.floor(sy.min())-1; x1,y1=math.ceil(sx.max())+1,math.ceil(sy.max())+1
        recs.append(dict(name=name,me=me,w=x1-x0,h=y1-y0,ox=-x0,oy=-y0,meta=meta))
    order=sorted(recs,key=lambda r:-r['h']); x=y=pad; rowh=0
    for r in order:
        if x+r['w']+pad>W: x=pad; y+=rowh+pad; rowh=0
        r['sx'],r['sy']=x,y; x+=r['w']+pad; rowh=max(rowh,r['h'])
    H=y+rowh+pad; H+=H%2
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
    cam.ortho_scale=max(W,H)/PPM; cam.clip_end=200
    R=Matrix((RIGHT,UP,-FWD)).transposed(); co.matrix_world=Matrix.Translation(-FWD*60)@R.to_4x4()
    for r in recs:
        o=bpy.data.objects.new(r['name'],r['me']); sc.collection.objects.link(o)
        px=r['sx']+r['ox']-W/2; py=H/2-(r['sy']+r['oy'])
        o.location=RIGHT*(px/PPM)+UP*(py/PPM)
    rd=sc.render; rd.engine='CYCLES'; rd.resolution_x=W; rd.resolution_y=H; rd.resolution_percentage=100; rd.film_transparent=True
    rd.use_compositing=False; rd.use_sequencer=False
    cy=sc.cycles; cy.samples=samples; cy.use_adaptive_sampling=False; cy.use_denoising=False; cy.max_bounces=0; cy.device='CPU'; cy.pixel_filter_type='BOX'
    cy.filter_width=1.0; cy.transparent_max_bounces=2
    sc.view_settings.view_transform='Raw' if False else 'Standard'
    vl=sc.view_layers[0]; vl.use_pass_z=True; vl.use_pass_material_index=True
    for n in('nrm','msk'):
        if n not in [a.name for a in vl.aovs]: a=vl.aovs.add(); a.name=n; a.type='COLOR'
    vl.update(); vl.update_render_passes()
    im=rd.image_settings
    try: im.media_type='MULTI_LAYER_IMAGE'
    except Exception: pass
    im.file_format='OPEN_EXR_MULTILAYER'; im.color_mode='RGBA'; im.color_depth='32'; im.exr_codec='ZIP'
    rd.filepath='/tmp/bk_%s.exr'%tag; rd.use_file_extension=False
    bpy.ops.render.render(write_still=True)
    import OpenEXR
    f=OpenEXR.File(rd.filepath,separate_channels=True); ch={}
    for p in f.parts: ch.update({(k if '.' in k and k.split('.')[-2] in ('Combined','Depth','nrm','msk') else str(p.name())+'.'+k):v for k,v in p.channels.items()})
    def g(suf):
        k=[c for c in ch if c.endswith(suf)]; return ch[k[0]].pixels
    rgb=np.dstack([g('Combined.'+c) for c in 'RGB']); al=g('Combined.A'); z=[c for c in ch if '.Depth.' in c or c.endswith('Depth.Z') or c.endswith('Depth.V')]
    z=ch[z[0]].pixels; nr=np.dstack([g('nrm.'+c) for c in 'RGB']); ms=g('msk.R')
    a1=np.maximum(al,1e-4)[...,None]; rgb=rgb/a1; nr=nr/a1*2-1; ms=ms/a1[...,0]
    ik=[c for c in ch if 'ndex' in c]; mi=ch[ik[0]].pixels if ik else None
    if mi is None: print('NO INDEX',list(ch))
    D=60-z; bad=(z>1e4)
    out=[]
    for r in recs:
        S=np.s_[r['sy']:r['sy']+r['h'],r['sx']:r['sx']+r['w']]
        A=al[S]>=.5; c=rgb[S]; n=nr[S]; d=D[S].copy(); b=bad[S]; mm=mi[S].copy()
        if b.any() and A.any():
            import cv2
            _,lab=cv2.distanceTransformWithLabels((b).astype('uint8'),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
            ys,xs=np.nonzero(~b); lut=np.zeros(lab.max()+1,'f'); lut[lab[ys,xs]]=d[ys,xs]; d=lut[lab]; lut[lab[ys,xs]]=mm[ys,xs]; mm=lut[lab]
        ln=np.maximum(np.linalg.norm(n,axis=2,keepdims=True),1e-4); n=n/ln
        nv=np.dstack([n@np.array(RIGHT),n@np.array(UP)])
        out.append(dict(name=r['name'],a=A,rgb=np.clip(c,0,1),nv=nv,d=d,m=ms[S]>.5,mi=np.round(mm).astype('uint8'),ox=r['ox'],oy=r['oy'],meta=r['meta']))
    return out
def enc(c): c=np.clip(c,0,1); return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
def to8(sp,sharp=.35,normal=True):
    """-> RGBA colour (alpha 204 marks tintable paint) and RGB aux."""
    import cv2
    c=enc(sp['rgb']).astype('f'); 
    A=sp['a']; 
    if sharp:
        w=cv2.GaussianBlur(A.astype('f'),(0,0),1.0)+1e-3; bl=cv2.GaussianBlur(c*A[...,None],(0,0),1.0)/w[...,None]; c=np.clip(c+(c-bl)*sharp,0,1)
    a=np.where(A,np.where(sp['m'],204,255),0)
    col=np.dstack([np.round(c*255)*A[...,None],a]).astype('uint8')
    aux=np.dstack([np.clip(sp['nv']*.5+.5,0,1)*255,np.clip(sp['d']/DR*.5+.5,0,1)*255]).round().astype('uint8')
    return col,aux
def save(sprites,path):
    import pickle; pickle.dump(sprites,open(path,'wb'))
