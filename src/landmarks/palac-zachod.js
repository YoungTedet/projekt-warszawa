// Zachodnia strona Pałacu Kultury do jazdy na desce: szerokie tarasy, kamienny hubba, skarpa przy portyku i tarasy pod ścianami. Miejsca z filmów, wymiary na oko (docs/referencje-palac.md).
// Jeden opis dla kolizji, krawędzi, graffiti i rysunku (decor/palac-zachod.js); bez three.js. Osie jak w palac-kultury.js: u na południe, v na zachód.
import { FRAME, FLOOR, CHEEK } from './palac-kultury.js';

const A = (FRAME.angle * Math.PI) / 180, C = Math.cos(A), S = Math.sin(A);
export const toWorld = (u, v) => [FRAME.x + u * C - v * S, FRAME.z + u * S + v * C];
export const toLocal = (x, z) => [(x - FRAME.x) * C + (z - FRAME.z) * S, (z - FRAME.z) * C - (x - FRAME.x) * S];

// Tarasy przed portykiem u = 70: sześć stopni po 14 cm i metr głębokości. Celowo bez znacznika `stairs`: znacznik oznacza glebę, a tu każdy stopień jest podestem, z którego deska zlatuje na następny.
export const TARASY = { u: 70, w: 6, v: 89.6, n: 6, d: 1, F: FLOOR.small, wall: 0.45, h: 2 };
export const tarasY = (i) => (TARASY.F * (TARASY.n + 1 - i)) / (TARASY.n + 1); // i = 1…n

// Kamienny hubba przed portykiem u = 114: pięć podstopnic po 20 cm, a boczne murki przechodzą z płaskiego odcinka w skos (v0 → v1) kończący się 45 cm nad ziemią.
export const HUBBA = { u: 114, w: 6, v: 89.6, n: 4, d: 0.45, F: FLOOR.small, gr: 0.6, v0: 89.3, v1: 92.1, top: FLOOR.small + CHEEK, end: 0.45, cols: [-4.7, -1.75, 1.75, 4.7], base: { r: 0.95, h: 0.34 } };
export const hubbaY = (v) => { const H = HUBBA, k = Math.max(0, Math.min(1, (v - H.v0) / (H.v1 - H.v0))); return H.top + (H.end - H.top) * k; };
export const hubbaTop = (i) => HUBBA.F * (1 - i / (HUBBA.n + 1)); // i = 1…n

// Skarpa: przedłużony podest portyku północno-zachodniego, z którego zeskakuje się 1,2 m na płyty; od północy murek. Niska platforma pod ścianą między portykami do manuali.
export const SKARPA = { u0: -132.7, u1: -127.3, v0: 78.2, v1: 82.2, h: FLOOR.end, murek: 0.45 };
export const PLATFORMA = { u0: -108, u1: -92, v0: 85.3, v1: 88.6, h: 0.4 };

// Kamienny taras pod ścianą między portykami u = 70 i 114: balustrada z tralkami kończy się ślimacznicą, dalej brzeg jest otwarty do zeskoku 0,7 m. Wejście: stopnie od południa.
export const BALUSTRADA = { u0: 78.5, u1: 104, v0: 85.3, v1: 88.3, h: 0.7, gr: 0.34, H: 0.92, koniec: 95.4, slimak: 1.1, n: 3, d: 0.35 };

