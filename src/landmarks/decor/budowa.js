// Budowa teatru na placu Centralnym z bliska: plansze i osprzęt parkanu oraz zaplecze (kontenery, koparka, szalunki, palety).
// Parkan stoi i zderza się według SITE i hoarding() z muzeum-sztuki.js; tu dochodzi tylko to, co na nim wisi, najwyżej 9 cm od osi.
// Wszystko jest wymyślone, także firma Pion i Spółka. Nadruki: druk-miasta.js.
import * as THREE from 'three';
import { paint, arc } from '../../world/parts.js';
import { mat } from '../../world/przedmioty.js';
import { SITE, hoarding, HOARD_H } from '../muzeum-sztuki.js';
import { KONTENERY, przyKontenerach } from '../plac-meble.js';
import { Zestaw, klocek, deska, krazek, rura, M, X, Y, Z, minus } from './druk-miasta.js';

export const ZOLTY = mat('lakier', '#d9a417');
const { PI } = Math, CZARNA = mat('lakier', '#17181a'), BIALA = mat('lakier', '#d9dad6'), BETON = mat('beton', '#a39d92'), DREWNO = mat('drewno', '#b58a52'), RDZA = mat('rdza', '#6b3d27');
// Barwa tła plansz, ta sama co w atlasie: z daleka zostaje sam parkan z plac-centralny.js.
export const TLO = [0x2a1c63, 0x1c2050, 0x17122f, 0xf0b52c, 0xf2ecdf, 0x2b8f7f];
export const plansza = (j) => (j % 7 === 4 ? -1 : (j - Math.floor((j + 2) / 7)) % 6); // −1: przęsło z tablicami budowy

export const los = (i) => { const q = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return q - Math.floor(q); };
// Blaszana tablica na czterech wkrętach: środek (x, y), z = lico ściany.
export const tablica = (G, d, x, y, w, h, pole, z) => { G.push(klocek(w + 0.03, h + 0.03, 0.01, x, y, z + 0.005, M.jasna, 0.003, 1)); d.add([x, y, z + 0.0105], X, Y, w, h, pole); for (const s of [-1, 1]) for (const t of [-1, 1]) G.push(krazek(0.008, 0.005, x + s * (w / 2 - 0.02), y + t * (h / 2 - 0.02), z + 0.0105, M.ocynk, 'z', 6)); };

export function parkan() {
  const S = new Zestaw(); let j = 0;
  SITE.forEach((a, i) => {
    const kind = hoarding(i), H = HOARD_H[kind], b = SITE[(i + 1) % SITE.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / (kind === 'k' ? 2.5 : 2))), D = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], L = l / n, kat = (Math.atan2(-D[1], -D[0]) * 180) / PI;
    if (kind === 'n' && (i > 4 && i < 17)) return; // tam wisi graffiti
    for (let k = 0; k < n; k++) S.dodaj(a[0] + D[0] * (k + 0.5) * L, a[1] + D[1] * (k + 0.5) * L, kat, (G, d) => {
      if (kind === 'n') { if (k === n >> 1) tablica(G, d, 0, 1.45, 0.86, 0.57, 'teren', 0.083); return; }
      if (kind === 'c') { // niski płot: rurowy pochwyt, słupki na stopach, biało-czerwona taśma i ostrzeżenia
        G.push(rura([[-L / 2, H + 0.02, 0], [L / 2, H + 0.02, 0]], 0.028, M.ciemny), klocek(0.07, H, 0.05, L / 2, H / 2, 0.055, M.ciemny, 0.008, 1), klocek(0.22, 0.05, 0.16, L / 2, 0.025, 0.01, BETON, 0.012, 1), deska(L, 0.03, 0.012, 0, 0.74, 0.076, M.ocynk));
        for (const y of [0.2, 0.62]) G.push(krazek(0.012, 0.008, L / 2, y, 0.08, M.ocynk, 'z', 6));
        const m = Math.round(L / 0.5); for (let q = 0; q < m; q++) d.add([-L / 2 + ((q + 0.5) * L) / m, 0.86, 0.0715], X, Y, L / m, 0.14, 'pasy');
        d.add([0, 0.36, 0.0722], X, Y, L, 0.62, 'brud'); if (k % 5 === 2) tablica(G, d, 0, 0.48, 0.96, 0.27, 'ostroznie', 0.071); else if (k % 9 === 4) d.add([0.3, 0.5, 0.0718], X, Y, 0.3, 0.2, 'naklejka'); if (k % 3 === 0) d.add([0, 0.5, 0.072], X, Y, 1.4, 0.4, 'rysy');
        return;
      }
      const w = plansza(j), z = 0.071;
      if (w >= 0) d.add([0, 1.18, z], X, Y, L - 0.02, 2.2, `parkan${w}`); else { tablica(G, d, -0.5, 1.36, 1.16, 0.91, 'info', z); tablica(G, d, 0.66, 1.52, 0.86, 0.57, 'teren', z); tablica(G, d, 0.66, 1.0, 0.86, 0.29, 'kask', z); }
      d.add([0, 0.42, z + 0.001], X, Y, L, 0.78, 'brud'); if (los(j) > 0.45) d.add([(los(j + 9) - 0.5) * 0.9, 0.7 + los(j + 5), z + 0.0012], X, Y, 1.5, 0.45, 'rysy');
      // Listwa na styku płyt z wkrętami, okapnik, cokół z deski; od środka budowy rygle i zastrzał na betonowym bloku.
      G.push(klocek(0.07, H - 0.04, 0.012, L / 2, H / 2, 0.077, M.ocynk, 0.004, 1), klocek(L, 0.045, 0.176, 0, H + 0.012, 0, M.ocynk, 0.01, 1), klocek(L, 0.13, 0.014, 0, 0.066, 0.078, mat('drewno', '#6d5338'), 0.004, 1));
      for (const y of [0.3, 0.85, 1.45, 2.05]) G.push(krazek(0.012, 0.006, L / 2, y, 0.083, M.jasna, 'z', 6));
      for (const y of [0.45, 1.85]) G.push(deska(L, 0.07, 0.05, 0, y, -0.1, DREWNO));
      G.push(rura([[L / 2, 1.8, -0.19], [L / 2, 0.3, -1.05]], 0.026, M.ocynk, 0, 6), klocek(0.42, 0.32, 0.62, L / 2, 0.16, -1.12, BETON, 0.03, 1));
      if (j % 4 === 0) { G.push(klocek(0.09, 0.1, 0.07, L / 2, H + 0.08, 0, CZARNA, 0.012, 1), krazek(0.062, 0.045, L / 2, H + 0.17, 0.035, mat('plastik', '#d9760f'), 'z', 16), krazek(0.062, 0.045, L / 2, H + 0.17, -0.035, mat('plastik', '#d9760f'), '-z', 16), klocek(0.02, 0.13, 0.07, L / 2, H + 0.17, 0, CZARNA, 0.006, 1)); d.add([L / 2, H + 0.17, 0.082], X, Y, 0.16, 0.16, 'blask', 1.2); }
      j++;
    });
  });
  return S.siatki('parkan budowy', 120, 260);
}

