// Ruchome wyposażenie placu Centralnego i placu Defilad, którego nie ma w OSM: długi stół, fotele, leżaki, poidełka, niskie rurki przy trawnikach,
// granitowe słupy z planem dawnych ulic, misy z bylinami, poręcze, żółte siedziska przy muzeum i plenerowa wystawa.
// Wygląd ze zdjęć z kwietnia i czerwca 2026 r., rozmieszczenie przybliżone (docs/referencje-plac-centralny.md).
// Tu tylko dane i kolizje; siatki buduje decor/plac-meble.js.
import { inPolygon, distToSegment } from '../geo/polygon.js';
import { PROP } from '../data/props.js';
import { pomnikiSolids, SHOW_NEON, NEON, HEAD, NOZYCZKI, OBELISKS } from './pomniki.js';
import { CANDELABRA, RING_BENCHES, PODESTY, PODEST_H, BOULDERS, TRIBUNE, MASTS, SITE, MSN, TRYB } from './muzeum-sztuki.js';
import { STOPNIE, wysokoscOsi, naOsie } from '../geo/stopnie-placu.js';
import { budowaSolids, budowaKrawedzie, budowaOmijaj, WEJSCIA, otwor } from './budowa-tr.js';

export const MEBLE = { chairs: [], deck: [], taps: [], pillars: [], rurki: [], bowls: [], rails: [], cubes: [], frames: [], beds: [], sznurki: [], table: null };
const PILLARS = [[193.5, -51.5, 70], [137.5, -57, 70], [226, -62.5, 70]], TAPS = [[114.6, -55.1], [207.5, -37.5]];
// Układ trybuny: u na południe, v w stronę Pałacu. Stół stoi równolegle do trybuny, na wschód od stopni górnego placu.
const A0 = (TRIBUNE.angle * Math.PI) / 180, C0 = Math.cos(A0), S0 = Math.sin(A0);
export const onPlac = (u, v) => [TRIBUNE.x + u * C0 - v * S0, TRIBUNE.z + u * S0 + v * C0];
// Kontenery budowy teatru: 4 × 2 sztuki, galeria i schody od strony placu. u i v jak w decor/plac-centralny.js (środek 151, −48), x i z we własnych osiach bloku: x wzdłuż (rosnące ku małym v), z od ściany z drzwiami na zewnątrz.
export const KONTENERY = { u: -148.8, v: 44.3, krok: 4.4, l: 4.36, w: 2.4, h: 2.56, pietro: 2.6, galeria: [1.22, 2.38], schody: { x: [3.5, 4.5, 7.62], z: [2.4, 3.35] }, slupki: [-8.7, -4.4, 0, 3.42, 8.7] };
export const przyKontenerach = (x, z) => { const u = KONTENERY.u + z, v = KONTENERY.v - x; return [151 + u * C0 - v * S0, -48 + u * S0 + v * C0]; };
export const TABLE = { u: [-19, 5], v: 48.5, n: 9 };
// Rurki przy trawniku od strony Pałacu: w czerwcu 2026 stały tu słupki z czarną taśmą, a Tadeusz chce rurkę do jazdy na desce. Linie to granica trawy i płyt z OSM, trawa po prawej stronie biegu (w osiach x, z);
// rurka stoi `od` metrów przed trawą, bo zeskok na trawę kończy się glebą. Przerwy są przy ławkach, głowie z brązu i na dojściach, a fotele stoją dalej od rurki, żeby było gdzie się rozpędzić.
export const RURKI = { h: 0.47, r: 0.03, od: 0.15, krok: 2.6, linie: [
  [[124.97, 7.48], [125.93, 9.95], [116.93, 13], [115.97, 10.13], [113.66, 10.93], [105.46, -12.47], [108.26, -13.44]], [[110.75, -14.29], [113.6, -15.27]], [[116.95, -16.44], [125.92, -19.54]],
  [[128.29, -20.35], [134.65, -22.55], [137.58, -21.42], [139.58, -15.3]], [[140.37, -12.89], [141.1, -10.65]], [[142.2, -7.3], [145.65, 3.28], [133.2, 7.49]], [[126.3, -5.66], [120.9, -3.81]]] };
const LEZAKI = { u: 5.6, v: -8.3, szer: 6 };
const DECK = [[98, -46], [100.5, -44.5], [96.5, -42.4], [106, -50], [159, -45.4], [159.5, -44.2], [104.5, -48.6], [163.5, -40.4], [165.2, -40.9], [186, -86.5], [188.3, -85.6]];

