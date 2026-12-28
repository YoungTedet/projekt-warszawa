// Silnik palców nowych postaci. Stan liczymy raz na osobę: sześć liczb na dłoń (kciuk, wskazujący, środkowy, serdeczny, mały: 0 prosty, 0,35 luźny, 1 zaciśnięty; szósta to rozstawienie, 0,35 zwykłe).
// Skąd cel: prawdziwe palce z nagrań albo policzone z ruchu ręki (public/ruchy/palce.bin, scripts/palce-dane.mjs), a przy trzymanych rzeczach pozy z POZY. Palce dochodzą do celu jeden po drugim, od małego do wskazującego.
// Ludzie z miasta mają dłoń z jednej kości, więc zgina ją shader (`wepnijPalce`).
import { J } from './rig.js';
import { PALCE_KLIPOW, WIERSZE_PALCE } from './palce-spis.js';
import { ODBITE, KLIPY_DODATKOW } from './dodatki.js';
import { SLOT } from './rzeczy-siatka.js';

// Dwa kształty dłoni (M męska, K damska), od małego palca do kciuka. Osie dłoni: t wzdłuż ramienia (42° od pionu), x do przodu, w od ciała. Palec: nasada, czubek (m), a potem to, co wypala scripts/miasto.mjs jako luźną dłoń, w stopniach: do środkowego palca, zgięcie u nasady, zgięcie w połowie.
export const PALCE = {
  M: [[-0.29, -0.042, 1.066, -0.262, -0.057, 1.056, 25, 16, 30], [-0.29, -0.014, 1.071, -0.228, -0.039, 1.044, 10, 14, 30], [-0.29, 0.005, 1.064, -0.22, -0.008, 1.027, 1, 9, 27], [-0.29, 0.032, 1.049, -0.232, 0.029, 1.012, -4, 4, 23], [-0.352, 0.03, 1.032, -0.307, 0.054, 0.993, -9, -24, 0]],
  K: [[-0.302, -0.033, 1.07, -0.2835, -0.0415, 1.06, 25, 16, 30], [-0.302, -0.008, 1.074, -0.2565, -0.025, 1.0495, 10, 14, 30], [-0.302, 0.0085, 1.065, -0.2505, 0, 1.0355, 1, 9, 27], [-0.302, 0.03, 1.052, -0.263, 0.0312, 1.0243, -4, 4, 23], [-0.362, 0.031, 1.036, -0.3255, 0.0462, 1.0056, -9, -24, 0]],
};
export const LUZ = [0.35, 0.33, 0.35, 0.37, 0.39, 0.35], ZASIEG = 25; // poza wypalona w siatce; dalej niż ZASIEG palców nie liczymy
export const POZY = {
  luz: LUZ, otwarta: [0.16, 0.06, 0.09, 0.13, 0.16, 0.55], piesc: [0.8, 0.95, 0.97, 0.97, 0.95, 0.25], bieg: [0.55, 0.62, 0.66, 0.7, 0.72, 0.3], wskazuje: [0.7, 0.04, 0.85, 0.9, 0.9, 0.3],
  telefon: [0.62, 0.5, 0.54, 0.58, 0.62, 0.4], ucho: [0.52, 0.42, 0.48, 0.54, 0.6, 0.35], kubek: [0.7, 0.56, 0.59, 0.62, 0.64, 0.35], uchwyt: [0.68, 0.8, 0.82, 0.84, 0.84, 0.25], drazek: [0.72, 0.7, 0.73, 0.76, 0.78, 0.3], kciuk: [0, 0.92, 0.95, 0.95, 0.93, 0.25],
};
// Klipy bez własnych palców: [wzór nazwy, lewa, prawa]; null = luźna. Pierwszy pasujący wygrywa.
const TRZYMA = [
  [/^(push|cart|wWozek|pBags|wSiatki|transparent|plakat|paczka|scoot|ride|drive|pull[FRBL])/, 'drazek', 'drazek'], [/^(leash|wSmycz|trolley|wWalizka|pCane|tow|walkBag|wTorba|pole|strap$)/, null, 'uchwyt'], [/^(wPlecak|straps|tourist)/, 'uchwyt', 'uchwyt'], [/^(walkSack|wSiatka)/, 'uchwyt', null],
  [/^sitKart/, 'telefon', null], [/^(call|walkCall|wTelefon|pCall|carPhone)/, null, 'ucho'], [/^(walkPhone|wEkran|phone|photo|sitPhone|pSelf|aText)/, null, 'telefon'], [/^(walkCup|wKubek|drink|sitDrink|aDrink|pTabSip)/, null, 'kubek'],
  [/^(nJog|run|dash|fist|mowaPiesc)/, 'bieg', 'bieg'], [/^mowaPalec/, null, 'wskazuje'], [/^(mowaRece|shrug|gape)/, 'otwarta', 'otwarta'],
].map(([w, l, p]) => [w, POZY[l] ?? null, POZY[p] ?? null]);
const pamiec = new Map(), trzyma = (c) => { let q = pamiec.get(c); if (q === undefined) pamiec.set(c, (q = TRZYMA.find(([w]) => w.test(c)) ?? null)); return q; };
let dane = null; export const wczytajPalce = async (base = import.meta.env?.BASE_URL ?? '/') => { try { const r = await fetch(`${base}ruchy/palce.bin`); if (!r.ok) throw new Error(r.status); ustawDane(new Uint8Array(await r.arrayBuffer())); } catch (e) { console.warn('palce: brak danych, zostają same pozy', e.message); } };
export function ustawDane(b) { if (b.length !== WIERSZE_PALCE * 12) throw new Error('palce.bin z innej wersji niż spis'); dane = b; }

