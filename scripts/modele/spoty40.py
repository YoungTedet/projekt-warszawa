# Modele do nowych spotów (spoty40.dat): blender -b --factory-startup -P scripts/modele/spoty40.py -- <folder z GLB> <folder roboczy> [klucze…]
# Jak spoty.py, ale wypala też szczegóły z map wypukłości (pola nd i nl), cień zagłębień z gęstego oryginału i bierze tekstury bez marek z <folder roboczy>/tekstury (spoty40-napisy.py). Atlas składa spoty-atlas.py, grupa spoty40.
import bpy, bmesh, os, sys, math, numpy as np
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from spoty import co, tris, weld, thin, big, copy, emit, bake, one, S, D, OUT, KTO
# plik, skala do metrów, obrót (°), cele trójkątów, bok wypalania, bok pola w atlasie, czy wypalać z gęstego oryginału, kąt ostrej krawędzi, najmniejsza część w dalekim poziomie (m)
M = dict(
    beczka=('low_poly_30l_steel_barrel', 1, 0, (3000, 1200, 560), 1024, 512, True, 45, 0),
    wozek_sklepowy=('shopping_cart', 1, 90, (2220, 760, 460), 1024, 512, False, 45, 0.03),
    budka=('public_phone_booth', 1, 0, (3600, 1200, 340), 2048, 1024, False, 40, 0.1),
    kon=('antique_gymnastics_pommel_horse', 0.01, 0, (4200, 1300, 460), 1024, 512, True, 50, 0.1),
    opony=('old_dirty_stacked_tires_pbr_textures_free', 0.62 / 1.26, 0, (2478, 800, 300), 1024, 512, False, 45, 0),
    tlumik=('exhuast_muffler', 1.2 / 6.27, 0, (1600, 500, 140), 1024, 512, True, 45, 0),
    sztanga=('olympic_barbell__plates', 1, 0, (3800, 1400, 620), 1024, 512, False, 40, 0.06))

def tnij(o, test):  # usuwa wierzchołki spełniające warunek
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[v for v in b.verts if test(v.co)], context='VERTS'); b.to_mesh(o.data); b.free()
def srodek(o, ile=24):  # usuwa ściany, których z żadnej strony nie widać z zewnątrz (podwójne poszycia psują uproszczanie)
    from mathutils.bvhtree import BVHTree
    b = bmesh.new(); b.from_mesh(o.data); b.normal_update(); T = BVHTree.FromBMesh(b); R = np.random.default_rng(1).normal(size=(ile, 3)); R = [Vector(r / np.linalg.norm(r)) for r in R]; d = max(o.dimensions) or 1; e = d * 2e-5; zle = []
    for f in b.faces:
        c = f.calc_center_median()
        if not any(T.ray_cast(c + (f.normal if r @ f.normal > 0 else -f.normal) * e, r)[0] is None for r in R): zle.append(f)
    bmesh.ops.delete(b, geom=zle, context='FACES'); b.to_mesh(o.data); b.free(); print('zasłonięte ściany', len(zle), flush=True)
def przyciagnij(c, wzor, tol):  # wierzchołki, które uproszczanie wyrzuciło poza model, wracają na jego powierzchnię
    from mathutils.bvhtree import BVHTree
    b = bmesh.new(); b.from_mesh(wzor.data); T = BVHTree.FromBMesh(b); n = 0
    for v in c.data.vertices:
        p, _, _, d = T.find_nearest(v.co)
        if d > tol: v.co = p; n += 1
    b.free(); print('przyciągnięte', n, flush=True) if n else None
PRZED = dict(sztanga=lambda o: (tnij(o, lambda p: p.y < -0.235), srodek(o)), beczka=srodek)  # sztanga bez talerzy leżących obok

def czesci(o):  # luźne części: listy numerów wierzchołków
    n = len(o.data.vertices); par = np.arange(n); E = np.empty(len(o.data.edges) * 2, int); o.data.edges.foreach_get('vertices', E); E = E.reshape(-1, 2)
    while True:
        a = np.minimum(par[E[:, 0]], par[E[:, 1]]); q = par.copy(); np.minimum.at(q, E[:, 0], a); np.minimum.at(q, E[:, 1], a); q = q[q]
        if (q == par).all(): return par
        par = q
def druty(o, szer=1.0):  # cienkie druty (trójkątne rurki z 6 trójkątów) → jedna wstążka zwrócona na zewnątrz; zwraca osobny obiekt, bo uproszczanie by je zepsuło
    w = copy(o); par = czesci(o); q = w.data; q.calc_loop_triangles(); F = np.array([f.vertices[:] for f in q.polygons]); g = par[F[:, 0]]; ile = np.bincount(g, minlength=len(par)); X = co(q); mid = (X.min(0) + X.max(0)) / 2; keep = set(); wire = set()
    for k in np.nonzero(ile == 6)[0]:
        fs = np.nonzero(g == k)[0]; N = np.array([q.polygons[i].normal[:] for i in fs]); c = X[F[fs].ravel()].mean(0) - mid; c[2] *= 0.3; s = N @ c + N[:, 2] * 1e-3; a = int(np.argmax(s)); wire |= set(fs.tolist()); keep |= {int(i) for i, n in zip(fs, N) if n @ N[a] > 0.99}
    for ob, bad in ((o, wire), (w, set(range(len(F))) - keep)):
        b = bmesh.new(); b.from_mesh(ob.data); b.faces.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.faces[i] for i in bad], context='FACES'); b.to_mesh(ob.data); b.free()
    return w
def scal(a, b): one(a); b.select_set(True); bpy.context.view_layer.objects.active = a; bpy.ops.object.join(); return a

