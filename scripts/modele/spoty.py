# Blender w tle: blender -b --factory-startup -P scripts/modele/spoty.py -- <folder z GLB> <folder roboczy> [nazwy…]
# Upraszcza modele do spotów, układa nowe UV i wypala kolor, położenie i cień z zagłębień na procesorze. Atlas i spoty.dat składa potem spoty-pakuj.mjs.
import bpy, os, sys, math
import numpy as np
from mathutils import Matrix
A = sys.argv[sys.argv.index('--') + 1:]; D, OUT, KTO = A[0], A[1], A[2:]
# plik, skala do metrów, obrót (°) tak, żeby długość szła wzdłuż x, cele trójkątów, bok pola w atlasie, skan (wypalanie z oryginału), kąt ostrej krawędzi
M = dict(
    koparka=('hitachi_excavator', 1, 90, (10000, 3600, 2000), 1024, True, 55),
    ciezarowka=('box-truck', 7.2 / 38.83, 90, (10500, 3600, 1300), 1024, False, 38),
    kontener=('german_skip-waste_container__low-poly_asset', 6.5 / 15.44, 0, (504, 300, 90), 1024, False, 30),
    paleta=('construction_pallet_-_photoscan_optimized', 1.2 / 0.68, 0, (4000, 1400, 800), 1024, True, 40),
    namiot=('display_tent', 3, 0, (6500, 2200, 500), 512, False, 50),
    rury=('concrete_pipes_12_mb', None, 0, (4000, 1600, 900), 512, False, 40),
    skrzynia=('transport_case', 1.2 / 2.19, 0, (3600, 1300, 260), 512, False, 38),
    glosniki=('line_array_speaker_-_free_3d_model', 1, 0, (4000, 1300, 600), 512, False, 38),
    kratownica=('square_truss_straight_segment_21', 0.01, 0, (2600, 1000, 900), 512, False, 45),
    najazd=('cable_cover_protector_yellow_3d_scan', 1, 0, (1200, 400, 100), 512, True, 50),
    rampa=('game_ready_wooden_stunt_ramp__low_poly', 3 / 14.31, 90, (1054, 500, 400), 512, False, 35),
    rurka=('diy_skate_rail__low_poly', 1, 90, (150, 150, 80), 512, False, 30),
    wozek=('baggagecart', 1.2 / 2.63, 90, (3000, 1100, 500), 512, False, 40),
    paleciak=('low_poly_pallet_jack', 0.79, 90, (1854, 900, 450), 512, False, 40),
    lezak=('deck_chair', 1.75, 0, (1576, 800, 600), 512, False, 40),
    przyczepa=('trailer', 0.0254, 0, (9000, 3400, 1400), 512, False, 40),
    plyty=('pile_of_paving_stones_on_a_wooden_pallet', 1, 90, (4000, 1500, 700), 512, True, 40),
    tory=('gleisabschnitt__wwii_railway', 1, 90, (3402, 1500, 700), 256, False, 40),
    stojak=('bike_rack', 1, 0, (2000, 800, 560), 128, False, 60),
    rusztowanie=('realistic_metal_scaffolding', 1, 0, (9000, 4000, 1800), 512, False, 45),
    slup=('advertising_column', 0.01, 0, (212, 212, 100), 512, False, 35),
    materac=('mattress', 0.0125, 0, (2500, 900, 250), 256, False, 60),
    liny=('red_velvet_rope_barriers', 1.6, 0, (3500, 1400, 500), 256, False, 45),
    bariera=('guardrail_and_terminal', 1, 0, (2936, 1300, 850), 512, False, 40),
    beben=('cable_spool', 0.01, 0, (1664, 800, 300), 512, False, 40),
    # okolice Zamku → zamek.dat
    latarnia=('classic_street_lamp_post', 0.15, 0, (2500, 1000, 350), 256, False, 45),
    lampa=('ornate_bronze__copper_lantern_light_pole', 4.2, 0, (4500, 1700, 600), 512, False, 45),
    bruk=('cobblestone_ground_-_lowpoly', 1, 90, (256, 64, 8), 512, False, 40),
    portal=('portal_kamienicy_sienkiewicza_26_-_grudziadz', 1.6, 0, (8000, 3000, 1200), 1024, True, 45),
    powoz=('horse_drawn_carriage_3', 0.4, 0, (9000, 3600, 2400), 512, False, 40),
    lodka=('wooden_boat', 0.01, 90, (4500, 1800, 1100), 512, False, 40),
    barka=('river_barge_amar', 1, 90, (14000, 11500, 9500), 512, False, 40))
