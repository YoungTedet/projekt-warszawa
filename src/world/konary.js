import * as THREE from 'three';
import { COLS as PC, ROWS as PR, TILE as PT } from './pedy-rysuj.js';

// Drzewa tuż przy graczu (do ok. 38 m): cienkie gałęzie i pojedyncze pędy z liśćmi, dołożone do pnia i konarów zwykłego modelu z trees.js.
// Karty zwykłego modelu znikają w tym samym tempie, w jakim przybywa pędów, a jedne i drugie siedzą w tych samych kępach, dlatego przejście jest płynne.
// Pędy (pedy.js) dochodzą po starcie; bez nich zostaje zwykły model. Pora roku: `season`, domyślnie lato.
export const MOST = 64, REACH = 38; // najwięcej takich drzew naraz i zasięg w metrach; w gęstym parku zasięg sam maleje
const PER = 7, BOUGHS = 4, OFF = 4, INNER = 48, LOW = 4; // pędy na gałązce, nisko wiszące gałęzie, gałązki na kępę, w środku korony (razem) i na niską gałąź
const SEG = 4, SIDES = 3, BSEG = 8, BSIDES = 4, WIDE = 2048; // podział rurek i szerokość tekstury z danymi
export const uHero = { value: new THREE.Vector4(REACH, 0, 0, 0) }; // zasięg, obecność pędów (0…1)
export const season = { uAutumn: { value: 0 } }; // 0 lato, 1 jesień; nieużywane w menu, czeka na decyzję Tadeusza
export const FALL = { lipa: '#c9a227', klon: '#d0741f', platan: '#b58a2e', jesion: '#d8b83a', topola: '#d4b030', kasztan: '#a8692a', glediczja: '#dcc046', młode: '#c2602a', iglak: null };
// Długość pędu w metrach (przy drzewie 12 m) i część pędów, które zostają: młode drzewa i glediczje są ażurowe.
const SPRIG = { lipa: [0.74, 0.92], klon: [0.82, 0.90], platan: [0.92, 0.78], jesion: [0.84, 0.86], topola: [0.66, 0.96], kasztan: [0.92, 0.92], glediczja: [0.66, 0.58], młode: [0.60, 0.48] };

let seed = 1; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rand();
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);

