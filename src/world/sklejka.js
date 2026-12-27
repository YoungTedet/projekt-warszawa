// Faktura starej sklejki budowlanej liczona przy starcie: słoje wzdłuż płyty, sęki, ślady betonu, wkręty przy krawędziach i jasne rysy od kółek.
// Gotowej tekstury drewna gra nie ma, a ta liczy się ułamek sekundy w czasie wczytywania zamiast kolejnego pliku do pobrania. Używają jej płyty (rzeczy.js) i spoty.
import * as THREE from 'three';

const h = (i, j, s) => { let n = (i * 374761393 + j * 668265263 + s * 2147483647) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
const szum = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h(i, j, s) * (1 - u) + h(i + 1, j, s) * u) * (1 - v) + (h(i, j + 1, s) * (1 - u) + h(i + 1, j + 1, s) * u) * v; };
const krok = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Piksele RGBA arkusza dl × sz metrów, wzdłuż osi x; bez three.js, żeby dało się go obejrzeć w Node.
export function sklejkaPiksele(W = 512, H = 256, dl = 2.44, sz = 1.22) {
  const d = new Uint8Array(W * H * 4), seki = Array.from({ length: 7 }, (_, i) => [h(i, 1, 5) * dl, h(i, 2, 5) * sz, 0.012 + 0.02 * h(i, 3, 5)]), rysy = Array.from({ length: 9 }, (_, i) => [h(i, 4, 6) * sz, (h(i, 5, 6) - 0.5) * 0.5, h(i, 6, 6) * dl * 0.6, 0.5 + h(i, 7, 6) * 1.2]);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = ((i + 0.5) / W) * dl, y = ((j + 0.5) / H) * sz; let wb = 0, sek = 0; for (const [a, b, r] of seki) { const q = Math.hypot((x - a) * 0.38, y - b); wb += (y > b ? 1 : -1) * r * 1.4 * Math.exp(-q / (r * 2.2)); sek = Math.max(sek, 1 - krok(r * 0.45, r, q)); }
    const fala = y + wb + 0.10 * szum(x * 0.9, y * 3, 1) + 0.02 * szum(x * 4, y * 14, 2), pas = fala * 13, sloj = 0.5 + 0.5 * Math.sin(pas * 6.283 + 2 * szum(x * 0.7, y * 6, 3)), wlokno = szum(x * 9, y * 190, 4), por = szum(x * 26, y * 330, 7);
    let k = 0.80 + 0.17 * sloj * (0.4 + 0.6 * szum(x * 1.3, y * 5, 8)) + 0.16 * (wlokno - 0.5) + 0.10 * (por - 0.5) - 0.38 * sek, r = 0.66 * k, g = 0.475 * k, b = 0.30 * k;
    const beton = krok(0.66, 0.86, szum(x * 2.3 + 3, y * 2.6, 9) * 0.7 + 0.3 * szum(x * 13, y * 13, 10)) * 0.55, brud = 0.86 + 0.14 * szum(x * 1.7, y * 2.1, 11), brzeg = 0.80 + 0.20 * krok(0, 0.05, Math.min(x, y, dl - x, sz - y));
    r += (0.56 - r) * beton; g += (0.55 - g) * beton; b += (0.52 - b) * beton; for (const [y0, sk, a, l] of rysy) if (x > a && x < a + l) { const q = Math.abs(y - y0 - sk * (x - a)); const z = 0.09 * (1 - krok(0.001, 0.006, q)) * szum(x * 7, 3, 12) * 1.6; r += z; g += z; b += z * 0.9; }
    const wx = (((x - 0.06) % 0.58) + 0.58) % 0.58, wy = Math.min(y, sz - y); const wkret = Math.hypot(Math.min(wx, 0.58 - wx), wy - 0.05); if (wkret < 0.009) { const z = wkret < 0.005 ? 0.42 : 0.2; r = g = b = z; }
    const o = (j * W + i) * 4, m = brud * brzeg * 255; d[o] = Math.min(255, r * m); d[o + 1] = Math.min(255, g * m); d[o + 2] = Math.min(255, b * m); d[o + 3] = 255;
  }
  return d;
}
let mat = null;
// Wspólny materiał: UV 0–1 na płytę, barwa wierzchołka mnoży fakturę (krawędzie, inne odcienie desek).
export function sklejkaMaterial() {
  if (mat) return mat; const t = new THREE.DataTexture(sklejkaPiksele(), 512, 256); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return (mat = new THREE.MeshLambertMaterial({ map: t, vertexColors: true }));
}

// Bezbarwna faktura dla betonu, stali, tworzywa i tkanin spotów: plamy, drobne ziarno i rysy na kafelku 1,5 m; barwę daje wierzchołek.
const kratka = (x, y, n, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (a, b) => h(((a % n) + n) % n, ((b % n) + n) % n, s); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
export function fakturaPiksele(W = 256) {
  const d = new Uint8Array(W * W * 4); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const x = i / W, y = j / W, plamy = 0.6 * kratka(x * 4, y * 4, 4, 1) + 0.4 * kratka(x * 11, y * 11, 11, 2), ziarno = 0.6 * kratka(x * 96, y * 96, 96, 3) + 0.4 * h(i, j, 4), rysa = krok(0.80, 0.97, kratka(x * 3 + y, y * 64, 64, 5)) * krok(0.5, 0.8, kratka(x * 5, y * 5, 5, 6));
    const k = Math.min(255, 255 * (0.74 + 0.20 * plamy + 0.13 * (ziarno - 0.5) + 0.07 * rysa)), o = (j * W + i) * 4; d[o] = d[o + 1] = d[o + 2] = k; d[o + 3] = 255;
  }
  return d;
}
let szara = null;
export function fakturaMaterial() {
  if (szara) return szara; const t = new THREE.DataTexture(fakturaPiksele(), 256, 256); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return (szara = new THREE.MeshLambertMaterial({ map: t, vertexColors: true }));
}
