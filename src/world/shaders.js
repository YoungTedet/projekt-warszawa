import * as THREE from 'three';

// Shadery przygotowywane obok gry. three samo czeka na kompilację przy pierwszym rysowaniu i wtedy obraz stoi, w Safari nawet kilkadziesiąt sekund.
// Tutaj wszystkie programy z listy idą do karty naraz, a `compile` kończy się, gdy są gotowe. Rysować wolno dopiero wtedy.
// Zawsze się kończy: po błędzie albo po `limit` ms wypisuje ostrzeżenie i oddaje false, a wtedy program dokończy zwykła droga three.
const done = new WeakSet(), plain = new Map(), dark = new THREE.Scene(), FLIP = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
let other = null; // dowolny cel poza ekranem: od niego zależy przestrzeń barw, a więc i wariant shadera cienia

// Materiał, którym three narysuje cień tej siatki (WebGLShadowMap.getDepthMaterial). Własny odpowiednik materiału z wnętrza three ma ten sam klucz, więc dzieli z nim program.
function depthOf(o, m) {
  let d = o.customDepthMaterial; const side = m.shadowSide ?? FLIP[m.side], cut = m.alphaTest > 0;
  if (!d) { const k = [side, cut, cut && !!m.map, cut && !!m.alphaMap, m.wireframe].join(); if (!plain.has(k)) plain.set(k, new THREE.MeshDepthMaterial()); d = plain.get(k); }
  d.side = side; d.map = m.map ?? null; d.alphaMap = m.alphaMap ?? null; d.alphaTest = m.alphaToCoverage ? 0.5 : m.alphaTest; d.wireframe = m.wireframe; return d;
}
function send(r, o, material, camera, scene) {
  const kids = o.children, was = o.material; o.children = []; o.material = material;
  try { r.compile(o, camera, scene); } catch (e) { console.warn('Shader przygotuje się przy pierwszym użyciu:', o.name || material.name || material.type, e.message); } finally { o.children = kids; o.material = was; }
}
// Wysyła programy siatek z `list` (i ich cieni), nie czekając. `target` = cel, do którego będą rysowane, null = ekran.
export function submit(r, list, camera, scene, target) {
  const old = r.getRenderTarget(), lamps = []; scene.traverseVisible((o) => { if (o.isLight) lamps.push(o); });
  try {
    r.setRenderTarget(target); for (const o of list) send(r, o, o.material, camera, scene);
    const cast = r.shadowMap.enabled ? list.filter((o) => o.castShadow && o.isMesh) : []; if (!cast.length) return;
    r.setRenderTarget((other ??= new THREE.WebGLRenderTarget(1, 1))); dark.children = lamps; // cienie three rysuje bez mgły sceny, ale przy tych samych światłach
    for (const o of cast) for (const m of [].concat(o.material)) send(r, o, depthOf(o, m), camera, dark);
  } finally { dark.children = []; r.setRenderTarget(old); }
}
// Czeka, aż wszystko, co wysłano, będzie gotowe. Pytanie o gotowość nie zatrzymuje gry.
export function ready(r, limit = 20000) {
  let left = (r.info?.programs ?? []).filter((p) => !done.has(p)); const from = performance.now();
  return new Promise((end) => {
    const look = () => {
      left = left.filter((p) => { if (p.program && !p.isReady()) return true; done.add(p); return false; }); if (!left.length) return end(true);
      if (performance.now() - from > limit) { for (const p of left) done.add(p); /* następne partie już na nie nie czekają */ console.warn(`Shadery: ${left.length} nadal się kompiluje, dokończą się przy rysowaniu:`, left.slice(0, 5).map((p) => p.name || p.type).join(', ')); return end(false); }
      setTimeout(look, 10);
    };
    look();
  });
}
export function compile(r, list, camera, scene, target, limit) { submit(r, list, camera, scene, target); return ready(r, limit); }