// Jeden model: szkielet z trees.js ({ limbs, lobes, axis, env, shade, S }) → gałązki, pędy i niskie gałęzie. Karta to 4 teksele, wierzchołek drewna 3.
function branch(sk, order) {
  seed = 9100 + order * 131; const { limbs, lobes, axis, env, shade, S } = sk, R = S.trunk, twigs = [], wood = [], cards = [];
  const tube = (pts, radii, sides, flex, id, ao) => {
    let a = V(1, 0, 0), run = 1; pts.forEach((p, i) => {
      const d = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]); if (d.lengthSq() < 1e-10) d.set(0, 1, 0); d.normalize();
      a = a.clone().addScaledVector(d, -a.dot(d)); if (a.lengthSq() < 1e-4) a.crossVectors(d, V(0.3, 0.1, 1)); a.normalize(); const b = V().crossVectors(d, a); if (i) run += p.distanceTo(pts[i - 1]);
      for (let k = 0; k <= sides; k++) { const t = (k / sides) * 6.2832, n = a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)); wood.push(p.x, p.y, p.z, radii[i], n.x, n.y, n.z, id, k / sides, run, flex[i], ao[i]); }
    });
  };
  const twig = (from, dir, len, id, base = 0) => {
    const tip = () => { const e = from.clone().addScaledVector(dir, len); e.y = Math.min(0.985, e.y - len * 0.12); return e; }; let e = tip(); for (let k = 0; k < 6 && !base && env(e) > 1.10; k++) { len *= 0.84; e = tip(); } // za obrysem korony gałązka jest krótsza; ściąganie końca do pnia robiło z niej prosty drut
    const across = V().crossVectors(dir, UP); if (across.lengthSq() < 1e-3) across.set(1, 0, 0); const m = from.clone().lerp(e, 0.5).addScaledVector(across.normalize(), len * (rand() < 0.5 ? -1 : 1) * rr(0.10, 0.22)); m.y += len * rr(0.10, 0.20); twigs.push({ a: from, m, e, id, base });
  };
  for (let L = 0; L < lobes.length; L++) for (let j = 0; j < OFF; j++) { // promieniście z kępy, z przewagą na zewnątrz
    const l = lobes[L], y = 1 - (2 * (j + 0.5)) / OFF, a = 2.399 * j + L * 1.3 + rr(-0.35, 0.35), s = Math.sqrt(1 - y * y), out = V(l.c.x, 0, l.c.z).normalize();
    twig(l.c, V(Math.cos(a) * s, y * 0.8, Math.sin(a) * s).addScaledVector(out, 0.45).add(V(0, 0.12, 0)).normalize(), l.R * rr(0.70, 1.12), rand());
  }
  for (let j = 0; j < INNER; j++) { // środek korony: gałązki z całej długości konarów, rozchodzące się dookoła nich także w górę i w dół, wypełniają przerwy między kępami
    const l = limbs[1 + ((j * 7) % (limbs.length - 2))], u = 0.26 + 0.60 * ((j * 0.618) % 1), p = l.at(u), d = l.at(u + 0.06).sub(p).normalize(), side = V().crossVectors(d, UP).normalize(), over = V().crossVectors(side, d), a = j * 2.399 + rr(-0.4, 0.4);
    twig(p, d.multiplyScalar(0.45).addScaledVector(side, Math.cos(a)).addScaledVector(over, Math.sin(a)).normalize(), S.r * S.k * rr(0.75, 1.15), rand());
  }
  const low = []; for (let i = 0; i < BOUGHS; i++) { // gałęzie zwisające nad chodnikiem; wysokość nad ziemią pilnuje shader
    const a = i * 1.571 + order * 0.9 + rr(-0.4, 0.4), out = V(Math.cos(a), 0, Math.sin(a)), reach = S.r * rr(0.62, 0.92), y0 = S.t0 * rr(0.92, 1.06), y1 = S.t0 * rr(0.92, 1.16), lift = (1 - S.t0) * rr(0.04, 0.08), id = rand(), turn = rr(0, 6.28);
    const at = (u) => axis(y0 + (y1 - y0) * u + lift * (4 * u * (1 - u) * (1 - 0.35 * u) + 0.22 * Math.sin(u * 11 + turn) * u)).addScaledVector(out, reach * u).addScaledVector(V(-out.z, 0, out.x), reach * (0.13 * Math.sin(u * 5.2 + turn) - 0.13 * Math.sin(turn) + 0.035 * Math.sin(u * 13 + turn) - 0.035 * Math.sin(turn))); low.push({ at, id });
    for (let j = 0; j < LOW; j++) { const u = 0.42 + (0.58 * j) / (LOW - 1), p = at(u), d = at(Math.min(1, u + 0.05)).sub(at(u - 0.05)).normalize(), side = V().crossVectors(d, UP).normalize(); twig(p, j === LOW - 1 ? d : d.multiplyScalar(0.7).addScaledVector(side, j % 2 ? 0.75 : -0.75).add(V(0, rr(-0.12, 0.12), 0)).normalize(), S.r * S.k * rr(0.55, 0.85), id, u * u); }
  }
  twigs.forEach((t, T) => {
    const at = (u) => t.a.clone().multiplyScalar((1 - u) ** 2).addScaledVector(t.m, 2 * u * (1 - u)).addScaledVector(t.e, u * u), dir = t.e.clone().sub(t.a).normalize(), side = V().crossVectors(dir, UP); if (side.lengthSq() < 1e-3) side.set(1, 0, 0); side.normalize(); const over = V().crossVectors(side, dir).normalize();
    const flex = (u) => t.base + (1 - t.base) * u * 0.6, us = [0, 0.34, 0.68, 1];
    tube(us.map(at), [0.056 * R, 0.036 * R, 0.017 * R, 0], SIDES, us.map(flex), t.id, us.map((u) => 0.45 + 0.4 * u));
    for (let j = 0; j < PER; j++) {
      const end = j === PER - 1, u = end ? 0.96 : 0.20 + (0.74 * (j + rr(-0.2, 0.2))) / (PER - 1), p = at(u), q = j % 2 ? 1 : -1;
      const ax = end ? dir.clone().add(V(rr(-0.2, 0.2), rr(-0.15, 0.1), rr(-0.2, 0.2))) : dir.clone().multiplyScalar(rr(0.45, 0.85)).addScaledVector(side, q * rr(0.45, 0.95)).addScaledVector(over, rr(-0.45, 0.65)); ax.normalize();
      const n = V(rr(-1.1, 1.1), rr(0.35, 1), rr(-1.1, 1.1)); n.addScaledVector(ax, -n.dot(ax)); if (n.lengthSq() < 1e-3) n.copy(side); n.normalize(); // blaszki raczej płasko, ale z dużym rozrzutem: same poziome układały koronę w warstwy
      const s = shade(p, V().copy(dir).lerp(ax, 0.5).normalize()); cards.push({ p, ax, n, s, id: t.id, flex: flex(u), key: ((j * 0.6180 + T * 0.3819) % 1) - (end ? 2 : 0) + rand() * 0.02 });
    }
  });
  for (const b of low) { const us = Array.from({ length: BSEG }, (_, i) => i / (BSEG - 1)); tube(us.map(b.at), us.map((u) => 0.22 * (1 - u) ** 0.8 * R), BSIDES, us.map((u) => u * u), b.id, us.map((u) => 0.5 + 0.3 * u)); }
  const [, keep] = SPRIG[S.name], n = cards.length; cards.sort((a, b) => a.key - b.key);
  const data = []; cards.forEach((c, i) => data.push(c.p.x, c.p.y, c.p.z, c.s.ao, c.ax.x, c.ax.y, c.ax.z, c.id, c.n.x, c.n.y, c.n.z, i / (n * keep), c.s.n.x, c.s.n.y, c.s.n.z, c.flex));
  return { data, wood, cards: n };
}

