import bpy, json, sys, math, os
arg=sys.argv[1:]; out=arg[0]; skala=float(arg[1]); prob=int(arg[2]); podglad=len(arg)>3 and arg[3]=='tel'
D=json.load(open('reka.json')); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
me=bpy.data.meshes.new('reka'); me.from_pydata([(x,-z,y) for x,y,z in D['v']],[],D['f']); me.uv_layers.new(name='uv'); k=0
for q in D['uv']:
    for u in q: me.uv_layers[0].data[k].uv=u; k+=1
me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); o=bpy.data.objects.new('reka',me); sc.collection.objects.link(o); m=o.modifiers.new('s','SUBSURF'); m.render_levels=2; m.levels=2
mat=bpy.data.materials.new('skora'); mat.use_nodes=True; N=mat.node_tree.nodes; L=mat.node_tree.links; b=N['Principled BSDF']; t=N.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(os.path.abspath(os.environ.get('DLON','modele/dlon')+'/skora-meska.jpg')); L.new(t.outputs[0],b.inputs['Base Color'])
b.inputs['Roughness'].default_value=.46; b.inputs['Subsurface Weight'].default_value=.22; b.inputs['Subsurface Radius'].default_value=(.10,.035,.018); b.inputs['Subsurface Scale'].default_value=.6
bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.35; bu.inputs['Distance'].default_value=.01; L.new(t.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal']); me.materials.append(mat)
# rękaw kurtki: przedramię odsunięte na zewnątrz, z marszczeniem
if D.get('rekaw'):
    import mathutils
    ms=bpy.data.meshes.new('rekaw'); ms.from_pydata([(x,-z,y) for x,y,z in D['rekaw']['v']],[],D['rekaw']['f']); ms.polygons.foreach_set('use_smooth',[True]*len(ms.polygons)); os_=bpy.data.objects.new('rekaw',ms); sc.collection.objects.link(os_)
    a=os_.modifiers.new('s','SUBSURF'); a.render_levels=3; a.levels=3
    for sc_,st in ((.34,.05),(.12,.022)):
        tx_=bpy.data.textures.new('f','CLOUDS'); tx_.noise_scale=sc_; q=os_.modifiers.new('d','DISPLACE'); q.texture=tx_; q.strength=st; q.mid_level=.5
    q=os_.modifiers.new('g','SOLIDIFY'); q.thickness=.022; q.offset=-1
    mk=bpy.data.materials.new('kurtka'); mk.use_nodes=True; nn=mk.node_tree.nodes; ll=mk.node_tree.links; bb=nn['Principled BSDF']; bb.inputs['Roughness'].default_value=.9; wv=nn.new('ShaderNodeTexNoise'); wv.inputs['Scale'].default_value=6; cr=nn.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.12,.095,.075,1); cr.color_ramp.elements[1].color=(.25,.205,.165,1); ll.new(wv.outputs[0],cr.inputs[0]); ll.new(cr.outputs[0],bb.inputs['Base Color'])
    wb=nn.new('ShaderNodeTexNoise'); wb.inputs['Scale'].default_value=170; bm=nn.new('ShaderNodeBump'); bm.inputs['Strength'].default_value=.35; bm.inputs['Distance'].default_value=.006; ll.new(wb.outputs[0],bm.inputs['Height']); ll.new(bm.outputs[0],bb.inputs['Normal']); ms.materials.append(mk)
# telefon: 352 × 730 px, 49,6 px = 1 cm → 0,7097 × 1,4718
SW,SH,GR=.7097,1.4718,.08; tx,ty,tz=D['tel']; bpy.ops.mesh.primitive_plane_add(size=1); p=bpy.context.object; p.scale=(SW,SH,1); bpy.ops.object.transform_apply(scale=True)
bv=p.modifiers.new('b','BEVEL'); bv.affect='VERTICES'; bv.width=56/496; bv.segments=12; so=p.modifiers.new('g','SOLIDIFY'); so.thickness=GR; so.offset=1; b2=p.modifiers.new('k','BEVEL'); b2.width=.014; b2.segments=4
p.rotation_euler=(math.pi/2,0,0); p.location=(tx,-tz,ty); p.is_holdout=not podglad
if podglad: q=bpy.data.materials.new('t'); q.use_nodes=True; q.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.02,.03,.05,1); q.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.2; p.data.materials.append(q)
def lamp(nm,loc,e,size,col):
    l=bpy.data.lights.new(nm,'AREA'); l.energy=e; l.size=size; l.color=col; q=bpy.data.objects.new(nm,l); q.location=loc; sc.collection.objects.link(q); import mathutils; q.rotation_euler=(mathutils.Vector((tx,0,ty-.3))-q.location).to_track_quat('-Z','Y').to_euler()
pora=arg[5] if len(arg)>5 else 'dzien'
if pora=='dzien': lamp('klucz',(-3.2,-3.4,3.4),190,1.6,(1,.93,.84)); lamp('niebo',(2.5,-4,1.5),70,4,(.80,.88,1)); lamp('kontra',(2.4,1.6,1.8),90,1.2,(1,.90,.78)); SWIAT=((.55,.62,.72,1),.45)
if pora=='zlota': lamp('klucz',(-4.4,-2.2,1.3),235,1.0,(1,.66,.34)); lamp('niebo',(2.5,-4,2.2),34,4,(.66,.76,1)); lamp('kontra',(2.6,1.4,1.0),70,1.2,(1,.62,.34)); SWIAT=((.50,.52,.66,1),.30)
if pora=='noc':
    lamp('klucz',(-2.4,-2.2,4.2),52,.7,(1,.72,.42)); lamp('niebo',(3,-4,1),9,4,(.55,.68,1)); SWIAT=((.18,.24,.40,1),.12)
    e=bpy.data.lights.new('ekran','AREA'); e.shape='RECTANGLE'; e.size=SW*.92; e.size_y=SH*.95; e.energy=5.5; e.color=(.80,.86,1); q=bpy.data.objects.new('ekran',e); q.location=(tx,-tz-GR*.5-.052,ty); q.rotation_euler=(math.pi/2,0,0); q.visible_camera=False; sc.collection.objects.link(q)
wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=SWIAT[0]; wd.node_tree.nodes['Background'].inputs[1].default_value=SWIAT[1]
# kadr w px telefonu: x od -110 do 612, y od 250 do 1060 (0 = górny brzeg telefonu)
X0,X1,Y0,Y1=[float(a) for a in (arg[4].split(',') if len(arg)>4 else ('-110','612','250','1060'))]; px=SW/352; cx=tx-SW/2+(X0+X1)/2*px; cy=ty+SH/2-(Y0+Y1)/2*px
c=bpy.data.cameras.new('k'); c.type='ORTHO'; c.ortho_scale=max(X1-X0,Y1-Y0)*px; co=bpy.data.objects.new('k',c); co.location=(cx,-10,cy); co.rotation_euler=(math.pi/2,0,0); sc.collection.objects.link(co); sc.camera=co
r=sc.render; r.engine='CYCLES'; sc.cycles.samples=prob; sc.cycles.use_denoising=True; r.film_transparent=True; r.resolution_x=round((X1-X0)*skala); r.resolution_y=round((Y1-Y0)*skala); r.image_settings.color_mode='RGBA'; r.filepath=out; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; bpy.ops.render.render(write_still=True)
