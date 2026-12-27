# rysuje złożoną postać w Blenderze (procesor): argumenty: kąt,wysokość kamery,odległość,punkt y,punkt x …
import bpy,numpy as np,math,json,sys
from mathutils import Vector
S='/private/tmp/claude-501/s/308155593953/scratchpad/s01/'; bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; PL=sys.argv[sys.argv.index('--')+1]; D=np.load(S+PL+'.npz',allow_pickle=True); im=np.load(S+'obrazy.npy'); A=sys.argv[sys.argv.index('--')+2:]
mats={}
def mat(nr,alfa):
    if (nr,alfa) in mats: return mats[nr,alfa]
    m=bpy.data.materials.new(str(nr)); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.75; c=n.nodes.new('ShaderNodeVertexColor'); c.layer_name='K'
    if nr>=430:
        a=im[nr-430]; i=bpy.data.images.new(str(nr),512,512,alpha=True); i.pixels=(a[::-1].astype(np.float32)/255).ravel(); i.pack(); t=n.nodes.new('ShaderNodeTexImage'); t.image=i; x=n.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; n.links.new(t.outputs[0],x.inputs[6]); n.links.new(c.outputs[0],x.inputs[7]); n.links.new(x.outputs[2],b.inputs['Base Color'])
        if alfa: g=n.nodes.new('ShaderNodeMath'); g.operation='GREATER_THAN'; g.inputs[1].default_value=.35; n.links.new(t.outputs[1],g.inputs[0]); n.links.new(g.outputs[0],b.inputs['Alpha'])
    else: n.links.new(c.outputs[0],b.inputs['Base Color'])
    mats[nr,alfa]=m; return m
for i,nm in enumerate(D['nazwy']):
    P,U,N,T,K,M=[D[f'{i}_{k}'] for k in 'PUNTKM']; me=bpy.data.meshes.new(str(nm)); me.from_pydata(np.c_[-P[:,2],-P[:,0],P[:,1]].tolist(),[],T.tolist()); u=me.uv_layers.new(); u.data.foreach_set('uv',np.c_[U[T.ravel(),0],1-U[T.ravel(),1]].astype(np.float32).ravel()); c=me.color_attributes.new('K','FLOAT_COLOR','POINT'); c.data.foreach_set('color',np.c_[(K[:,:3]/255.)**2,np.ones(len(K))].astype(np.float32).ravel()); me.normals_split_custom_set_from_vertices(np.c_[-N[:,2],-N[:,0],N[:,1]].tolist())
    nr=(M[:,0]+((M[:,1].astype(int)>>1)<<8)); o=bpy.data.objects.new(str(nm),me); s.collection.objects.link(o)
    for q in sorted(set(nr.tolist())): me.materials.append(mat(q,int(M[nr==q][0][2])))
    ix={q:j for j,q in enumerate(sorted(set(nr.tolist())))}; me.polygons.foreach_set('material_index',[ix[q] for q in nr[T[:,0]].tolist()])
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.82,.95,1); w.node_tree.nodes['Background'].inputs[1].default_value=.75
l=bpy.data.lights.new('s','SUN'); l.energy=3; l.angle=.03; lo=bpy.data.objects.new('s',l); s.collection.objects.link(lo); lo.rotation_euler=(.75,.1,.7); s.render.engine='CYCLES'; s.cycles.samples=24; s.cycles.transparent_max_bounces=24; s.render.threads_mode='FIXED'; s.render.threads=4; s.view_settings.view_transform='Standard'; s.render.image_settings.file_format='JPEG'
cd=bpy.data.cameras.new('c'); cd.angle=.3; co=bpy.data.objects.new('c',cd); s.collection.objects.link(co); s.camera=co
for j,a in enumerate(A):
    k,wy,d,cy,cx,W,H=[float(q) for q in a.split(',')]; k=math.radians(k); wy=math.radians(wy); v=Vector((math.sin(k)*math.cos(wy),-math.cos(k)*math.cos(wy),math.sin(wy))); c=Vector((0,-cx,cy)); co.location=c+v*d; co.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler(); s.render.resolution_x=int(W); s.render.resolution_y=int(H); s.render.filepath=S+f'p{j}.jpg'; bpy.ops.render.render(write_still=True)