// skeletons: [gatunek][odmiana]; gatunki bez wpisu w SPRIG (iglak) zostają przy zwykłym modelu.
export function heroModels(skeletons) {
  const made = skeletons.flat().map((sk, i) => (SPRIG[sk.S.name] ? branch(sk, i) : null)), one = made.find(Boolean), cards = one.cards, woods = one.wood.length / 12, block = cards * 4 + woods * 3, h = Math.ceil((block * made.length) / WIDE), d = new Float32Array(WIDE * h * 4);
  made.forEach((m, i) => { if (!m) return; const o = i * block * 4; d.set(m.data, o); d.set(m.wood, o + cards * 16); });
  const tex = new THREE.DataTexture(d, WIDE, h, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
  const verts = cards * 6 + woods, idx = []; // karta: dół i góra po trzy wierzchołki, złożona wzdłuż nerwu
  for (let c = 0; c < cards; c++) { const v = c * 6; idx.push(v, v + 1, v + 4, v, v + 4, v + 3, v + 1, v + 2, v + 5, v + 1, v + 5, v + 4); }
  let v = cards * 6; const tubes = (n, seg, sides) => { for (let t = 0; t < n; t++) { for (let i = 0; i < seg - 1; i++) for (let k = 0; k < sides; k++) { const q = v + i * (sides + 1) + k, w = q + sides + 1; idx.push(q, w, q + 1, q + 1, w, w + 1); } v += seg * (sides + 1); } };
  tubes(cards / PER, SEG, SIDES); tubes(BOUGHS, BSEG, BSIDES);
  const g = new THREE.BufferGeometry(), blank = new THREE.BufferAttribute(new Uint8Array(verts * 3), 3); g.setAttribute('position', blank); g.setAttribute('normal', blank); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(V(0, 0.5, 0), 0.8);
  return { tex, geometry: g, cards, block, verts, twigs: cards / PER, SEG, SIDES };
}

// ---------- GLSL ----------
// aDrzewo: kąt i odległość do krawędzi jezdni po jednej i po drugiej stronie pnia (metry; duża liczba = nie ma jezdni).
export const CLEAR = `
  attribute vec4 aDrzewo;
  // Najniższa dozwolona wysokość gałęzi w miejscu odległym o d od pnia: ok. 2,5 m nad chodnikiem i 4,5 m nad jezdnią (z zapasem na ugięcie).
  float clearAt(vec2 d){ float o = max(dot(d, vec2(cos(aDrzewo.x), sin(aDrzewo.x))) - aDrzewo.y, dot(d, vec2(cos(aDrzewo.z), sin(aDrzewo.z))) - aDrzewo.w); return mix(2.75, 4.78, smoothstep(-1.5, -0.1, o)); }
  float raised(float y, float lim){ return y < lim ? max(lim - (lim - y) * 0.12, lim - 0.22) : y; }
  // Podniesiona gałąź faluje, zamiast leżeć równo na granicy skrajni jak pręt (tylko w górę, więc skrajnia zostaje).
  float wavy(float y, float lim, float flex, float id){ return clamp((lim - y) / 0.5, 0., 1.) * min(1., flex * 6.) * (0.17 + 0.17 * sin(sqrt(max(flex, 0.)) * 8. + id * 40.)); }`;
export const SHARE = 'uniform vec4 uHero; float sprigs(float D){ return uHero.y * (1. - smoothstep(uHero.x * 0.50, uHero.x, D)); }'; // jaka część korony jest z pędów
export const AUTUMN = (N, list) => `uniform float uAutumn; const vec3 S_FALL[${N}] = vec3[${N}](${list.join(', ')});
  vec3 fallen(vec3 c, int kind, float tree, float bough){ if (uAutumn <= 0. || S_FALL[kind].x < 0.) return c; float k = uAutumn * smoothstep(-0.15, 0.55, tree * 0.7 + bough * 0.5); return mix(c, S_FALL[kind] * (0.72 + 0.5 * bough) * (0.85 + 0.3 * tree), k); }`;

// Wierzchołki pędów i gałązek. Podstawia się w miejsce fragmentów zwykłego modelu w trees.js; READ i HEAD są stamtąd.
export const heroGLSL = (H, names) => ({
  common: `uniform highp sampler2D tHero;
    const vec2 S_SPRIG[${names.length}] = vec2[${names.length}](${names.map((n) => `vec2(${(SPRIG[n]?.[0] ?? 0).toFixed(3)}, ${SPRIG[n] ? '1.' : '0.'})`).join(', ')});
    vec4 rec(int i){ return texelFetch(tHero, ivec2(i % ${WIDE}, i / ${WIDE}), 0); }
    vec3 toLocal(vec3 w, vec3 size){ return vec3(dot(instanceMatrix[0].xyz, w), dot(instanceMatrix[1].xyz, w), dot(instanceMatrix[2].xyz, w)) / (size * size); }
    // Podmuchy wędrują przez miasto, więc sąsiednie drzewa ruszają się jedno po drugim.
    float gust(vec2 p){ float a = dot(p, vec2(0.036, 0.027)) - uTime * 0.6; return 0.30 + 0.70 * smoothstep(0.1, 1.0, 0.5 + 0.32 * sin(a) + 0.28 * sin(a * 2.3 + 1.7)); }
    vec3 boughSway(float id, float flex, float g){ return (vec3(0.8, 0., 0.6) * (0.35 + 0.5 * sin(uTime * 1.25 + id * 37.)) + vec3(0., 0.45, 0.) * sin(uTime * 1.7 + id * 61.)) * flex * flex * g * 0.085; }`,
  normal: `
    bool card = gl_VertexID < ${H.cards * 6}; int first = mk * ${H.block}, corner = gl_VertexID % 6; float D = distance(org, cameraPosition) * uTreeK, share = sprigs(D), grow = 0.; vec4 h0 = vec4(0.), h1 = vec4(0.), h2 = vec4(0.), h3 = vec4(0.);
    vec4 mid = viewMatrix * vec4(org + vec3(0., 0.55 * length(instanceMatrix[1].xyz), 0.), 1.); float rad = 0.62 * length(instanceMatrix[1].xyz) + 1.; vec2 lens = vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
    bool gone = share <= 0. || S_SPRIG[kind].y < 0.5 || mid.z > rad || any(greaterThan(abs(mid.xy) * lens, vec2(max(-mid.z, 0.)) + rad * sqrt(1. + lens * lens)));
    if (!gone && card) {
      int r = first + (gl_VertexID / 6) * 4; h2 = rec(r + 2); float full = mix(0.72, 1., tHash(vec2(floor(ph * 911.), 71.))) * (1. - 0.38 * uAutumn); // każde drzewo ma trochę inną gęstość
      grow = clamp((share * 1.15 - h2.w / full) / 0.15, 0., 1.) * step(h2.w, full); gone = grow <= 0.; if (!gone) { h0 = rec(r); h1 = rec(r + 1); h3 = rec(r + 3); }
    } else if (!gone) { int r = first + ${H.cards * 4} + (gl_VertexID - ${H.cards * 6}) * 3; h0 = rec(r); h1 = rec(r + 1); h2 = rec(r + 2); }
    if (!gone && tHash(vec2(floor(h1.w * 977.), floor(ph * 911.))) < 0.05) gone = true; // brakujące gałązki, zawsze razem z liśćmi
    vec3 objectNormal = card ? h3.xyz : h1.xyz;`,
  position: `
    vec3 size = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), transformed = shaped(h0.xyz, S_R[kind], ph, org.xz); float id = h1.w, wind = gust(org.xz), flex = card ? h3.w : h2.z;
    transformed += toLocal(boughSway(id, flex, wind), size); vec2 away = (mat3(instanceMatrix) * vec3(transformed.x, 0., transformed.z)).xz; float lim = clearAt(away), foot = transformed.y * size.y, held = smoothstep(0.35, 1.6, length(away)), cut = smoothstep(lim - 1.1, lim - 0.7, mix(lim, foot, held)); // za niskie gałęzie są przycięte, prawie dobre lekko uniesione
    transformed.y = mix(foot, min(raised(foot, lim) + wavy(foot, lim, flex, id), foot + 1.15), held) / size.y; /* podnosimy najwyżej o 1,15 m: przycięte kawałki uniesione wyżej rozciągały gałązkę przy krawężniku w pionowy drut */ float bough = tHash(vec2(floor(id * 511.) * 1.7, floor(ph * 911.) + 3.)), hue = fract(id * 53. + h2.w * 91.);
    if (card) {
      float len = S_SPRIG[kind].x * sqrt(size.y / 12.) * mix(0.82, 1.22, fract(hue * 7.3)) * grow * cut; if (cut < 0.02) gone = true;
      float sx = float(corner % 3 - 1), sy = corner > 2 ? 1. : 0., t = uTime * (2.4 + hue * 1.6) + hue * 40.; vec3 across = cross(h1.xyz, h2.xyz);
      vec3 o = h1.xyz * sy + across * sx * 0.5 + h2.xyz * (-0.13 * abs(sx) + sy * (0.055 * sin(t) + 0.03 * sin(t * 2.7)) * wind + sx * 0.05 * sin(t * 1.9 + 1.) * wind) - vec3(0., 0.12 * sy, 0.); // złożona wzdłuż pędu, końcówka zwisa i drży
      transformed += o * len / size; transformed.y = max(transformed.y, (lim - 0.24) / size.y);
      int tile = kind * 2 + (fract(hue * 31.) > 0.5 ? 1 : 0); vec2 e = vec2(0.5 + 0.5 * sx * (fract(hue * 17.) > 0.5 ? 1. : -1.), sy); tUv = (vec2(float(tile % ${PC}), float(tile / ${PC})) + mix(vec2(${(3 / PT).toFixed(5)}), vec2(${(1 - 3 / PT).toFixed(5)}), e)) / vec2(${PC}., ${PR}.);
    } else { transformed += h1.xyz * h0.w * size.y * cut * smoothstep(0., 0.35, share) / size; tUv = vec2(h2.x, h2.y * size.y); }`,
});
