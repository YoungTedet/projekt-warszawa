# podglad(listy siatek, plik): szybki obraz gliniany w Cycles z przodu, boku i tyłu
import bpy, numpy as np, math
def scena(): bpy.ops.wm.read_factory_settings(use_empty=True)
def siatka(name,V,F,col=(.6,.6,.6),smooth=True):
    m=bpy.data.meshes.new(name); m.from_pydata([(float(-z),float(-x),float(y)) for x,y,z in V],[],[tuple(map(int,f)) for f in F]); m.update()
    if smooth: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o); mt=bpy.data.materials.new(name); mt.use_nodes=True; b=mt.node_tree.nodes.get('Principled BSDF'); b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=.8; m.materials.append(mt); return o
def render(plik,katy=(0,40,90,180),y=1.0,wys=2.0,W=420,H=840,spp=12,x0=0.):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=spp; s.cycles.use_denoising=True; s.render.resolution_x=W; s.render.resolution_y=H; s.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.62,.75,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
    l=bpy.data.lights.new('s','SUN'); l.energy=3.; l.angle=.05; lo=bpy.data.objects.new('s',l); lo.rotation_euler=(math.radians(50),0,math.radians(-40)); s.collection.objects.link(lo)
    c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); s.collection.objects.link(co); s.camera=co; c.type='ORTHO'; c.ortho_scale=wys; ims=[]
    from PIL import Image
    for k in katy:
        a=math.radians(k); d=(math.sin(a)*4,-math.cos(a)*4,y); co.location=(d[0],d[1],y); co.rotation_euler=(math.pi/2,0,a); lo.rotation_euler=(math.radians(50),0,a+math.radians(-40)); s.render.filepath='/tmp/bl/_r.png'; bpy.ops.render.render(write_still=True); ims.append(Image.open('/tmp/bl/_r.png').convert('RGB').copy())
    o=Image.new('RGB',(W*len(ims),H)); [o.paste(i,(j*W,0)) for j,i in enumerate(ims)]; o.save(plik,quality=90)