// Bryła z obrysu w płaszczyźnie (x, y), grubość wzdłuż z, z małą fazą.
export const wycinek = (pts, g, z, c, faza = 0.012) => paint(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), { depth: g - 2 * faza, bevelEnabled: faza > 0, bevelThickness: faza, bevelSize: faza, bevelOffset: -faza, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, z - g / 2 + faza), ...c);
const silownik = (a, b, z, r = 0.075) => { const m = a.map((v, i) => v + (b[i] - v) * 0.56); return [rura([[...a, z], [...m, z]], r, M.ciemny, 0, 12), rura([[...m, z], [...b, z]], r * 0.52, M.jasna, 0, 10), krazek(r * 1.25, 0.16, a[0], a[1], z - 0.08, M.stal, 'z', 12), krazek(r * 1.1, 0.16, b[0], b[1], z - 0.08, M.stal, 'z', 12)]; };

// Koparka gąsienicowa, przód w +x. Podwozie 3,8 × 2,8 m, ramię sięga 7,4 m.
export function koparka(G, d) {
  for (const s of [-1, 1]) {
    const z = s * 1.12, R = 0.4, l = 1.5, tor = [...arc(-PI / 2, PI / 2, 8, (c, q) => [l + c * R, 0.44 + q * R]), ...arc(PI / 2, 1.5 * PI, 8, (c, q) => [-l + c * R, 0.44 + q * R])]; G.push(wycinek(tor, 0.5, z, M.guma, 0.02), klocek(2.5, 0.3, 0.44, 0, 0.45, z + s * 0.05, mat('lakier', '#8f6c12'), 0.05, 1));
    const o = 4 * l + 2 * PI * R, m = 34; for (let i = 0; i < m; i++) { const t = (i / m) * o, a = t < 2 * l ? [-l + t, 0.44 - R - 0.012, 0] : t < 2 * l + PI * R ? ((q) => [l + Math.cos(q) * (R + 0.012), 0.44 + Math.sin(q) * (R + 0.012), q + PI / 2])((t - 2 * l) / R - PI / 2) : t < 4 * l + PI * R ? [l - (t - 2 * l - PI * R), 0.44 + R + 0.012, 0] : ((q) => [-l + Math.cos(q) * (R + 0.012), 0.44 + Math.sin(q) * (R + 0.012), q + PI / 2])((t - 4 * l - PI * R) / R + PI / 2), g = new THREE.BoxGeometry(0.14, 0.03, 0.58).rotateZ(a[2]).translate(a[0], Math.max(0.018, a[1]), z); G.push(paint(g, ...M.ciemny)); }
    for (const x of [-l, l]) G.push(krazek(0.3, 0.05, x, 0.44, z + s * 0.25, mat('lakier', '#8f6c12'), s > 0 ? 'z' : '-z', 18), krazek(0.11, 0.05, x, 0.44, z + s * 0.29, M.ciemny, s > 0 ? 'z' : '-z', 12)); for (let i = -2; i <= 2; i++) G.push(krazek(0.12, 0.04, i * 0.5, 0.2, z + s * 0.255, M.stal, s > 0 ? 'z' : '-z', 12));
  }
  G.push(klocek(1.9, 0.34, 1.9, 0, 0.62, 0, M.ciemny, 0.06), paint(new THREE.CylinderGeometry(0.66, 0.72, 0.2, 28).translate(0, 0.9, 0), ...M.stal));
  // Nadwozie: rama, maska silnika z żaluzjami, przeciwwaga z pasami, poręcze i wydech.
  G.push(klocek(3.5, 0.22, 2.5, -0.35, 1.1, 0, M.ciemny, 0.05), klocek(2.0, 0.86, 2.46, -0.92, 1.62, 0, ZOLTY, 0.1), klocek(1.2, 0.72, 1.0, 0.7, 1.55, -0.72, ZOLTY, 0.08), klocek(0.62, 1.02, 2.5, -2.05, 1.6, 0, mat('lakier', '#2f3235'), 0.22, 4));
  d.add([-2.361, 1.55, 0], minus(Z), Y, 1.5, 0.42, 'pasy');
  for (const s of [-1, 1]) { const r = s > 0 ? X : minus(X), z = s * 1.231; G.push(klocek(0.9, 0.42, 0.02, -1.15, 1.72, s * 1.232, M.ciemny, 0.006, 1)); for (let i = 0; i < 7; i++) G.push(deska(0.86, 0.022, 0.018, -1.15, 1.55 + i * 0.057, s * 1.244, ZOLTY)); d.add([-0.32, 1.7, z], r, Y, 0.62, 0.23, 'koparka'); d.add([-0.9, 1.4, z + s * 0.001], r, Y, 1.7, 0.42, 'brud'); d.add([-0.5, 1.5, z + s * 0.0015], r, Y, 1.1, 0.34, 'rysy'); G.push(rura([[-1.7, 2.04, s * 1.1], [-1.7, 2.4, s * 1.1], [-0.3, 2.4, s * 1.1], [-0.3, 2.04, s * 1.1]], 0.02, M.ciemny, 0.1, 8)); }
  G.push(rura([[-1.35, 2.04, 0.55], [-1.35, 2.62, 0.55], [-1.52, 2.74, 0.55]], 0.055, RDZA, 0.12, 10), klocek(1.1, 0.05, 1.2, -1.0, 2.07, 0, M.ciemny, 0.015, 1));
  { // Kabina po lewej stronie ramienia: żółte słupki, ciemne szyby, drzwi z uchwytem, lusterko, lampy robocze i kogut.
    const x0 = 0.14, x1 = 1.5, z0 = 0.3, z1 = 1.22, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; G.push(klocek(x1 - x0 - 0.06, 1.42, z1 - z0 - 0.06, cx, 2.0, cz, M.szklo, 0.05), klocek(x1 - x0, 0.5, z1 - z0, cx, 1.42, cz, ZOLTY, 0.05), klocek(x1 - x0 + 0.1, 0.1, z1 - z0 + 0.06, cx, 2.76, cz, ZOLTY, 0.045));
    for (const x of [x0 + 0.03, x1 - 0.03]) for (const z of [z0 + 0.03, z1 - 0.03]) G.push(klocek(0.07, 1.2, 0.07, x, 2.16, z, ZOLTY, 0.015, 1)); G.push(klocek(0.05, 1.5, 0.03, x0 + 0.62, 2.0, z1, ZOLTY, 0.008, 1), klocek(0.16, 0.035, 0.04, x0 + 0.78, 1.72, z1 + 0.02, M.czarny, 0.01, 1), rura([[x1 - 0.05, 2.5, z1], [x1 + 0.16, 2.46, z1 + 0.2], [x1 + 0.16, 2.3, z1 + 0.2]], 0.012, M.czarny, 0.04, 6), klocek(0.04, 0.3, 0.17, x1 + 0.16, 2.2, z1 + 0.2, M.czarny, 0.015, 1));
    for (const z of [z0 + 0.14, z1 - 0.14]) G.push(krazek(0.07, 0.07, x1 + 0.02, 2.85, z, M.czarny, 'x', 14)), d.add([x1 + 0.095, 2.85, z], minus(Z), Y, 0.11, 0.11, [1902, 1666, 20, 20]); G.push(paint(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 14).translate(cx - 0.4, 2.87, cz), ...mat('plastik', '#d9760f'))); d.add([cx, 1.44, z1 + 0.001], X, Y, 0.34, 0.22, 'numer');
    for (let i = 0; i < 2; i++) G.push(klocek(0.5, 0.03, 0.14, 0.5, 0.95 - i * 0.28, 1.3, M.ciemny, 0.008, 1));
  }
  // Ramię: wysięgnik z kolanem, łyżkowe ramię, siłowniki, węże i łyżka z zębami.
  G.push(wycinek([[0.75, 1.5], [1.15, 1.28], [1.5, 1.6], [3.35, 5.0], [5.3, 6.95], [5.28, 7.3], [4.95, 7.38], [2.75, 5.55], [1.0, 2.0]], 0.42, -0.05, ZOLTY, 0.025), wycinek([[4.72, 7.9], [4.98, 8.0], [5.45, 7.35], [7.5, 1.95], [7.36, 1.72], [7.14, 1.78], [4.98, 6.8]], 0.3, -0.05, ZOLTY, 0.02));
  for (const [a, b, r] of [[1.12, 1.62, 0.14], [5.1, 7.12, 0.12], [7.32, 1.88, 0.09]]) G.push(krazek(r, 0.56, a, b, -0.33, M.stal, 'z', 14)); for (const s of [-1, 1]) G.push(silownik([1.42, 1.34], [2.86, 4.72], -0.05 + s * 0.31)); G.push(silownik([2.95, 5.85], [4.82, 7.88], -0.05, 0.085), silownik([5.3, 7.3], [6.98, 2.6], 0.19, 0.06), rura([[6.98, 2.6, -0.05], [7.5, 2.02, -0.05], [7.72, 1.62, -0.05]], 0.05, M.ciemny, 0, 8)); d.add([4.2, 6.3, 0.162], [0.71, 0.71, 0], [-0.71, 0.71, 0], 0.9, 0.34, 'koparka'); d.add([4.2, 6.3, -0.262], [-0.71, -0.71, 0], [-0.71, 0.71, 0], 0.9, 0.34, 'koparka');
  for (const z of [-0.2, 0.1]) G.push(rura([[1.1, 2.4, z], [2.6, 5.62, z], [4.4, 7.25, z], [5.0, 7.7, z]], 0.018, M.guma, 0.5, 6));
  { const lyzka = [[7.1, 1.75], [7.55, 1.72], [7.95, 1.4], [8.02, 0.95], [7.8, 0.55], [7.35, 0.38], [6.85, 0.42], [6.62, 0.62], [6.9, 0.6], [7.32, 0.56], [7.66, 0.72], [7.82, 1.0], [7.76, 1.32], [7.5, 1.55], [7.08, 1.58]]; G.push(wycinek(lyzka, 1.05, -0.05, M.ciemny, 0.015)); for (const s of [-1, 1]) G.push(wycinek([[6.62, 0.62], [6.85, 0.42], [7.35, 0.38], [7.8, 0.55], [8.02, 0.95], [7.95, 1.4], [7.55, 1.72], [7.1, 1.75]], 0.04, -0.05 + s * 0.52, M.ciemny, 0.006)); for (let i = 0; i < 5; i++) G.push(klocek(0.24, 0.05, 0.09, 6.56, 0.55, -0.47 + i * 0.21, M.stal, 0.012, 1)); }
}

