// Szachownica i figury w scenie misji: model Poly Haven „Chess Set” (CC0, docs/misje.md). Siatki z public/modele/szachy.dat, obrazy szachy-*.webp.
// Układ planszy: białe siedzą od strony −z, kolumna a leży po stronie +x (lewa ręka białych), pole ma 5,8 cm. Ruch figury to łuk nad planszą; prowadzi go ręka gracza albo sam zegar.
import * as THREE from 'three';

export const POLE = 0.0579, WIERZCH = 0.0174;
const base = `${import.meta.env?.BASE_URL ?? '/'}modele/`, KOLUMNY = 'abcdefgh', ease = (k) => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const WYSOKOSC = { p: 0.0535, n: 0.0749, b: 0.0858, r: 0.0605, q: 0.0902, k: 0.0949 };
export const miejscePola = (pole) => [(3.5 - KOLUMNY.indexOf(pole[0])) * POLE, (Number(pole[1]) - 4.5) * POLE];
export const poleW = (x, z) => { const k = Math.round(3.5 - x / POLE), r = Math.round(z / POLE + 3.5); return k < 0 || k > 7 || r < 0 || r > 7 ? null : KOLUMNY[k] + (r + 1); };
const los = (k, i) => { const v = Math.sin(k * 91.7 + i * 47.3) * 43758.5; return v - Math.floor(v); };

function geometrie(b) {
  const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, G = {};
  for (const [k, m] of Object.entries(H)) {
    const g = new THREE.BufferGeometry(), P = new Int16Array(b, o + m.p, m.v * 3), F = new Float32Array(m.v * 3); for (let i = 0; i < F.length; i++) F[i] = P[i] * m.q;
    g.setAttribute('position', new THREE.BufferAttribute(F, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, o + m.n, m.v * 3), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(b, o + m.u, m.v * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o + m.x, m.i), 1)); g.computeBoundingSphere(); G[k] = g;
  }
  return G;
}
// Czarne figury: lakier z modelu był tak ciemny, że z figur zostawała czarna plama. Dostają barwę ciemnego orzecha (HEBAN, liniowo) i jaśniejszy skraj sylwetki (SKRAJ), liczony z padającego światła, więc nocą nie świeci.
export const HEBAN = [0.095, 0.056, 0.034], SKRAJ = 0.17;
function heban(sh) {
  const f = (v) => v.toFixed(4), w = (co, na) => { if (!sh.fragmentShader.includes(co)) console.warn('Czarne figury: brak', co); sh.fragmentShader = sh.fragmentShader.replace(co, na); };
  w('#include <map_fragment>', `#include <map_fragment>\n  diffuseColor.rgb = vec3(${HEBAN.map(f)}) + diffuseColor.rgb * 1.2;`);
  w('#include <opaque_fragment>', `float skraj_ = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.6);\n  outgoingLight += (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / diffuseColor.rgb * vec3(1., .9, .78) * skraj_ * ${f(SKRAJ)};\n  #include <opaque_fragment>`);
}
async function obraz(nazwa, kolor) { const t = await new THREE.TextureLoader().loadAsync(`${base}${nazwa}.webp`); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (kolor) t.colorSpace = THREE.SRGBColorSpace; return t; }
export async function wczytajSzachy() {
  const [b, ...T] = await Promise.all([fetch(`${base}szachy.dat`).then((r) => { if (!r.ok) throw new Error(`szachy.dat: ${r.status}`); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }), ...['biale', 'czarne', 'plansza'].flatMap((n) => [obraz(`szachy-${n}`, true), obraz(`szachy-${n}-n`, false)])]);
  const mat = (i, shininess, s) => new THREE.MeshPhongMaterial({ map: T[i * 2], normalMap: T[i * 2 + 1], shininess, specular: new THREE.Color(s, s, s) });
  const ciemne = mat(1, 40, 0.1); ciemne.onBeforeCompile = heban; ciemne.customProgramCacheKey = () => 'heban';
  return { G: geometrie(b), M: { w: mat(0, 46, 0.09), b: ciemne, plansza: mat(2, 30, 0.06) } };
}

