import * as THREE from 'three';
import { SHINE } from './przedmioty.js';
import { propMaterial } from './parts.js';
import { worldUniforms } from './shared.js';

// Gotowe modele z plików public/modele/<nazwa>.glb (źródła i licencje: docs/modele.md). Plik schodzi dopiero przy pierwszym wczytaj(), więc przy prostych modelach
// gra niczego nie pobiera. Każdy plik ma jeden materiał, czyli jedna część to jedno wywołanie rysowania i nadaje się do InstancedMesh; instanceColor barwi całość.
//   const m = await wczytaj('outdoor_table_chair_set_01'); if (m) new THREE.InstancedMesh(m.czesci.krzeslo, m.material, n);
// Metry, spód na y = 0, środek w x i z, przód do +z; modele ścienne mają tył na z = 0. Przed wstawieniem do sceny przygotuj siatkę: world.prime(renderer, camera, post.main, 5, [siatka]).
const FOLDER = 'modele/', stan = new Map(); let loader = null;

// Materiał w świetle gry: Lambert jak reszta miasta, a chropowatość i metal z mapy ARM (R zacienienie, G chropowatość, B metal) dają ten sam połysk co w przedmioty.js.
function material(from) {
  const { map, normalMap, aoMap } = from; if (!map) return propMaterial; // rower i pojemnik: barwa i rodzaj powierzchni siedzą w wierzchołkach
  for (const t of [map, normalMap, aoMap]) if (t) t.anisotropy = 4;
  const m = new THREE.MeshLambertMaterial({ map, normalMap, aoMap }); m.name = `model ${from.name}`; m.customProgramCacheKey = () => 'gotowy model';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uSkyTop: worldUniforms.uSkyTop, uSkyLow: worldUniforms.uSkyLow });
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSkyTop, uSkyLow; float oSmooth = 0., oBare = 0.;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 arm = texture2D(aoMap, vAoMapUv).rgb; oSmooth = clamp(1. - arm.g, 0., 1.) * 0.9; oBare = mix(0.035, 0.30, arm.b); diffuseColor.rgb *= 1. - 0.45 * arm.b; }`)
      .replace('#include <normal_fragment_maps>', `vec3 gladka = normal;
        #include <normal_fragment_maps>
        kwBump = (normal - gladka) * mat3(viewMatrix); normal = gladka; // wypukłość dochodzi po cieniach, jak w innych materiałach`)
      .replace('#include <opaque_fragment>', SHINE);
  };
  return m;
}
async function pobierz(nazwa) {
  loader ??= import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader());
  const { scene } = await (await loader).loadAsync(`${import.meta.env?.BASE_URL ?? '/'}${FOLDER}${nazwa}.glb`), czesci = {}; let m = null;
  scene.traverse((o) => { if (!o.isMesh) return; m ??= material(o.material); o.geometry.computeBoundingSphere(); czesci[o.name] = o.geometry; });
  return { nazwa, czesci, geometria: Object.values(czesci)[0], material: m };
}
// Obietnica modelu albo null, gdy pliku nie da się wczytać (wtedy zostaje prosty model). Kolejne wywołania dają ten sam wynik.
export function wczytaj(nazwa) {
  let s = stan.get(nazwa); if (s) return s.obietnica;
  s = { model: null }; stan.set(nazwa, s); s.obietnica = pobierz(nazwa).then((m) => (s.model = m), (e) => { console.warn(`Model ${nazwa}:`, e.message); return null; }); return s.obietnica;
}
// Model, który już jest w pamięci, albo null. Do pętli klatki, bez czekania.
export const gotowy = (nazwa) => stan.get(nazwa)?.model ?? null;
// Plik z kilkoma modelami, każdy z własnym materiałem (np. plan.glb): { nazwa: { g, m, s } }, gdzie s to skala siatki zapisanej w liczbach całkowitych.
export async function wczytajZestaw(nazwa) {
  loader ??= import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader()); const { scene } = await (await loader).loadAsync(`${import.meta.env?.BASE_URL ?? '/'}${FOLDER}${nazwa}.glb`), M = {};
  scene.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingSphere(); M[o.name] = { g: o.geometry, m: material(o.material), s: o.scale.x }; } }); return M;
}
