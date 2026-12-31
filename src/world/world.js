import { karta, Porcje, rozszerzenia, wgrajPlotna, zwolnijPlotna } from './porcje.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildBuildings } from './buildings.js';
import { buildSigns } from './signs.js';
import { buildWires } from './wires.js';
import { buildBalconies } from './balconies.js';
import { addons } from './dodatki.js';
import { buildStuff } from './drobiazgi.js';
import { detailMesh } from './detal.js';
import { closeMeshes } from './przyziemie.js';
import { NEW_LOOK } from '../look.js';
import { buildTrees } from './trees.js';
import { propMaterial, dokladnosc } from './parts.js';
import { worldUniforms } from './shared.js';
import { buildFurniture, lampMaterial } from './furniture.js';
import { parkedCars } from './cars.js';
import { buildGround, buildBasePlane, buildRise } from './ground.js';
import { buildStreet } from './street.js';
import { buildFountains } from './fountains.js';
import { view, sees } from './view.js';
import { layout } from './geometry.js';
import { compile, submit, ready } from './shaders.js';
import { zamek } from '../obszar.js';
import { cokoly, dopasuj, osadz, potnij, schody } from './na-terenie.js';
import { teren } from '../obszar.js';
import { Litter } from './sciolka.js';
import { wczytaj } from './modele.js';