const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), tmp = new Float32Array(12);
const KROKI = new Map(KLIPY_DODATKOW.filter((c) => c.pre).map((c) => [c.id, c])); // klipy z dojściem są dłuższe od swoich palców
// Cel z klipu `c` w fazie `f` (liczona jak w rowOf) do out; `lustro` zamienia dłonie. Zwraca 2 = palce z nagrania, 1 = policzone lub poza, 0 = luźna dłoń.
function zKlipu(c, f, cykle, out, lustro = false) {
  const D = KROKI.get(c); if (c.endsWith('@')) c = c.slice(0, -1); if (c.endsWith('~')) { c = c.slice(0, -1); lustro = !lustro; } if (ODBITE.has(c)) lustro = !lustro; // klipy wczytane w lustrze (dodatki.js)
  const k = dane && PALCE_KLIPOW[c], T = trzyma(c); if (cykle > 1) f /= cykle; f -= Math.floor(f); if (D) f = cl((f * D.n - D.pre) / D.zn, 0, 0.9999);
  for (let i = 0; i < 12; i++) out[i] = LUZ[i % 6];
  if (k) { const x = f * k[1], i0 = Math.min(k[1] - 1, Math.floor(x)), u = x - i0, o = (k[0] + i0) * 12; for (let i = 0; i < 12; i++) out[i] = (dane[o + i] + (dane[o + 12 + i] - dane[o + i]) * u) / 200; }
  if (lustro) for (let i = 0; i < 6; i++) { const v = out[i]; out[i] = out[i + 6]; out[i + 6] = v; }
  if (T && !(k && k[2])) for (const s of [0, 1]) { const q = T[s + 1]; if (q) for (let i = 0; i < 6; i++) out[s * 6 + i] = q[i]; } return k?.[2] ? 2 : k || T ? 1 : 0;
}
// Ile sekund palec potrzebuje na ok. 2/3 drogi: mały rusza pierwszy, wskazujący ostatni.
const CZAS = [0.12, 0.15, 0.12, 0.095, 0.07, 0.12], CEL = new Float32Array(12);
// Raz na klatkę na osobę. `CLIPS` = tabela klipów z human.js; `reka` = [lewa, prawa]: nazwa pozy, która ma pierwszeństwo (rzecz w dłoni); `d` = odległość od gracza, `t` = zegar w sekundach.
// `wiersze`: czyta klip z wiersza tekstury (rowA, rowB, mix), więc działa też u stojących, siedzących i w przejściach, a nie tylko w chodzie.
let spis = null; const klip = (CLIPS, w) => { // wiersz tekstury → [nazwa klipu, faza]; wersja krótkim krokiem (`low`) leży zaraz za pełną
  spis ??= Object.entries(CLIPS).map(([id, c]) => [c.row, id, c.n, c.low || 0]).sort((a, b) => a[0] - b[0]); let lo = 0, hi = spis.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (spis[m][0] <= w) lo = m; else hi = m - 1; }
  const [r, id, n, low] = spis[lo]; let k = w - 0.5 - r; if (low && k > n + 0.01) k -= low; return [id, cl(k / n, 0, 0.9999)];
};
// Co osoba trzyma w prawej dłoni, gdy sam ruch o tym nie mówi.
const W_DLONI = [['phone', 'telefon'], ['cup', 'kubek'], ['glass', 'kubek'], ['latte', 'kubek'], ['can', 'kubek'], ['butelka', 'kubek'], ['paczek', 'kubek'], ['ice', 'kubek'], ['vegR', 'uchwyt'], ['ballbag', 'uchwyt'], ['trolley', 'uchwyt']], rzecz = (a) => { const k = a.who?.slots; if (!k) return null; for (const [s, poza] of W_DLONI) if (k.has(SLOT[s])) return POZY[poza]; return null; };
export function palce(a, dt, { CLIPS, NIESIE, d = 0, t = 0, reka = null, wiersze = false }) {
  if (d > ZASIEG) { a.palce = null; return null; }
  const S = (a.palce ??= { v: Float32Array.of(...LUZ, ...LUZ), z: ((a.shift ?? a.row ?? 0) * 37.7) % 6.28, nowe: true }), C = CLIPS[a.clip], [idA, fA] = wiersze ? klip(CLIPS, a.rowA) : [a.clip, a.f ?? 0], z = zKlipu(idA, fA, wiersze ? 1 : C?.cykle ?? 1, CEL), chod = C?.stride > 0 && !a.sit, G = a.gest;
  const naloz = (id, waga, L, P) => { if (waga < 0.01 || !(L || P) || !CLIPS[id]) return; const c = CLIPS[id]; zKlipu(id, (G.row - c.row - 0.5) / c.n, 1, tmp, G.lustro); for (let i = 0; i < 12; i++) if (i < 6 ? L : P) CEL[i] += (tmp[i] - CEL[i]) * waga; };
  if (wiersze && a.mix > 0.02) { const [idB, fB] = klip(CLIPS, a.rowB); if (idB !== idA) { zKlipu(idB, fB, 1, tmp); for (let i = 0; i < 12; i++) CEL[i] += (tmp[i] - CEL[i]) * a.mix; } }
  if (wiersze && z < 2) { const q = rzecz(a), T = trzyma(idA); if (q && !T?.[2]) for (let i = 0; i < 6; i++) CEL[6 + i] = q[i]; }
  if (G) { const N = NIESIE?.[a.niesie]; if (N) { naloz(N.c, cl(G.stale ?? 0), G.maska & 16, G.maska & 32); if (N.gest) naloz(N.c, cl(G.w ?? 0), G.maska & 2, G.maska & 4); } else if (a.gra) naloz(a.gra.g.c, cl(G.w ?? 0), G.maska & 2, G.maska & 4); }
  if (reka) for (const s of [0, 1]) { const q = POZY[reka[s]]; if (q) for (let i = 0; i < 6; i++) CEL[s * 6 + i] = q[i]; }
  // Życie w dłoni: w marszu palce lekko pracują z ręką, na postoju co chwilę któryś drgnie; w zaciśniętej dłoni prawie wcale.
  const w = chod ? Math.sin((a.f ?? 0) * 6.283) * 0.05 : 0; for (let i = 0; i < 12; i++) { const p = i % 6, luz = cl(1.6 - 2 * CEL[i]), s = i < 6 ? -1 : 1; if (p < 5) CEL[i] += luz * (w * s + 0.035 * Math.sin(t * (0.7 + 0.13 * p) + S.z + i * 1.7) * (0.6 + 0.4 * Math.sin(t * 0.31 + S.z * 2 + s))); }
  const V = S.v; for (let i = 0; i < 12; i++) { const k = S.nowe ? 1 : 1 - Math.exp(-dt / (z === 2 ? CZAS[i % 6] * 0.35 : CZAS[i % 6])); V[i] += (cl(CEL[i], 0, 1.2) - V[i]) * k; } S.nowe = false; return S;
}

