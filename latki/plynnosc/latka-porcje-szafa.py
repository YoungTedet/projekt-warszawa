# Jak latka-porcje.py, ale dla postacie.js z szafą (robocze/plynnosc/postacie-szafa.js). Użycie: python3 latka-porcje-szafa.py FOLDER
import sys,shutil,os
D=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__))
def zmien(plik, pary):
    p=f'{D}/{plik}'; s=open(p).read()
    for a,b in pary:
        assert s.count(a)==1,(plik,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w').write(s)
P='src/people/postacie.js'; s=open(f'{D}/{P}').read(); i=s.index('// Osobne pliki KTX2 (ten sam'); j=s.index('// Wymiary głowy do dopasowania'); stare=s[i:j]
zmien(P,[
(stare,''),
("import { compile } from '../world/shaders.js';","import { compile } from '../world/shaders.js';\nimport { karta, Porcje, tablicaKTX2, wgrajPasami, wgrajSiatke } from '../world/porcje.js';"),
("  async load(renderer, camera, target, base = `${import.meta.env.BASE_URL}postacie/`) {\n","  // Wszystko idzie po kawałku (porcje.js), bo gracz już wtedy gra; `world.prime` rysuje siatki raz na próbę.\n  async load(renderer, camera, target, world = null, base = `${import.meta.env.BASE_URL}postacie/`) {\n    const porcje = new Porcje(renderer), krok = (n) => porcje.krok(n); await karta(renderer);\n"),
("const [kolor, rzezba] = await Promise.all([stack(loader, [...layers, ...sz.kolor], base, true), stack(loader, [...MODELE.flatMap((m) => [`${m.id}-n0`, `${m.cialo ?? m.id}-n1`]), ...sz.rzezba], base, false)]); loader.dispose(); rzezba.wrapS = rzezba.wrapT = THREE.RepeatWrapping;",
 "const adres = (l) => l.map((n) => n && `${base}${n}.ktx2`);\n    const kolor = await tablicaKTX2(renderer, loader, adres([...layers, ...sz.kolor]), { kolor: true, porcje }), rzezba = await tablicaKTX2(renderer, loader, adres([...MODELE.flatMap((m) => [`${m.id}-n0`, `${m.cialo ?? m.id}-n1`]), ...sz.rzezba]), { powtarzaj: true, porcje }); loader.dispose();"),
])
s=open(f'{D}/{P}').read(); i=s.index('sz.ciala.forEach((c, i) => c.dlon.forEach('); j=s.index('    const tFace = new THREE.DataTexture(')
zmien(P,[
("info = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n;","info = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n; await krok();"),
(s[i:j],"""const half = new Uint16Array(256);
    const wpisz = async (o, s, n, i, k, od, plik = buf, baza = at) => { const a = new Int8Array(plik, baza + o, n * 3), w = ((i * K + k) * wide + od) * 4; for (let b = -128; b < 128; b++) half[b + 128] = THREE.DataUtils.toHalfFloat((b / 127) * s); for (let v = 0; v < n; v++) for (let c = 0; c < 3; c++) face[w + v * 4 + c] = half[a[v * 3 + c] + 128]; await krok(); };
    for (const [i, { lod: [l] }] of info.modele.entries()) { for (const [k, [o, s]] of l.face.entries()) await wpisz(o, s, l.fv, i, k, 0); for (const [k, [o, s]] of (l.dlon ?? []).entries()) await wpisz(o, s, l.dv, i, k, l.fv); }
    for (const [i, c] of sz.ciala.entries()) for (const [k, d] of c.dlon.entries()) if (d) await wpisz(d[0], d[1], c.dv, M + i, k * 2, 0, sz.buf, sz.at);
"""),
("const tFace = new THREE.DataTexture(face, wide, (M + 2) * K, THREE.RGBAFormat, THREE.HalfFloatType); tFace.needsUpdate = true; const clips","const tFace = new THREE.DataTexture(face, wide, (M + 2) * K, THREE.RGBAFormat, THREE.HalfFloatType); await wgrajPasami(renderer, tFace, porcje); const clips"),
("this.near = this.mesh(info.modele","this.near = await this.mesh(info.modele"),
("this.wide = this.mesh(info.modele","this.wide = await this.mesh(info.modele"),
("BLISKO, 'postacie blisko')","BLISKO, 'postacie blisko', krok)"),
("DALEKO, 'postacie dalej')","DALEKO, 'postacie dalej', krok)"),
("this.meshes = [this.near, this.wide]; this.pool.scene.add(...this.meshes); for (const t of [kolor, rzezba, tFace]) { renderer.initTexture(t); await new Promise((r) => setTimeout(r, 30)); } await compile(renderer, this.meshes, camera, this.pool.scene, target); for (const m of this.meshes) m.visible = false; this.on = true; return this;",
"""this.meshes = [this.near, this.wide]; for (const m of this.meshes) { m.visible = false; await wgrajSiatke(renderer, m.geometry, porcje); } for (const m of this.meshes) { await compile(renderer, [m], camera, this.pool.scene, target); await krok(Infinity); }
    for (const m of this.meshes) { m._multiDrawStarts[0] = 0; m._multiDrawCounts[0] = 3; m._multiDrawCount = m.n = 1; } await world?.prime(renderer, camera, target, 4, this.meshes).catch((e) => console.warn('Postacie, próba:', e.message)); for (const m of this.meshes) { m._multiDrawCount = m.n = 0; m.visible = false; } this.pool.scene.add(...this.meshes); this.on = true; return this;"""),
("  mesh(modele, lods, buf, at, { m, d }, from, room, name) {","  async mesh(modele, lods, buf, at, { m, d }, from, room, name, krok) {"),
("n += l.i; v += l.v; }","n += l.i; v += l.v; await krok(); }"),
("const all = new T(V * k); L.forEach((l, i) => {","const all = new T(V * k); await krok(); for (const [i, l] of L.entries()) {"),
("all[v * 4 + 2] += l.z; } }); g.setAttribute","all[v * 4 + 2] += l.z; } await krok(); } g.setAttribute"),
("lods.forEach((_, li) => this.zest.forEach((z) => {","for (const li of lods.keys()) for (const z of this.zest) {"),
("len += T.length; dod.push(T);\n    })); const wsz","len += T.length; dod.push(T); await krok();\n    } const wsz"),
("wsz.set(T, k); k += T.length; } }","wsz.set(T, k); k += T.length; await krok(); } }"),
("G = info.modele.map((m) => glowa(buf, at, m.lod[0])); this.info = info;","G = []; for (const m of info.modele) { G.push(glowa(buf, at, m.lod[0])); await krok(); } this.info = info;"),
("  swap(a) { const q = this.wait.get(a.row); if (!q || q[1] !== a || !this.on) return;","  // Najwyżej kilka osób na klatkę, bo na początku poza kadrem jest ich kilkaset.\n  swap(a) { if (!this.on || this.zmian <= 0) return; const q = this.wait.get(a.row); if (!q || q[1] !== a) return; this.zmian--;"),
("  begin() { for","  begin() { this.zmian = 10; for"),
("export async function wlacz(crowd, idlers, renderer, camera, target, all) {","export async function wlacz(crowd, idlers, renderer, camera, target, all, world) {"),
("await N.load(renderer, camera, target); }","await N.load(renderer, camera, target, world); }"),
("crowd.pool.nowe = N; N.place(idlers, NA_PATELNI); if (all) for (const p of idlers.people) if (p.spot?.who && !p.spot.rola) crowd.pool.dress(p, p.spot.who); for (const a of crowd.pool.actors ?? []) if (a.who?.skater) crowd.pool.dress(a, a.who); return N; }",
 "const porcje = new Porcje(renderer, 3); await porcje.krok(Infinity); crowd.pool.nowe = N; N.place(idlers, NA_PATELNI); if (all) for (const p of [...idlers.people]) if (p.spot?.who && !p.spot.rola) { await porcje.krok(); if (p.spot?.who && !p.spot.rola) crowd.pool.dress(p, p.spot.who); } for (const a of crowd.pool.actors ?? []) if (a.who?.skater) crowd.pool.dress(a, a.who); return N; }"),
("used = MODELE.map(() => 0); this.on = false;","used = MODELE.map(() => 0); this.on = false; this.zmian = 0;"),
])
zmien('src/main.js',[("q.get('postacie') !== 'patelnia'))","q.get('postacie') !== 'patelnia', world))")])
zmien('src/world/world.js',[
("async prime(renderer, camera, target, budget = 5) {","async prime(renderer, camera, target, budget = 5, only = null) { // `only` = lista siatek spoza sceny, które dopiero do niej wejdą"),
("p.getUniforms(); if (performance.now() - t0 > budget) {","const t1 = performance.now(); p.getUniforms(); if (performance.now() - t0 > budget || (only && performance.now() - t1 > 1)) {"),
("probe.shadow.camera.layers.mask = -1; scene.updateMatrixWorld();","probe.shadow.camera.layers.mask = -1; if (only) { for (const o of only) o.updateMatrixWorld(); await rest(); } else scene.updateMatrixWorld();"),
("    scene.traverse((o) => {\n      if (o.isLight) lamps.push(o); if (","    if (only) scene.traverse((o) => { if (o.isLight) lamps.push(o); });\n    (only ? (f) => only.forEach(f) : (f) => scene.traverse(f))((o) => {\n      if (o.isLight) lamps.push(o); if ("),
])
zmien('src/world/world.js',[
("const rest = () => new Promise((r) => setTimeout(r, 8)), { scene } = this,","const rest = () => karta(renderer), porcje = new Porcje(renderer), { scene } = this,"),
("      for (let n = 0; i < jobs.length && +jobs[i][2] === cast","      let n = 0; for (; i < jobs.length && +jobs[i][2] === cast"),
("      }\n      await rest();\n    }\n    stage.children = [];","      }\n      await porcje.krok(n);\n    }\n    stage.children = [];"),
("|| (only && performance.now() - t1 > 1)) {","|| performance.now() - t1 > 1) {"),
("    await ready(renderer, 30000);\n","    await ready(renderer, 30000); await wgrajPlotna(renderer, new Set(list.flatMap((o) => o.material))); // bramka jeszcze nie wpuściła tych siatek, więc pustej tekstury nie widać\n"),
("  async warm(renderer, camera, target = null) {\n","  async warm(renderer, camera, target = null) {\n    rozszerzenia(renderer);\n"),
])
p=f'{D}/src/world/world.js'; s=open(p).read(); i=s.index("import { ready, submit }") if "import { ready, submit }" in s else s.index("import "); s=s[:i]+"import { karta, Porcje, rozszerzenia, wgrajPlotna } from './porcje.js';\n"+s[i:]; open(p,'w').write(s)
zmien('src/traffic/traffic.js',[("prepare(ms = 3) {","prepare(ms = 2) {"),("W.kerb(e, 8);","W.kerb(e, 2);")])
shutil.copy(f'{H}/porcje.js',f'{D}/src/world/porcje.js')