// Obrys kontenera z przetłoczoną blachą, wyciągnięty w górę.
// c2: ciemniejsza barwa wgłębień, bo na ścianie w cieniu samo światło nie pokazuje przetłoczeń.
export const falista = (l, w, y0, y1, c, skok = 0.28, g = 0.035, c2 = null) => {
  const P = [], bok = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-t[1], t[0]], m = Math.round(L / skok); P.push(a); for (let i = 0; i < m; i++) for (const [q, h] of [[0.15, 0], [0.32, 1], [0.68, 1], [0.85, 0]]) { const s = ((i + q) * L) / m; P.push([a[0] + t[0] * s + n[0] * g * h, a[1] + t[1] * s + n[1] * g * h]); } };
  const A = [l / 2, w / 2]; bok([-A[0], -A[1]], [A[0], -A[1]]); bok([A[0], -A[1]], [A[0], A[1]]); bok([A[0], A[1]], [-A[0], A[1]]); bok([-A[0], A[1]], [-A[0], -A[1]]);
  const E = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(([a, b]) => new THREE.Vector2(a, -b))), { depth: y1 - y0, bevelEnabled: false }).rotateX(-PI / 2).translate(0, y0, 0); if (!c2) return paint(E, ...c);
  const B = E.index ? E.toNonIndexed() : E, q = B.attributes.position, n = B.attributes.normal, w1 = [[], []], w2 = [[], []]; for (let i = 0; i < q.count; i += 3) { const wypukla = [0, 1, 2].every((k) => Math.max(Math.abs(q.getX(i + k)) - l / 2, Math.abs(q.getZ(i + k)) - w / 2) > -g * 0.1), T = wypukla || Math.abs(n.getY(i)) > 0.5 ? w1 : w2; for (let k = i; k < i + 3; k++) { T[0].push(q.getX(k), q.getY(k), q.getZ(k)); T[1].push(n.getX(k), n.getY(k), n.getZ(k)); } }
  return [[w1, c], [w2, c2]].map(([[p, m], k]) => { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(m, 3)); return paint(G, ...k); });
};
export const rama = (G, l, w, h, c) => { for (const x of [-1, 1]) for (const z of [-1, 1]) { G.push(klocek(0.12, h, 0.12, x * (l / 2 - 0.06), h / 2, z * (w / 2 - 0.06), c, 0.012, 1)); for (const y of [0.06, h - 0.06]) G.push(klocek(0.18, 0.12, 0.16, x * (l / 2 - 0.085), y, z * (w / 2 - 0.075), M.ciemny, 0.014, 1)); } for (const y of [0.09, h - 0.07]) { for (const z of [-1, 1]) G.push(klocek(l - 0.3, 0.13, 0.07, 0, y, z * (w / 2 - 0.035), c, 0.012, 1)); for (const x of [-1, 1]) G.push(klocek(0.07, 0.13, w - 0.3, x * (l / 2 - 0.035), y, 0, c, 0.012, 1)); } };