const box = (id, u0, u1, v0, v1, y1, o = {}) => ({ id: `pkin/${id}`, y0: 0, y1, rings: [[[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => toWorld(u, v))], ...o });

export function zachodSolids() {
  const out = [], T = TARASY;
  for (let i = 1; i <= T.n; i++) out.push(box('taras', T.u - T.w, T.u + T.w, T.v + (i - 1) * T.d, T.v + i * T.d, tarasY(i)));
  for (const s of [-1, 1]) { const a = T.u + s * T.w, b = a + s * T.wall; out.push(box('ściana', Math.min(a, b), Math.max(a, b), T.v, T.v + T.n * T.d, T.h)); }
  const H = HUBBA;
  for (let i = 1; i <= H.n; i++) out.push(box('stopień', H.u - H.w, H.u + H.w, H.v + (i - 1) * H.d, H.v + i * H.d, hubbaTop(i), { stairs: true }));
  for (const s of [-1, 1]) { const a = H.u + s * H.w, b = a + s * H.gr; out.push(box('hubba', Math.min(a, b), Math.max(a, b), H.v0, H.v1, H.top, { ramp: (x, z) => hubbaY(toLocal(x, z)[1]) })); }
  for (const o of H.cols) out.push({ id: 'pkin/baza', y0: H.F, y1: H.F + H.base.h, rings: [Array.from({ length: 12 }, (_, i) => toWorld(H.u + o + Math.cos((i / 6) * Math.PI) * H.base.r, H.v - 1.1 + Math.sin((i / 6) * Math.PI) * H.base.r))] });
  const K = SKARPA, N = PLATFORMA;
  out.push(box('skarpa', K.u0, K.u1, K.v0, K.v1, K.h), box('murek skarpy', K.u0, K.u0 + K.murek, K.v0 - 0.1, K.v1, K.h + K.murek), box('platforma', N.u0, N.u1, N.v0, N.v1, N.h));
  const B = BALUSTRADA;
  out.push(box('taras z balustradą', B.u0, B.u1, B.v0, B.v1, B.h), box('balustrada', B.u0, B.koniec + B.slimak, B.v1 - B.gr, B.v1, B.h + B.H), box('balustrada', B.u0, B.u0 + B.gr, B.v0, B.v1 - B.gr, B.h + B.H));
  for (let i = 1; i <= B.n; i++) out.push(box('stopień', B.u1 + (i - 1) * B.d, B.u1 + i * B.d, B.v0, B.v1, B.h * (1 - i / (B.n + 1)), { stairs: true }));
  return out;
}
// Skośne krawędzie hubby, po dwie na murek; płaski odcinek nad podestem znajduje samo edges.js. Trafiają do city.porecze, czyli na listę ślizgów.
// Otwarty brzeg tarasu z balustradą też jest tu, bo edges.js odrzuca cały bok, gdy na jego części stoi balustrada.
export const zachodEdges = () => { const H = HUBBA, B = BALUSTRADA, [px, pz] = toWorld(B.koniec + B.slimak + 0.2, B.v1), [qx, qz] = toWorld(B.u1, B.v1); return [{ place: 'taras przy Pałacu', ax: px, az: pz, bx: qx, bz: qz, y: B.h, rail: false }, ...[-1, 1].flatMap((s) => [0, H.gr].map((g) => { const u = H.u + s * (H.w + g), [ax, az] = toWorld(u, H.v1), [bx, bz] = toWorld(u, H.v0); return { place: 'hubba przy Pałacu', ax, az, bx, bz, y: H.end, y2: H.top, rail: false, stair: true }; }))]; };

// Prace z atlasu miasta na betonowych ścianach tarasów, w formacie data/graffiti.js: [numer, strona ściany (−1 północna, 1 południowa), czy od środka, v, środek y, wysokość].
const PRACE_TU = [[46, -1, true, 93.6, 1.24, 0.95], [295, 1, true, 93.8, 1.2, 0.86], [48, -1, false, 92.6, 1.0, 1.45], [296, 1, false, 92.5, 0.95, 1.25]];
export const zachodGraffiti = () => PRACE_TU.flatMap(([nr, s, wewn, v, y, h]) => { const T = TARASY, n = wewn ? -s : s, [x, z] = toWorld(T.u + s * (T.w + (wewn ? 0 : T.wall)), v); return [nr, x * 100, y * 100, z * 100, Math.atan2(n * C, n * S) * 1000, h * 100, 0, 0]; });

// Rozbiegi, lądowania i blaty bez drzew (drzewa ze skanu GUGiK stoją czasem tuż przy ścianie): [u0, u1, v0, v1].
const BEZ_DRZEW = [[SKARPA.u0 - 0.5, SKARPA.u1 + 0.5, SKARPA.v0 - 0.5, SKARPA.v1 + 7.5], [PLATFORMA.u0 - 4.5, PLATFORMA.u1 + 4.5, PLATFORMA.v0 - 0.5, PLATFORMA.v1 + 1.5],
  [TARASY.u - TARASY.w - 0.8, TARASY.u + TARASY.w + 0.8, TARASY.v - 0.5, TARASY.v + 12.5], [HUBBA.u - 7.5, HUBBA.u + 7.5, HUBBA.v0 - 0.5, HUBBA.v1 + 5.5], [BALUSTRADA.u0 - 0.5, BALUSTRADA.u1 + 1.5, BALUSTRADA.v0 - 0.5, BALUSTRADA.v1 + 4]];
// Woła się raz, przed settle(): chodnik z OSM omija tarasy od strony jezdni, a przedmioty z rozbiegów i lądowań idą obok.
export function zachod(city) {
  const T = TARASY, cm = (u, v) => toWorld(u, v).map((q) => Math.round(q * 100));
  for (const t of Object.values(city.tiles)) {
    t.paths = t.paths.flatMap((p) => {
      if (p.k !== 'f') return [p]; const q = []; for (let i = 0; i < p.p.length; i += 2) q.push(toLocal(p.p[i] / 100, p.p[i + 1] / 100));
      const on = ([u, v]) => Math.abs(u - T.u) < T.w + 1 && v > T.v && v < T.v + T.n * T.d + 0.8, a = q.findIndex(on); if (a < 1) return [p]; let b = a; while (on(q[b + 1] ?? [0, 0])) b++; if (b + 1 >= q.length) return [p];
      const v = T.v + T.n * T.d + 0.95; return [{ ...p, p: p.p.slice(0, a * 2) }, { ...p, w: 160, p: [...p.p.slice(a * 2 - 2, a * 2), ...cm(T.u - T.w - 1.6, v), ...cm(T.u + T.w + 1.4, v), ...p.p.slice(b * 2 + 2, b * 2 + 4)] }, { ...p, p: p.p.slice(b * 2 + 2) }].filter((r) => r.p.length > 3);
    });
    t.trees = t.trees.filter((_, i) => { const k = i - (i % 2), [u, v] = toLocal(t.trees[k] / 100, t.trees[k + 1] / 100); return !BEZ_DRZEW.some(([a, b, c, d]) => u > a && u < b && v > c && v < d); });
    for (let i = 0; i < (t.props?.length ?? 0); i += 5) {
      const [u, v] = toLocal(t.props[i + 1] / 100, t.props[i + 2] / 100), put = (a, b) => { [t.props[i + 1], t.props[i + 2]] = cm(a, b); };
      if (Math.abs(u - T.u) < T.w + 0.5 && v > T.v && v < T.v + T.n * T.d + 2) put(u - 12.3, 96.2); // ławka i kosz sprzed portyku
      else if (u > SKARPA.u0 - 2 && u < SKARPA.u1 + 1 && v > SKARPA.v1 && v < 90) put(u, v + 8.2); // stojaki rowerowe spod skarpy: za chodnik
    }
  }
  (city.solids ??= []).push(...zachodSolids()); (city.porecze ??= []).push(...zachodEdges());
}