// ---------- palce obsady miasta ----------
const SK = 200, zwinTrzy = (v, o) => { let r = 0; for (let i = 2; i >= 0; i--) r = r * 256 + Math.round(cl(v[o + i], 0, 1.27) * SK); return r; }, PUSTE = [zwinTrzy(LUZ, 0), zwinTrzy(LUZ, 3)];
// Wiersz osoby w tKto: `tab` = widok na wiersz palców (po 4 liczby na osobę), `i` = numer w tym wierszu. Bez stanu zapisuje luźną dłoń, czyli siatkę bez zmian.
export function palceSetki(tab, i, a) { const S = a.palce, o = i * 4; if (!S) { tab[o] = tab[o + 2] = PUSTE[0]; tab[o + 1] = tab[o + 3] = PUSTE[1]; return; } for (let k = 0; k < 4; k++) tab[o + k] = zwinTrzy(S.v, k * 3); }
const st = Math.PI / 180, F3 = (v) => `vec3(${v.map((q) => q.toFixed(5)).join(', ')})`, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
// Nasada, staw w połowie i oś zgięcia każdego palca w siatce, w której luźna dłoń jest już wypalona. Oś jest prostopadła do palca i lekko skręcona, żeby w pięści czubki schodziły się do środka dłoni. Kciuk zgina się w poprzek dłoni, ku palcom.
const stawy = (T) => T.map((f, nr) => { const cb = Math.cos(f[6] * st), sb = Math.sin(f[6] * st), cz = Math.cos(f[7] * st), sz = Math.sin(f[7] * st), r = (v) => { const t = v[0] * cz + v[2] * sz; return [t * cb - v[1] * sb, v[1] * cb + t * sb, v[2] * cz - v[0] * sz]; }, e = [0, 1, 2].map((k) => (f[k + 3] - f[k]) * 0.45), m = r(e); return { n: f.slice(0, 3), m: m.map((v, k) => v + f[k]), os: nr === 4 ? norm(cross(norm(m), norm([0.25, -0.75, -0.6]))) : (() => { const w = Math.atan2(m[1], m[0]) + [-10, -5, 0, 5][nr] * st; return [-Math.sin(w), Math.cos(w), 0]; })() }; });
const OBA = [...stawy(PALCE.M), ...stawy(PALCE.K)], tab = (k) => `vec3[10](${OBA.map((q) => F3(q[k])).join(', ')})`;
// `wiersz` = numer wiersza palców w tKto. Zmienne `p` (m, układ gry), `n` i `bok` pochodzą z postac() w miasto.js.
const KAT_DLONI = 0.733; // rad: przy takim odwiedzeniu ręki zmierzono osie i stawy palców
export const glslPalce = (wiersz) => `
  void ramieP(inout vec3 p, inout vec3 n, float z, float s, float c){ s *= z; float y = p.y - ${J.shoulderY.toFixed(4)}, w = p.z - z * ${J.shoulderZ.toFixed(4)}; p.yz = vec2(y * c - w * s + ${J.shoulderY.toFixed(4)}, y * s + w * c + z * ${J.shoulderZ.toFixed(4)}); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); }
  const vec3 PN[10] = ${tab('n')}; const vec3 PM[10] = ${tab('m')}; const vec3 PO[10] = ${tab('os')}; const float PR[5] = float[5](-.8, -.35, .1, .6, 0.);
  vec3 obrotP(vec3 v, vec3 os, float s, float c){ return v * c + cross(os, v) * s + os * dot(os, v) * (1. - c); }
  void palce(int k, float kod, float z, inout vec3 p, inout vec3 n){
    int q = int(abs(kod) + .5) - 1, nr = q / 25, j = nr + (kod < 0. ? 5 : 0); float u = float(q - nr * 25) / 12., k1 = min(u, 1.), k2 = max(u - 1., 0.); vec4 d = texelFetch(tKto, ivec2(k, ${wiersz}), 0); vec2 h = z < 0. ? d.xy : d.zw;
    vec3 a = floor(mod(vec3(h.x) / vec3(1., 256., 65536.), 256.)) / ${SK}., b = floor(mod(vec3(h.y) / vec3(1., 256., 65536.), 256.)) / ${SK}.; float c = nr == 4 ? a.x - ${LUZ[0]} : nr == 3 ? a.y - ${LUZ[1]} : nr == 2 ? a.z - ${LUZ[2]} : nr == 1 ? b.x - ${LUZ[3]} : b.y - ${LUZ[4]}, r = (b.z - ${LUZ[5]}) * .5 * PR[nr] * k1;
    float g = c * (nr == 4 ? .9 : 1.35) * k1, m = c * (nr == 4 ? .8 : c < 0. ? 1.5 : 1.95) * k2; const float CA = ${Math.cos(0.733).toFixed(6)}, SA = ${Math.sin(0.733).toFixed(6)}; float y = p.y, w = p.z * z; vec3 v = vec3(-CA * y + SA * w, p.x, SA * y + CA * w), e = vec3(-CA * n.y + SA * n.z * z, n.x, SA * n.y + CA * n.z * z), os = PO[j];
    if (k2 > 0.) { float s = sin(m), o = cos(m); v = obrotP(v - PM[j], os, s, o) + PM[j]; e = obrotP(e, os, s, o); } { float s = sin(g), o = cos(g); v = obrotP(v - PN[j], os, s, o); e = obrotP(e, os, s, o); s = sin(r); o = cos(r); v = vec3(v.x * o - v.y * s, v.y * o + v.x * s, v.z) + PN[j]; e = vec3(e.x * o - e.y * s, e.y * o + e.x * s, e.z); }
    p = vec3(v.y, -CA * v.x + SA * v.z, z * (SA * v.x + CA * v.z)); n = vec3(e.y, -CA * e.x + SA * e.z, z * (SA * e.x + CA * e.z)); }`;
// Dokłada palce do shadera wierzchołków z miasto.js: definicję przed postac() i wywołanie tuż przed ułożeniem ramienia.
export function wepnijPalce(vert, wiersz, kat = KAT_DLONI) {
  const a = 'vec3 postac(vec3 p, vec3 n){', b = 'vec4 q = vec4(p, 1.);'; if (!vert.includes(a) || !vert.includes(b)) throw new Error('palce: zmienił się shader ludzi');
  const s = Math.sin(KAT_DLONI - kat).toFixed(6), c = Math.cos(KAT_DLONI - kat).toFixed(6), ruch = `palce(k, aUsta.w, bok, p, n);`; // siatka ma ręce pod innym kątem, więc dłoń na chwilę idzie do kąta pomiaru i wraca
  return vert.replace(a, `${glslPalce(wiersz)}\n  ${a}`).replace(b, `if (aUsta.w != 0. && bok != 0.) { ramieP(p, n, bok, -${s}, ${c}); ${ruch} ramieP(p, n, bok, ${s}, ${c}); } ${b}`);
}