// Kontener magazynowy 6 × 2,4 × 2,6 m, drzwi w +x.
export function magazyn(G, d, l = 6, w = 2.4, h = 2.6, c = mat('lakier', '#2f5f8f'), sciana = c, rowek = null, znak = 'magazyn') {
  rama(G, l, w, h, c); G.push(falista(l - 0.16, w - 0.16, 0.14, h - 0.08, sciana, 0.28, 0.035, rowek), deska(l - 0.1, 0.02, w - 0.1, 0, h - 0.05, 0, sciana));
  const x = l / 2 - 0.05; for (const s of [-1, 1]) { G.push(klocek(0.05, h - 0.32, w / 2 - 0.16, x, h / 2, s * (w / 4 - 0.02), c, 0.01, 1)); for (const q of [0.22, 0.42]) { const z = s * (q * w); G.push(rura([[x + 0.055, 0.2, z], [x + 0.055, h - 0.2, z]], 0.018, M.ocynk, 0, 8)); for (const y of [0.32, 0.9, 1.75, h - 0.34]) G.push(klocek(0.05, 0.06, 0.08, x + 0.045, y, z, M.ocynk, 0.008, 1)); G.push(klocek(0.025, 0.04, 0.3, x + 0.075, 1.12, z - s * 0.12, M.ocynk, 0.006, 1)); } for (const y of [0.4, 0.95, 1.6, 2.2]) G.push(klocek(0.06, 0.14, 0.05, x + 0.02, y, s * (w / 2 - 0.13), c, 0.01, 1)); }
  G.push(klocek(0.05, 0.09, 0.07, x + 0.09, 1.04, 0.33, mat('stal', '#b08a34'), 0.012, 1)); d.add([x + 0.026, 1.48, -0.32 * w], minus(Z), Y, 0.42, 0.142, znak); d.add([x + 0.026, 2.1, 0.32 * w], minus(Z), Y, 0.44, 0.0715, 'kontener');
  for (const s of [-1, 1]) { const z = s * (w / 2 - 0.041), r = s > 0 ? X : minus(X); if (sciana === c) d.add([s * 1.75, h - 0.36, z], r, Y, 1.5, 0.24, 'kontener'); for (const q of [-l / 4, l / 4]) d.add([q, 0.55, z + s * 0.001], r, Y, l / 2 - 0.1, 0.8, 'brud'); d.add([-s * 1.2, 1.4, z + s * 0.001], r, Y, 1.6, 0.4, 'rysy'); }
}
// Części kontenera biurowego; z = lico ściany, przód w +z.
const SZYBA = mat('lakier', '#1c3850');
export const drzwi = (G, d, x, z, R, c = BIALA, { szyba = true, y = 0, w = 0.98 } = {}) => {
  G.push(klocek(w, 2.08, 0.05, x, y + 1.2, z, R, 0.012, 1), klocek(w - 0.12, 1.98, 0.03, x, y + 1.17, z + 0.018, c, 0.01, 1), rura([[x + w / 2 - 0.15, y + 1.12, z + 0.03], [x + w / 2 - 0.15, y + 1.12, z + 0.08], [x + w / 2 - 0.27, y + 1.12, z + 0.08]], 0.011, M.stal, 0.02, 8), klocek(0.05, 0.2, 0.02, x + w / 2 - 0.14, y + 1.1, z + 0.034, M.stal, 0.006, 1), klocek(0.24, 0.1, 0.1, x, y + 2.33, z + 0.05, M.czarny, 0.03, 1));
  if (szyba) { G.push(klocek(0.46, 0.5, 0.02, x, y + 1.66, z + 0.028, SZYBA, 0.01, 1)); d.add([x, y + 1.66, z + 0.0385], X, Y, 0.44, 0.48, 'drzwi'); } d.add([x, y + 2.29, z + 0.101], X, Y, 0.18, 0.05, [1906, 1670, 12, 12], 1.6);
};
export const klima = (G, x, y, z) => { G.push(klocek(0.8, 0.56, 0.3, x, y, z + 0.13, BIALA, 0.03), krazek(0.21, 0.02, x - 0.12, y, z + 0.28, M.ciemny, 'z', 20)); for (let i = 1; i < 4; i++) G.push(paint(new THREE.TorusGeometry(i * 0.055, 0.004, 5, 18).translate(x - 0.12, y, z + 0.303), ...BIALA)); G.push(rura([[x + 0.27, y - 0.2, z + 0.02], [x + 0.27, 0.12, z + 0.02]], 0.022, BIALA, 0, 6)); };
// Kontener biurowy 6 × 2,4 × 2,5 m, wejście i okna w +z.
function biuro(G, d, l = 6, w = 2.4, h = 2.5) {
  const c = mat('lakier', '#c9cbca'), R = mat('lakier', '#5c6468'), z = w / 2 - 0.05; rama(G, l, w, h, R); G.push(klocek(l - 0.18, h - 0.2, w - 0.12, 0, h / 2, 0, c, 0.01, 1), klocek(l + 0.06, 0.05, w + 0.06, 0, h + 0.02, 0, R, 0.012, 1));
  for (let x = -2.4; x < 2.6; x += 0.6) for (const s of [-1, 1]) G.push(deska(0.012, h - 0.34, 0.006, x, h / 2, s * (z - 0.007), mat('lakier', '#a3a6a5')));
  for (const x of [-1.75, 1.95]) { G.push(klocek(1.24, 0.98, 0.05, x, 1.46, z, BIALA, 0.012, 1), klocek(1.08, 0.82, 0.03, x, 1.46, z + 0.014, SZYBA, 0.006, 1), klocek(0.05, 0.84, 0.03, x, 1.46, z + 0.022, BIALA, 0.006, 1), klocek(1.32, 0.03, 0.12, x, 0.95, z + 0.05, M.jasna, 0.006, 1)); d.add([x, 1.46, z + 0.0295], X, Y, 1.06, 0.8, 'drzwi'); for (let i = 0; i < 6; i++) G.push(deska(0.48, 0.02, 0.006, x - 0.28, 1.83 - i * 0.05, z + 0.031, BIALA)); }
  // Drzwi z klamką i samozamykaczem, lampa, stopnie z kraty, klimatyzator i rynna.
  drzwi(G, d, 0.1, z, R);
  for (let i = 0; i < 2; i++) { G.push(klocek(1.1, 0.035, 0.3, 0.1, 0.1 + (1 - i) * 0.1, z + 0.2 + i * 0.3, M.ocynk, 0.006, 1)); for (const s of [-1, 1]) G.push(deska(0.03, 0.2, 0.3, 0.1 + s * 0.53, 0.1 - i * 0.02, z + 0.2 + i * 0.3, M.ocynk)); } G.push(rura([[0.7, 0.05, z + 0.5], [0.7, 0.98, z + 0.5], [0.7, 1.1, z + 0.1]], 0.02, ZOLTY, 0.08, 8));
  klima(G, -0.72, 2.0, z); G.push(rura([[l / 2 - 0.2, h, z + 0.08], [l / 2 - 0.2, 0.1, z + 0.08]], 0.035, R, 0, 8));
  d.add([1.95, 2.14, z + 0.0005], X, Y, 1.0, 0.3, 'biuro'); tablica(G, d, -2.62, 1.45, 0.4, 0.26, 'teren', z); for (const q of [-1.5, 1.5]) d.add([q, 0.42, z + 0.001], X, Y, 2.9, 0.55, 'brud'); for (const s of [-1, 1]) d.add([s * (l / 2 - 0.089), 0.5, 0], [0, 0, -s], Y, 2.1, 0.7, 'brud');
}
// ---------- osiem kontenerów w dwóch piętrach, z galerią i schodami ----------
export const BLACHA = mat('lakier', '#d3d6d4'), ROWEK = mat('lakier', '#aeb4b2'), SREDNIA = mat('lakier', '#c2c7c5'), RAMA = mat('lakier', '#c3c7c5'), NIEB = mat('lakier', '#1f5fa8'), LAMELA = mat('lakier', '#b4b9b8'), DACH = mat('blacha', '#a9aeac'), PODEST = mat('ocynk', '#7f8587');
// Okno w niebieskiej ramie: szyba w głębi, słupek, parapet; roleta = opuszczona część, zaluzja = to samo w środku, krata na parterze.
export const okno = (G, d, x, y, w, h, z, { c = NIEB, roleta = 0, zaluzja = 0, krata = false, slupek = w > 0.9 } = {}) => {
  for (const s of [-1, 1]) G.push(klocek(0.075, h + 0.15, 0.075, x + s * (w / 2 + 0.037), y, z + 0.02, c, 0.01, 1), klocek(w + 0.02, 0.075, 0.075, x, y + s * (h / 2 + 0.037), z + 0.02, c, 0.01, 1));
  G.push(deska(w, h, 0.02, x, y, z + 0.012, SZYBA), klocek(w + 0.24, 0.025, 0.13, x, y - h / 2 - 0.09, z + 0.06, M.jasna, 0.006, 1)); if (slupek) G.push(klocek(0.055, h, 0.05, x, y, z + 0.026, c, 0.008, 1)); d.add([x, y, z + 0.0235], X, Y, w, h, 'drzwi');
  const listwy = (ile, krok, gl, g, k) => { const n = Math.floor((h * ile) / krok); for (let i = 0; i < n; i++) G.push(deska(w - 0.02, krok - g, 0.012, x, y + h / 2 - (i + 0.5) * krok, z + gl, k)); };
  if (zaluzja) listwy(zaluzja, 0.045, 0.024, 0.012, LAMELA); if (roleta) { G.push(klocek(w + 0.17, 0.17, 0.15, x, y + h / 2 + 0.12, z + 0.07, RAMA, 0.014, 1)); listwy(roleta, 0.055, 0.05, 0.006, LAMELA); }
  if (krata) { for (const q of [-0.36, 0.36]) G.push(deska(w + 0.12, 0.02, 0.012, x, y + q * h, z + 0.085, M.ciemny)); const n = Math.round(w / 0.13); for (let i = 0; i <= n; i++) G.push(deska(0.014, h + 0.08, 0.014, x - w / 2 + (i * w) / n, y, z + 0.09, M.ciemny)); }
};
export const kratka = (G, x, y, z) => { G.push(klocek(0.36, 0.26, 0.03, x, y, z + 0.012, RAMA, 0.008, 1)); for (let i = 0; i < 5; i++) G.push(deska(0.3, 0.018, 0.02, x, y - 0.08 + i * 0.04, z + 0.03, M.ciemny)); };
export const napis = (G, d, x, y, z, pole, w = 0.42, h = 0.233) => tablica(G, d, x, y, w, h, pole, z);
// Fronty według miejsca „piętro, numer”: x w osiach kontenera. Okna: [x, y, szer., wys., opcje], drzwi: [x, opcje].
const FRONTY = {
  '0,1': { okna: [[0.85, 1.42, 1.5, 0.95, { krata: true, zaluzja: 0.45 }]], drzwi: [[-1.4, {}]], klima: [-0.42, 2.02], znak: [-0.55, 1.36, 'biuro', 0.56, 0.187] },
  '0,2': { okna: [[-1.45, 1.86, 0.66, 0.42, { krata: true }], [1.45, 1.86, 0.66, 0.42, { krata: true }]], drzwi: [[0, { szyba: false, c: NIEB }]], znak: [0.82, 1.5, 'szatnia'], kratka: [1.45, 0.55] },
  '0,3': { okna: [[0, 1.92, 0.5, 0.36, { krata: true }]], drzwi: [[-1.3, { szyba: false, w: 0.88 }], [1.3, { szyba: false, w: 0.88 }]], znak: [0, 1.38, 'toaleta'], kratka: [0, 0.5] },
  '1,0': { okna: [[1.0, 1.42, 1.3, 0.95, { roleta: 0.35 }]], drzwi: [[-0.62, {}]], znak: [-1.5, 1.52, 'kierownik'] },
  '1,1': { okna: [[-1.0, 1.42, 1.4, 0.95, { zaluzja: 0.8, c: BIALA }]], drzwi: [[1.2, { c: BIALA }]], znak: [0.32, 1.52, 'jadalnia'], rama: NIEB },
  '1,2': { okna: [[1.05, 1.42, 1.4, 0.95, { roleta: 1 }], [-1.55, 1.7, 0.62, 0.5, {}]], drzwi: [[-0.5, { c: NIEB, szyba: false }]] },
  '1,3': { okna: [[0.7, 1.42, 1.9, 0.95, { zaluzja: 0.25 }]], drzwi: [[-1.35, {}]] },
};
// Tyły: okna i osprzęt widziane znad parkanu, od strony Pałacu.
const TYLY = { '0,0': {}, '0,1': { kratka: [1.2, 2.0] }, '0,2': { okna: [[0, 1.86, 0.66, 0.42, { krata: true }]] }, '0,3': { kratka: [-1.2, 2.0] }, '1,0': { okna: [[-0.8, 1.45, 1.2, 0.9, { zaluzja: 0.6 }]], klima: [1.1, 1.5] }, '1,1': { okna: [[0, 1.45, 1.4, 0.9, { c: BIALA }]] }, '1,2': { okna: [[0.9, 1.45, 1.2, 0.9, { roleta: 0.6 }]], kratka: [-1.2, 1.9] }, '1,3': { okna: [[-0.9, 1.45, 1.0, 0.9, { zaluzja: 0.3 }]], klima: [0.9, 1.5] } };
const sciana = (G, d, q, z, l, f, los1) => {
  for (const o of q.okna ?? []) okno(G, d, ...o.slice(0, 4), z, o[4]); for (const [x, o] of q.drzwi ?? []) { drzwi(G, d, x, z, q.rama ?? NIEB, o.c, o); if (!f) G.push(klocek(1.1, 0.14, 0.42, x, 0.07, z + 0.3, PODEST, 0.012, 1)); }
  if (q.klima) klima(G, ...q.klima, z); if (q.znak) napis(G, d, q.znak[0], q.znak[1], z, ...q.znak.slice(2)); if (q.kratka) kratka(G, ...q.kratka, z); for (const s of [-1, 1]) d.add([(s * l) / 4, f ? 0.4 : 0.5, z + 0.0015], X, Y, l / 2 - 0.1, f ? 0.44 : 0.7, 'brud'); if (los1 > 0.4) d.add([(los1 - 0.7) * l * 0.6, 1.0, z + 0.002], X, Y, 1.3, 0.33, 'rysy');
};
// Pochyła belka w płaszczyźnie (x, y); koniec oparty o ziemię jest ścięty na y = 0.
export const skos = (G, a, b, h, t, z, c) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.BoxGeometry(L, h, t).rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0); G.push(paint(g, ...c)); };
// Galeria i schody we wspólnych osiach bloku (KONTENERY): x wzdłuż, z od środka kontenerów na zewnątrz.
export function galeria(G, d, K = KONTENERY) {
  const { pietro: P, galeria: [z0, z1], schody: { x: [a, b, e], z: [, z3] }, slupki } = K, L = ((K.n ?? 4) * K.krok) / 2 - 0.02, pl = Math.round((2 * L) / 1.1), zm = (z0 + z1) / 2, zs = z1 + 0.03, r = 0.021, kol = (x, z, y0, y1) => G.push(klocek(0.05, y1 - y0, 0.05, x, (y0 + y1) / 2, z, M.ocynk, 0.006, 1));
  for (const z of [z0 + 0.04, z1 - 0.04]) G.push(klocek(2 * L, 0.15, 0.06, 0, P - 0.115, z, M.ocynk, 0.008, 1)); for (let i = 0; i < pl; i++) { const D = (2 * L) / pl, x = -L + (i + 0.5) * D; G.push(klocek(D - 0.012, 0.04, z1 - z0, x, P - 0.02, zm, PODEST, 0.006, 1), deska(0.05, 0.09, z1 - z0 - 0.12, x - D / 2, P - 0.09, zm, M.ocynk)); for (const s of [-1, 1]) G.push(deska(D - 0.14, 0.004, 0.02, x, P + 0.001, zm + s * 0.28, M.ocynk)); }
  for (const x of slupki) { G.push(klocek(0.09, P - 0.19, 0.09, x, (P - 0.19) / 2, z1 - 0.05, M.ocynk, 0.01, 1), klocek(0.22, 0.02, 0.22, x, 0.01, z1 - 0.05, M.ocynk, 0.004, 1)); for (const s of [-1, 1]) G.push(krazek(0.014, 0.02, x + s * 0.075, 0.02, z1 + 0.025, M.stal, 'y', 6)); } for (const x of slupki) for (const s of [-1, 1]) if (Math.abs(x + s * 0.5) < L) skos(G, [x + s * 0.03, P - 0.72], [x + s * 0.5, P - 0.2], 0.045, 0.03, z1 - 0.05, M.ocynk); // zastrzały pod belką, powyżej drzwi
  // Balustrada: pochwyt, poprzeczka i bortnica; przerwa przy podeście schodów.
  const plot = (p, q) => { const D = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(D / 1.15)), wzdluz = Math.abs(q[0] - p[0]) > 0.1; for (const [y, k] of [[1.1, ZOLTY], [0.56, M.ocynk]]) G.push(rura([[p[0], P + y, p[1]], [q[0], P + y, q[1]]], r, k, 0, 8)); G.push(deska(wzdluz ? D : 0.012, 0.14, wzdluz ? 0.012 : D, (p[0] + q[0]) / 2, P + 0.08, (p[1] + q[1]) / 2, ZOLTY)); for (let i = 0; i <= n; i++) kol(p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n, P - 0.16, P + 1.09); };
  plot([-L, z1], [a, z1]); plot([b, z1], [L, z1]); for (const s of [-1, 1]) plot([s * L, z0], [s * L, z1]);
  // Podest, bieg z 12 stopniami, policzki, poręcze i betonowa płyta u dołu.
  G.push(klocek(b - a, 0.04, z3 - z1, (a + b) / 2, P - 0.02, (z1 + z3) / 2, PODEST, 0.006, 1)); for (const x of [a, b]) G.push(deska(0.05, 0.12, z3 - z1, x, P - 0.1, (z1 + z3) / 2, M.ocynk)); plot([a, zs], [a, z3]); plot([a, z3], [b, z3]); for (const x of [a + 0.05, b - 0.05]) G.push(klocek(0.08, P - 0.1, 0.08, x, (P - 0.1) / 2, z3 - 0.04, M.ocynk, 0.01, 1), klocek(0.2, 0.02, 0.2, x, 0.01, z3 - 0.04, M.ocynk, 0.004, 1));
  const n = 12, bieg = (e - b) / n; for (let k = 0; k < n; k++) { const x = e - (k + 0.5) * bieg, y = ((k + 1) * P) / 13; G.push(klocek(bieg + 0.02, 0.035, z3 - z1 - 0.1, x, y - 0.018, (z1 + z3) / 2, PODEST, 0.006, 1)); G.push(deska(0.03, 0.006, z3 - z1 - 0.1, x + bieg / 2 - 0.01, y + 0.002, (z1 + z3) / 2, ZOLTY)); }
  for (const z of [zs, z3 - 0.02]) { skos(G, [e + 0.05, 0.02], [b, P - 0.08], 0.2, 0.025, z, M.ocynk); for (const [y, k] of [[1.0, ZOLTY], [0.52, M.ocynk]]) G.push(rura([[e + 0.02, y + 0.1, z], [b, P + y + 0.1, z]], r, k, 0, 8)); for (let k = 0; k < 4; k++) { const x = e - 0.05 - k * 0.98, y = ((e - x) / (e - b)) * P; kol(x, z, y, y + 1.1); } }
  G.push(klocek(1.1, 0.05, z3 - z1 + 0.2, e + 0.35, 0.025, (z1 + z3) / 2, BETON, 0.012, 1));
}
// Baner, znaki i prąd na galerii przy teatrze.
function osprzet(G, d) {
  const { pietro: P, galeria: [z0, z1] } = KONTENERY; d.add([-2.2, P + 0.62, z1 + 0.027], X, Y, 1.42, 0.92, 'firma'); G.push(deska(1.46, 0.96, 0.008, -2.2, P + 0.62, z1 + 0.022, BIALA)); napis(G, d, 5.6, P + 0.62, z1 + 0.022, 'kask', 0.8, 0.273);
  // Skrzynka z prądem przy słupku i peszel do kontenerów.
  G.push(klocek(0.42, 0.6, 0.2, -4.4, 1.25, z1 - 0.2, NIEB, 0.02), klocek(0.36, 0.54, 0.012, -4.4, 1.25, z1 - 0.094, NIEB, 0.008, 1), krazek(0.018, 0.012, -4.26, 1.25, z1 - 0.088, M.jasna, 'z', 10), rura([[-4.4, 1.55, z1 - 0.2], [-4.4, 2.36, z1 - 0.2], [-4.4, 2.36, z0 + 0.02]], 0.02, M.czarny, 0.06, 8), rura([[-8.5, 2.38, z0 + 0.02], [4.3, 2.38, z0 + 0.02]], 0.018, M.czarny, 0, 6)); d.add([-4.4, 1.3, z1 - 0.0875], X, Y, 0.17, 0.113, 'numer');
}
// Prostsza wersja na dalszy plan: te same miejsca okien i drzwi, po jednej płycie na sztukę.
export function prosty(G, { l, w, h }, x, y, F, T, R, c = SREDNIA) {
  G.push(deska(l - 0.14, h, w - 0.14, x, y + h / 2, 0, c)); for (const s of [-1, 1]) { for (const t of [-1, 1]) G.push(deska(0.13, h, 0.13, x + s * (l / 2 - 0.065), y + h / 2, t * (w / 2 - 0.065), R)); for (const yy of [0.08, h - 0.07]) G.push(deska(l - 0.26, 0.14, 0.09, x, y + yy, s * (w / 2 - 0.045), R)); }
  for (const [q, s] of [[F, 1], [T, -1]]) { for (const [u, v, a1, b1, o] of q?.okna ?? []) G.push(deska(a1 + 0.15, b1 + 0.15, 0.03, x + s * u, y + v, s * (w / 2 - 0.05), o.c ?? NIEB), deska(a1, b1, 0.03, x + s * u, y + v, s * (w / 2 - 0.042), o.roleta === 1 ? LAMELA : SZYBA)); for (const [u, o] of q?.drzwi ?? []) G.push(deska(0.98, 2.08, 0.03, x + s * u, y + 1.2, s * (w / 2 - 0.05), q.rama ?? NIEB), deska(0.82, 1.94, 0.03, x + s * u, y + 1.17, s * (w / 2 - 0.042), o.c ?? BIALA)); }
}
export function prostaGaleria(G, K = KONTENERY) {
  const { pietro: P, galeria: [z0, z1], schody: { x: [a, b, e], z: [, z3] }, slupki } = K, L = ((K.n ?? 4) * K.krok) / 2 - 0.02;
  G.push(deska(2 * L, 0.18, z1 - z0, 0, P - 0.09, (z0 + z1) / 2, PODEST), deska(b - a, 0.12, z3 - z1, (a + b) / 2, P - 0.06, (z1 + z3) / 2, PODEST)); for (const [y, k] of [[1.1, ZOLTY], [0.56, M.ocynk], [0.08, ZOLTY]]) for (const [p, q] of [[-L, a], [b, L]]) G.push(deska(q - p, y < 0.1 ? 0.14 : 0.045, 0.045, (p + q) / 2, P + y, z1, k)); for (const x of slupki) G.push(deska(0.09, P + 1.05, 0.09, x, (P + 1.05) / 2, z1 - 0.05, M.ocynk));
  for (const z of [z1 + 0.03, z3 - 0.02]) skos(G, [e, 0.05], [b, P - 0.08], 0.22, 0.05, z, M.ocynk); skos(G, [e, 0.12], [b, P - 0.1], 0.04, z3 - z1 - 0.1, (z1 + z3) / 2, PODEST); skos(G, [e, 1.1], [b, P + 1.1], 0.045, 0.045, z3 - 0.02, ZOLTY);
}
function zDaleka(G) {
  const { pietro: P, galeria: [, z1], krok } = KONTENERY; for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) { const k = `${f},${i}`; prosty(G, KONTENERY, (1.5 - i) * krok, f * P, FRONTY[k], TYLY[k], FRONTY[k]?.rama ?? (f || i ? RAMA : NIEB)); }
  prostaGaleria(G); G.push(deska(1.46, 0.96, 0.02, -2.2, P + 0.62, z1 + 0.03, BIALA));
}
// Jeden kontener mieszkalny: korpus, front (+z), tył i krótkie boki (lewy = −x). wstaw(kąt, fn) ustawia osie, f = piętro, z = [ziarno frontu, ziarno tyłu].
export function kontener(wstaw, { l, w, h }, { R = RAMA, c = BLACHA, c2 = ROWEK, dach = DACH, front, tyl, lewy, prawy, f = 0, z = [0, 0] }) {
  const zw = w / 2 - 0.095, zl = l / 2 - 0.095;
  wstaw(0, (G, d) => { rama(G, l, w, h, R); G.push(falista(l - 0.2, w - 0.2, 0.15, h - 0.12, c, 0.2, 0.02, c2), deska(l - 0.08, 0.03, w - 0.08, 0, h - 0.03, 0, dach)); if (f) { for (let q = -3; q <= 3; q++) G.push(klocek(0.06, 0.03, w - 0.2, q * 0.6, h, 0, dach, 0.008, 1)); } G.push(rura([[l / 2 - 0.16, h - 0.1, w / 2 + 0.02], [l / 2 - 0.16, 0.05, w / 2 + 0.02]], 0.03, BIALA, 0, 8)); sciana(G, d, front, zw, l, f, los(z[0])); });
  wstaw(180, (G, d) => { sciana(G, d, tyl, zw, l, f, los(z[1])); G.push(rura([[-l / 2 + 0.16, h - 0.1, w / 2 + 0.02], [-l / 2 + 0.16, 0.05, w / 2 + 0.02]], 0.03, BIALA, 0, 8)); });
  if (prawy) wstaw(-90, (G, d) => sciana(G, d, prawy, zl, w, f, 0.8)); if (lewy) wstaw(90, (G, d) => sciana(G, d, lewy, zl, w, f, 0.6));
}
export function kontenery() {
  const S = new Zestaw(), D = new Zestaw(), { krok, l, w, h, pietro } = KONTENERY, A = 70 - 90, wstaw = (Q, x, k, fn, y = 0) => { const [a, b] = przyKontenerach(x, 0); Q.dodaj(a, b, A + k, fn, y); };
  for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) {
    const x = (1.5 - i) * krok, y = f * pietro, k = `${f},${i}`, front = FRONTY[k]; if (!front) { wstaw(S, x, 0, (G, d) => magazyn(G, d, l, w, h, NIEB, BLACHA, ROWEK), y); continue; }
    kontener((kat, fn) => wstaw(S, x, kat, fn, y), KONTENERY, { R: front.rama, front, tyl: TYLY[k], f, z: [i * 3 + f, i * 5 + f + 2],
      prawy: i === 0 && { okna: [[-0.35, 1.45, 0.9, 0.9, { roleta: 0.5, slupek: false }]], kratka: [0.75, 2.1] }, lewy: i === 3 && (f ? { okna: [[0.4, 1.45, 0.9, 0.9, { zaluzja: 0.5, slupek: false }]], klima: [-0.62, 1.5] } : { znak: [0, 1.5, 'teren', 0.75, 0.494], kratka: [0.7, 2.1] }) });
  }
  wstaw(S, 0, 0, (G, d) => { galeria(G, d); osprzet(G, d); }); wstaw(D, 0, 0, zDaleka); return S.siatki('kontenery budowy', 90, 70, D);
}