FAR = dict(ciezarowka=0.9, glosniki=0.3, koparka=0.5, przyczepa=0.35, barka=9, powoz=0.25)
PAK = dict(kontener='AABB')
S = lambda: bpy.context.scene

def one(o):
    for q in bpy.data.objects: q.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o

def load(name):
    f, k, yaw = M[name][:3]; bpy.ops.wm.read_factory_settings(use_empty=True); s = S(); s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.threads_mode = 'FIXED'; s.render.threads = 2
    bpy.ops.import_scene.gltf(filepath=f'{D}/{f}.glb'); bpy.context.view_layer.update(); L = [o for o in bpy.data.objects if o.type == 'MESH']
    for o in L:
        if o.data.users > 1: o.data = o.data.copy()
        T = o.matrix_world.copy(); o.parent = None; o.matrix_world = Matrix(); o.data.transform(T)
        if T.determinant() < 0: o.data.flip_normals()
        while len(o.data.uv_layers) > 1: o.data.uv_layers.remove(o.data.uv_layers[-1])
        if not o.data.uv_layers: o.data.uv_layers.new(name='stary')
        o.data.uv_layers[0].name = 'stary'
    if name == 'kontener':
        for o in [q for q in L if 'Water.001' in q.name or q.data.materials[0].name == 'Water.001']: L.remove(o); bpy.data.objects.remove(o)
    for o in list(bpy.data.objects):
        if o.type != 'MESH': bpy.data.objects.remove(o)
    if name == 'plyty':  # czarny spód skanu
        import bmesh; o = L[0]; b = bmesh.new(); b.from_mesh(o.data); lo = min(v.co.z for v in b.verts); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z < lo + 0.018], context='VERTS'); b.to_mesh(o.data); b.free()
    one(L[0]); [o.select_set(True) for o in L]
    if len(L) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; m = o.data; m.transform(Matrix.Rotation(math.radians(yaw), 4, 'Z'))
    X = co(m); a, b = X.min(0), X.max(0); k = k or 5 / (b[0] - a[0]); m.transform(Matrix.Scale(k, 4) @ Matrix.Translation((-(a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, -a[2]))); return o

def co(m): X = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', X); return X.reshape(-1, 3)
def tris(o): o.data.calc_loop_triangles(); return len(o.data.loop_triangles)
def weld(o, d): one(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=d); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
def thin(o, goal):
    n = tris(o)
    if n <= goal: return
    one(o); q = o.modifiers.new('d', 'DECIMATE'); q.ratio = goal / n; q.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
def big(o, d):  # daleki poziom: bez luźnych części mniejszych niż d
    import bmesh; b = bmesh.new(); b.from_mesh(o.data); seen, bad = set(), []
    for v in b.verts:
        if v in seen: continue
        part, st = [], [v]; seen.add(v)
        while st:
            q = st.pop(); part.append(q)
            for e in q.link_edges:
                w = e.other_vert(q)
                if w not in seen: seen.add(w); st.append(w)
        X = np.array([q.co for q in part])
        if np.linalg.norm(np.ptp(X, axis=0)) < d: bad += part
    bmesh.ops.delete(b, geom=bad, context='VERTS'); b.to_mesh(o.data); b.free()
def barka(o):  # model z tysiącami osobnych kawałków: bez drobiazgów i bez podwójnych ścian, płaskie pola scalone
    big(o, 1.2); one(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.dissolve_limited(angle_limit=math.radians(1.5), delimit={'MATERIAL'}); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT'); print('barka po scaleniu', tris(o), flush=True)
def copy(o): c = o.copy(); c.data = o.data.copy(); S().collection.objects.link(c); return c
def emit(mats, how):
    for m in mats:
        if not m: continue
        m.use_nodes = True; t = m.node_tree; b = next((n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'), None); out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL'); e = t.nodes.new('ShaderNodeEmission')
        if how == 'kolor':
            i = b.inputs['Base Color'] if b else next((n.outputs[0].links[0].to_socket for n in t.nodes if n.type == 'TEX_IMAGE'), None)  # materiał bez światła ma samą teksturę
            if i is None: e.inputs[0].default_value = (0.5, 0.5, 0.5, 1)
            elif i.is_linked: t.links.new(i.links[0].from_socket, e.inputs[0])
            else: e.inputs[0].default_value = i.default_value
        else: g = t.nodes.new('ShaderNodeNewGeometry'); t.links.new(g.outputs['Position'], e.inputs[0])
        t.links.new(e.outputs[0], out.inputs[0])
def bake(low, img, kind, samples, src=None, gap=0.03):
    for m in low.data.materials: t = m.node_tree; n = t.nodes.new('ShaderNodeTexImage'); n.image = img; t.nodes.active = n
    one(low); s = S(); s.cycles.samples = samples
    if src: src.select_set(True)
    bpy.ops.object.bake(type=kind, use_selected_to_active=bool(src), cage_extrusion=gap, max_ray_distance=gap * 2.5, margin=8, margin_type='EXTEND', use_clear=True)
    W, H = img.size; X = np.empty(W * H * 4, np.float32); img.pixels.foreach_get(X); return X.reshape(H, W, 4)[::-1]

def run(name):
    f, _, _, goals, N, scan, ang = M[name]; o = load(name); size = np.ptp(co(o.data), axis=0); before = tris(o); high = copy(o) if scan else None
    weld(o, float(max(size)) * 2e-5); barka(o) if name == 'barka' else None; thin(o, goals[0]); low = o; m = low.data
    if name == 'koparka' or scan: thin(low, goals[0])
    m.uv_layers.new(name='atlas'); m.uv_layers['stary'].active_render = True; m.uv_layers.active = m.uv_layers['atlas']
    one(low); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66 if not scan else 84), island_margin=0, area_weight=0.2, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=(2.5 if scan else 3) / N, rotate_method='CARDINAL', shape_method=PAK.get(name, 'CONCAVE')); bpy.ops.object.mode_set(mode='OBJECT')
    for p in m.polygons: p.use_smooth = True
    m.set_sharp_from_angle(angle=math.radians(ang))
    img = lambda n: bpy.data.images.new(n, N, N, float_buffer=True, alpha=True)
    if scan:
        flat = bpy.data.materials.new('low'); flat.use_nodes = True; m.materials.clear(); m.materials.append(flat); emit([x for x in high.data.materials], 'kolor'); C = bake(low, img('k'), 'EMIT', 1, high, float(max(size)) * 0.008)
    else:
        emit(m.materials, 'kolor')
        if name == 'rampa': t = m.materials[0].node_tree; e = [n for n in t.nodes if n.type == 'EMISSION'][-1]; t.links.remove(e.inputs[0].links[0]); e.inputs[0].default_value = (1, 0, 1, 1)  # beczki maluje atlas
        C = bake(low, img('k'), 'EMIT', 4)
    AO = bake(low, img('a'), 'AO', 24) if not scan else None
    emit(m.materials, 'xyz') if not scan else None
    if scan:
        t = m.materials[0].node_tree; e = t.nodes.new('ShaderNodeEmission'); g = t.nodes.new('ShaderNodeNewGeometry'); t.links.new(g.outputs['Position'], e.inputs[0]); t.links.new(e.outputs[0], next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0])
    XYZ = bake(low, img('p'), 'EMIT', 1); d = dict(kolor=C.astype(np.float32), xyz=XYZ[..., :3].astype(np.float32), ao=AO[..., 0].astype(np.float32) if AO is not None else np.ones((N, N), np.float32))
    for i, goal in enumerate(goals):
        c = copy(low); big(c, FAR.get(name, 0) * (1 if i == 2 else 0.5)) if i == 2 or i and name == 'barka' else None; thin(c, goal); q = c.data
        if i: q.set_sharp_from_angle(angle=math.radians(ang + 10 * i))
        q.calc_loop_triangles(); n = len(q.loop_triangles); V = np.empty(n * 3, int); L = np.empty(n * 3, int); q.loop_triangles.foreach_get('vertices', V); q.loop_triangles.foreach_get('loops', L); U = np.empty(len(q.loops) * 2); q.uv_layers['atlas'].uv.foreach_get('vector', U); K = np.empty(len(q.loops) * 3); q.corner_normals.foreach_get('vector', K)
        # osie gry: x wschód, y góra, z południe
        P = co(q)[V]; R = K.reshape(-1, 3)[L]; d[f'p{i}'] = np.c_[P[:, 0], P[:, 2], -P[:, 1]]; d[f'n{i}'] = np.c_[R[:, 0], R[:, 2], -R[:, 1]]; u = U.reshape(-1, 2)[L]; d[f'u{i}'] = np.c_[u[:, 0], 1 - u[:, 1]]
    np.savez(f'{OUT}/{name}.npz', **d); print('##', name, before, '→', [len(d[f'p{i}']) // 3 for i in range(3)], 'wym. dł/szer/wys', size.round(3), flush=True)

if __name__ == '__main__':
    for n in KTO or M: run(n)