// Buduje kafle od najbliższych gracza. Pierwsze od razu, reszta w porcjach po kilka ms, niezależnie od liczby klatek.
export class World {
  constructor(scene, city, { buildingMaterial, onTile = () => {}, onLevel = () => {} }) {
    this.detail = 1; this.models = 1; this.wide = true; /* opcje graficzne: mnożnik zasięgów lod i dalekie tło */ this.level = 'up'; this.onLevel = onLevel; this.scene = scene; this.city = city; this.material = buildingMaterial; this.onTile = onTile;
    this.queue = Object.keys(city.tiles); this.lods = [];
    scene.add(buildBasePlane(), ...(teren.siatka?.miejscowy ? buildRise() : []), parkedCars.group, ...buildFountains(city)); this.sciolka = new Litter(scene, city);
  }
  // Co rysujemy: 'up' = miasto bez podziemi, 'both' = jedno i drugie (przy wyjściach), 'down' = same podziemia, bez cieni słońca.
  // O przynależności decyduje userData.place obiektu leżącego wprost w scenie: 'below' = podziemia, 'both' = zawsze (gracz, ludzie), brak = miasto.
  setLevel(level) { if (level !== this.level) { this.level = level; this.onLevel(level); } }
  litter(v) { this.sciolka.set(v); } // liście, piach i drobiazgi na ziemi: 0 brak, 1 mniej, 2 wszystko
  // Na czas rysowania podmienia listę dzieci sceny, więc nie rusza `visible`, którym sterują LOD i pule. W trakcie render() nie wolno nic dodawać do sceny.
  draw(render) {
    this.sciolka.step(); if (!this.admit()) return; if (this.level === 'both') return render();
    const S = this.scene, all = S.children, down = this.level === 'down';
    S.children = all.filter((o) => o.isLight || o.userData.place === 'both' || (o.userData.place === 'below') === down);
    try { render(); } finally { S.children = all; }
  }
  // Podczas wczytywania siatka z nowym rodzajem shadera czeka poza obrazem (warstwy = 0), aż przeglądarka skompiluje go obok. Rysowana od razu zatrzymywała grę:
  // przy pierwszym uruchomieniu, bez zapamiętanych shaderów, razem na kilkanaście sekund. Kamerę i cel rysowania bierzemy z poprzedniej klatki; kończy się w warm(), a do tego czasu przepuszcza też pule i ludzi, którzy doszli po gather().
  // Zwraca false, dopóki nie jest gotowe wszystko, co stało w scenie na starcie (najwyżej 20 s): do tego czasu obraz czeka w całości, żeby nie było widać dziur w ziemi.
  admit() {
    if (this.warmed) return true; const S = this.scene; if (!this.gate) { this.gate = { kinds: new Map(), known: new WeakMap(), ctx: null }; const before = S.onBeforeRender; S.onBeforeRender = (r, s, camera, target) => { before.call(S, r, s, camera, target); if (!this.gate) return; if (!this.gate.ctx) this.veil(r, true); this.gate.ctx = { r, camera, target }; }; }
    const { kinds, known, ctx } = this.gate, fresh = [];
    S.traverse((o) => {
      if (known.get(o) === !!o.instanceColor || (!o.isMesh && !o.isPoints && !o.isLine)) return; known.set(o, !!o.instanceColor); /* barwy egzemplarzy dochodzą czasem później i zmieniają shader */ const g = o.geometry, k = [[].concat(o.material).map((m) => m.uuid), !!o.isInstancedMesh, !!o.instanceColor, o.receiveShadow, o.castShadow && (o.customDepthMaterial?.uuid ?? true), Object.keys(g.attributes).sort().join()].join('|');
      let q = kinds.get(k); if (!q) { kinds.set(k, (q = { ready: false, wait: [] })); fresh.push([o, q]); } if (!q.ready) { q.wait.push([o, o.layers.mask]); o.layers.mask = 0; }
    });
    if (!ctx) { this.gate.first = [...(this.gate.first ?? []), ...fresh]; return true; } if (this.gate.first) { fresh.unshift(...this.gate.first); this.gate.first = null; this.gate.start = { all: fresh.map((f) => f[1]), at: performance.now() }; }
    const { start } = this.gate; if (this.opening && start) start.grow = true; else if (start?.all && start.grow) { start.all = [...kinds.values()]; start.grow = false; }
    if (start?.all && ((!this.opening && start.all.every((q) => q.ready) && !this.post?.hold) || performance.now() - start.at > 20000)) { start.all = null; this.veil(ctx.r, false); } if (!fresh.length) return !start?.all;
    const { r, camera, target } = ctx;
    compile(r, fresh.map((f) => f[0]), camera, S, target).catch((e) => console.warn('Shadery:', e.message)).then(() => { for (const f of fresh) this.enter(f[1]); }); // co doszło razem, pokazuje się razem; po błędzie też, zwykłą drogą three
    return !start?.all;
  }
  // Obraz czeka za zasłoną także na `work` (najwyżej 20 s razem z shaderami); błąd nie zatrzymuje gry.
  open(work) { this.opening = work.catch((e) => console.warn('Kadr startowy:', e.message)).then(() => { this.opening = null; }); }
  veil(r, on) { if (!on && this.post) this.post.lazy = false; if (r.domElement?.style) r.domElement.style.visibility = on ? 'hidden' : ''; } // pierwsza klatka służy tylko poznaniu kamery i jest pusta, więc płótno czeka schowane
  enter(q) { if (q.ready) return; q.ready = true; for (const [o, mask] of q.wait) if (!o.layers.mask) o.layers.mask = mask; q.wait = []; this.onTile(); } // maska zmieniona w międzyczasie (ciało gracza) zostaje
  sortFrom(x, z) {
    const T = this.city.tileSize;
    const d = (k) => { const [i, j] = k.split(',').map(Number); return Math.hypot((i + 0.5) * T - x, (j + 0.5) * T - z); };
    this.queue.sort((a, b) => d(a) - d(b));
  }
  step(n = 1) {
    while (n-- > 0 && this.queue.length) this.buildTile(this.queue.shift());
    return this.queue.length === 0;
  }
  // Daleki plan: uproszczone drzewa, ukryte auta. Zwraca true, gdy coś się zmieniło.
  updateLod(x, y, z) {
    let changed = parkedCars.update(x, y, z);
    const K = this.detail; for (const o of this.lods) {
      const { at, near, far, gone, own } = o.userData.lod, k = own ? 1 : K, // drzewa mają własny mnożnik (setTrees)
        s = o.boundingSphere, d = Math.hypot(s.center.x - x, y, s.center.z - z) - s.radius;
      const close = d < at * k, g = close ? near : gone && d > gone * k ? null : far;
      if (o.visible !== !!g || (g && o.geometry !== g)) { o.visible = !!g; if (g) o.geometry = g; changed = true; }
    }
    return changed;
  }
  // Detale landmarków dochodzą po kaflach, każdy osobno, żeby nie blokować ruchu.
  // `place` = klucz z BELOW: tylko to, co stoi w kadrze przy starcie pod ziemią. Bez niego reszta, po zakończeniu tamtego.
  async decorate(place) {
    const { DECOR, BELOW } = zamek ? await import('../landmarks/decor/zamek.js') : await import('../landmarks/decor/index.js'); if (!place) await this.opening; this.made ??= new Set();
    for (const make of place ? BELOW[place] : DECOR) {
      if (this.made.has(make)) continue; this.made.add(make);
      let list = []; // błąd w jednym pliku nie może zabrać z miasta wszystkich następnych
      try { list = [make({ city: this.city, renderer: this.renderer, facadeMaterial: this.material, propMaterial, lampMaterial, worldUniforms })].flat(); } catch (e) { console.error('Detale landmarków:', make.name, e); }
      for (const o of list) { o.updateMatrixWorld(true); o.traverse((q) => { q.matrixAutoUpdate = false; if (q.userData.lod) { q.boundingSphere ??= q.geometry.boundingSphere; this.lods.push(q); } }); this.scene.add(o); }
      this.onTile();
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  // Dobudowuje resztę w tle, nie zajmując wątku dłużej niż `budget` ms naraz.
  stream(budget = 6) {
    return new Promise((done) => {
      const run = () => {
        const t0 = performance.now();
        while (performance.now() - t0 < budget) if (this.step(1)) return done();
        setTimeout(run, 4);
      };
      run();
    });
  }
  // Po zbudowaniu miasta łączy siatki sąsiednich kafli w większe bloki, po jednej na warstwę albo materiał; wygląd bez zmian, wywołań kilka razy mniej.
  // Lekkie nawierzchnie idą w jedną siatkę na całe miasto, ciężkie w bloki 3 × 3, a bryły i słupy w bloki 2 × 2, żeby nie rysować tego, co poza kadrem.
  async joinGround() {
    const sets = new Map(), size = (m) => (m.geometry.index ?? m.geometry.attributes.position).count / 3;
    for (const group of this.scene.children) {
      const at = /^kafel (-?\d+),(-?\d+)$/.exec(group.name); if (!at) continue;
      for (const m of group.children) {
        const ground = m.renderOrder < 0 || m.renderOrder === 1; if (!m.isMesh || m.isInstancedMesh || m.userData.lod || m.children.length || m.customDepthMaterial || !(ground || (m.renderOrder === 0 && !m.material.transparent))) continue;
        const layer = [m.renderOrder, m.material.uuid, m.castShadow, m.receiveShadow, layout(m.geometry)].join('|');
        if (!sets.has(layer)) sets.set(layer, { ground, tris: 0, list: [] }); const s = sets.get(layer); s.tris += size(m); s.list.push([+at[1], +at[2], m]);
      }
    }
    for (const { ground, tris, list } of sets.values()) {
      const n = ground ? (tris < 45000 ? 1e6 : 3) : 2, blocks = new Map();
      for (const [i, j, m] of list) { const key = n > 1e3 ? 'miasto' : `${Math.floor(i / n)},${Math.floor(j / n)}`; if (!blocks.has(key)) blocks.set(key, []); blocks.get(key).push(m); }
      for (const [key, part] of blocks) {
        const g = part.length > 1 && mergeGeometries(part.map((m) => m.geometry)); if (!g) continue;
        const [a] = part, m = new THREE.Mesh(g, a.material); m.name = a.name || `${ground ? 'nawierzchnie' : 'blok'} ${key}`; m.renderOrder = a.renderOrder; m.castShadow = a.castShadow; m.receiveShadow = a.receiveShadow; m.matrixAutoUpdate = false;
        this.scene.add(m); for (const o of part) { o.removeFromParent(); o.geometry.dispose(); }
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    // Skórki elewacji: kilkanaście pól po kilkaset trójkątów, taniej w jednym wywołaniu.
    const skins = new Map(); for (const m of this.scene.children) if (m.isMesh && /^skórki /.test(m.name) && !m.userData.lod && !m.children.length) { const k = [m.material.uuid, m.renderOrder, m.castShadow, m.receiveShadow, layout(m.geometry)].join('|'); if (!skins.has(k)) skins.set(k, []); skins.get(k).push(m); }
    for (const part of skins.values()) {
      const g = part.length > 1 && mergeGeometries(part.map((m) => m.geometry)); if (!g) continue; const [a] = part, m = new THREE.Mesh(g, a.material); m.name = 'skórki miasto'; m.renderOrder = a.renderOrder; m.castShadow = a.castShadow; m.receiveShadow = a.receiveShadow; m.matrixAutoUpdate = false;
      this.scene.add(m); for (const o of part) { o.removeFromParent(); o.geometry.dispose(); }
    }
  }
  // Ten sam model (latarnia, balkon, drzewo) stoi w kilkudziesięciu kaflach. Zamiast rysować każdy kafel osobno, zbieramy egzemplarze w jedną pulę na model,
  // wypełnianą tylko kaflami w kadrze i w zasięgu (visible i geometry ustawia updateLod). Siatki kafli zostają w scenie wyłącznie dla mapy cieni (warstwa 1).
  gather() {
    const found = new Map(); this.scene.updateMatrixWorld();
    this.scene.traverse((o) => {
      if (!o.isInstancedMesh || !o.count || o.children.length || o.instanceMatrix.usage === THREE.DynamicDrawUsage || !/^kafel|^dalekie/.test(o.parent?.name || o.parent?.parent?.name || '')) return;
      const t = o.material; if (Array.isArray(t) || (t.transparent && t.blending !== THREE.AdditiveBlending)) return;
      for (const k in o.geometry.attributes) if (o.geometry.attributes[k].isInstancedBufferAttribute) return;
      if (!o.boundingSphere) o.computeBoundingSphere(); const key = [o.geometry.uuid, t.uuid].join(); if (!found.has(key)) found.set(key, []); found.get(key).push(o);
    });
    const pools = new Map(); this.chunks = [];
    const pool = (g, o) => { const key = [g.uuid, o.material.uuid, o.renderOrder, o.receiveShadow, !!o.instanceColor].join(); if (!pools.has(key)) pools.set(key, { g, o, room: 0, n: 0, sign: 0, was: -1 }); const p = pools.get(key); p.room += o.count; return p; };
    for (const list of found.values()) if (list.length > 2 || list[0].userData.lod?.hd) for (const o of list) {
      const lod = o.userData.lod, at = new Map(); for (const g of new Set([o.geometry, lod?.near, lod?.far])) if (g) at.set(g, pool(g, o));
      this.chunks.push({ o, at, s: o.boundingSphere, d: 0, far: /^dalekie/.test(o.parent?.name || o.parent?.parent?.name || ''), fine: lod?.hd ? Object.assign(pool(lod.hd, o), { plik: lod.plik }) : null, ids: [] });
      if (o.castShadow) o.layers.set(1); else o.removeFromParent();
    }
    this.pools = [...pools.values()];
    for (const p of this.pools) {
      const m = (p.m = new THREE.InstancedMesh(p.g, p.o.material, p.room)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (p.o.instanceColor) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(p.room * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); }
      m.name = `pula ${p.o.name}`; m.renderOrder = p.o.renderOrder; m.receiveShadow = p.o.receiveShadow; m.frustumCulled = m.matrixAutoUpdate = false; m.count = 0; this.scene.add(m);
    }
    this.fill();
  }
  // three trzyma dla materiału jeden program. Gdy ten sam materiał mają siatki zwykłe i instancje, albo gdy szkło jest dwustronne (rysowane w dwóch przebiegach),
  // przy każdym przełączeniu układa klucz programu od nowa: ok. 25 razy na klatkę. Tu każdy rodzaj siatki dostaje własną kopię, a szkło osobny materiał na tył i przód.
  osobneMaterialy() {
    const by = new Map(), kopia = (m, side) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; if (Object.hasOwn(m, 'customProgramCacheKey')) c.customProgramCacheKey = m.customProgramCacheKey; if (side !== undefined) c.side = side; return c; };
    this.scene.traverse((o) => { const m = o.material; if (!o.isMesh || Array.isArray(m)) return; const k = `${!!o.isInstancedMesh},${!!o.instanceColor}`; if (!by.has(m)) by.set(m, new Map()); const v = by.get(m); if (!v.has(k)) v.set(k, []); v.get(k).push(o); });
    for (const [m, v] of by) {
      const szklo = m.transparent && m.side === THREE.DoubleSide && !m.forceSinglePass, kinds = [...v].sort((a, b) => a[0].localeCompare(b[0])); // oryginał zostaje przy zwykłych siatkach
      if (szklo && m.blendEquation === THREE.MinEquation) m.forceSinglePass = true; // przy MIN kolejność stron nic nie zmienia
      kinds.forEach(([, list], i) => {
        if (szklo && !m.forceSinglePass) {
          if (m.isShaderMaterial || list.some((o) => o.castShadow || o.geometry.groups.length)) return; const strony = [kopia(m, THREE.BackSide), kopia(m, THREE.FrontSide)];
          for (const o of list) { for (const g of new Set([o.geometry, o.userData.lod?.near, o.userData.lod?.far])) if (g && !g.groups.length) { g.addGroup(0, Infinity, 0); g.addGroup(0, Infinity, 1); } o.material = strony; }
        } else if (i && !m.isShaderMaterial) { const c = kopia(m); for (const o of list) o.material = c; }
      });
    }
  }
  // Scena i grupy, które nigdy się nie ruszają, mają w three włączone `matrixAutoUpdate`, a to co klatkę przelicza macierze wszystkich ok. 2000 obiektów pod nimi.
  // Po wyłączeniu liczą się tylko te, które się ruszają. Kto sam wpisuje `matrix`, musi ustawić `matrixWorldNeedsUpdate` (updateMatrix() robi to samo).
  nieruchome() {
    const zero = new THREE.Matrix4(), stop = (o) => { o.updateMatrix(); if (o.matrix.equals(zero)) o.matrixAutoUpdate = false; }; stop(this.scene);
    for (const o of this.scene.children) if (/^(dalekie tło|ruch|metro Centrum|dworzec podziemia|zaparkowane auta)$/.test(o.name)) stop(o);
  }
  // Przygotowuje na karcie shadery wszystkiego, co stoi w scenie, zanim gracz na to spojrzy. Bez tego pierwszy obrót kamery zatrzymywał grę nawet na sekundę.
  // Po kilka naraz, w tle; `target` = cel, do którego rysujemy miasto (od niego zależy wariant shadera), null = wprost na ekran.
  async warm(renderer, camera, target = null) {
    this.sciolka.step(); this.osobneMaterialy(); this.nieruchome();
    rozszerzenia(renderer);
    const found = new Map(); this.scene.traverse((o) => { if (!o.isMesh && !o.isPoints && !o.isLine) return; for (const m of [].concat(o.material)) { const k = [m.uuid, !!o.isInstancedMesh, !!o.instanceColor, o.receiveShadow, o.castShadow && (o.customDepthMaterial?.uuid ?? true), Object.keys(o.geometry.attributes).sort().join()].join('|'); if (!found.has(k)) found.set(k, o); } });
    const list = [...new Set(found.values())];
    for (let i = 0; i < list.length; i += 4) { submit(renderer, list.slice(i, i + 4), camera, this.scene, target); await new Promise((r) => setTimeout(r, 8)); } // wysłanie jest krótkie, kompilują się wszystkie naraz
    await ready(renderer, 30000); await wgrajPlotna(renderer, new Set(list.flatMap((o) => o.material))); // bramka jeszcze nie wpuściła tych siatek, więc pustej tekstury nie widać
    if (this.gate) { for (const q of this.gate.kinds.values()) this.enter(q); this.gate = null; } this.warmed = true;
    await this.prime(renderer, camera, target); this.tools = [renderer, camera, target];
  }
  // Gotowy shader to za mało: przy pierwszym użyciu three czyta jego opis, karta składa stan rysowania i dostaje wierzchołki, a to zatrzymywało obrót kamery na 50–100 ms.
  // Dlatego każda siatka rysuje się raz na próbę, po jednym trójkącie, partiami po kilka MB, do `target`, który następna klatka i tak czyści.
  async prime(renderer, camera, target, budget = 5, only = null) { // `only` = lista siatek spoza sceny, które dopiero do niej wejdą
    const rest = () => karta(renderer), porcje = new Porcje(renderer), { scene } = this, sm = renderer.shadowMap;
    let t0 = performance.now(); for (const p of [...renderer.info.programs]) { const t1 = performance.now(); p.getUniforms(); if (performance.now() - t0 > budget || performance.now() - t1 > 1) { await rest(); t0 = performance.now(); } }
    if (!target) return; // rysowanie próbne wprost na ekran by mignęło
    // Osobno próbny cień (własne światło i mapa 16 × 16), bo cienie mają swoje shadery i siatki kafli na warstwie 1.
    const jobs = [], had = new Set(), lamps = [], stage = new THREE.Object3D(), probe = new THREE.DirectionalLight(); probe.castShadow = true; probe.shadow.mapSize.set(16, 16); probe.shadow.camera.layers.mask = -1; if (only) { for (const o of only) o.updateMatrixWorld(); await rest(); } else scene.updateMatrixWorld();
    if (only) scene.traverse((o) => { if (o.isLight) lamps.push(o); });
    (only ? (f) => only.forEach(f) : (f) => scene.traverse(f))((o) => {
      if (o.isLight) lamps.push(o); if ((!o.isMesh && !o.isPoints && !o.isLine) || o.isSkinnedMesh) return; const hidden = !o.layers.test(camera.layers);
      for (const g of new Set([o.geometry, o.userData.lod?.near, o.userData.lod?.far])) for (const cast of [false, true]) {
        if (!g?.attributes?.position || (cast ? !o.castShadow || !o.isMesh : hidden)) continue; const k = [cast, g.uuid, [].concat(o.material).map((m) => m.uuid), !!o.isInstancedMesh, cast ? hidden && o.uuid : o.receiveShadow].join(); if (!had.has(k)) { had.add(k); jobs.push([o, g, cast]); }
      }
    });
    // Cienie bez własnego shadera dzielą w three jeden materiał, a jego wariant zależy od tego, co rysowało się tuż przed: próbujemy każdego rodzaju siatki po każdym innym.
    const kinds = new Map(); for (const [o, , cast] of jobs) { const m = o.material; if (cast && !o.customDepthMaterial && !Array.isArray(m) && !(m.alphaTest > 0)) { const k = [!!o.isInstancedMesh, !!o.instanceColor, m.shadowSide ?? m.side].join(); if (!kinds.has(k)) kinds.set(k, o); } }
    const pairs = [...kinds.values()].flatMap((a) => [...kinds.values()].flatMap((b) => (a === b ? [] : [a, b]))); if (pairs.length) jobs.push(...[...kinds.values()].map((o) => [o, o.geometry, 2]));
    jobs.sort((a, b) => a[2] - b[2]); const sent = new Set(), bytes = (g) => { if (sent.has(g)) return 0; sent.add(g); let n = g.index?.array.byteLength ?? 0; for (const k in g.attributes) n += (g.attributes[k].data ?? g.attributes[k]).array?.byteLength ?? 0; return n; };
    for (let i = 0; i < jobs.length;) {
      const cast = +jobs[i][2], part = new Set(), used = new Set(), back = [];
      let n = 0; for (; i < jobs.length && +jobs[i][2] === cast && part.size < (cast ? 40 : 12) && n < 4e6; i++) { const [o, g] = jobs[i]; if (part.has(o)) break; n += bytes(g); part.add(o); back.push([o, o.geometry, o.children, o.visible, o.frustumCulled, o.count, g]); used.add(g); }
      const all = scene.children, auto = scene.matrixWorldAutoUpdate, old = renderer.getRenderTarget(), dirty = sm.needsUpdate, self = sm.autoUpdate, shade = sm.render, range = [...used].map((g) => [g, g.drawRange.start, g.drawRange.count]);
      try {
        for (const [o, , , , , n, g] of back) { o.geometry = g; o.children = []; o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh) o.count = Math.min(1, o.instanceMatrix.count) || n; if (!Array.isArray(o.material)) g.setDrawRange(0, 3); }
        stage.children = cast === 2 ? pairs : cast ? [...part] : []; scene.children = cast ? lamps : [...lamps, ...part]; scene.matrixWorldAutoUpdate = sm.autoUpdate = false;
        sm.render = (l, s, c) => { if (cast) { sm.needsUpdate = true; shade.call(sm, [probe], stage, c); } }; renderer.setRenderTarget(target); renderer.render(scene, camera);
      } finally {
        scene.children = all; scene.matrixWorldAutoUpdate = auto; sm.render = shade; sm.needsUpdate = dirty; sm.autoUpdate = self; renderer.setRenderTarget(old);
        for (const [o, geo, kids, seen, cull, n] of back) { o.geometry = geo; o.children = kids; o.visible = seen; o.frustumCulled = cull; if (o.isInstancedMesh) o.count = n; } for (const [g, from, count] of range) g.setDrawRange(from, count);
      }
      await porcje.krok(n);
    }
    stage.children = []; probe.shadow.dispose(); if (!only) this.zwolnij(renderer, jobs);
  }
  // Wierzchołki dużych nieruchomych siatek są już na karcie, a kopia w pamięci strony zajmowała ok. 400 MB. Kto potrzebuje ich później, musi czytać je przed warm().
  zwolnij(renderer, jobs) {
    zwolnijPlotna(renderer, new Set(jobs.flatMap(([o]) => o.material))); const puste = new Map(), DUZE = /^(blok |nawierzchnie |ulica$|dalekie tło|drobiazgi|przyziemie|krawężniki|głębia|boki Pałacu|lokale|skórki miasto|fontanny)/;
    for (const [o, g] of jobs) {
      if (o.isInstancedMesh || g.isInstancedBufferGeometry || !(DUZE.test(o.name) || (!o.name && /^dalekie tło/.test(o.parent?.name ?? '')))) continue; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox();
      for (const a of [g.index, ...Object.values(g.attributes)]) if (a?.isBufferAttribute && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage && a.array.length) { const T = a.array.constructor; if (!puste.has(T)) puste.set(T, new T(0)); a.array = puste.get(T); }
    }
    renderer.domElement.addEventListener('webglcontextrestored', () => location.reload(), { once: true }); // po utracie karty nie ma z czego odtworzyć siatek
  }
  // Pula dokładna, której najlepszy model leży w pliku .glb (lod.plik): do czasu wczytania rysuje wersję z kodu, więc nic nie znika, a bez pliku zostaje przy niej na stałe.
  async sprowadz(p) {
    const { nazwa, czesc, uloz } = p.plik; p.plik = null; const m = await wczytaj(nazwa), g = m && (czesc ? m.czesci[czesc] : m.geometria); if (!g) return;
    try {
      const [renderer, camera, target] = this.tools, t = new THREE.InstancedMesh(uloz ? uloz(g.clone()) : g, m.material, 1); t.setMatrixAt(0, new THREE.Matrix4()); if (p.m.instanceColor) t.setColorAt(0, new THREE.Color(1, 1, 1)); t.receiveShadow = p.m.receiveShadow; t.frustumCulled = false; t.computeBoundingSphere();
      submit(renderer, [t], camera, this.scene, target); await ready(renderer, 30000); await this.prime(renderer, camera, target, 5, [t]); p.m.geometry = p.g = t.geometry; p.m.material = m.material;
    } catch (e) { console.warn(`Model ${nazwa}:`, e.message); }
  }
  // Kamera obróciła się albo przesunęła o więcej, niż wynosi zapas stożka.
  turn(x, y, z) { parkedCars.update(x, y, z, true); this.fill(); }
  // Wypełnia pule od najbliższych kafli; pula o niezmienionym składzie nie jest wysyłana na kartę.
  // Model z wersją dokładną (lod.hd, parts.js) wybiera ją osobno dla każdej sztuki bliżej niż hdAt; reszta kafla zostaje w puli prostej.
  fill() {
    if (!this.pools) return; for (const p of this.pools) { p.n = 0; p.sign = 0; p.list = []; }
    for (const c of this.chunks) {
      if (!c.o.visible || (c.far && !this.wide)) continue; const { center: q, radius } = c.s; if (!sees(q.x, q.y, q.z, radius)) continue;
      const p = c.at.get(c.o.geometry); c.d = Math.hypot(q.x - view.x, q.z - view.z); p.list.push(c);
      if (c.fine) this.near(c, q, radius);
    }
    for (const p of this.pools) {
      p.list.sort((a, b) => a.d - b.d); for (const c of p.list) { p.sign = (Math.imul(p.sign, 31) + c.o.id) | 0; for (const i of c.ids) p.sign = (Math.imul(p.sign, 31) + i + 1) | 0; } if (p.sign === p.was) continue; p.was = p.sign;
      const { m } = p, M = m.instanceMatrix, C = m.instanceColor; let n = 0;
      const copy = (o, i, k) => { M.array.set(o.instanceMatrix.array.subarray(i * 16, (i + k) * 16), n * 16); C?.array.set(o.instanceColor.array.subarray(i * 3, (i + k) * 3), n * 3); n += k; };
      for (const c of p.list) {
        if (!c.ids.length) copy(c.o, 0, c.o.count); else if (p === c.fine) for (const i of c.ids) copy(c.o, i, 1);
        else for (let i = 0, k = 0; k <= c.ids.length; k++) { const e = c.ids[k] ?? c.o.count; if (e > i) copy(c.o, i, e - i); i = e + 1; }
      }
      m.count = n; m.visible = n > 0 && !p.g.userData.none; for (const b of [M, C]) if (b) { b.clearUpdateRanges(); if (n) { b.addUpdateRange(0, n * b.itemSize); b.needsUpdate = true; } }
    }
  }
  near(c, q, radius) {
    c.ids.length = 0; const R = c.o.userData.lod.hdAt * this.models * Math.min(1.2, this.detail); if (!R || c.d - radius > R || c.o.geometry === c.o.userData.lod.far) return;
    if (c.fine.plik && this.tools && c.d - radius < R) this.sprowadz(c.fine);
    const M = c.o.instanceMatrix.array; for (let i = 0; i < c.o.count; i++) if ((M[i * 16 + 12] - view.x) ** 2 + (M[i * 16 + 13] - view.y) ** 2 + (M[i * 16 + 14] - view.z) ** 2 < R * R) c.ids.push(i);
    if (c.ids.length) c.fine.list.push(c);
  }
  // Dokładne modele przedmiotów (opcja graficzna): mnożnik zasięgu, 0 = wszędzie proste.
  setModels(k) { if (k !== this.models) { this.models = dokladnosc.k = k; this.fill(); } }
  buildTile(key) {
    const tile = this.city.tiles[key], group = new THREE.Group();
    group.name = `kafel ${key}`;
    group.add(...buildGround(tile)); if (zamek) for (const m of group.children) if (!m.isInstancedMesh && m.renderOrder !== 0) m.geometry = potnij(m.geometry); const ziemi = group.children.length;
    // Kafel z miejscowym wzniesieniem (plac przy obelisku): gęściej dzielone są tylko nawierzchnie i leżące na nich drobiazgi.
    const S = !zamek && teren.siatka, [ti, tj] = key.split(',').map(Number), A = this.city.tileSize, gorka = S && S.laty.some((q) => (ti + 1) * A > q.x0 - 5 && ti * A < q.x1 + 5 && (tj + 1) * A > q.z0 - 5 && tj * A < q.z1 + 5);
    if (gorka) for (const m of group.children) if (!m.isInstancedMesh) m.geometry = dopasuj(m.geometry);
    const { geometry: g, near, balconies, tops, signs, stuff } = buildBuildings(tile, { near: NEW_LOOK });
    const more = [...buildSigns(signs, this.city.names ?? []), ...buildWires(tile)];
    if (more.length) group.add(...more);
    if (balconies.length) group.add(...buildBalconies(balconies));
    if (tops.length) group.add(...addons(tops));
    if (stuff.length) group.add(...buildStuff(stuff));
    if (g) { const m = new THREE.Mesh(g, this.material); m.castShadow = m.receiveShadow = true; group.add(m); }
    if (near) group.add(detailMesh(near, this.material));
    if (zamek) { for (const m of group.children.slice(ziemi)) m.traverse((o) => o.isMesh && osadz(o)); const c = cokoly(tile); if (c) group.add(c); }
    const extras = [...buildFurniture(tile), ...buildStreet(tile, this.city.streets)];
    if (zamek) { for (const o of [...extras, ...group.children.slice(0, ziemi)]) o.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && !m.renderOrder) m.geometry = potnij(m.geometry); }); const s = schody(tile); if (s) group.add(s); }
    if (gorka) for (const o of extras) o.traverse((m) => { if (m.isMesh && !m.isInstancedMesh) m.geometry = dopasuj(m.geometry, 0.02); });
    if (extras.length) group.add(...extras);
    const trees = buildTrees(tile, key);
    if (trees) group.add(trees);
    group.traverse((o) => { o.matrixAutoUpdate = false; });
    group.traverse((o) => { if (o.userData.lod) this.lods.push(o); });
    this.scene.add(group);
    this.onTile(group);
  }
}
