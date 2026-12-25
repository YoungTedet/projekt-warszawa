# Tańsze rysowanie: three nie szuka programu od nowa kilkadziesiąt razy na klatkę. Obraz bez zmian. Użycie: python3 latka-klatka.py FOLDER (przed lub po latka-porcje.py)
import sys
p=sys.argv[1]+'/src/world/world.js'; s=open(p).read()
def z(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
z("  async warm(renderer, camera, target = null) {\n","  async warm(renderer, camera, target = null) {\n    this.osobneMaterialy(); this.nieruchome();\n")
z("  // Przygotowuje na karcie shadery wszystkiego, co stoi w scenie, zanim","""  // three trzyma dla materiału jeden program. Gdy ten sam materiał mają siatki zwykłe i instancje, albo gdy szkło jest dwustronne (rysowane w dwóch przebiegach),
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
  // Przygotowuje na karcie shadery wszystkiego, co stoi w scenie, zanim""")
open(p,'w').write(s)
p=sys.argv[1]+'/src/traffic/render.js'; s=open(p).read()
z("this.group = new THREE.Group(); yield;","this.group = new THREE.Group(); this.group.name = 'ruch'; yield;"); open(p,'w').write(s)