// Teren budowy TR za parkanem: latarnie parkowe z OSM już tam nie stoją.
const naBudowie = (x, z) => { let in0 = false; for (let i = 0, j = SITE.length - 1; i < SITE.length; j = i++) if (SITE[i][1] > z !== SITE[j][1] > z && x < ((SITE[j][0] - SITE[i][0]) * (z - SITE[i][1])) / (SITE[j][1] - SITE[i][1]) + SITE[i][0]) in0 = !in0; return in0; };
export function furnishPlac(city) {
  for (const k of ['chairs', 'deck', 'taps', 'pillars', 'rurki', 'bowls', 'rails', 'cubes', 'frames', 'beds', 'sznurki']) MEBLE[k].length = 0; MEBLE.table = null;
  const T = city.tileSize, tiles = []; for (let i = Math.floor(40 / T) - 1; i <= Math.floor(262 / T); i++) for (let j = Math.floor(-125 / T); j <= Math.floor(45 / T); j++) if (city.tiles[`${i},${j}`]) tiles.push(city.tiles[`${i},${j}`]);
  if (!city.tiles[`${Math.floor(TRIBUNE.x / T)},${Math.floor(TRIBUNE.z / T)}`]) return; // plac poza pobranym obszarem
  // Trybunę, maszty i ogrodzenie budowy rysujemy sami, więc znikają ich uproszczone odpowiedniki z OSM.
  const near = (x, z) => { const a = x - TRIBUNE.x, b = z - TRIBUNE.z, u = a * C0 + b * S0, v = -a * S0 + b * C0; return Math.abs(u) < 14 && v > -6 && v < 10.5; };
  const toSite = (x, z) => SITE.reduce((d, p, i) => { const q = SITE[(i + 1) % SITE.length], ex = q[0] - p[0], ez = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * ex + (z - p[1]) * ez) / (ex * ex + ez * ez))); return Math.min(d, Math.hypot(x - p[0] - ex * t, z - p[1] - ez * t)); }, 1e9);
  for (const t of tiles) {
    if (t.fences) t.fences = t.fences.filter((f) => { let all = true; for (let i = 0; i < f.p.length; i += 2) { const x = f.p[i] / 100, z = f.p[i + 1] / 100; if (!near(x, z) && !(f.k !== 'h' && (toSite(x, z) < 1.2 || naBudowie(x, z)))) all = false; } return !all; });
    // Rabaty górnego placu (w OSM leisure=garden, surface=gravel) rysuje decor/plac-centralny.js: kora w obrzeżu, a rośliny ustawia data/rabaty.js.
    t.areas = t.areas.filter((a) => { if (a.k !== 'grass') return true; const r = a.r[0]; let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i] / 50 / r.length; z += r[i + 1] / 50 / r.length; } const e = x - TRIBUNE.x, f = z - TRIBUNE.z, u = e * C0 + f * S0, v = -e * S0 + f * C0; if (Math.abs(u) > 56 || v < 57 || v > 106) return true; MEBLE.beds.push(a.r.map((q) => { const o = []; for (let i = 0; i < q.length; i += 2) o.push([q[i] / 100, q[i + 1] / 100]); return o; })); return false; });
    if (t.parkLamps) { const keep = []; for (let i = 0; i < t.parkLamps.length; i += 3) if (!naBudowie(t.parkLamps[i] / 100, t.parkLamps[i + 1] / 100) && !MASTS.some(([a, b]) => Math.hypot(a - t.parkLamps[i] / 100, b - t.parkLamps[i + 1] / 100) < 2)) keep.push(...t.parkLamps.slice(i, i + 3)); t.parkLamps = keep; }
  }
  for (const t of tiles) if (t.props) { const keep = []; for (let i = 0; i < t.props.length; i += 5) if (t.props[i] !== PROP.PLANTER || Math.hypot(t.props[i + 1] / 100 - NOZYCZKI.x, t.props[i + 2] / 100 - NOZYCZKI.z) > 6.5) keep.push(...t.props.slice(i, i + 5)); t.props = keep; } // wymyślony kwietnik stał tam, gdzie są nożyczki
  // Na zdjęciach z 2026 r. nie ma tu drewnianych skrzyń, a murki przy latarniach to jeden pełny podest (PODESTY), więc obrysy z OSM znikają.
  const uv = (x, z) => { const a = x - TRIBUNE.x, b = z - TRIBUNE.z; return [a * C0 + b * S0, b * C0 - a * S0]; }, naPodescie = (x, z) => { const [u, v] = uv(x, z); return PODESTY.some(([a, b, c]) => u > a - 1 && u < b + 1 && v > c - 0.5 && v < 67.5); };
  for (const t of tiles) {
    if (t.fences) t.fences = t.fences.filter((f) => { if (f.k !== 'w') return true; for (let i = 0; i < f.p.length; i += 2) if (!naPodescie(f.p[i] / 100, f.p[i + 1] / 100)) return true; return false; });
    if (t.props) { const o = []; for (let i = 0; i < t.props.length; i += 5) { const [u, v] = uv(t.props[i + 1] / 100, t.props[i + 2] / 100); if (t.props[i] === PROP.PLANTER && Math.abs(u) < 60 && v > -66 && v < 57) continue; o.push(...t.props.slice(i, i + 5)); } t.props = o; }
  }
  const ring = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; }, taken = [];
  const every = (list, n, r) => { for (let i = 0; i < (list?.length ?? 0); i += n) taken.push([list[i] / 100, list[i + 1] / 100, r]); };
  for (const t of tiles) { every(t.trees, 2, 0.9); every(t.parkLamps, 3, 0.8); for (let i = 0; i < (t.props?.length ?? 0); i += 5) taken.push([t.props[i + 1] / 100, t.props[i + 2] / 100, Math.max(1, t.props[i + 4] / 200)]); }
  for (const q of WEJSCIA) { const { a, b } = otwor(q), n = [(b[1] - a[1]) / 5, (a[0] - b[0]) / 5]; for (let k = -1; k <= 1; k++) for (const e of [0, 0.5, 1]) taken.push([a[0] + (b[0] - a[0]) * e + n[0] * k * 4, a[1] + (b[1] - a[1]) * e + n[1] * k * 4, 2.4]); } // przed wejściami na budowę nic nie stoi
  for (const [x, z] of CANDELABRA) taken.push([x, z, 1.6]); for (const [x, z] of RING_BENCHES) taken.push([x, z, 2.2]); for (const [x, z] of BOULDERS) taken.push([x, z, 1.2]);
  const free = (x, z, m) => !taken.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + m), lawns = tiles.flatMap((t) => t.areas.filter((a) => a.k === 'grass').map((a) => a.r.map(ring))), onLawn = (x, z) => lawns.some((r) => inPolygon(x, z, r)) || MEBLE.beds.some((r) => inPolygon(x, z, r));
  const solids = (city.solids ??= []), box = (id, x, z, h, w) => solids.push({ id, y0: 0, y1: h, rings: [[[x - w, z - w], [x + w, z - w], [x + w, z + w], [x - w, z + w]]] });
  const slab = (id, h, pts) => solids.push({ id, y0: 0, y1: h, rings: [pts] }), rect = (id, h, u0, u1, v0, v1) => slab(id, h, [onPlac(u0, v0), onPlac(u1, v0), onPlac(u1, v1), onPlac(u0, v1)]);
  solids.push(...budowaSolids()); (city.porecze ??= []).push(...budowaKrawedzie()); (city.omijaj ??= []).push(...budowaOmijaj()); // parkan z trzema wejściami, wykop i przeszkody: budowa-tr.js
  { // podesty latarni: równy blat nad pochyłym gruntem, w dwóch częściach, bo grunt załamuje się na górnym stopniu
    const S = STOPNIE, blat = (x, z) => PODEST_H - wysokoscOsi(...naOsie(x, z)); for (const [a, b, c, d] of PODESTY) for (const [v0, v1] of [[c, S.v1], [S.v1, d]]) solids.push({ id: 'podest latarni', y0: 0, y1: PODEST_H - wysokoscOsi((a + b) / 2, v0), ramp: blat, poziom: true, rings: [[onPlac(a, v0), onPlac(b, v0), onPlac(b, v1), onPlac(a, v1)]] });
  }
  { // kontenery z piętrem; schody są tylko do oglądania, więc zamyka je bryła do poręczy
    const K = KONTENERY, bryla = (id, h, a, b, c, d) => slab(id, h, [[a, c], [b, c], [b, d], [a, d]].map((p) => przyKontenerach(...p))); bryla('kontenery budowy', 5.2, -8.8, 8.8, -K.w / 2, K.w / 2);
    bryla('schody budowy', 3.7, K.schody.x[0], K.schody.x[2], K.galeria[1] + 0.02, K.schody.z[1]); for (const x of K.slupki) bryla('słupek galerii', 3.7, x - 0.05, x + 0.05, K.galeria[1] - 0.1, K.galeria[1]);
  }
  { const t = city.tiles[`${Math.floor(TRIBUNE.x / T)},${Math.floor(TRIBUNE.z / T)}`]; t.drzewka = TRYB.drzewka.map(([u, v, y, h]) => [...onPlac(u, v), y, h]); }
  for (const [x, z] of MASTS) taken.push([x, z, 0.8]);
  solids.push(...pomnikiSolids(city)); for (const [x, z, r] of [...(SHOW_NEON ? [[...NEON, 4.6]] : []), [...HEAD, 2.4], [NOZYCZKI.x, NOZYCZKI.z, 3], [...OBELISKS[0], 5]]) taken.push([x, z, r]);
  { // długi stół z ławami
    const { u: [a, b], v } = TABLE; MEBLE.table = TABLE; rect('stół', 0.76, a, b, v - 0.42, v + 0.42); for (const s of [-1, 1]) rect('ława', 0.46, a, b, v + s * 0.86 - 0.19, v + s * 0.86 + 0.19);
    for (let u = a; u <= b; u += 1.5) taken.push([...onPlac(u, v), 1.5]);
  }
  // Poręcze przy biegach z OSM; pierwsza stoi 3 m dalej na północ niż w OSM (−23,6), bo środkiem schodów biegną dwie linie na deskę.
  for (const u of [-20.6, 3.6, 17.4, 23.5]) { MEBLE.rails.push(u); rect('poręcz', 0.95, u - 0.05, u + 0.05, 57.7, 60.4); taken.push([...onPlac(u, 59), 1.6]); }
  const spot = (x, z, m) => { for (let k = 0; k < 40; k++) { const a = k * 2.4, r = 0.35 * Math.sqrt(k), p = [x + Math.cos(a) * r, z + Math.sin(a) * r]; if (free(...p, m) && !onLawn(...p)) return p; } return null; };

  for (const [x, z, a] of PILLARS) { const p = spot(x, z, 0.8); if (!p) continue; MEBLE.pillars.push([...p, a]); taken.push([...p, 0.8]); box('słup', ...p, 3.1, 0.32); }
  for (const [x, z] of TAPS) { const p = spot(x, z, 0.6); if (!p) continue; MEBLE.taps.push(p); taken.push([...p, 0.6]); box('poidełko', ...p, 1, 0.24); }
  { // żółte siedziska pod południową ścianą muzeum
    const a = (MSN.angle * Math.PI) / 180, c = Math.cos(a), q = Math.sin(a); for (const v of [15, 11.2, 5.4, 1.6, -5]) { const u = MSN.h + 4.2, p = [MSN.x + u * c - v * q, MSN.z + u * q + v * c]; if (!free(...p, 0.9) || onLawn(...p)) continue; MEBLE.cubes.push([...p, MSN.angle]); taken.push([...p, 1]); slab('siedzisko', 0.44, [[-0.42, -0.95], [0.42, -0.95], [0.42, 0.95], [-0.42, 0.95]].map(([k, l]) => [p[0] + k * c - l * q, p[1] + k * q + l * c])); }
  }
  for (let i = 0; i < 9; i++) { // łuk zielonych leżaków za wschodnią ścianą trybuny; dalej od ściany (v < −9) biegnie tor skaterki (t_murek)
    const t = (i - 4) / 4, k = t * 0.45, p = onPlac(LEZAKI.u + t * LEZAKI.szer, LEZAKI.v + t * t * 0.5); if (!free(...p, 0.45) || onLawn(...p)) continue;
    MEBLE.deck.push([...p, Math.atan2(C0, -S0) + k, 0]); taken.push([...p, 0.6]); box('leżak', ...p, 0.8, 0.35); }
  DECK.forEach(([x, z], i) => { const p = spot(x, z, 0.7); if (!p || naBudowie(...p)) return; MEBLE.deck.push([...p, 1.9 + ((i * 37) % 11) * 0.12, i % 3]); taken.push([...p, 0.7]); box('leżak', ...p, 0.8, 0.35); });

  // Fotele po dwa, trzy przy krawędziach dużych trawników, zwrócone do zieleni.
  const plaza = (x, z) => x > 100 && x < 240 && z > -100 && z < 8, area = (r) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  const przyRurce = (x, z) => RURKI.linie.some((L) => L.some((p, i) => i && distToSegment(x, z, ...L[i - 1], ...p) < 2.2));
  const big = lawns.filter((r) => area(r[0]) > 300 && plaza(...r[0][0]));
  big.forEach(([r], k) => {
    const sign = r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1; let left = 9 + (k % 3) * 5, n = 0;
    r.forEach((p, i) => {
      const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.01) return; const d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], o = [d[1] * sign, -d[0] * sign];
      for (; left < L; left += 24) {
        for (let j = 0; j < 2 + (n % 2); j++) { const s = left + (j - 0.6) * 1.25, w = 1.0 + (j % 2) * 0.35, x = p[0] + d[0] * s + o[0] * w, z = p[1] + d[1] * s + o[1] * w; if (!free(x, z, 0.65) || onLawn(x, z) || !plaza(x, z) || naBudowie(x, z) || przyRurce(x, z)) continue; MEBLE.chairs.push([x, z, Math.atan2(-o[1], -o[0]) + (((n * 13 + j * 7) % 9) - 4) * 0.12]); taken.push([x, z, 0.55]); box('fotel', x, z, 0.8, 0.3); }
        n++;
      }
      left -= L;
    });
  });
  for (const L of RURKI.linie) { // łamana odsunięta od trawy, narożniki na przecięciu odsuniętych boków; słupki co najwyżej co `krok`
    const n = L.slice(1).map((q, i) => { const l = Math.hypot(q[0] - L[i][0], q[1] - L[i][1]); return [(q[1] - L[i][1]) / l, -(q[0] - L[i][0]) / l]; });
    const p = L.map(([x, z], i) => { const a = n[Math.max(0, i - 1)], b = n[Math.min(n.length - 1, i)], k = RURKI.od / (1 + a[0] * b[0] + a[1] * b[1]); return [x + (a[0] + b[0]) * k, z + (a[1] + b[1]) * k]; }), slupki = [], top = RURKI.h + RURKI.r;
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = Math.max(1, Math.ceil(l / RURKI.krok)), u = [((b[0] - a[0]) / l) * RURKI.r, ((b[1] - a[1]) / l) * RURKI.r];
      for (let j = 1; j < c + (i < p.length - 1 ? 1 : 0); j++) slupki.push([a[0] + ((b[0] - a[0]) * j) / c, a[1] + ((b[1] - a[1]) * j) / c]);
      solids.push({ id: 'rurka przy trawniku', rura: true, y0: 0, y1: top, rings: [[[a[0] + u[1], a[1] - u[0]], [b[0] + u[1], b[1] - u[0]], [b[0] - u[1], b[1] + u[0]], [a[0] - u[1], a[1] + u[0]]]] }); city.porecze.push({ place: 'rurka przy trawniku', ax: a[0], az: a[1], bx: b[0], bz: b[1], y: top, rail: true });
    }
    MEBLE.rurki.push({ p, slupki });
  }
  // Sznurek na słupkach wokół dużych trawników. Biegnie tylko ich zewnętrznym brzegiem (w pobliżu otoczki wypukłej), więc zatoki z ławkami i sadzawka zostają otwarte. Bez kolizji: jest cienki, a deska i tak staje na trawie.
  for (const [r] of big) {
    const H = otoczka(r), blisko = (x, z) => H.some((p, i) => distToSegment(x, z, ...p, ...H[(i + 1) % H.length]) < 1.3), n = r.length, znak = r.reduce((s, p, i) => { const q = r[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1; let bieg = [];
    const koniec = () => { if (bieg.length > 1) MEBLE.sznurki.push(bieg); bieg = []; }, poza = (x, z) => !blisko(x, z) || przyRurce(x, z) || naBudowie(x, z) || near(x, z) || !plaza(x, z) || solids.some((s) => s.id !== 'fotel' && s.id !== 'leżak' && s.y1 > 0.3 && inPolygon(x, z, [s.rings[0]]));
    let reszta = 0; for (let i = 0; i < n; i++) { const p = r[i], q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.01) continue; const d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], o = [-d[1] * znak * 0.3, d[0] * znak * 0.3];
      for (let s = L > 2.4 ? 0.3 : reszta; s < L; s += 2.6) { const x = p[0] + d[0] * s + o[0], z = p[1] + d[1] * s + o[1], ost = bieg.at(-1); if (poza(x, z)) { koniec(); continue; } if (ost && Math.hypot(ost[0] - x, ost[1] - z) > 4) koniec(); if (ost && Math.hypot(ost[0] - x, ost[1] - z) < 0.9) continue; bieg.push([x, z]); }
      reszta = L > 2.4 ? 0 : Math.max(0, reszta - L) || 1.2; }
    koniec();
  }
}
// Otoczka wypukła (monotoniczny łańcuch Andrew).
function otoczka(r) { const P = r.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), pol = (L) => { const o = []; for (const p of L) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return [...pol(P), ...pol(P.reverse())]; }