// Czerwony szalunek słupa: płyty w ramach, obejmy z klinami i dwie podpory.
function szalunek(G, d, i) {
  const c = mat('lakier', '#a8241b'), h = 2.6; G.push(deska(0.6, h, 0.6, 0, h / 2, 0, mat('lakier', '#7d1b15'))); for (const s of [-1, 1]) for (const t of [-1, 1]) G.push(klocek(0.07, h, 0.07, s * 0.3, h / 2, t * 0.3, c, 0.01, 1));
  for (let y = 0.3; y < h; y += 0.5) { for (const s of [-1, 1]) G.push(deska(0.86, 0.09, 0.05, 0, y, s * 0.345, c), deska(0.05, 0.09, 0.86, s * 0.345, y, 0, c), krazek(0.035, 0.07, s * 0.4, y, 0.345, M.ocynk, 'z', 6), krazek(0.035, 0.07, -s * 0.4, y, -0.345, M.ocynk, '-z', 6)); }
  const a = i * 1.7; for (const q of [a, a + PI / 2]) G.push(rura([[Math.cos(q) * 0.36, 1.85, Math.sin(q) * 0.36], [Math.cos(q) * 1.35, 0.03, Math.sin(q) * 1.35]], 0.03, ZOLTY, 0, 8), klocek(0.16, 0.02, 0.16, Math.cos(q) * 1.35, 0.012, Math.sin(q) * 1.35, M.ocynk, 0.004, 1)); d.add([0, 1.05, 0.3005], X, Y, 0.52, 1.6, 'brud');
}
// Paleta z ładunkiem: n × m × k sztuk, taśma spinająca.
export function paleta(G, i, n, m, k, [a, h, b], c) {
  for (const z of [-0.36, 0, 0.36]) G.push(deska(1.16, 0.022, 0.1, 0, 0.011, z, DREWNO), deska(1.16, 0.08, 0.09, 0, 0.062, z, DREWNO)); for (let q = 0; q < 5; q++) G.push(deska(0.14, 0.022, 0.8, -0.5 + q * 0.25, 0.113, 0, DREWNO));
  for (let y = 0; y < k; y++) for (let x = 0; x < n; x++) for (let z = 0; z < m; z++) { const s = i * 97 + y * 31 + x * 7 + z; if ((y === k - 1 && los(s) > 0.72) || (y < k - 2 && x && x < n - 1 && z && z < m - 1)) continue; G.push(deska(a - 0.008, h - 0.005, b - 0.008, (x - (n - 1) / 2) * a + (los(s + 3) - 0.5) * 0.012, 0.126 + (y + 0.5) * h, (z - (m - 1) / 2) * b + (los(s + 5) - 0.5) * 0.012, c)); }
  for (const x of [-0.3, 0.3]) for (const s of [-1, 1]) G.push(deska(0.016, (k - 1) * h, 0.004, x, 0.126 + ((k - 1) * h) / 2, s * ((m * b) / 2 + 0.004), M.czarny));
}

