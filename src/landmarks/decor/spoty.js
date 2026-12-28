// Wygląd spotów z ../spoty.js: najazdy z desek i sklejki, rurki, zapory, taśmy i drobiazgi. Dwa materiały na spot: drewno (sklejka.js) i neutralna faktura barwiona wierzchołkami.
// Duże przedmioty z pobranych modeli (koparka, namioty, palety…) dokłada world/spoty-modele.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Carver } from './rzezbiarz.js';
import { BANDA, SPOTY, osie, profil } from '../spoty.js';
import { sklejkaMaterial, fakturaMaterial } from '../../world/sklejka.js';
import { markGround } from '../../world/grass.js';
import { stacjaRowerow } from './stacja-rowerow.js';
import { pienZeSkanu, zeSkanu } from '../../world/pien.js';
import { propMaterial } from '../../world/parts.js';
import { WLASNE } from './spoty40/index.js';
import { sztuki, para } from '../../world/drobiazgi.js';
import { KARTON } from '../../world/podworka.js';
import { wczytaj } from '../../world/modele.js';
import { FotoBuilder } from '../../world/grafiki.js';
import { Druk, nadruki } from './druk-miasta.js';
import { walizka, WALIZKI, naklejki, sofa, fotel, monitor, ekranMonitora, scianka } from './rekwizyty.js';

const los = (i) => { const q = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return q - Math.floor(q); };
// Carver z podniesieniem i z przedmiotami obróconymi względem spotu; wszystkie piszą do jednej siatki.
class Rys extends Carver {
  constructor(o) { super(o); this.y = o.y ?? 0; }
  sub(u, v, rot = 0, y = 0) { const k = Object.create(this), [x, z] = this.world(u, v), c = Math.cos((rot * Math.PI) / 180), s = Math.sin((rot * Math.PI) / 180); k.x = x; k.z = z; k.c = this.c * c - this.s * s; k.s = this.s * c + this.c * s; k.y = this.y + y; return k; }
  face(pts, c, out, wall) { super.face(pts.map(([u, y, v]) => [u, y + this.y, v]), c, out, wall); }
  lathe(u, v, profile, n, c) { super.lathe(u, v, profile.map(([r, y]) => [r, y + this.y]), n, c); }
  // Walec między punktami [u, y, v]: rury, słupy, pnie.
  walec(a, b, r, n, c, koniec = c, r2 = r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, e = d.map((q) => q / L), h = Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], nn = (p) => { const l = Math.hypot(...p); return p.map((q) => q / l); }, p = nn(x(e, h)), q = x(e, p);
    const at = (o, k, R) => { const t = (k / n) * Math.PI * 2, C = Math.cos(t) * R, S = Math.sin(t) * R; return [o[0] + p[0] * C + q[0] * S, o[1] + p[1] * C + q[1] * S, o[2] + p[2] * C + q[2] * S]; };
    for (let k = 0; k < n; k++) { const m = at([0, 0, 0], k + 0.5, 1); this.face([at(a, k, r), at(a, k + 1, r), at(b, k + 1, r2), at(b, k, r2)], typeof c === 'function' ? c(k) : c, m); }
    if (koniec !== null) for (const [o, R, s] of [[a, r, -1], [b, r2, 1]]) this.face(Array.from({ length: n }, (_, k) => at(o, k, R)), koniec, e.map((v) => v * s));
  }
  siatka(material) {
    const m = this.mesh(material), g = m.geometry, p = g.attributes.position.array, n = g.attributes.normal.array, uv = new Float32Array((p.length / 3) * 2);
    for (let i = 0, j = 0; i < p.length; i += 3, j += 2) { if (Math.abs(n[i + 1]) > 0.7) { uv[j] = p[i] / 1.5; uv[j + 1] = p[i + 2] / 1.5; } else { const l = Math.hypot(n[i], n[i + 2]) || 1; uv[j] = (p[i] * n[i + 2] - p[i + 2] * n[i]) / l / 1.5; uv[j + 1] = p[i + 1] / 1.5; } }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.deleteAttribute('aWall'); return m;
  }
}
// Czworokąty z fakturą sklejki: słoje biegną wzdłuż pierwszego boku.
class Drewno {
  constructor(q) { this.q = q; this.p = []; this.n = []; this.t = []; this.c = []; this.i = []; }
  quad(q, pts, out, barwa, [a0, b0, a1, b1] = [0, 0, 1, 1]) {
    const P = pts.map(([u, y, v]) => { const [x, z] = q.world(u, v); return [x, y + q.y, z]; }), [a, b, , d] = P, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const L = Math.hypot(...n) || 1; n = n.map((v) => v / L);
    const o = [out[0] * q.c - out[2] * q.s, out[1], out[0] * q.s + out[2] * q.c], zwrot = n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0; if (zwrot) n = n.map((v) => -v); const k = this.p.length / 3, uv = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
    P.forEach((w, i) => { this.p.push(...w); this.n.push(...n); this.t.push(...uv[i]); this.c.push(...barwa); }); this.i.push(...(zwrot ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3]));
  }
  box(q, u0, u1, v0, v1, y0, y1, barwa, nr = 0) { // deska albo belka; słoje wzdłuż dłuższego boku
    const lu = u1 - u0, lv = v1 - v0, o = los(nr * 3 + 1) * 0.8, w = (l) => Math.min(1, l / 2.44), s = (l) => o + l / 1.22;
    if (lu >= lv) this.quad(q, [[u0, y1, v0], [u1, y1, v0], [u1, y1, v1], [u0, y1, v1]], [0, 1, 0], barwa, [0, o, w(lu), s(lv)]); else this.quad(q, [[u0, y1, v0], [u0, y1, v1], [u1, y1, v1], [u1, y1, v0]], [0, 1, 0], barwa, [0, o, w(lv), s(lu)]);
    for (const k of [0, 1]) { const v = k ? v1 : v0, u = k ? u1 : u0, z = k ? 1 : -1; this.quad(q, [[u0, y0, v], [u1, y0, v], [u1, y1, v], [u0, y1, v]], [0, 0, z], barwa, [0, o, w(lu), s(y1 - y0)]); this.quad(q, [[u, y0, v0], [u, y0, v1], [u, y1, v1], [u, y1, v0]], [z, 0, 0], barwa, [0, o, w(lv), s(y1 - y0)]); }
  }
  siatka() {
    if (!this.i.length) return null; const g = new THREE.BufferGeometry(); for (const [k, a, w] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.t, 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), w)); g.setIndex(this.i); g.computeBoundingSphere(); return new THREE.Mesh(g, sklejkaMaterial());
  }
}
const lin = (h) => new THREE.Color(h).toArray();
const DESKA = ['#fff0d8', '#f2dcbc', '#ffe6c4', '#e6cda8', '#f7e2c6', '#dcc4a0'].map(lin), BELKA = lin('#b89a78'), CIEN = 0x241d16;
// Okładziny: drewniane mają barwę faktury, pozostałe kolor płyty, spoiny i długość jednej płyty.
const DREWNO = { sklejka: [1, 0.97, 0.92], podest: [0.2, 0.2, 0.22], drzwi: [1.25, 1.2, 1.12] };
const PLYTA = { stal: [0x8b9296, 0x5d6367, 1.25], beton: [0xa9a69e, 0x86837c, 2], dywan: [0x9c1620, 0x86121b, 1], korten: [0x744a33, 0x4e3224, 1.5], polysk: [0x363b41, 0x1d2024, 1.2], lod: [0xdfe8ec, 0xb9c6cc, 1.1], bandy: [0xf0f1ef, 0xc9cccb, 1.5], ksiezyc: [0xe9d9a0, 0xcdb87a, 0.8] };
const RURY = { ocynk: 0xb3b8ba, pomarancz: 0xd2622a, latarnia: 0x4d5552, zolty: 0xe0b020, czarny: 0x26282a, zielony: 0x4f7a57 };