def load(name):
    f, k, yaw = M[name][:3]; bpy.ops.wm.read_factory_settings(use_empty=True); s = S(); s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.threads_mode = 'FIXED'; s.render.threads = 3
    bpy.ops.import_scene.gltf(filepath=f'{D}/{f}.glb'); bpy.context.view_layer.update(); L = [o for o in bpy.data.objects if o.type == 'MESH']
    for im in list(bpy.data.images):  # obrazy z importu nazywają się Image_<numer>
        n = im.name.split('_')[-1].split('.')[0]; p = f'{OUT}/tekstury/{name}-{n}.png'
        if n.isdigit() and os.path.exists(p): nowy = bpy.data.images.load(p); im.user_remap(nowy); print('podmieniona tekstura', p, flush=True)
    for o in L:
        if o.data.users > 1: o.data = o.data.copy()
        T = o.matrix_world.copy(); o.parent = None; o.matrix_world = Matrix(); o.data.transform(T); o.animation_data_clear(); o.modifiers.clear()
        if T.determinant() < 0: o.data.flip_normals()
        while len(o.data.uv_layers) > 1: o.data.uv_layers.remove(o.data.uv_layers[-1])
        if not o.data.uv_layers: o.data.uv_layers.new(name='stary')
        o.data.uv_layers[0].name = 'stary'
    for o in list(bpy.data.objects):
        if o.type != 'MESH': bpy.data.objects.remove(o)
    one(L[0]); [o.select_set(True) for o in L]
    if len(L) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.matrix_world = Matrix(); PRZED.get(name, lambda o: 0)(o); m = o.data; m.transform(Matrix.Rotation(math.radians(yaw), 4, 'Z')); X = co(m); a, b = X.min(0), X.max(0)
    m.transform(Matrix.Scale(k, 4) @ Matrix.Translation((-(a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, -a[2]))); return o

def normalne(low, img, src, gap):
    bpy.context.scene.render.bake.normal_space = 'OBJECT'; X = bake(low, img, 'NORMAL', 2, src, gap); return X[..., :3] * 2 - 1
def run(name):
    f, _, _, goals, N, slot, scan, ang, far = M[name]; o = load(name); size = np.ptp(co(o.data), axis=0); d0 = float(max(size)); before = tris(o); high = copy(o) if scan else None
    weld(o, d0 * 2e-5); thin(o, goals[0]); thin(o, goals[0]); low = o; m = low.data; m.uv_layers.new(name='atlas'); m.uv_layers['stary'].active_render = True; m.uv_layers.active = m.uv_layers['atlas']
    one(low); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0, area_weight=0.2, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=2.5 / slot, rotate_method='CARDINAL', shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    for p in m.polygons: p.use_smooth = True
    m.set_sharp_from_angle(angle=math.radians(ang)); gap = d0 * 0.012; img = lambda n: bpy.data.images.new(n, N, N, float_buffer=True, alpha=True, is_data=True)
    if scan:
        flat = bpy.data.materials.new('low'); flat.use_nodes = True; m.materials.clear(); m.materials.append(flat); ND = normalne(low, img('nd'), high, gap); AO = bake(low, img('a'), 'AO', 32, high, gap); emit(list(high.data.materials), 'kolor'); C = bake(low, img('k'), 'EMIT', 4, high, gap)
    else: ND = normalne(low, img('nd'), None, gap); AO = bake(low, img('a'), 'AO', 32); emit(m.materials, 'kolor'); C = bake(low, img('k'), 'EMIT', 4)
    for co_, out in (('Position', 'xyz'), ('Normal', 'nl')):
        for q in {q for q in m.materials if q}:
            t = q.node_tree; e = t.nodes.new('ShaderNodeEmission'); g = t.nodes.new('ShaderNodeNewGeometry'); t.links.new(g.outputs[co_], e.inputs[0]); t.links.new(e.outputs[0], next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0])
        if out == 'xyz': XYZ = bake(low, img('p'), 'EMIT', 1)
        else: NL = bake(low, img('nl'), 'EMIT', 1)
    d = dict(kolor=C.astype(np.float32), xyz=XYZ[..., :3].astype(np.float32), ao=AO[..., 0].astype(np.float32), nd=ND.astype(np.float32), nl=NL[..., :3].astype(np.float32))
    for i, goal in enumerate(goals):
        c = copy(low); w = druty(c) if name == 'wozek_sklepowy' and i else None; big(c, far) if i == 2 and far else None; thin(c, goal - (tris(w) if w else 0)); przyciagnij(c, low, d0 * 0.012) if i else None; c = scal(c, w) if w else c; q = c.data
        if i: q.set_sharp_from_angle(angle=math.radians(ang + 10 * i))
        q.calc_loop_triangles(); n = len(q.loop_triangles); V = np.empty(n * 3, int); L = np.empty(n * 3, int); q.loop_triangles.foreach_get('vertices', V); q.loop_triangles.foreach_get('loops', L); U = np.empty(len(q.loops) * 2); q.uv_layers['atlas'].uv.foreach_get('vector', U); K = np.empty(len(q.loops) * 3); q.corner_normals.foreach_get('vector', K)
        P = co(q)[V]; Q = K.reshape(-1, 3)[L]; u = U.reshape(-1, 2)[L]; d[f'p{i}'] = np.c_[P[:, 0], P[:, 2], -P[:, 1]]; d[f'n{i}'] = np.c_[Q[:, 0], Q[:, 2], -Q[:, 1]]; d[f'u{i}'] = np.c_[u[:, 0], 1 - u[:, 1]]  # osie gry: x wschód, y góra, z południe
    np.savez(f'{OUT}/{name}.npz', **d); print('##', name, before, '→', [len(d[f'p{i}']) // 3 for i in range(3)], 'wym. dł/szer/wys', size.round(3), flush=True)

if __name__ == '__main__':
    for n in KTO or M: run(n)
