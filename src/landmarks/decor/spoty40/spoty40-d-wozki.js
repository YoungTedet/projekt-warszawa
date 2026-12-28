// Wózki pod marketem (9): wiata „Bożenka” z niskimi rurkami torów, blat na skrzynkach po oranżadzie i rzeczy zgubione przez klientów. Wymiary: ../../spoty40/d.js.
import * as THREE from 'three';
import { WOZKI } from '../../spoty40/d.js';
import { los, tuba, lukiem, faz, rama, sruba, wstega } from './spoty40-a-narzedzia.js';
import { uchwyt } from './spoty40-c-narzedzia.js';
import { plama } from './spoty40-d-narzedzia.js';
import { Druk, POLE } from './spoty40-d-druk.js';

const { rurka: R, najazd: N } = WOZKI, GORA = [0, 1, 0], CYNK = 0xb4babd, CZERW = 0xb9221c;
let szklo = null; const poliweglan = () => (szklo ??= new THREE.MeshLambertMaterial({ color: 0xb9d3d8, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }));

export const WOZKI_RYSUNKI = {
  // Trzy tory z rurek; dwie przednie to krawędzie do ślizgu. Dach z poliwęglanu wisi na tylnych słupach.
  wiataNaWozki(q, d, p, m) {
    const D = new Druk(), r = 0.024, u1 = R.u, tyl = -1.85, H = 2.22;
    for (const v of [0, -R.tor]) { // rurka z zagiętymi końcami, stopkami i środkową nogą
      m.as = 'ocynk'; const y = R.h - r, g = 0.12, P = [[-u1 - g, 0.012, v, r], [-u1 - g, y - g, v, r], ...lukiem([-u1, y - g, v], [1, 0, 0], GORA, g, Math.PI, Math.PI / 2, r, 5), ...lukiem([u1, y - g, v], [1, 0, 0], GORA, g, Math.PI / 2, 0, r, 5), [u1 + g, 0.012, v, r]]; tuba(m, P, 10, CYNK); tuba(m, [[0.1, 0.012, v, r * 0.9], [0.1, y, v, r * 0.9]], 8, CYNK);
      for (const u of [-u1 - g, 0.1, u1 + g]) { faz(m, u - 0.07, u + 0.07, v - 0.07, v + 0.07, 0, 0.012, 0x9aa1a4, { r: 0.004 }); for (const s of [-1, 1]) sruba(m, [u + s * 0.048, 0.012, v + s * 0.048], GORA, 0.009, 0x7c8386, { pod: false }); }
      // wytarty grzbiet po deskach i czarne ślady kółek
      m.as = 'stal'; for (let i = 0; i < 5; i++) { const a = -1.9 + i * 0.75 + los(i + v * 9) * 0.3, b = a + 0.35 + los(i * 3 + 2) * 0.35; m.face([[a, R.h + 0.0012, v - 0.009], [b, R.h + 0.0012, v - 0.009], [b, R.h + 0.0012, v + 0.009], [a, R.h + 0.0012, v + 0.009]], 0xd9dddf, GORA); }
    }
    // odbojnica w głębi torów
    m.as = 'lakier'; for (const v of [-0.48, -1.42]) { faz(m, u1 - 0.25, u1 - 0.13, v - 0.4, v + 0.4, 0, 0.1, 0xe0b21c, { r: 0.012 }); for (let i = 0; i < 4; i++) m.box(u1 - 0.2505, u1 - 0.1295, v - 0.34 + i * 0.2, v - 0.25 + i * 0.2, 0.012, 0.1006, 0x232528); }
    // słupy, belki, łukowe żebra
    m.as = 'lakier'; for (const u of [-u1 - 0.1, 0, u1 + 0.1]) {
      faz(m, u - 0.045, u + 0.045, tyl - 0.045, tyl + 0.045, 0.012, H + 0.02, CZERW, { r: 0.012 }); m.as = 'stal'; faz(m, u - 0.11, u + 0.11, tyl - 0.11, tyl + 0.11, 0, 0.014, 0x8b9194, { r: 0.004 }); for (const [a, b] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) sruba(m, [u + a * 0.08, 0.014, tyl + b * 0.08], GORA, 0.011, 0x7c8386, { pod: false });
      m.as = 'lakier'; const luk = (t) => [u, H + 0.34 * Math.sin(t * Math.PI * 0.62 + 0.12) - 0.04, tyl - 0.06 + t * 1.62]; tuba(m, Array.from({ length: 9 }, (_, i) => [...luk(i / 8), 0.026]), 8, CZERW, { kap: CZERW }); tuba(m, [[u, H - 0.5, tyl + 0.03, 0.017], [...luk(0.45), 0.017]], 7, CZERW);
    }
    const dach = (t) => [H + 0.34 * Math.sin(t * Math.PI * 0.62 + 0.12) - 0.008, tyl - 0.12 + t * 1.74], a0 = -u1 - 0.22, a1 = u1 + 0.22; m.as = 'ocynk'; for (const u of [a0, -u1 / 2, u1 / 2, a1]) for (let i = 0; i < 10; i++) { const [y0, v0] = dach(i / 10), [y1, v1] = dach((i + 1) / 10); m.face([[u - 0.016, y0 + 0.008, v0], [u + 0.016, y0 + 0.008, v0], [u + 0.016, y1 + 0.008, v1], [u - 0.016, y1 + 0.008, v1]], CYNK, [0, 1, 0]); }
    const g = new THREE.BufferGeometry(), P = [], K = [], I = []; for (let i = 0; i <= 10; i++) { const [y, v] = dach(i / 10); for (const u of [a0, a1]) { const [x, z] = m.world(u, v); P.push(x, y + m.y, z); K.push(0, 1, 0); } if (i) { const k = i * 2; I.push(k - 2, k, k - 1, k - 1, k, k + 1); } } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); const da = new THREE.Mesh(g, poliweglan()); da.name = 'druk daszek'; da.userData.lod = { at: 160, near: g, far: null };
    // tył: belki i ażurowa ścianka
    m.as = 'lakier'; for (const y of [0.42, 1.12, H - 0.04]) m.box(-u1 - 0.1, u1 + 0.1, tyl - 0.02, tyl + 0.02, y, y + 0.04, CZERW); m.as = 'ocynk'; for (let i = 0; i < 29; i++) { const u = -u1 + 0.03 + i * 0.1486; m.box(u - 0.006, u + 0.006, tyl - 0.006, tyl + 0.006, 0.46, 1.12, CYNK); }
    // szyld na czole dachu
    const [ys, vs] = dach(1), y0 = ys - 0.32, v0 = vs + 0.02; m.as = 'lakier'; faz(m, a0 + 0.03, a1 - 0.03, v0 - 0.03, v0 + 0.03, y0, y0 + 0.52, 0xf0c21a, { r: 0.012, spod: true }); D.daj(q, [[a0 + 0.05, y0 + 0.505, v0 + 0.0315], [a1 - 0.05, y0 + 0.505, v0 + 0.0315], [a1 - 0.05, y0 + 0.015, v0 + 0.0315], [a0 + 0.05, y0 + 0.015, v0 + 0.0315]], [0, 0, 1], POLE.wiata); m.as = 'stal'; for (const u of [-u1 - 0.1, 0, u1 + 0.1]) { tuba(m, [[u, dach(0.9)[0] - 0.03, dach(0.9)[1], 0.012], [u, y0 + 0.42, v0 - 0.02, 0.012]], 6, 0x8b9194); }
    // tablice na tylnej ściance
    for (const [u, w, h, y, f] of [[-1.45, 0.62, 0.62, 1.2, 'zwrot'], [1.5, 0.46, 0.62, 1.22, 'gazetka']]) { m.as = 'plastik'; faz(m, u - w / 2 - 0.02, u + w / 2 + 0.02, tyl + 0.024, tyl + 0.044, y - 0.02, y + h + 0.02, 0x2a2d30, { r: 0.006, spod: true }); D.daj(q, [[u - w / 2, y + h, tyl + 0.0455], [u + w / 2, y + h, tyl + 0.0455], [u + w / 2, y, tyl + 0.0455], [u - w / 2, y, tyl + 0.0455]], [0, 0, 1], POLE[f]); }
    // malowane na bruku tory z grotem i skrzynka z drobnymi na słupie
    m.as = 'olejne'; for (const v of [-0.48, -1.42]) { m.face([[-1.95, 0.0035, v - 0.05], [-1.3, 0.0035, v - 0.05], [-1.3, 0.0035, v + 0.05], [-1.95, 0.0035, v + 0.05]], 0xd8d4c6, GORA); m.face([[-1.3, 0.0035, v - 0.15], [-1.02, 0.0035, v], [-1.3, 0.0035, v + 0.15]], 0xd8d4c6, GORA); }
    m.as = 'plastik'; faz(m, -0.09, 0.09, tyl + 0.045, tyl + 0.13, 1.25, 1.5, 0x2a2d30, { r: 0.012, spod: true }); D.daj(q, [[-0.07, 1.47, tyl + 0.1315], [0.07, 1.47, tyl + 0.1315], [0.07, 1.37, tyl + 0.1315], [-0.07, 1.37, tyl + 0.1315]], [0, 0, 1], POLE.moneta); return [da, D.siatka('wiata', 170)];
  },
  // Blat ze sklejki oparty na skrzynkach po oranżadzie: z tyłu dwie warstwy, w połowie jedna.
  blatNaSkrzynkach(q, d, p, m) {
    const L = N.u1 - N.u0, a = L / 2, f = (u) => N.h * (u / L + 0.5), w = N.w, n = [-N.h, L, 0], l = Math.hypot(L, N.h), t = 0.018;
    for (const [i, v0, v1] of [[0, -w, -0.003], [1, 0.003, w]]) { const C = i ? [1.06, 1, 0.88] : [1.14, 1.06, 0.92], z = 0.12 + i * 0.44; d.quad(q, [[-a, 0.004, v0], [a, N.h, v0], [a, N.h, v1], [-a, 0.004, v1]], n, C, [0.02, z, 0.98, z + 0.4]); d.quad(q, [[-a, 0.002, v0], [a, N.h - t, v0], [a, N.h - t, v1], [-a, 0.002, v1]], n.map((x) => -x), [0.6, 0.52, 0.42], [0.02, z, 0.98, z + 0.4]); for (const [v, s] of [[v0, -1], [v1, 1]]) d.quad(q, [[-a, 0, v], [a, N.h - t, v], [a, N.h, v], [-a, 0.004, v]], [0, 0, s], [0.86, 0.7, 0.5]); d.quad(q, [[a, N.h - t, v0], [a, N.h - t, v1], [a, N.h, v1], [a, N.h, v0]], [1, 0, 0], [0.86, 0.7, 0.5]); }
    // taśma łącząca arkusze, ślady kółek, blaszany próg na dole
    const S = (u, v, h) => [u, f(u) + h, v]; m.as = 'plastik'; m.face([S(-a + 0.12, -0.035, 0.001), S(a - 0.02, -0.035, 0.001), S(a - 0.02, 0.035, 0.001), S(-a + 0.12, 0.035, 0.001)], 0xc9c4b2, n); m.as = 'guma'; for (let i = 0; i < 6; i++) { const v = -0.45 + los(i + 3) * 0.9, u0 = -a + 0.3 + los(i * 5) * 0.9, u1 = u0 + 0.35 + los(i + 11) * 0.6; m.face([S(u0, v, 0.0014), S(u1, v + 0.03, 0.0014), S(u1, v + 0.042, 0.0014), S(u0, v + 0.014, 0.0014)], 0x4a443c, n); }
    m.as = 'ocynk'; m.face([[-a - 0.05, 0.003, -w], [-a + 0.09, f(-a + 0.09) + 0.0025, -w], [-a + 0.09, f(-a + 0.09) + 0.0025, w], [-a - 0.05, 0.003, w]], 0xb0b6b8, n); m.as = 'stal'; for (const v of [-0.5, -0.17, 0.17, 0.5]) for (const u of [-a + 0.05, a - 0.06]) { const o = S(u, v, 0.002); m.face([[o[0] - 0.012, o[1] - 0.003, v - 0.012], [o[0] + 0.012, o[1] + 0.003, v - 0.012], [o[0] + 0.012, o[1] + 0.003, v + 0.012], [o[0] - 0.012, o[1] - 0.003, v + 0.012]], 0x7c8386, n); } void l;
    // skrzynki: 40 × 30 × 26 cm, uchwyty, żebra i szyjki butelek w środku
    const skrzynka = (u, v, y, c, nr) => { const [x, z, h] = [0.15, 0.2, 0.228], M = m.sub(u, v, (los(nr) - 0.5) * 5, 0); M.as = 'plastik'; const e = 0.012, C2 = c === CZERW ? 0x86170f : 0xb58a12; for (const s of [-1, 1]) { for (const [y0, y1] of [[0, 0.09], [0.185, h]]) { M.box(-x, x, Math.min(s * z, s * (z - e)), Math.max(s * z, s * (z - e)), y + y0, y + y1, c); M.box(Math.min(s * x, s * (x - e)), Math.max(s * x, s * (x - e)), -z + e, z - e, y + y0, y + y1, c); } for (const b of [-1, 0, 1]) M.box(b * (x - 0.02) - 0.02, b * (x - 0.02) + 0.02, Math.min(s * z, s * (z - e)), Math.max(s * z, s * (z - e)), y + 0.09, y + 0.185, c); for (const b of [-1, -0.33, 0.33, 1]) M.box(Math.min(s * x, s * (x - e)), Math.max(s * x, s * (x - e)), b * (z - 0.03) - 0.02, b * (z - 0.03) + 0.02, y + 0.09, y + 0.185, c); M.box(-x - 0.005, x + 0.005, s * z - 0.005, s * z + 0.005, y + h - 0.026, y + h, C2); M.box(s * x - 0.005, s * x + 0.005, -z, z, y + h - 0.026, y + h, C2); }
      M.box(-x + e, x - e, -z + e, z - e, y + 0.02, y + 0.03, C2); M.as = 'lakier'; for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) if (los(nr * 7 + i * 3 + k) > 0.25) M.lathe(-0.095 + i * 0.095, -0.14 + k * 0.094, [[0.031, y + 0.03], [0.031, y + 0.13], [0.013, y + 0.175], [0.013, y + 0.205]], 6, 0x4b2d14); };
    for (let i = 0; i < 3; i++) { const v = (i - 1) * 0.4; skrzynka(a - 0.17, v, 0, i === 1 ? 0xd9a516 : CZERW, i + 1); skrzynka(a - 0.17, v + 0.01, 0.218, i === 0 ? 0xd9a516 : CZERW, i + 5); skrzynka(0.24, v, 0, i === 2 ? 0xd9a516 : CZERW, i + 9); } return [];
  },
  // Paragon, gazetka, złotówka i rozlana oranżada przy zgubionej torbie.
  zgubyKlientow(q, d, p, m) {
    const D = new Druk(), klad = (u, v, w, h, a, pole, y = 0.005) => { const c = Math.cos(a), s = Math.sin(a), P = (x, z, e) => [u + x * c - z * s, y + e, v + x * s + z * c]; D.daj(q, [P(-w / 2, -h / 2, 0.012), P(w / 2, -h / 2, 0), P(w / 2, h / 2, 0.02), P(-w / 2, h / 2, 0)], GORA, POLE[pole]); };
    klad(0.2, 0.3, 0.22, 0.3, 0.5, 'gazetka'); klad(3.1, 1.9, 0.22, 0.3, 2.3, 'gazetka'); klad(-0.55, -0.6, 0.075, 0.19, -0.7, 'paragon'); klad(-4.9, -0.7, 0.075, 0.19, 1.2, 'paragon'); m.as = 'stal'; m.lathe(-0.3, -0.52, [[0.012, 0.001], [0.012, 0.0035], [0, 0.0036]], 10, 0xc8a24a);
    // materiałowa torba, obok bułka i puszka
    const M = m.sub(3.6, 2.9, 30, 0); M.as = 'plotno'; const c = 0xd8cdb2; const T = [[-0.2, -0.07], [0.2, -0.08], [0.21, 0.06], [-0.19, 0.08]], h = [0.36, 0.3, 0.33, 0.37]; for (let i = 0; i < 4; i++) { const [a, b] = T[i], [e, g] = T[(i + 1) % 4], k = (i + 1) % 4, z = [(a + e) / 2 * 1.1, h[i] * 0.45, (b + g) / 2 * 1.35], n = [b - g ? 0 : 0, 0, 0]; void n; const o = [(a + e) / 2, 0.1, (b + g) / 2]; for (const f of [[[a, 0.004, b], [e, 0.004, g], z], [[e, 0.004, g], [e * 0.94, h[k], g * 0.8], z], [[e * 0.94, h[k], g * 0.8], [a * 0.94, h[i], b * 0.8], z], [[a * 0.94, h[i], b * 0.8], [a, 0.004, b], z]]) { M.face(f, c, o); M.face(f.map((x) => [x[0] * 0.97, x[1], x[2] * 0.97]), 0x8f8468, o.map((x) => -x)); } } for (const s of [-1, 1]) uchwyt(M, [-0.09, 0.33, s * 0.06], [0.09, 0.31, s * 0.06], [0, 0.6, s * 0.5], 0.17, 0.007, c, 5);
    M.as = 'stal'; M.walec([0.34, 0.034, 0.02], [0.44, 0.034, 0.08], 0.033, 10, 0xb9331f, 0xc9ced0); M.as = 'plastik'; plama(m, 4.05, 3.3, 0.16, [0.3, 0.12, 0.03], 8); M.lathe(-0.36, 0.1, [[0.045, 0.004], [0.06, 0.025], [0.045, 0.05], [0, 0.058]], 9, 0xb9803f); return [D.siatka('zguby', 60)];
  },
};