// Okrągła pokrywa studzienki podważona z jednej strony i podparta kawałkiem cegły.
function pokrywa(q, a, b, ha, hb, r) {
  const n = 28, g = 0.05, m = (a + b) / 2, at = (k, R, d) => { const t = (k / n) * Math.PI * 2, u = m + Math.cos(t) * R; return [u, Math.max(0.006, ha + ((hb - ha) * (u - a)) / (b - a) - d), Math.sin(t) * R]; }, up = [-(hb - ha), b - a, 0];
  for (let k = 0; k < n; k++) { const t = ((k + 0.5) / n) * Math.PI * 2, o = [Math.cos(t), 0, Math.sin(t)]; q.face([at(0, 0, 0), at(k, r - 0.07, 0), at(k + 1, r - 0.07, 0)], 0xa9a8a3, up); q.face([at(k, r - 0.07, 0.004), at(k + 1, r - 0.07, 0.004), at(k + 1, r - 0.055, 0.004), at(k, r - 0.055, 0.004)], 0x5c5b57, up); q.face([at(k, r - 0.055, 0), at(k + 1, r - 0.055, 0), at(k + 1, r, 0.002), at(k, r, 0.002)], 0x9b9993, up); if (hb > 0.05) { q.face([at(k, r, 0.002), at(k + 1, r, 0.002), at(k + 1, r, g), at(k, r, g)], 0x7d7b75, o); q.face([at(0, 0, g), at(k, r, g), at(k + 1, r, g)], 0x35332f, [0, -1, 0]); } }
  for (const s of [-1, 1]) { const c = q.sub(m, s * (r - 0.17)), y = ha + (hb - ha) / 2; c.box(-0.035, 0.035, -0.012, 0.012, y - 0.004, y + 0.003, 0x2b2a28); } // otwory na hak
}
function tor(q, d, { p, v0, v1, look, tyl, lekki, palety, rusztowanie }) {
  if (look === 'pokrywa') { pokrywa(q, p[0][0], p[1][0], p[0][1], p[1][1], v1); const k = q.sub(p[1][0] - 0.12, 0.05, 11); k.box(-0.06, 0.06, -0.12, 0.12, 0, p[1][1] - 0.075, 0x8c4a35); return; }
  const w = v1 - v0, H = (u) => profil(p, u), wood = look === 'deski' || DREWNO[look]; let nr = Math.round(p.length * 7 + v1 * 3 + 50);
  for (let i = 1; i < p.length; i++) {
    const [a, ha] = p[i - 1], [b, hb] = p[i], L = Math.hypot(b - a, hb - ha), n = [-(hb - ha) / L, (b - a) / L, 0]; if (L < 0.01) continue;
    if (look === 'deski') { const m = Math.max(1, Math.round(L / 0.147)); for (let k = 0; k < m; k++) { const s = (k + 0.02) / m, e = (k + 0.97) / m, z = 0.012 * Math.sin(nr * 7.7), o = los(nr) * 0.85, at = (t, v) => [a + (b - a) * t, ha + (hb - ha) * t + 0.004, v]; d.quad(q, [at(s, v0 + z), at(s, v1 + z), at(e, v1 + z), at(e, v0 + z)], n, DESKA[nr++ % 6], [los(nr) * 0.3, o, los(nr) * 0.3 + w / 2.6, o + 0.12]); } }
    else if (wood) { const m = Math.max(1, Math.round(L / 2.2)), c = DREWNO[look]; for (let k = 0; k < m; k++) { const s = (k + 0.003) / m, e = (k + 0.997) / m, at = (t, v) => [a + (b - a) * t, ha + (hb - ha) * t + 0.004, v], j = 0.9 + 0.16 * los(nr++); d.quad(q, [at(s, v0), at(e, v0), at(e, v1), at(s, v1)], n, c.map((x) => x * j), [0, 0, Math.min(1, L / m / 2.44 + 0.05), Math.min(1.6, w / 1.22)]); } }
    else { const [c, sp, dl] = PLYTA[look], m = Math.max(1, Math.round(L / dl)); for (let k = 0; k < m; k++) { const g = 0.006 / (L / m), s = k ? (k + g) / m : 0, e = k < m - 1 ? (k + 1 - g) / m : 1, at = (t, v) => [a + (b - a) * t, ha + (hb - ha) * t + 0.004, v]; q.face([at(s, v0), at(e, v0), at(e, v1), at(s, v1)], c, n); if (k) q.face([at((k - g) / m, v0), at(s, v0), at(s, v1), at((k - g) / m, v1)], sp, n); } }
    if (rusztowanie || lekki) q.face([[a, ha - 0.02, v0], [b, hb - 0.02, v0], [b, hb - 0.02, v1], [a, ha - 0.02, v1]], 0x6d5638, [0, -1, 0]); // widać go od spodu
    // Boki: krawędź blatu, a pod nią rama z belek i ciemne wnętrze albo pełna ściana (beton, scenografia).
    const pelny = ['beton', 'korten', 'bandy', 'ksiezyc', 'dywan', 'polysk', 'lod'].includes(look), gr = pelny ? 0.03 : 0.022;
    for (const s of [-1, 1]) {
      const v = s < 0 ? v0 : v1, x = v - s * 0.04, y = (u, k) => Math.max(0, H(u) - k), e = pelny ? PLYTA[look][1] : 0x8f7552; q.face([[a, y(a + 1e-6, gr), v], [b, y(b - 1e-6, gr), v], [b, hb + 0.004, v], [a, ha + 0.004, v]], look === 'podest' ? 0x2a2a2c : e, [0, 0, s]);
      if (pelny) { q.face([[a, 0, v], [b, 0, v], [b, y(b - 1e-6, gr), v], [a, y(a + 1e-6, gr), v]].filter((r, k, l) => k < 2 || r[1] > 0.001 || l.length < 4), PLYTA[look][0], [0, 0, s]); continue; }
      if (rusztowanie || lekki) continue;
      q.face([[a, 0, x], [b, 0, x], [b, y(b - 1e-6, gr), x], [a, y(a + 1e-6, gr), x]], CIEN, [0, 0, s]);
      const c = look === 'stal' ? 0x6b7276 : null, m = Math.max(1, Math.round((b - a) / 0.9)); for (let k = 0; k <= m; k++) { const u = Math.min(b - 0.03, Math.max(a + 0.03, a + ((b - a) * k) / m)), t = y(u, 0.03); if (t < 0.08) continue; const z0 = Math.min(x, v), z1 = Math.max(x, v); if (c) q.box(u - 0.025, u + 0.025, z0, z1, 0, t, c); else d.box(q, u - 0.035, u + 0.035, z0, z1, 0, t, BELKA, nr++); }
      if (Math.max(ha, hb) > 0.25) { const f = (u) => Math.max(0.02, y(u, 0.1)); if (c) q.face([[a, f(a) - 0.0, v - s * 0.01], [b, f(b), v - s * 0.01], [b, y(b, 0.02), v - s * 0.01], [a, y(a, 0.02), v - s * 0.01]], c, [0, 0, s]); else d.quad(q, [[a, f(a), v - s * 0.01], [b, f(b), v - s * 0.01], [b, Math.max(0.02, hb - 0.02), v - s * 0.01], [a, Math.max(0.02, ha - 0.02), v - s * 0.01]], [0, 0, s], BELKA, [0, 0.1, Math.min(1, L / 2.44), 0.2]); }
    }
  }
  for (const [u, h, s] of [[...p[0], -1], [...p.at(-1), 1]]) if (h > 0.05) q.face([[u, 0, v0], [u, 0, v1], [u, h, v1], [u, h, v0]], tyl && PLYTA[look] ? PLYTA[look][1] : look === 'podest' ? 0x1c1c1e : PLYTA[look]?.[0] ?? 0x8a6f4c, [s, 0, 0]);
  if (!wood) return; for (const [u, h, s] of [[...p[0], -1], [...p.at(-1), 1]]) if (h < 0.05) q.box(u - (s < 0 ? 0 : 0.14), u + (s < 0 ? 0.14 : 0), v0, v1, H(u) , 0.012, 0x8f9496); // blacha na styku z chodnikiem
  if (palety) for (let i = 1; i < p.length; i++) if (p[i][1] === p[i - 1][1]) for (let u = p[i - 1][0] + 0.7; u < p[i][0] - 0.3; u += 1.4) for (const v of [v0 - 0.03, v1 + 0.03]) for (let k = 0; k < 3; k++) q.box(u - 0.55, u + 0.55, Math.min(v, v + (v < 0 ? 0.05 : -0.05)), Math.max(v, v + (v < 0 ? 0.05 : -0.05)), 0.12 + k * 0.155, 0.255 + k * 0.155, k % 2 ? 0x9c958a : 0xa8a196);
  if (rusztowanie) { const S = 0x9aa1a5; for (let u = p[0][0] + 1.6; u < p.at(-1)[0]; u += 1.55) { const h = H(u); for (const v of [v0 + 0.05, v1 - 0.05]) { q.walec([u, 0, v], [u, h - 0.02, v], 0.024, 6, S, null); q.box(u - 0.07, u + 0.07, v - 0.07, v + 0.07, 0, 0.012, 0x6b7074); const n = Math.min(p.at(-1)[0] - 0.05, u + 1.55); if (n > u + 0.3) q.walec([u, 0.12, v], [n, Math.max(0.2, H(n) - 0.12), v], 0.02, 5, S, null); } for (let y = 0.4; y < h; y += 1) q.walec([u, y, v0 + 0.05], [u, y, v1 - 0.05], 0.02, 5, S, null); } }
}

