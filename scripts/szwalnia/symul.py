import sys; sys.path.insert(0,'/tmp/bl')
import bpy, numpy as np, math, time
from wczytaj import *; from podglad import *
def obroc(p,wag,z0,y0,kat): # ramię odchylone od tułowia; kat>0 na zewnątrz
    a=kat*wag; s=np.where(p[:,2]<0,-1.,1.); z=abs(p[:,2])-z0; y=p[:,1]-y0; r=p.copy(); r[:,2]=s*(z0+z*np.cos(a)-y*np.sin(a)); r[:,1]=y0+y*np.cos(a)+z*np.sin(a); return r
def cialo_pelne(no,glowa):
    c=cialo(no); m=model(glowa); g=m['idx'][m['meta'][m['idx'][:,0],1]==0]; u=np.unique(g); mp=np.full(len(m['pos']),-1); mp[u]=np.arange(len(u)); g=mp[g]; hp=m['pos'][u]
    keep=(hp[g][:,:,1].max(1)<1.60)&(hp[g][:,:,1].min(1)>1.2); g=g[keep] # sama szyja; reszta głowy nie bierze udziału
    n=len(c['pos']); P=np.vstack([c['pos'],hp]); F=np.vstack([c['idx'],g+n]); B=np.vstack([c['bone'],m['bone'][u]]); W=np.vstack([c['w'],m['w'][u]]); return P,F,B,W
def ramie(B,W): return (((B>3.5)&(B<9.5))*W).sum(1)
KAT=math.radians(42)
def symuluj(V,F,no,glowa,param,klatki=(30,45,40),grupy={},rest=None,dodatkowe=None):
    scena(); s=bpy.context.scene; P,FB,B,W=cialo_pelne(no,glowa); w=ramie(B,W); o=siatka('cialo',obroc(P,w,.172,1.415,KAT),FB,(.7,.45,.35)); a,b,c=klatki
    o.shape_key_add(name='0'); N=8
    for i in range(1,N+1):
        k=o.shape_key_add(name=str(i)); q=obroc(P,w,.172,1.415,KAT*(1-i/N)*(1 if i<N else 1)); k.data.foreach_set('co',np.c_[-q[:,2],-q[:,0],q[:,1]].ravel())
    for i in range(1,N+1): # kolejne kształty zmieniają się liniowo, więc ręka idzie prawie po łuku
        k=o.data.shape_keys.key_blocks[str(i)]
        for j in range(N+1): k.value=1. if i==j else 0.; k.keyframe_insert('value',frame=a+b*j/N)
    act=o.data.shape_keys.animation_data.action
    try: fc=act.fcurves
    except AttributeError: fc=[f for l in act.layers for st in l.strips for cb in st.channelbags for f in cb.fcurves]
    for f in fc:
        for kp in f.keyframe_points: kp.interpolation='LINEAR'
    m=o.modifiers.new('k','COLLISION'); o.collision.thickness_outer=param.get('gap',.004); o.collision.cloth_friction=param.get('tarcie',8.); o.collision.damping=.6
    if dodatkowe:
        for nm,(VV,FF) in dodatkowe.items(): q=siatka(nm,VV,FF,(.2,.25,.4)); q.modifiers.new('k','COLLISION'); q.collision.thickness_outer=.003; q.collision.cloth_friction=6.
    t=siatka('szmata',V,F,(.35,.5,.7)); c1=t.modifiers.new('c','CLOTH'); S=c1.settings; S.quality=param.get('kroki',7); S.mass=param.get('masa',.25); S.tension_stiffness=param.get('tens',25); S.compression_stiffness=param.get('comp',25); S.shear_stiffness=param.get('shear',8); S.bending_stiffness=param.get('bend',.35); S.tension_damping=S.compression_damping=8; S.shear_damping=5; S.bending_damping=.8; S.air_damping=param.get('air',2.)
    C=c1.collision_settings; C.distance_min=.004; C.use_self_collision=True; C.self_distance_min=.003; C.collision_quality=3; C.self_friction=4
    for nm,(ids,_w) in grupy.items():
        g=t.vertex_groups.new(name=nm)
        for i,ww in zip(ids,_w): g.add([int(i)],float(ww),'REPLACE')
    if 'sztywne' in grupy: S.vertex_group_structural_stiffness='sztywne'; S.tension_stiffness_max=80; S.compression_stiffness_max=80; S.vertex_group_bending='sztywne'; S.bending_stiffness_max=param.get('bendmax',8)
    if 'sciag' in grupy: S.vertex_group_shrink='sciag'; S.shrink_min=0.; S.shrink_max=param.get('sciag',.12)
    if 'szpilki' in grupy: S.vertex_group_mass='szpilki'; S.pin_stiffness=param.get('pin',1.)
    if rest is not None:
        t.shape_key_add(name='Basis'); k=t.shape_key_add(name='kroj'); k.data.foreach_set('co',np.c_[-rest[:,2],-rest[:,0],rest[:,1]].ravel()); S.rest_shape_key=k
    K=a+b+c; s.frame_start=1; s.frame_end=K; c1.point_cache.frame_start=1; c1.point_cache.frame_end=K; t0=time.time()
    for f in range(1,K+1): s.frame_set(f)
    e=t.evaluated_get(bpy.context.evaluated_depsgraph_get()); q=np.empty(len(V)*3); e.data.vertices.foreach_get('co',q); q=q.reshape(-1,3); print('symulacja',round(time.time()-t0,1),'s',len(V),'w.'); return np.c_[-q[:,1],q[:,2],-q[:,0]]