// Zaplecze: miejsca w osiach trybuny (T z plac-centralny.js), kąt brył 70° jak cały plac. `slupy` to pola szalunków.
export function zaplecze(T, slupy) {
  const S = new Zestaw(), na = (u, v, k, fn) => { const [x, z] = T.world(u, v); S.dodaj(x, z, 70 + k, fn); };
  na(-71, 41, 192, koparka); na(-138, 20, 0, (G, d) => magazyn(G, d)); na(-122, 45.5, 0, (G, d) => biuro(G, d)); slupy.forEach(([u, v], i) => na(u, v, 0, (G, d) => szalunek(G, d, i)));
  for (let i = 0; i < 3; i++) na(-59.7 + i * 1.25, 33 + los(i) * 0.1, los(i + 4) * 6 - 3, (G) => paleta(G, i, 4, 5, 5 - (i === 2), [0.28, 0.14, 0.17], mat('cegla', '#8b3d2a'))); for (let i = 0; i < 8; i++) na(-135 + (i % 4) * 1.4, -8.6 + (i >> 2) * 1.15, los(i + 9) * 5 - 2.5, (G) => paleta(G, i + 5, 2, 3, i % 3 ? 5 : 4, [0.58, 0.24, 0.27], mat('lany', '#a19e96')));
  na(-134, 0, 0, (G) => { for (let y = 0; y < 7; y++) { for (const x of [-1.8, 0, 1.8]) G.push(deska(0.08, 0.05, 1.5, x, 0.03 + y * 0.125, 0, DREWNO)); for (let k = 0; k < 7; k++) if (y < 6 || k > 2) G.push(deska(4.7 + los(y * 9 + k) * 0.4, 0.045, 0.19, (los(y * 5 + k) - 0.5) * 0.25, 0.092 + y * 0.125, -0.63 + k * 0.21, DREWNO)); } });
  return { S, gotowe: () => [...S.siatki('zaplecze budowy', 170), ...kontenery()] };
}
export const znakWykopu = (S, x, z, kat) => S.dodaj(x, z, kat, (G, d) => { G.push(klocek(0.94, 0.29, 0.012, 0, 0.76, 0.03, M.jasna, 0.004, 1)); d.add([0, 0.76, 0.0365], X, Y, 0.92, 0.27, 'ostroznie'); });