const KLOCKI = { beton: [0xb0ada5, 0x9b988f], granit: [0x8d8a88, 0x7a7775], bialy: [0xd8d5cc, 0xc4c1b8], korten: [0x744a33, 0x65402c], podklady: [0x9a968d, 0x868279], zapora: [0xb9b6ad, 0xa5a299] };
function klocek(q, d, k) {
  const { u0, u1, v0, v1, h, look } = k, m = (v0 + v1) / 2; if (look === 'stacja') return; // stacja-rowerow.js
  if (look === 'szafa') { d.box(q, u0, u1, v0, v1, 0, h, [1.05, 0.82, 0.62], 3); for (const s of [-1, 1]) for (let i = 1; i < 3; i++) { const u = u0 + ((u1 - u0) * i) / 3, v = s < 0 ? v0 : v1; q.box(u - 0.004, u + 0.004, Math.min(v, v + s * 0.004), Math.max(v, v + s * 0.004), 0.05, h - 0.05, 0x2e241b); } q.walec([u1 - 0.5, h + 0.02, m - 0.06], [u1 - 0.5, h + 0.02, m + 0.06], 0.008, 5, 0xb9b2a0); return; }
  if (look === 'belka') { d.box(q, u0, u1, v0, v1, 0, h, [0.92, 0.8, 0.66], 5); return; }
  if (look === 'bandy') { for (let i = 0; i < 4; i++) { q.box(u0 + los(i) * 0.04, u1 - los(i + 5) * 0.04, v0, v1, i * (h / 4) + 0.006, (i + 1) * (h / 4), 0xeceeec, { top: 0xf4f5f3 }); q.box(u0 + 0.05, u1 - 0.05, v0 - 0.004, v1 + 0.004, i * (h / 4) + 0.03, i * (h / 4) + 0.05, i % 2 ? 0xd9a514 : 0x1f4f9c); } return; }
  if (look === 'stol' || look === 'lawa' || look === 'biurko') {
    const c = look === 'biurko' ? [1.2, 1.12, 1] : [1.1, 0.92, 0.72], t = look === 'biurko' ? 0.03 : 0.045; d.box(q, u0, u1, v0, v1, h - t, h, c, u0 * 3 + 9); const L = u1 - u0, n = look === 'biurko' ? [u0 + 0.05, u1 - 0.05] : [u0 + 0.35, (u0 + u1) / 2, u1 - 0.35];
    for (const u of n) { for (const v of [v0 + 0.05, v1 - 0.05]) q.walec([u, 0, v], [u, h - t, v], 0.016, 5, look === 'biurko' ? 0x3a3d40 : 0x4a6a55, null); q.walec([u, 0.12, v0 + 0.05], [u, 0.12, v1 - 0.05], 0.012, 5, look === 'biurko' ? 0x3a3d40 : 0x4a6a55, null); }
    if (look === 'biurko') { q.box(u1 - 0.46, u1 - 0.08, v0 + 0.08, v1 - 0.08, 0.14, h - t, 0xd0d2d2); for (let i = 1; i < 3; i++) q.box(u1 - 0.46, u1 - 0.08, v1 - 0.08, v1 - 0.076, 0.14 + i * 0.18, 0.147 + i * 0.18, 0x7b7e80); } return;
  }
  if (look === 'podest') { d.box(q, u0, u1, v0, v1, 0, h, DREWNO.podest, 8); q.box(u1 - 0.05, u1 + 0.002, v0, v1, h - 0.002, h + 0.004, 0xd8b640); return; }
  if (look === 'zapora') { // betonowa bariera drogowa: szeroka stopa, wąski grzbiet
    const P = [[0.28, 0], [0.28, 0.12], [0.16, 0.34], [0.1, h - 0.03], [0.07, h]]; for (const s of [-1, 1]) for (let i = 1; i < P.length; i++) q.face([[u0, P[i - 1][1], m + s * P[i - 1][0]], [u1, P[i - 1][1], m + s * P[i - 1][0]], [u1, P[i][1], m + s * P[i][0]], [u0, P[i][1], m + s * P[i][0]]], KLOCKI.zapora[0], [0, 0.3, s]);
    q.face([[u0, h, m - 0.07], [u1, h, m - 0.07], [u1, h, m + 0.07], [u0, h, m + 0.07]], 0xc3c0b7, [0, 1, 0]); for (const [u, s] of [[u0, -1], [u1, 1]]) { q.face(P.map(([r, y]) => [u, y, m + r]).concat(P.map(([r, y]) => [u, y, m - r]).reverse()), KLOCKI.zapora[1], [s, 0, 0]); }
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const a = u0 + ((u1 - u0) * (i + 0.1)) / 8, b = a + (u1 - u0) / 16, f = (y) => m + s * (0.16 - ((y - 0.34) / (h - 0.37)) * 0.06 + 0.004); q.face([[a, 0.46, f(0.46)], [b, 0.46, f(0.46)], [b + 0.08, 0.62, f(0.62)], [a + 0.08, 0.62, f(0.62)]], 0xc2341f, [0, 0.2, s]); } return;
  }
  const [c, t] = KLOCKI[look] ?? KLOCKI.beton;
  if (look === 'podklady') { for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) q.box(u0 + los(i + j * 5) * 0.08, u1 - los(i + j * 7) * 0.08, v0 + i * 0.236 + 0.01, v0 + i * 0.236 + 0.226, (j * h) / 3 + 0.012, ((j + 1) * h) / 3, j % 2 ? c : t); return; }
  q.box(u0, u1, v0, v1, 0, h, c, { top: t }); for (const v of [v0, v1]) q.box(u0, u1, v - 0.004, v + 0.004, h - 0.035, h + 0.003, look === 'beton' || look === 'granit' ? 0x6f7578 : c); // kątownik na krawędzi, po której się jeździ
}
function rura(q, { a, b, r, look = 'ocynk', nogi = 3, od = 0, podklad, trzepak }) {
  const c = RURY[look], n = r > 0.05 ? 12 : 8, A = [a[0], a[2] - r, a[1]], B = [b[0], b[2] - r, b[1]], S = 0x868c8f; q.walec(A, B, r, n, c, r > 0.05 ? 0x15171a : c);
  if (trzepak) { for (const [u, s] of [[a[0], -1], [b[0], 1]]) { q.walec([u + s * 0.03, 0, a[1]], [u + s * 0.03, trzepak, a[1]], 0.032, 8, c); q.walec([u + s * 0.03, 0, a[1] - 0.45], [u + s * 0.03, 0.7, a[1]], 0.022, 6, c); } q.walec([a[0], trzepak - 0.03, a[1]], [b[0], trzepak - 0.03, a[1]], 0.03, 8, c); return; }
  if (r > 0.08) { q.lathe(...[a[0] - 0.1, a[1]], [[0.0, 0], [0.24, 0], [0.24, 0.02], [0.0, 0.02]], 10, 0x3c4240); q.walec([b[0], b[2] - r, b[1]], [b[0] + 0.75, b[2] - r + 0.02, b[1] + 0.34], 0.045, 8, c); q.box(b[0] + 0.62, b[0] + 1.1, b[1] + 0.22, b[1] + 0.52, 0.02, b[2] - 0.02, 0x2f3533); for (const u of [a[0] + 0.7, b[0] - 0.4]) q.box(u - 0.1, u + 0.1, a[1] - 0.12, a[1] + 0.12, 0, a[2] - 2 * r + 0.02, 0x8b6f4b); return; }
  for (let i = 0; i < nogi; i++) {
    const t = nogi < 2 ? 0.5 : (0.12 + 0.76 * (i / (nogi - 1))), u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t, y = a[2] + (b[2] - a[2]) * t - 2 * r;
    if (podklad) { q.box(u - 0.06, u + 0.06, v - 0.12, v + 0.74, 0, y, 0x6a5038, { top: 0x7a5d42 }); continue; }
    q.walec([u, od, v], [u, y + r, v], Math.min(0.024, r), 6, c, null); q.box(u - 0.09, u + 0.09, v - 0.14, v + 0.14, od, od + 0.014, S); if (y - od > 0.3) for (const s of [-1, 1]) q.walec([u, od + 0.02, v + s * 0.13], [u, od + 0.2, v], 0.011, 5, c, null);
  }
}
const PASY = (q, u0, u1, y0, y1, v, n, a = 0xd5281f, b = 0xf2f0ea) => { for (let i = 0; i < n; i++) { const p = u0 + ((u1 - u0) * i) / n, r = u0 + ((u1 - u0) * (i + 1)) / n, k = Math.min(0.09, (y1 - y0) * 0.6); for (const s of [-1, 1]) q.face([[Math.max(u0, p - k), y0, v + s * 0.012], [Math.min(u1, r - k), y0, v + s * 0.012], [Math.min(u1, r), y1, v + s * 0.012], [Math.max(u0, p), y1, v + s * 0.012]], i % 2 ? b : a, [0, 0, s]); } q.box(u0, u1, v - 0.011, v + 0.011, y0, y1, 0xd8d5ce); };
const RZECZY = {
  smietnik(q) { // betonowy, kwadratowy, z zaokrąglonymi narożami i ciemnym otworem u góry; na boku czarny podpis markerem
    const R = (h, r, y) => Array.from({ length: 24 }, (_, i) => { const t = ((i + 0.5) / 24) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 0.35; return [Math.sign(c) * Math.abs(c) ** e * h * r, y, Math.sign(s) * Math.abs(s) ** e * h * r]; }), W = [[0.235, 0], [0.25, 0.02], [0.25, 0.575], [0.235, 0.6], [0.2, 0.62], [0.165, 0.62], [0.16, 0.5], [0.155, 0.3]].map(([h, y]) => R(h, 1, y));
    for (let j = 1; j < W.length; j++) for (let i = 0; i < 24; i++) { const k = (i + 1) % 24, a = W[j - 1], b = W[j], w = j > 5, o = [(a[i][0] + a[k][0]) * (w ? -1 : 1), j === 5 ? 1 : j > 2 && j < 5 ? 0.3 : 0, (a[i][2] + a[k][2]) * (w ? -1 : 1)]; q.face([a[i], a[k], b[k], b[i]], w ? 0x3a3936 : [0x8d8b85, 0x918f88, 0x89877f][(i + j) % 3], o); }
    q.face(W.at(-1), 0x151514, [0, 1, 0]); const T = [[-0.13, 0.22], [-0.07, 0.42], [-0.02, 0.24], [0.02, 0.4], [0.08, 0.36], [0.03, 0.29], [0.13, 0.21], [0.15, 0.27]]; for (const s of [-1, 1]) for (let i = 1; i < T.length; i++) q.walec([T[i - 1][0] * s, T[i - 1][1], s * 0.2495], [T[i][0] * s, T[i][1], s * 0.2495], 0.009, 5, 0x121213, null);
  },
  kostka(q, { pokrywa: ma }) { // prostokąt z drobnej ciemnej kostki wpuszczony w duże płyty, w nim studzienka
    q.face([[-1, 0.003, -0.6], [1, 0.003, -0.6], [1, 0.003, 0.6], [-1, 0.003, 0.6]], 0x3f3d39, [0, 1, 0]); for (let i = 0; i < 20; i++) for (let j = 0; j < 12; j++) { const u = -1 + i * 0.1 + 0.05, v = -0.6 + j * 0.1 + 0.05; if (Math.hypot(u, v) < 0.42) continue; const g = 0.82 + 0.36 * los(i * 13 + j), c = [0.115 * g, 0.113 * g, 0.108 * g], e = 0.044 - 0.004 * los(i + j * 7); q.face([[u - e, 0.007, v - e], [u + e, 0.007, v - e], [u + e, 0.007, v + e], [u - e, 0.007, v + e]], c, [0, 1, 0]); }
    if (ma) pokrywa(q, -0.42, 0.42, 0.009, 0.009, 0.42); else { const n = 20; q.face(Array.from({ length: n }, (_, k) => [Math.cos((k / n) * 6.2832) * 0.41, 0.005, Math.sin((k / n) * 6.2832) * 0.41]), 0x191816, [0, 1, 0]); }
  },
  pacholek(q) { q.box(-0.17, 0.17, -0.17, 0.17, 0, 0.035, 0x232425); q.lathe(0, 0, [[0.125, 0.035], [0.098, 0.19]], 12, 0xe85a1a); q.lathe(0, 0, [[0.098, 0.19], [0.074, 0.32]], 12, 0xf4f2ec); q.lathe(0, 0, [[0.074, 0.32], [0.058, 0.41]], 12, 0xe85a1a); q.lathe(0, 0, [[0.058, 0.41], [0.046, 0.48]], 12, 0xf4f2ec); q.lathe(0, 0, [[0.046, 0.48], [0.03, 0.56], [0, 0.565]], 12, 0xe85a1a); },
  zapora(q, { len }) { const L = len / 2; PASY(q, -L, L, 0.78, 1.0, 0, Math.round(len / 0.2)); PASY(q, -L, L, 0.36, 0.5, 0, Math.round(len / 0.2)); for (const u of [-L + 0.25, L - 0.25]) { q.box(u - 0.025, u + 0.025, -0.022, 0.022, 0.08, 1.04, 0x9ea4a7); q.box(u - 0.13, u + 0.13, -0.36, 0.36, 0, 0.1, 0x2a2b2c); } q.box(-0.07, 0.07, -0.045, 0.045, 1.02, 1.14, 0x35383a); q.lathe(0, 0, [[0.085, 1.14], [0.09, 1.2], [0.08, 1.3], [0, 1.33]], 10, 0xf2a71b); },
  u21(q) { q.box(-0.24, 0.24, -0.16, 0.16, 0, 0.1, 0x2a2b2c); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) q.face([[s * 0.014, 0.12 + i * 0.176, -0.12], [s * 0.014, 0.12 + i * 0.176 - 0.0, 0.12], [s * 0.014, 0.12 + (i + 1) * 0.176, 0.12], [s * 0.014, 0.12 + (i + 1) * 0.176, -0.12]], i % 2 ? 0xf2f0ea : 0xd5281f, [s, 0, 0]); q.box(-0.013, 0.013, -0.125, 0.125, 0.1, 1.01, 0xd8d5ce); },
  worek(q) { q.lathe(0, 0, [[0, 0], [0.24, 0.015], [0.28, 0.08], [0.22, 0.15], [0, 0.17]], 9, 0xb9ad93); q.box(0.2, 0.3, -0.04, 0.04, 0.05, 0.11, 0xa59a82); },
  piach(q, { r }) { q.lathe(0, 0, [[r, 0], [r * 0.82, r * 0.12], [r * 0.45, r * 0.38], [r * 0.16, r * 0.52], [0, r * 0.55]], 13, 0xb89a68); q.walec([r * 0.35, r * 0.3, 0.1], [r * 0.75, r * 0.3 + 1.0, 0.42], 0.017, 6, 0x9a7446); q.box(r * 0.22, r * 0.42, 0.0, 0.2, r * 0.34, r * 0.4, 0x4c5052); },
  wiadro(q) { q.lathe(0, 0, [[0.13, 0], [0.17, 0.32], [0.175, 0.33], [0.155, 0.33], [0.14, 0.2], [0, 0.2]], 14, 0x3d4246); q.lathe(0, 0, [[0.139, 0.2], [0, 0.205]], 14, 0xb9b3a6); q.walec([0.06, 0.2, 0.02], [0.16, 0.42, 0.05], 0.012, 6, 0x9b6a3c); },
  kafelki(q) { // odkuta ściana posadzki: szary klej, w nim nowe płytki, obok luźne kawałki
    q.box(-1.15, 1.15, -0.32, 0.32, 0, 0.006, 0x8f8a80); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) if (i < 5 - j || los(i * 3 + j) > 0.86) q.box(-1.12 + i * 0.25, -0.88 + i * 0.25, -0.3 + j * 0.2, -0.11 + j * 0.2, 0.006, 0.016, los(i + j * 9) > 0.5 ? 0xc9c2b2 : 0xbdb5a4);
    for (let i = 0; i < 7; i++) { const u = 0.35 + los(i) * 0.7, v = -0.22 + los(i + 20) * 0.45, a = 0.03 + los(i + 40) * 0.05; q.box(u - a, u + a, v - a * 0.7, v + a * 0.7, 0.006, 0.02, 0xc2baa9); }
  },
  skrzynka(q, { owoce }) { const c = 0x3f6b4a; q.box(-0.3, 0.3, -0.2, 0.2, 0, 0.03, c); for (let i = 0; i < 3; i++) { const y = 0.05 + i * 0.08; for (const s of [-1, 1]) { q.box(-0.3, 0.3, s * 0.2 - 0.01, s * 0.2 + 0.01, y, y + 0.055, c); q.box(s * 0.3 - 0.01, s * 0.3 + 0.01, -0.2, 0.2, y, y + 0.055, c); } } for (const a of [-0.3, 0.3]) for (const b of [-0.2, 0.2]) q.box(a - 0.02, a + 0.02, b - 0.02, b + 0.02, 0, 0.28, 0x355c3f); if (owoce) for (let i = 0; i < 9; i++) q.lathe(-0.2 + (i % 5) * 0.1, i < 5 ? -0.08 : 0.08, [[0, 0.1], [0.05, 0.14], [0.05, 0.19], [0, 0.23]], 7, [0xc8321f, 0xe0a02a, 0x88a83a][i % 3]); },
  torba(q) { q.walec([-0.28, 0.16, 0], [0.28, 0.16, 0], 0.16, 10, 0x3b4d66, 0x2c3b50); q.box(-0.12, -0.08, -0.17, 0.17, 0.05, 0.36, 0x1f2732); q.box(0.08, 0.12, -0.17, 0.17, 0.05, 0.36, 0x1f2732); },
  opona(q) { q.lathe(0, 0, [[0.18, 0.02], [0.3, 0], [0.33, 0.05], [0.33, 0.15], [0.3, 0.2], [0.18, 0.18], [0.16, 0.1], [0.18, 0.02]], 16, 0x222325); },
  plansza(q, { nr }) { // fotogram na stelażu: niebo i sylwetka miasta, za każdym razem inna
    const N = [[0x6ea0c8, 0xe8d6b0, 0x3a4654], [0xd98a5a, 0xf2c98c, 0x3c2f3a], [0x243352, 0x5a6c96, 0x10151f], [0xb9c4c8, 0xe6e6e0, 0x5a6468]][nr % 4]; q.box(-0.95, 0.95, -0.02, 0.02, 0.5, 1.95, 0x24272a); for (const s of [-1, 1]) { q.box(s * 0.85 - 0.025, s * 0.85 + 0.025, -0.03, 0.03, 0, 2, 0x4a4f53); q.box(s * 0.85 - 0.04, s * 0.85 + 0.04, -0.35, 0.35, 0, 0.04, 0x4a4f53); }
    for (const s of [-1, 1]) { const v = s * 0.024, w = s * 0.027; q.face([[-0.88, 0.57, v], [0.88, 0.57, v], [0.88, 1.88, v], [-0.88, 1.88, v]], N[0], [0, 0, s]); q.face([[-0.88, 0.57, v * 1.05], [0.88, 0.57, v * 1.05], [0.88, 1.1, v * 1.05], [-0.88, 1.1, v * 1.05]], N[1], [0, 0, s]); for (let i = 0; i < 11; i++) { const a = -0.88 + i * 0.16, h = 0.72 + los(nr * 13 + i) * 0.42; q.face([[a, 0.57, w], [a + 0.158, 0.57, w], [a + 0.158, h, w], [a, h, w]], N[2], [0, 0, s]); } q.face([[-0.12, 0.57, w * 1.1], [0.12, 0.57, w * 1.1], [0.05, 1.3, w * 1.1], [0, 1.72, w * 1.1], [-0.05, 1.3, w * 1.1]], N[2], [0, 0, s]); } },
  ekran(q) { for (const u of [-2.6, 2.6]) { q.walec([u, 0, 0], [u, 3.7, 0], 0.04, 8, 0x2c2f31); q.walec([u, 0.02, 0.9], [u, 2.2, 0], 0.025, 6, 0x2c2f31, null); q.box(u - 0.2, u + 0.2, 0.7, 1.1, 0, 0.14, 0x8f8c85); } q.box(-2.6, 2.6, -0.02, 0.02, 0.95, 3.65, 0x1c1e20); q.face([[-2.48, 1.05, -0.026], [2.48, 1.05, -0.026], [2.48, 3.55, -0.026], [-2.48, 3.55, -0.026]], 0xe9e9e4, [0, 0, -1]); },
  cokol(q) { q.box(-0.3, 0.3, -0.3, 0.3, 0, 0.9, 0xd2cfc6); q.walec([0, 0.9, 0], [0.06, 1.35, 0.05], 0.13, 9, 0x744a33, 0x65402c, 0.05); q.lathe(0.1, 0.06, [[0, 1.33], [0.14, 1.42], [0.16, 1.52], [0.1, 1.64], [0, 1.68]], 12, 0x744a33); },
  krzesla(q) { const c = 0x8a5a34; for (let i = 0; i < 5; i++) { const y = i * 0.13; q.box(-0.21, 0.21, -0.21, 0.21, y + 0.42, y + 0.45, c); q.box(-0.21, 0.21, -0.23, -0.2, y + 0.55, y + 0.68, c); } for (const a of [-0.19, 0.19]) { q.walec([a, 0, 0.19], [a, 0.96, 0.19], 0.013, 5, 0x2c2f31); q.walec([a, 0, -0.21], [a, 1.2, -0.23], 0.013, 5, 0x2c2f31); } },
  terminal() {}, // razem z listwą w stacja-rowerow.js
  kamera(q) { for (const a of [0.4, 2.5, 4.6]) q.walec([Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45], [0, 1.1, 0], 0.018, 6, 0x1d1f21); q.box(-0.2, 0.2, -0.09, 0.09, 1.12, 1.34, 0x1b1d1f); q.walec([0.2, 1.23, 0], [0.42, 1.23, 0], 0.07, 10, 0x101113, 0x2c3a4a); q.walec([-0.05, 1.46, 0], [0.12, 1.46, 0], 0.09, 10, 0x1b1d1f); q.box(-0.32, -0.2, -0.03, 0.03, 1.2, 1.3, 0x2b2e30); },
  reflektor(q) { for (const a of [0.3, 2.4, 4.5]) q.walec([Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5], [0, 0.75, 0], 0.016, 6, 0x1d1f21); q.walec([0, 0.6, 0], [0, 1.95, 0], 0.018, 6, 0x2b2e30); q.box(-0.17, 0.12, -0.17, 0.17, 1.86, 2.2, 0x202224); q.face([[0.125, 1.89, -0.14], [0.125, 1.89, 0.14], [0.125, 2.17, 0.14], [0.125, 2.17, -0.14]], [2.4, 2.1, 1.5], [1, 0, 0]); for (const s of [-1, 1]) q.face([[0.12, 1.88, s * 0.17], [0.3, 1.84, s * 0.27], [0.3, 2.22, s * 0.27], [0.12, 2.18, s * 0.17]], 0x17191a, [0, 0, s]); },
  banda(q, { len }) { const L = len / 2, h = BANDA - 0.05; q.box(-L, L, -0.05, 0.05, 0, h, 0xeff1ef); q.box(-L, L, -0.056, 0.056, 0, 0.12, 0xdca818); q.box(-L, L, -0.07, 0.07, h, BANDA, 0x1f4f9c); for (let u = -L; u <= L + 0.01; u += len / 4) q.box(u - 0.012, u + 0.012, -0.058, 0.058, 0.12, h, 0xb6bab9); },
  brama(q) { const S = 0xaab0b3; for (const v of [-2.05, 2.05]) { for (const a of [-0.14, 0.14]) for (const b of [-0.14, 0.14]) q.walec([a, 0, v + b], [a, 3.3, v + b], 0.025, 6, S, null); for (let y = 0.2; y < 3.2; y += 0.42) for (const s of [-1, 1]) q.walec([s * 0.14, y, v - 0.14], [s * 0.14, y + 0.42, v + 0.14], 0.012, 5, S, null); q.box(-0.35, 0.35, v - 0.35, v + 0.35, 0, 0.03, 0x4a4f53); } for (const a of [-0.14, 0.14]) for (const y of [3.3, 3.58]) q.walec([a, y, -2.2], [a, y, 2.2], 0.025, 6, S); for (let v = -2.1; v < 2; v += 0.42) for (const s of [-1, 1]) q.walec([s * 0.14, 3.3, v], [s * 0.14, 3.58, v + 0.42], 0.012, 5, S, null); q.box(-0.17, -0.15, -1.6, 1.6, 2.7, 3.26, 0x14171b); q.box(-0.176, -0.17, -1.3, 1.3, 2.92, 3.04, 0xd8dadb); },
  ksiezyc(q) { const n = 18, R = 1.6, P = (t, r, k) => [k, 1.65 + Math.sin(t) * r, Math.cos(t) * r]; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 1.5 - Math.PI * 0.75 + 0, b = ((i + 1) / n) * Math.PI * 1.5 - Math.PI * 0.75, w = (t) => R * (0.45 + 0.4 * Math.abs(t) / (Math.PI * 0.75)); for (const s of [-1, 1]) q.face([P(a, R, s * 0.03), P(b, R, s * 0.03), P(b, w(b), s * 0.03), P(a, w(a), s * 0.03)], s < 0 ? 0xf0dc92 : 0x8a7450, [s, 0, 0]); } for (const v of [-0.7, 0.7]) q.walec([0.9, 0, v], [0.03, 1.6, v], 0.03, 6, 0x9a7a50); q.box(-0.05, 0.05, -1.3, 1.3, 0, 0.3, 0x2b3350); },
  neon(q) { // litery leżą na belkach licem do góry; złamana rurka świeci tylko w części
    const c = [2.6, 0.35, 0.5], z = 0x5a2a30, L = { R: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0.6, 1, 0.6, 0.5], [0.6, 0.5, 0, 0.5], [0.2, 0.5, 0.65, 0]], E: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0, 0.5, 0.5, 0.5], [0, 0, 0.6, 0]], L: [[0, 0, 0, 1], [0, 0, 0.6, 0]], A: [[0, 0, 0.33, 1], [0.33, 1, 0.66, 0], [0.13, 0.4, 0.53, 0.4]], X: [[0, 0, 0.62, 1], [0, 1, 0.62, 0]] };
    [...'RELAX'].forEach((l, i) => { for (const [a, b, d, e] of L[l]) { const f = (x, y) => [-4 + i * 1.75 + x * 1.7, 0.5 - y * 1.15], [u, v] = f(a, b), [m, n] = f(d, e); q.walec([u, 0.14, v], [m, 0.14, n], 0.1, 6, 0x3a3f44, 0x3a3f44); q.walec([u, 0.25, v], [m, 0.25, n], 0.022, 6, i === 3 ? z : c, null); } }); },
  kabel(q) { for (let i = 0; i < 4; i++) q.lathe(0, 0, [[0.4 - i * 0.03, 0.02 + i * 0.05], [0.44 - i * 0.03, 0.05 + i * 0.05], [0.4 - i * 0.03, 0.08 + i * 0.05], [0.35 - i * 0.03, 0.05 + i * 0.05]], 18, 0x1c1d1f); },
  dywan(q) { for (const s of [-1, 1]) q.face([[-0.9, 0.78, s * 0.036], [0.5, 0.78, s * 0.036], [0.5, 1.36, s * 0.036], [-0.9, 1.36, s * 0.036]], 0x7c2f2a, [0, 0, s]); for (const s of [-1, 1]) q.face([[-0.75, 0.88, s * 0.039], [0.35, 0.88, s * 0.039], [0.35, 1.26, s * 0.039], [-0.75, 1.26, s * 0.039]], 0xc9a86a, [0, 0, s]); },
  deski(q, o, d) { for (let i = 0; i < 7; i++) d.box(q, -1.1 + los(i) * 0.1, 1 + los(i + 9) * 0.1, -0.24 + (i % 3) * 0.16, -0.1 + (i % 3) * 0.16, Math.floor(i / 3) * 0.035, Math.floor(i / 3) * 0.035 + 0.032, DESKA[i % 6], i); },
  szklo(q) { for (let i = 0; i < 26; i++) { const a = los(i) * 6.28, r = los(i + 40) * 0.8, s = 0.012 + 0.025 * los(i + 80), u = Math.cos(a) * r, v = Math.sin(a) * r * 0.6; q.face([[u - s, 0.006, v], [u + s, 0.008, v + s], [u + s * 0.4, 0.012, v - s]], 0xbfd4d2, [0, 1, 0]); } },
  zderzak(q) { q.box(-0.8, 0.8, -0.06, 0.06, 0.02, 0.24, 0x7d8a94); for (const s of [-1, 1]) q.walec([s * 0.8, 0.13, 0], [s * 0.95, 0.13, 0.3], 0.1, 7, 0x7d8a94); q.box(-0.26, 0.26, 0.06, 0.066, 0.08, 0.19, 0xe9e9e4); },
};
// Rekwizyty jako instancje (rekwizyty.js): [klucz pary, model, zasięg, zasięg dokładnego, plik .glb]. Karton z pliku ma 0,52 × 0,34 × 0,39 m, więc skala przywraca wymiary spotu (0,6 × 0,4 × 0,5).
const SZTUKI = { karton: () => [KARTON.klucz, KARTON.model, 90, 35, KARTON.plik], walizka: (p) => [`walizka ${!!p.stoi}`, walizka(p.stoi), 110, 32], sofa: () => ['sofa', sofa, 150, 40], fotel: () => ['fotel biurowy', fotel, 110, 32], monitor: () => ['monitor', monitor, 90, 28] };
const wSztukach = (p) => p.t === 'rzecz' && (p.co in SZTUKI || p.co === 'scianka');
function rekwizyty(s) { // oddaje [instancje do pul, zwykłe siatki]
  const pule = [], wg = new Map(), d = new Druk(), foto = new FotoBuilder(), G = [], { w } = osie(s);
  for (const p of s.parts) {
    if (p.ukryty || !wSztukach(p)) continue; const [x, z] = w(p.u, p.v), y = (s.y ?? 0) + (p.y ?? 0), a = ((s.angle + p.rot) * Math.PI) / 180, C = Math.cos(a), S = Math.sin(a), kier = ([i, j, k]) => [i * C - k * S, j, i * S + k * C], na = (i, j, k) => { const v = kier([i, j, k]); return [x + v[0], y + v[1], z + v[2]]; };
    if (p.co === 'scianka') { const l = []; scianka(l, d, foto, na, kier); for (const g of l) G.push(g.rotateY(-a).translate(x, y, z)); continue; }
    const nr = Math.floor(los(p.u * 9 + p.v * 5) * 4), [klucz, model, at, hdAt, plik] = SZTUKI[p.co](p); if (!wg.has(klucz)) wg.set(klucz, { co: p.co, model, at, hdAt, plik, list: [] }); wg.get(klucz).list.push(p.co === 'karton' ? { x, y, z, a: a + Math.PI / 2, sx: 1.28, sy: 1.18, sz: 1.16 } : { x, y, z, a, col: p.co === 'walizka' ? WALIZKI[nr] : undefined });
    if (p.co === 'walizka') naklejki(d, p.stoi, nr + Math.round(p.v * 3 + 9), na, kier); if (p.co === 'monitor') ekranMonitora(d, na, kier);
  }
  const out = []; for (const [klucz, { co, model, at, hdAt, plik, list }] of wg) {
    const m = sztuki(`spot ${s.id} ${co}`, para(klucz, model), list, { at, hdAt, cast: true, plik }); if (!s.dol) { pule.push(m); continue; }
    let stan = 0; m.onBeforeRender = () => { if (stan || !plik) return; stan = 1; wczytaj(plik.nazwa).then((k) => { if (k) { m.geometry = m.userData.lod.near = k.geometria; m.material = k.material; } }); }; m.userData.lod = { at, near: m.geometry, far: null }; out.push(m); // pod ziemią nie ma pul, model podmienia się w miejscu
  }
  if (G.length) { const g = mergeGeometries(G.map((k) => { if (k.attributes.uv) k.deleteAttribute('uv'); return k; })), m = new THREE.Mesh(g, propMaterial); g.computeBoundingSphere(); m.name = `spot ${s.id} ścianka`; m.castShadow = m.receiveShadow = true; m.userData.lod = { at: 230, near: g, far: null }; out.push(m); }
  if (d.p.length) { const g = d.geometria(), m = new THREE.Mesh(g, nadruki()); m.name = `spot ${s.id} druk`; m.receiveShadow = true; m.userData.lod = { at: G.length ? 160 : 45, near: g, far: null }; out.push(m); }
  if (foto.p.length) out.push(foto.mesh(`spot ${s.id} znaki`, 160)); return [pule, out];
}
const CZESCI = {
  tor, klocek, rura: (q, d, p) => rura(q, p), rzecz: (q, d, p) => RZECZY[p.co](q.sub(p.u, p.v, p.rot, p.y ?? 0), p, d),
  plyta(q, d, { u0, u1, v0, v1 }) { const n = Math.max(1, Math.round((u1 - u0) / 2.3)), l = (u1 - u0) / n, m = Math.max(1, Math.round((v1 - v0) / 1.2)), w = (v1 - v0) / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const e = 0.02 * (los(i * 3 + j) - 0.5); d.quad(q, [[u0 + i * l + 0.012, 0.018, v0 + j * w + 0.01 + e], [u0 + (i + 1) * l - 0.012, 0.018, v0 + j * w + 0.01 + e], [u0 + (i + 1) * l - 0.012, 0.018, v0 + (j + 1) * w - 0.01 + e], [u0 + i * l + 0.012, 0.018, v0 + (j + 1) * w - 0.01 + e]], [0, 1, 0], [0.95, 0.92, 0.88], [0, 0, 1, 1]); } },
  blacha(q, d, { u0, u1, v0, v1 }) { q.box(u0, u1, v0, v1, 0, 0.018, 0x6f767a, { top: 0x7d8589 }); for (const u of [u0 + 0.1, u1 - 0.1]) for (const v of [v0 + 0.1, v1 - 0.1]) q.box(u - 0.03, u + 0.03, v - 0.03, v + 0.03, 0.018, 0.026, 0x4a4f53); },
  wykop(q, d, { u0, u1, v0, v1, h }) { // deskowanie wystaje nad chodnik, w środku ziemia, rozpory i niebieska rura
    q.face([[u0, 0.012, v0], [u1, 0.012, v0], [u1, 0.012, v1], [u0, 0.012, v1]], 0x4a3a2b, [0, 1, 0]); for (const u of [u0, u1]) d.box(q, u - 0.04, u + 0.04, v0, v1, 0, h, [0.8, 0.72, 0.6], u * 5 + 20); for (const v of [v0, v1]) d.box(q, u0, u1, v - 0.03, v + 0.03, 0, h * 0.8, [0.8, 0.72, 0.6], v * 5 + 30);
    for (const v of [v0 + 0.7, 0, v1 - 0.7]) q.walec([u0, h - 0.08, v], [u1, h - 0.08, v], 0.05, 8, 0xd98a1e); q.walec([0.25, 0.09, v0 + 0.05], [0.25, 0.09, v1 - 0.05], 0.09, 10, 0x2d6fb0); for (let i = 0; i < 14; i++) { const u = u0 + 0.2 + los(i) * (u1 - u0 - 0.4), v = v0 + 0.2 + los(i + 30) * (v1 - v0 - 0.4); q.lathe(u, v, [[0.1 + 0.1 * los(i + 60), 0.01], [0.05, 0.07], [0, 0.08]], 6, 0x5e4a36); }
  },
  tasma(q, d, { p }) {
    for (const [u, v] of p) { q.lathe(u, v, [[0.16, 0], [0.16, 0.05], [0.03, 0.07]], 10, 0x2a2b2c); q.walec([u, 0.05, v], [u, 1, v], 0.018, 6, 0xd5281f); }
    for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, e] = p[i], L = Math.hypot(c - a, e - b), n = Math.max(4, Math.round(L / 0.17)), nx = -(e - b) / L, nv = (c - a) / L, at = (t, y) => [a + (c - a) * t, y - 0.24 * t * (1 - t), b + (e - b) * t]; for (let k = 0; k < n; k++) for (const s of [-1, 1]) q.face([at(k / n, 0.87), at((k + 1) / n, 0.87), at((k + 1) / n, 0.945), at(k / n, 0.945)], k % 2 ? 0xf2f0ea : 0xd5281f, [nx * s, 0, nv * s]); }
  },
};