// Znaki na polach: rysunki na płótnie, żeby nie dokładać plików.
function znak(rysuj) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); rysuj(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); }
const ZNAKI = {
  cien: (g) => { const q = g.createRadialGradient(64, 64, 6, 64, 64, 60); q.addColorStop(0, '#000b'); q.addColorStop(0.45, '#0007'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); },
  ostatni: (g) => { g.fillStyle = '#ffd60a66'; g.fillRect(0, 0, 128, 128); }, wybrane: (g) => { g.fillStyle = '#0a84ff80'; g.fillRect(0, 0, 128, 128); },
  mozna: (g) => { g.fillStyle = '#0a84ffd0'; g.beginPath(); g.arc(64, 64, 20, 0, 7); g.fill(); }, bicie: (g) => { g.strokeStyle = '#0a84ffd8'; g.lineWidth = 13; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); },
  kursor: (g) => { g.strokeStyle = '#fff'; g.lineWidth = 12; g.lineCap = 'round'; g.shadowColor = '#000a'; g.shadowBlur = 8; for (const [x, z] of [[10, 10], [118, 10], [118, 118], [10, 118]]) { const a = x < 64 ? 1 : -1, b = z < 64 ? 1 : -1; g.beginPath(); g.moveTo(x + a * 34, z); g.lineTo(x, z); g.lineTo(x, z + b * 34); g.stroke(); } },
  szach: (g) => { const q = g.createRadialGradient(64, 64, 10, 64, 64, 88); q.addColorStop(0, '#ff3b30f0'); q.addColorStop(0.55, '#ff3b30a0'); q.addColorStop(1, '#ff3b3000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); },
};

export class Plansza {
  constructor({ G, M }) {
    this.G = G; this.M = M; this.root = new THREE.Group(); this.root.name = 'szachy'; this.deska = new THREE.Mesh(G.plansza, M.plansza); this.deska.castShadow = this.deska.receiveShadow = true; this.root.add(this.deska);
    this.pola = new Map(); this.zbite = { w: [], b: [] }; this.ruchy = []; this.dzwiek = () => {}; this.promien = new THREE.Raycaster(); this.plasko = new THREE.PlaneGeometry(POLE, POLE).rotateX(-Math.PI / 2);
    this.znaki = Object.fromEntries(Object.entries(ZNAKI).map(([k, f]) => [k, znak(f)])); this.wolne = []; this.uzyte = []; this.kursor = this.plytka('kursor', 0.0012); this.kursor.visible = false; this.root.add(this.kursor);
    const pod = new THREE.Mesh(this.plasko, this.znaki.cien); pod.scale.set(11.6, 1, 11.6); pod.position.y = 0.003; pod.renderOrder = 1; this.root.add(pod); // cień samej planszy na kamieniu
  }
  plytka(co, y) { const m = new THREE.Mesh(this.plasko, this.znaki[co]); m.position.y = WIERZCH + y; m.renderOrder = 2; return m; }
  figura(typ, kolor) {
    const m = new THREE.Mesh(this.G[typ], this.M[kolor]), c = this.plytka('cien', 0.0006); m.receiveShadow = true; m.castShadow = true; const r = 0.8 + 0.25 * (WYSOKOSC[typ] / 0.09); c.scale.set(r, 1, r); m.userData = { typ, kolor, cien: c }; this.root.add(m, c); return m;
  }
  // Drobne odchylenia, bo nikt nie stawia figur co do milimetra; konie patrzą w stronę przeciwnika.
  postaw(m, x, z, y = WIERZCH, pole = '') { const u = m.userData, k = pole ? pole.charCodeAt(0) * 9 + Number(pole[1]) : x * 100; m.position.set(x + (los(k, 1) - 0.5) * 0.005, y, z + (los(k, 2) - 0.5) * 0.005); m.rotation.y = (u.kolor === 'w' ? Math.PI : 0) + (los(k, 3) - 0.5) * (u.typ === 'n' ? 0.3 : 1); this.cien(m, y); }
  cien(m, dno = WIERZCH) { const c = m.userData.cien, h = Math.max(0, m.position.y - dno); c.position.set(m.position.x, dno + 0.0006, m.position.z); c.visible = h < 0.09; const r = 1 + h * 6; c.scale.setScalar((0.8 + 0.25 * (WYSOKOSC[m.userData.typ] / 0.09)) * r); }
  // Ustawia pozycję od razu: [{ pole, typ, kolor }] i zbite figury { w: [typ], b: [typ] }.
  ustaw(figury, zbite = { w: [], b: [] }) {
    for (const m of [...this.pola.values(), ...this.zbite.w, ...this.zbite.b]) this.root.remove(m, m.userData.cien); this.pola.clear(); this.zbite = { w: [], b: [] }; this.ruchy = []; this.pokaz({});
    for (const f of figury) { const m = this.figura(f.typ, f.kolor); this.postaw(m, ...miejscePola(f.pole), WIERZCH, f.pole); this.pola.set(f.pole, m); }
    for (const k of ['w', 'b']) for (const typ of zbite[k]) { const m = this.figura(typ, k); this.postaw(m, ...this.obok(k), 0); this.zbite[k].push(m); }
  }
  // Miejsce następnej zbitej figury na kamieniu obok planszy: czarne po stronie Oskara, białe po stronie przeciwnika.
  obok(k) { const i = this.zbite[k].length, s = k === 'b' ? -1 : 1; return [s * (0.315 + 0.045 * Math.floor(i / 6)), s * (0.24 - 0.046 * (i % 6))]; }
  // Zaczyna ruch opisany przez Partia.ruch(). `czas` to sam przelot figury; zwraca figurę, którą trzeba prowadzić ręką.
  zagraj(r, czas = 0.5) {
    const m = this.pola.get(r.z), na = this.pola.get(r.bite?.pole); this.pola.delete(r.z);
    if (na) { this.pola.delete(r.bite.pole); const [x, z] = this.obok(r.bite.kolor); this.zbite[r.bite.kolor].push(na); this.lot(na, x, z, 0, { czas: 0.55, od: czas * 0.55, luk: 0.13 }); }
    const [x, z] = miejscePola(r.na), daleko = Math.hypot(x - m.position.x, z - m.position.z); this.lot(m, x, z, WIERZCH, { czas, luk: (r.typ === 'n' ? 0.11 : 0.035) + daleko * 0.14 + (na ? 0.05 : 0), pole: r.na, koniec: () => { if (r.awans) { const q = this.figura(r.awans, r.kolor); this.postaw(q, x, z, WIERZCH, r.na); this.root.remove(m, m.userData.cien); this.pola.set(r.na, q); } } }); this.pola.set(r.na, m);
    if (r.wieza) { const w = this.pola.get(r.wieza.z); this.pola.delete(r.wieza.z); this.pola.set(r.wieza.na, w); this.lot(w, ...miejscePola(r.wieza.na), WIERZCH, { czas: 0.45, od: czas * 0.9, luk: 0.1, pole: r.wieza.na }); } return m;
  }
  // Dwie figury zamieniają się polami: jedna idzie górą, druga dołem.
  zamien(a, b, czas = 0.5) { const A = this.pola.get(a), B = this.pola.get(b); this.pola.set(a, B); this.pola.set(b, A); this.lot(A, ...miejscePola(b), WIERZCH, { czas, luk: 0.12, pole: b }); this.lot(B, ...miejscePola(a), WIERZCH, { czas, luk: 0.03, pole: a }); return A; }
  lot(m, x, z, y, { czas = 0.5, od = 0, luk = 0.05, pole = '', koniec = null }) { this.ruchy.push({ m, a: m.position.clone(), b: [x, y, z], t: -od, czas, luk, pole, koniec, bicie: y < WIERZCH }); }
  get trwa() { return this.ruchy.length > 0; }
  krok(dt) {
    for (const r of [...this.ruchy]) {
      r.t += dt; if (r.t < 0) continue; const k = clamp(r.t / r.czas), e = ease(k), q = Math.sin(Math.PI * clamp(k * 1.02)) ** 0.8; r.m.position.set(r.a.x + (r.b[0] - r.a.x) * e, r.a.y + (r.b[1] - r.a.y) * e + r.luk * (q || 0), r.a.z + (r.b[2] - r.a.z) * e); this.cien(r.m, r.bicie && k > 0.5 ? 0 : WIERZCH);
      if (k >= 1) { this.ruchy.splice(this.ruchy.indexOf(r), 1); this.postaw(r.m, r.b[0], r.b[2], r.b[1], r.pole); this.dzwiek(r.bicie ? 'zbita' : 'stawia', r.m); r.koniec?.(); }
    }
    if (this.kursor.visible) this.kursor.material.opacity = 0.75 + 0.25 * Math.sin(performance.now() / 180);
  }
  // Zaznaczenia: { ostatni: [pola], wybrane, mozna: [pola], bicie: [pola], szach, kursor }.
  pokaz({ ostatni = [], wybrane = null, mozna = [], bicie = [], szach = null, kursor = null }) {
    for (const m of this.uzyte) { this.root.remove(m); this.wolne.push(m); } this.uzyte = []; const daj = (co, pole, y) => { const m = this.wolne.pop() ?? this.plytka(co, y); m.material = this.znaki[co]; m.position.set(miejscePola(pole)[0], WIERZCH + y, miejscePola(pole)[1]); this.root.add(m); this.uzyte.push(m); };
    for (const p of ostatni) daj('ostatni', p, 0.0003); if (szach) daj('szach', szach, 0.0004); if (wybrane) daj('wybrane', wybrane, 0.0005); for (const p of mozna) daj('mozna', p, 0.0008); for (const p of bicie) daj('bicie', p, 0.0008);
    this.kursor.visible = !!kursor; if (kursor) this.kursor.position.set(miejscePola(kursor)[0], WIERZCH + 0.0012, miejscePola(kursor)[1]);
  }
  // Pole pod punktem ekranu (−1…1): najpierw figura, potem sama plansza.
  wskaz(nx, ny, camera) {
    this.root.updateMatrixWorld(); this.promien.setFromCamera({ x: nx, y: ny }, camera); let best = null, d = Infinity; for (const [pole, m] of this.pola) { const h = this.promien.intersectObject(m, false)[0]; if (h && h.distance < d) { d = h.distance; best = pole; } } if (best) return best;
    const R = this.promien.ray.clone().applyMatrix4(this.root.matrixWorld.clone().invert()), t = (WIERZCH - R.origin.y) / R.direction.y; return t > 0 ? poleW(R.origin.x + R.direction.x * t, R.origin.z + R.direction.z * t) : null;
  }
  // Punkt nad polem w świecie: tam sięga ręka, h metrów nad planszą.
  punkt(pole, h) { const [x, z] = miejscePola(pole), v = new THREE.Vector3(x, WIERZCH + h, z); this.root.updateMatrixWorld(); return this.root.localToWorld(v).toArray(); }
  nadFigura(m) { this.root.updateMatrixWorld(); return this.root.localToWorld(new THREE.Vector3(m.position.x, m.position.y + WYSOKOSC[m.userData.typ] * 0.72, m.position.z)).toArray(); }
}
