import * as THREE from 'three';
import { worldUniforms } from './shared.js';
import { followMesh, isLawn } from './grass.js';
import { fallenFrom, treeCount } from './trees.js';

// Wczesna jesień na ziemi: liście pod drzewami i w ściekach przy krawężnikach, liście spadające z koron i liście niesione wiatrem nad chodnikiem.
// Rozkład jest wymyślony i powtarzalny: ma ziarno z położenia drzewa. Każde drzewo dostaje swoje liście dopiero, gdy gracz jest blisko.
const R = 40, CELL = 16, SLOTS = 30, FALL = 0.95; // zasięg (m), pole siatki drzew, najwięcej spadających liści, prędkość opadania (m/s)
const WIND = 150, BOX = 46, GUST = 11, SPEED = 1.5; // liście na wietrze: ile, bok pola wokół gracza (m), czas od podmuchu do podmuchu (s), średnia prędkość (m/s)
const LEAF = 12; // liczb na liść: x, z, obrót, długość, pole + barwa, los, wysokość, iKick (4), miejsce w buforze
const key = (i, j) => i * 4096 + j;

// Atlas ośmiu liści (scripts/drzewa/liscie.py): w pliku trzy szare obrazy jeden pod drugim, tu jasność, pochylenie i przezroczystość w jednej teksturze.
const leafMap = new THREE.DataTexture(new Uint8Array([128, 128, 128, 0]), 1, 1); leafMap.needsUpdate = true;
async function loadMap(base = import.meta.env?.BASE_URL ?? '/') {
  const r = await fetch(`${base}tex/listek.webp`); if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }), W = b.width, H = b.height / 3, c = document.createElement('canvas'); c.width = W; c.height = b.height;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); const s = g.getImageData(0, 0, W, b.height).data, d = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) { for (let q = 0; q < 2; q++) d[4 * i + q] = s[4 * (i + q * W * H)]; d[4 * i + 2] = 128; d[4 * i + 3] = s[4 * (i + 2 * W * H)]; }
  leafMap.image = { data: d, width: W, height: H }; leafMap.generateMipmaps = true; leafMap.minFilter = THREE.LinearMipmapLinearFilter; leafMap.magFilter = THREE.LinearFilter; leafMap.anisotropy = 4; leafMap.dispose(); leafMap.needsUpdate = true;
}