// Instancje w osobnym zestawie dekoracji, bo World.gather() bierze do pul tylko siatki z grup o nazwie na „kafel”.
export function rekwizytySpotow() { const g = new THREE.Group(); g.name = 'kafelek spotów'; for (const s of SPOTY) if (!s.dol) for (const m of rekwizyty(s)[0]) g.add(m); return [g]; }
export const spoty = () => siatki(SPOTY.filter((s) => !s.dol));
export const spotyPodZiemia = () => siatki(SPOTY.filter((s) => s.dol)); // dokłada je underground/index.js
function siatki(lista) {
  const out = [], cover = [];
  for (const s of lista) {
    const q = new Rys({ x: s.x, z: s.z, angle: s.angle, y: s.y ?? 0 }), d = new Drewno(q), { w } = osie(s);
    const m = new Rys({ x: s.x, z: s.z, angle: s.angle, y: s.y ?? 0 }), gotowe = []; // m: rzeczy z materiałami z przedmioty.js (metal, lakier, guma…)
    for (const p of s.parts) if (p.t === 'wlasny' && !p.ukryty) { const f = WLASNE[p.co]; if (!f) throw new Error(`spoty40: brak rysunku ${p.co}`); const sub = (r) => r.sub(p.u, p.v, p.rot, p.y); gotowe.push(...(f(sub(q), d, p, sub(m), { x: s.x, z: s.z, angle: s.angle, y: s.y ?? 0 }) ?? [])); }
    for (const p of s.parts) if (!p.ukryty && CZESCI[p.t] && !zeSkanu(p) && !wSztukach(p)) CZESCI[p.t](q, d, p); out.push(...rekwizyty(s)[1]); if (s.parts.some(zeSkanu)) out.push(...pienZeSkanu(s)); // pień, pniak i kloce to skany
    for (const p of s.parts) if (p.t === 'plyta' || (p.t === 'tor' && s.trawa)) { const [a, b] = p.t === 'plyta' ? [p.u0, p.u1] : [p.p[0][0], p.p.at(-1)[0]]; cover.push([[[a, p.v0], [b, p.v0], [b, p.v1], [a, p.v1]].map(([u, v]) => w(u, v))]); }
    for (const k of gotowe) { k.name = `spot ${s.id} ${k.name || 'własny'}`; k.castShadow = !/druk/.test(k.name); k.receiveShadow = true; k.geometry.computeBoundingSphere(); k.userData.lod ??= { at: 230, near: k.geometry, far: null }; out.push(k); }
    const metal = m.mb.i.length ? m.mesh(propMaterial) : null;
    for (const m of [q.mb.i.length ? q.siatka(fakturaMaterial()) : null, d.siatka(), metal]) if (m) { m.name = `spot ${s.id}`; m.castShadow = m.receiveShadow = true; m.geometry.computeBoundingSphere(); m.userData.lod = { at: 230, near: m.geometry, far: null }; out.push(m); }
    const listwa = s.parts.find((p) => p.look === 'stacja'), term = s.parts.find((p) => p.co === 'terminal'); if (listwa) for (const m of stacjaRowerow(s, [listwa.u0, listwa.u1], [term.u, term.v])) { m.name = `spot ${s.id} ${m.name || 'model'}`; m.castShadow = !m.name.endsWith('druk'); m.receiveShadow = true; out.push(m); }
  }
  if (cover.length) markGround({ grass: [], lines: [], beds: [], cover }); // źdźbła nie przebijają płyt
  return out;
}