// Barwy leżących liści: żółta, złota, rdzawa, brązowa, sucha jasna, oliwkowa, zielona, pomarańczowa, rdzawoczerwona.
const INK = ['#a98a24', '#97691d', '#7c4622', '#563920', '#8c754d', '#6d6929', '#526428', '#c8741c', '#a8431a'].map((c) => new THREE.Color(c));
// Siatka liścia: 3 × 3 wierzchołki, nasada w z = −0,5, czubek w z = 0,5.
function leafGeometry() {
  const p = [], uv = [], idx = []; for (const v of [0, 0.5, 1]) for (const u of [0, 0.5, 1]) { p.push(u - 0.5, 0, v - 0.5); uv.push(u, 1 - v); }
  for (const a of [0, 1, 3, 4]) idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
// iKick (tylko liście na ziemi): skąd liść odleciał względem nowego miejsca (x, z), chwila potrącenia (0: nieruszony) i wysokość lotu.
// iPos: x, z, obrót, długość liścia (m). iVar: pole atlasu + 8 · barwa, los (zwinięcie, pochylenie, zasięg), wysokość leżenia, chwila oderwania (−1: leży).
function leafMaterial() {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, shadowSide: THREE.FrontSide, alphaTest: 0.5, alphaToCoverage: true });
  m.customProgramCacheKey = () => 'opadle-3';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: worldUniforms.uTime, tLeaf: { value: leafMap }, uInk: { value: INK }, uWind });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 iPos, iVar, iKick; uniform float uTime, uWind; uniform sampler2D kwOpen; uniform vec4 kwBox; varying vec2 vLeaf; varying float vInk, vLos;`)
      .replace('#include <beginnormal_vertex>', `
        float los = iVar.y, l2 = fract(los * 17.31), l3 = fract(los * 53.7), curl = 0.10 + 0.55 * los * los, size = iPos.w, away = distance(iPos.xy, cameraPosition.xz), yaw = iPos.z, y = iVar.z, pitch = (l2 - 0.5) * 0.5, roll = (l3 - 0.5) * 0.6; vec2 drift = vec2(0.);
        size *= 1. - smoothstep(0.55 + 0.38 * l2, 0.62 + 0.38 * l2, away / ${R}.); // z odległością ubywa liści po jednym, żaden nie zostaje kropką
        if (iVar.w >= 0.) { // spada: kołysze się na boki, na końcu kładzie się i po chwili znika
          float t = uTime - iVar.w, T = iVar.z / ${FALL.toFixed(2)}, k = clamp(t / T, 0., 1.), air = 1. - smoothstep(0.93, 1., k), s = t * (1.7 + l2) + los * 40.;
          y = 0.012 + iVar.z * (1. - k) + 0.10 * air * abs(sin(s)); drift = (vec2(sin(s), cos(s * 0.83)) * 0.38 + vec2(0.75, 0.6) * (k - 1.) * iVar.z * 0.22) * mix(0.25, 1., air); pitch = mix(pitch, 0.9 * cos(s), air); roll = mix(roll, 1.1 * sin(s * 1.3 + 1.), air); yaw += 1.6 * k * T * (l3 - 0.5);
          size *= smoothstep(0., 0.3, t) * (1. - smoothstep(T + 4., T + 6., t)); }
        else if (iVar.w > -1.5 && iKick.z > 0.) { // potrącony deską, butem albo kołem: krótki lot łukiem w bok, z koziołkiem, i miękkie lądowanie
          float t = clamp((uTime - iKick.z) / (0.45 + 0.35 * l2 + 1.1 * iKick.w), 0., 1.), k = 1. - pow(1. - t, 2.2), air = smoothstep(0., 0.12, t) * (1. - smoothstep(0.62, 1., t));
          drift = iKick.xy * (1. - k) + vec2(-iKick.y, iKick.x) * 0.22 * sin(3.14159 * t) * (l3 - 0.5); y += iKick.w * 4. * k * (1. - k) * (0.6 + 0.8 * l3); pitch = mix(pitch, 2.6 * sin(t * (5. + 4. * l2) + los * 6.), air); roll = mix(roll, 3.4 * sin(t * (4. + 5. * l3) + l2 * 6.), air); yaw += (1. - k) * (l3 - 0.5) * 7.; }
        else if (iVar.w < -1.5) { // na wietrze: podmuch podrywa liście z ziemi i niesie, między podmuchami suną tuż nad chodnikiem; pole BOX przesuwa się razem z graczem
          float w = ${(2 * Math.PI / GUST).toFixed(4)}, lag = w * uTime - 0.09 * dot(iPos.xy, vec2(0.80, 0.60)) - 0.8 * l2, go = ${SPEED.toFixed(2)} * (0.7 + 0.6 * l3) * (uTime - 0.85 * sin(lag) / w), g = 0.5 - 0.5 * cos(lag - 0.5), up = g * g * (0.12 + 3.4 * los * los);
          vec2 at = iPos.xy + vec2(0.80, 0.60) * go + vec2(-0.60, 0.80) * (0.9 * sin(go * 0.31 + los * 40.) + 0.35 * up * sin(go * 1.1 + l2 * 30.)), o = (fract((at - cameraPosition.xz) / ${BOX}. + 0.5) - 0.5) * ${BOX}.;
          drift = cameraPosition.xz + o - iPos.xy; y = 0.03 + up * (1. + 0.25 * sin(go * 1.7 + los * 60.)); float air = smoothstep(0.02, 0.25, up); pitch = mix(pitch, go * (1.4 + l2), air); roll = mix(roll, go * (0.9 + l3) + 2., air); yaw += 0.35 * go * (l2 - 0.5);
          float e = max(abs(o.x), abs(o.y)), roof = textureLod(kwOpen, (cameraPosition.xz + o - kwBox.xy) * kwBox.zw, 0.).w;
          size = iPos.w * step(fract(los * 71.3), uWind) * (1. - smoothstep(${(BOX * 0.40).toFixed(1)}, ${(BOX * 0.49).toFixed(1)}, e)) * (1. - smoothstep(0.4, 1.2, roof - y)) * step(-0.6, cameraPosition.y); } // pod dachem, w ścianie i pod ziemią liści nie ma
        vec3 q = position; q.y = curl * (0.9 * q.x * q.x + 0.7 * max(q.z, 0.) * q.z); vec3 qn = normalize(vec3(-1.8 * curl * q.x, 1., -1.4 * curl * max(q.z, 0.))); // brzegi i czubek podwinięte do góry
        float cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll), cy = cos(yaw), sy = sin(yaw);
        mat3 turn = mat3(cy, 0., sy, 0., 1., 0., -sy, 0., cy) * mat3(1., 0., 0., 0., cp, sp, 0., -sp, cp) * mat3(cr, sr, 0., -sr, cr, 0., 0., 0., 1.);
        q = turn * q; vec3 objectNormal = turn * qn; if (objectNormal.y < 0.) objectNormal = -objectNormal;`)
      .replace('#include <begin_vertex>', `vec3 transformed = q * size; if (iVar.w < 0. && iVar.w > -1.5) transformed.y = max(transformed.y + 0.18 * size, 0.004);
        transformed += vec3(iPos.x + drift.x, y, iPos.y + drift.y); vLeaf = vec2((mod(iVar.x, 8.) + 0.02 + 0.96 * uv.x) / 8., uv.y); vInk = floor(iVar.x / 8.); vLos = los;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D tLeaf; uniform vec3 uInk[${INK.length}]; varying vec2 vLeaf; varying float vInk, vLos;`)
      .replace('#include <color_fragment>', `vec4 lf = texture2D(tLeaf, vLeaf); if (lf.a < 0.02) discard;
        vec3 ink = uInk[int(vInk + 0.5)] * mix(0.62, 1.12, fract(vLos * 91.7)); float spot = smoothstep(0.45, 0.85, abs(vLeaf.y - 0.5) * 1.5 + abs(fract(vLeaf.x * 8.) - 0.5) * 0.6 + 0.25 * sin(vLeaf.x * 170. + vLos * 60.) * sin(vLeaf.y * 21. + vLos * 90.));
        diffuseColor.rgb = mix(ink, ink * vec3(0.52, 0.40, 0.36), spot * (0.25 + 0.6 * fract(vLos * 31.))) * (0.35 + 1.30 * lf.r); diffuseColor.a = lf.a;`) // brzegi brązowieją pierwsze
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  return m;
}

const uWind = { value: 0.3 }; // jaka część liści na wietrze jest widoczna: zależy od drzew w pobliżu
const seeded = (x, z) => { let s = (Math.floor(Math.abs(x) * 100) * 7919 + Math.floor(Math.abs(z) * 100) * 104729 + 1) % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

export class Opadle {
  // collision: ściany, podłogi i woda; kerbs: linie krawężników (src/skate/kerbs.js); drzewa bierze z trees.js.
  constructor(scene, { collision, kerbs }) {
    this.collision = collision; this.kerbs = kerbs; this.cells = new Map(); this.count = 0; this.amount = 1; this.last = [0, 0];
    const g = leafGeometry(), material = leafMaterial();
    this.ground = followMesh(g, material, { cap: 24000, step: 3, maxY: 14, fill: (x, z, a, b, cap) => this.fill(x, z, a, b, cap) }); this.ground.name = 'liście na ziemi';
    const at = this.ground.geometry.attributes; this.iPos = at.iPos; this.iVar = at.iVar; at.iKick = this.iKick = new THREE.InstancedBufferAttribute(new Float32Array(at.iPos.array.length), 4).setUsage(THREE.DynamicDrawUsage); this.nr = 0; this.slad = new Map(); // ostatnie położenie gracza i aut, od którego liczy się przejechany odcinek
    this.air = followMesh(g, material, { cap: SLOTS, step: 0, maxY: 30, fill: (x, z, a, b) => this.drop(x, z, a, b) }); this.air.name = 'spadające liście'; this.slots = Array.from({ length: SLOTS }, () => ({ end: -1, q: null }));
    const draw = this.air.onBeforeRender; let more = 2; this.air.onBeforeRender = (...q) => { if (worldUniforms.uTime.value > this.due) more = 2; if (more-- > 0) draw(...q); else more = 0; }; this.due = 0; // bufor idzie na kartę tylko wtedy, gdy któryś liść się zmienił
    this.wind = followMesh(g, material, { cap: WIND, step: 1e6, maxY: 14, fill: (x, z, a, b) => this.blow(a, b) }); this.wind.name = 'liście na wietrze';
    for (const m of [this.ground, this.air, this.wind]) { m.matrixAutoUpdate = false; scene.add(m); }
    loadMap().catch((e) => console.warn('Liście na ziemi:', e.message));
  }
  // Drzewa trafiają do siatki dopiero, gdy stoją wszystkie kafle.
  index() {
    if (treeCount() === this.count) return; const list = fallenFrom(); this.count = list.length; this.cells.clear();
    for (const t of list) { const k = key(Math.floor(t.x / CELL) + 2048, Math.floor(t.z / CELL) + 2048); if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(t); }
  }
  *near(x, z, r) { for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) yield* this.cells.get(key(i + 2048, j + 2048)) ?? []; }
  // Najbliższy krawężnik w promieniu 2,4 m: odległość ze znakiem (dodatnia na chodniku) i punkt na linii.
  curb(x, z) {
    let best = 2.4, hit = null;
    for (const i of [-2.2, 0, 2.2]) for (const j of [-2.2, 0, 2.2]) for (const s of this.kerbs?.near(x + i, z + j) ?? []) { const t = Math.min(s.L, Math.max(0, (x - s.ax) * s.ux + (z - s.az) * s.uz)), px = s.ax + s.ux * t, pz = s.az + s.uz * t, d = Math.hypot(x - px, z - pz); if (d < best && Math.max(s.ha, s.hb) > 0.05) { best = d; hit = { px, pz, ux: s.ux, uz: s.uz, d: (z - s.az) * s.ux - (x - s.ax) * s.uz >= 0 ? d : -d }; } }
    return hit;
  }
  // Liście jednego drzewa: kilka skupisk zwianych przez wiatr i pojedyncze sztuki. Te, które wypadłyby na jezdnię przy krawężniku, leżą w ścieku.
  scatter(t) {
    const rnd = seeded(t.x, t.z), out = [], C = this.collision, bunch = Array.from({ length: 3 }, () => { const a = rnd() * 6.283, r = t.r * (0.5 + 0.9 * rnd()); return [Math.cos(a) * r + 0.8, Math.sin(a) * r + 0.6, 0.35 + 1.1 * rnd()]; });
    const n = Math.round((130 + 640 * t.fall) * Math.min(1.8, t.r / 3) * (0.6 + 0.8 * rnd()) * (t.k.litter ?? 1)), lit = t.fall > 0.75;
    for (let i = 0; i < n; i++) {
      let x, z; if (rnd() < 0.5) { const [bx, bz, s] = bunch[Math.floor(rnd() * 3)], a = rnd() * 6.283, r = s * Math.sqrt(-Math.log(1 - 0.98 * rnd())); x = t.x + bx + Math.cos(a) * r; z = t.z + bz + Math.sin(a) * r; } else { const a = rnd() * 6.283, far = rnd() < 0.28 ? 2.6 : 1, r = 0.35 + t.r * 1.45 * far * Math.sqrt(rnd()); x = t.x + Math.cos(a) * r + 0.5 * rnd(); z = t.z + Math.sin(a) * r + 0.4 * rnd(); }
      let y = 0.002, yaw = rnd() * 6.283; const lawn = isLawn(x, z), k = lawn ? null : this.curb(x, z);
      if (k && k.d < 0) { const g = 0.05 + 0.32 * rnd() ** 2; x = k.px + k.uz * g; z = k.pz - k.ux * g; } else if (k && k.d < 0.64) y += this.kerbs.height(x, z);
      if (C.near(x, z) && C.hits(x, z, 0.02, 0.04, 0.1, 0, 0.02) || C.water(x, z)) continue; const floor = C.floor(x, z, 0.1, 0.4); if (floor < -0.02 || floor > 0.5) continue;
      if (lawn) y = 0.02 + 0.07 * rnd(); // jedne na źdźbłach, inne wpadły między nie
      const c = rnd(), f = t.fall, ink = lit && rnd() < 0.72 ? (rnd() < 0.6 ? 7 : 8) : c < 0.24 + 0.2 * f ? 0 : c < 0.42 + 0.2 * f ? 1 : c < 0.58 + 0.15 * f ? (t.k.rust ? 2 : 1) : c < 0.76 ? 3 : c < 0.86 ? 4 : c < 0.94 ? 5 : 6;
      out.push(x, z, yaw, t.k.size * (0.85 + 0.55 * rnd()), t.k.tiles[Math.floor(rnd() * t.k.tiles.length)] + 8 * ink, rnd(), y + floor, 0, 0, 0, 0, -1);
    }
    return Float32Array.from(out);
  }
  fill(x, z, a, b, cap) {
    if (!this.amount) return 0; this.index(); let n = 0, wood = 0; const kick = this.iKick.array; this.nr++;
    for (const t of this.near(x, z, R + 12)) {
      const d = Math.hypot(t.x - x, t.z - z); if (d < 34 && t.k.litter) wood += 0.05 + 0.25 * t.fall; if (d > R + t.r * 2.4) continue; const L = (t.leaves ??= this.scatter(t)), step = this.amount < 1 ? 2 * LEAF : LEAF; t.nr = this.nr;
      for (let i = 0; i < L.length; i += step) { L[i + 11] = -1; if (n >= cap || (L[i] - x) ** 2 + (L[i + 1] - z) ** 2 > R * R) continue; L[i + 11] = n; for (let q = 0; q < 4; q++) kick[4 * n + q] = L[i + 7 + q]; const o = 4 * n++; a[o] = L[i]; a[o + 1] = L[i + 1]; a[o + 2] = L[i + 2]; a[o + 3] = L[i + 3]; b[o] = L[i + 4]; b[o + 1] = L[i + 5]; b[o + 2] = L[i + 6]; b[o + 3] = -1; }
    }
    this.iKick.clearUpdateRanges(); this.iKick.addUpdateRange(0, 4 * n); this.iKick.needsUpdate = true; uWind.value = Math.min(1, 0.12 + wood) * this.amount; return n;
  }
  // Wołane co klatkę: gracz (na desce albo pieszo) i jadące w pobliżu auta rozgarniają liście, po których przechodzą.
  ruch(me, deska, auta = [], flying = false) {
    if (!this.amount) return; const now = worldUniforms.uTime.value;
    const mark = (id, x, z, y, r) => { const p = this.slad.get(id); this.slad.set(id, [x, z, now]); if (!p) return; const d = Math.hypot(x - p[0], z - p[1]); if (d > 0.004 && d < 4) this.gone(p[0], p[1], x, z, y, r, d / Math.max(0.004, now - p[2])); };
    if (!flying) mark('ja', me.x, me.z, me.y ?? 0, deska ? 0.34 : 0.26); else this.slad.delete('ja');
    for (let i = 0, n = 0; i < auta.length && n < 2; i++) { const c = auta[(this.kolej = ((this.kolej ?? 0) + 1) % auta.length)]; if (c.away || !(c.v > 2) || Math.abs(c.x - me.x) > 26 || Math.abs(c.z - me.z) > 26) { this.slad.delete(c); continue; } n++; mark(c, c.x, c.z, 0, 1.15); } // dwa auta na klatkę, po kolei
  }
  // Liście w pasie o połowie szerokości r wzdłuż odcinka odlatują na bok, tym dalej i wyżej, im szybciej coś jedzie. Nowe miejsce zostaje na stałe.
  gone(ax, az, bx, bz, y, r, speed) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, v = Math.min(9, speed), now = worldUniforms.uTime.value, C = this.collision, touched = [];
    for (const t of this.near((ax + bx) / 2, (az + bz) / 2, 13)) {
      const L = t.leaves; if (!L || t.nr !== this.nr || Math.hypot(t.x - bx, t.z - bz) > t.r * 3.8 + 3) continue;
      for (let i = 0; i < L.length; i += LEAF) {
        const slot = L[i + 11]; if (slot < 0) continue; const px = L[i] - ax, pz = L[i + 1] - az, along = px * ux + pz * uz; if (along < -0.1 || along > len + 0.15) continue; const side = -px * uz + pz * ux; if (Math.abs(side) > r || Math.abs(L[i + 6] - y) > 0.22 || now - L[i + 9] < 0.35) continue;
        const los = L[i + 5], a = (los * 17.31) % 1, q = (los * 71.7 + now) % 1, s = side === 0 ? (a < 0.5 ? -1 : 1) : Math.sign(side), out = r - Math.abs(side) + 0.06 + (0.10 + 0.055 * v) * (0.4 + 1.2 * a), on = (0.03 + 0.035 * v) * q * 1.6; let nx = L[i] - uz * s * out + ux * on, nz = L[i + 1] + ux * s * out + uz * on;
        if (C.near(nx, nz) && C.hits(nx, nz, 0.02, 0.04, 0.1, 0, 0.02) || C.water(nx, nz)) { nx = L[i] + ux * on; nz = L[i + 1] + uz * on; } // ściana, murek albo woda: liść zostaje przy nich
        let ny = 0.002, k = null; const lawn = isLawn(nx, nz); if (lawn) ny = 0.02 + 0.07 * a; else { k = this.curb(nx, nz); if (k && k.d >= 0 && k.d < 0.64) ny += this.kerbs.height(nx, nz); } const floor = C.floor(nx, nz, 0.1, 0.4); if (floor < -0.02 || floor > 0.5) continue; ny += floor;
        L[i + 7] = L[i] - nx; L[i + 8] = L[i + 1] - nz; L[i + 9] = now; L[i + 10] = (0.05 + 0.028 * v) * (0.4 + 1.1 * q); L[i] = nx; L[i + 1] = nz; L[i + 6] = ny; touched.push(slot);
        const o = 4 * slot, P = this.iPos.array, V = this.iVar.array, K = this.iKick.array; P[o] = nx; P[o + 1] = nz; V[o + 2] = ny; for (let e = 0; e < 4; e++) K[o + e] = L[i + 7 + e];
      }
    }
    if (!touched.length) return; const lo = Math.min(...touched), hi = Math.max(...touched), whole = touched.length > 12; for (const b of [this.iPos, this.iVar, this.iKick]) { if (whole) b.addUpdateRange(4 * lo, 4 * (hi - lo + 1)); else for (const q of touched) b.addUpdateRange(4 * q, 4); b.needsUpdate = true; }
  }
  // Na wietrze: stałe dane, cały ruch liczy karta graficzna.
  blow(a, b) {
    if (!this.amount) return 0; const rnd = seeded(12.3, 45.6);
    for (let i = 0; i < WIND; i++) { const o = 4 * i, c = rnd(); a[o] = BOX * rnd(); a[o + 1] = BOX * rnd(); a[o + 2] = 6.283 * rnd(); a[o + 3] = 0.075 + 0.06 * rnd(); b[o] = Math.floor(8 * rnd()) + 8 * (c < 0.28 ? 0 : c < 0.5 ? 1 : c < 0.62 ? 2 : c < 0.72 ? 3 : c < 0.92 ? 7 : 8); b[o + 1] = rnd(); b[o + 2] = 0; b[o + 3] = -2; }
    return WIND;
  }
  // Spadające: każde miejsce czeka parę sekund, potem odrywa liść z korony w pobliżu.
  drop(x, z, a, b) {
    const now = worldUniforms.uTime.value; let n = 0; if (treeCount() !== this.count) this.ground.redo(); // drzewa kolejnych kafli doszły już po rozsypaniu liści
    for (const s of this.slots) {
      if (now > s.end) {
        s.q = null; s.end = now + 0.4 + 4 * Math.random(); if (!this.amount || Math.random() > this.amount) continue; let sum = 0, pick = null; for (const t of this.near(x, z, 24)) { const d = Math.hypot(t.x - x, t.z - z); if (d > 24 || !t.k.litter) continue; const w = (0.05 + t.fall) * t.r * (d < 14 ? 2 : 1); sum += w; if (Math.random() * sum < w) pick = t; }
        if (pick) { const e = Math.random() * 6.283, r = pick.r * (0.5 + 0.55 * Math.random()), px = pick.x + Math.cos(e) * r, pz = pick.z + Math.sin(e) * r, h = pick.h * (0.38 + 0.35 * Math.random()); if (Math.abs(this.collision.floor(px, pz, 0.1, 0.4)) < 0.05 && !this.collision.hits(px, pz, 0.05, 0.3, 3)) { s.q = [px, pz, Math.random() * 6.283, pick.k.size * 1.1, pick.k.tiles[Math.floor(Math.random() * pick.k.tiles.length)] + 8 * (pick.fall > 0.75 ? (Math.random() < 0.6 ? 7 : 8) : Math.random() < 0.6 ? 0 : pick.k.rust ? 2 : 1), Math.random(), h, now]; s.end = now + h / FALL + 6 + 6 * Math.random(); } }
      }
      if (s.q) { const o = 4 * n++; for (let i = 0; i < 4; i++) { a[o + i] = s.q[i]; b[o + i] = s.q[4 + i]; } }
    }
    this.due = Math.min(...this.slots.map((s) => s.end)); return n;
  }
  set(k) { this.amount = k; this.ground.redo(); this.wind.redo(); } // 0 bez liści, 0,5 co drugi, 1 pełna liczba
}
