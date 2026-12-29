// Ściana, po której wchodzi BTN: spis brył elewacji i krawędzi, które z nich wynikają. Metry: u w prawo (tak, jak widzi wspinacz), v w górę od tarasu nad wejściem, d od lica ściany w stronę ulicy. Bez three.js, wspólne dla zasad, rysunku i testu.
// Najpierw powstają bryły (parapety, gzymsy, kamienie filarów, rynna, klimatyzatory, stelaż i litery neonu), a chwytem jest zawsze ich prawdziwa krawędź, w dowolnym miejscu na jej długości. Ściana jest zmyślona: to tor do gry, a nie opis prawdziwego budynku.
// Chwyt: { u, v, w i h połowa długości w poziomie i w pionie, d wysunięcie, r jakość dla dłoni 0–1, s dla stopy 0–1, typ, pion, bok, mokry, luzny, golab }.
import LITERY from './litery.json' with { type: 'json' };
const { min, max, abs, floor, round, hypot } = Math, zaokr = (v) => round(v * 1000) / 1000;
export const ziarno = (s) => { let a = (s * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const SZER = 3.4, B = 4.1, GLEB = 2.75, SZYBA = -0.24; // m: połowa szerokości toru, połowa szerokości wykusza, głębokość pokoi, cofnięcie szyby
export const PIETRO = 2.6, SZCZYT = 15.6;
// Półki, na których można stanąć, odpocząć i od których zaczyna się po odpadnięciu.
export const POLKI = [{ v: 0, u: 0, w: 3.9, d: 1.4, nazwa: 'taras' }, { v: 5.2, u: 0, w: 3.4, d: 0.36, nazwa: 'gzyms' }, { v: 10.4, u: 0, w: 3.4, d: 0.4, nazwa: 'dach wykusza' }, { v: SZCZYT, u: -0.1, w: 1.6, d: 0.42, nazwa: 'kładka nad neonem' }];
// Trzy drogi po filarach między oknami (u = oś filara). Lewa: rynna i dużo dużych kamieni, ale leje się po nich woda. Środek: wieje i patrzą ludzie z okien. Prawa: drobniejsze krawędzie, za to z klimatyzatorami i gzymsikami do odpoczynku.
export const DROGI = { lewa: { u: -1.8, mokre: 0.34, luzne: 0.02, co: 0.42, duze: 0.5 }, srodek: { u: 0, mokre: 0.05, luzne: 0.08, co: 0.43, duze: 0.36 }, prawa: { u: 1.8, mokre: 0.05, luzne: 0.05, co: 0.4, duze: 0.2 } };
export const PAS = 0.32; // m: pół szerokości filara
export const GZYMSIKI = [2.76, 7.96].map((v) => ({ u: 1.8, v, w: 0.36, d: 0.3 }));
export const TYPY = {
  kant: { r: 0.52, s: 0.62, n: 'wąska krawędź' }, kamien: { r: 0.74, s: 0.82, n: 'krawędź kamienia' }, wystep: { r: 0.93, s: 0.96, n: 'wysunięty kamień' }, parapet: { r: 0.9, s: 0.97, n: 'parapet' }, nadokno: { r: 0.8, s: 0.86, n: 'gzyms nad oknem' }, pas: { r: 0.84, s: 0.9, n: 'gzyms' }, wneka: { r: 0.62, s: 0.3, n: 'bok okna' }, rura: { r: 0.88, s: 0.34, n: 'rynna' }, obejma: { r: 0.55, s: 0.78, n: 'obejma rynny' }, klima: { r: 0.92, s: 0.95, n: 'klimatyzator' }, belka: { r: 0.74, s: 0.84, n: 'belka stelaża' }, litera: { r: 0.86, s: 0.92, n: 'litera' }, polka: { r: 0.95, s: 1, n: 'półka' },
};
export const NAPIS = { od: 10.4, do: SZCZYT, mokre: 0.06, luzne: 0.1, teksty: [{ t: 'HOTEL', wys: 0.92, u: 0, v: 14.15, d: [0.1, 0.26] }, { t: 'Mariola', wys: 1.72, u: 0, v: 11.75, d: [0.1, 0.28] }] };
// Okna z pokojami: { u, v (dół), w, h, p piętro, nr }.
export const OKNA = []; for (let p = 0; p < 4; p++) for (const u of [-2.7, -0.9, 0.9, 2.7]) OKNA.push({ u, v: 0.6 + p * PIETRO, w: 1.16, h: 1.5, p, nr: OKNA.length });
const gora = [[10.4, 0], [13, 0.8], [SZCZYT, -0.1]]; // którędy wiedzie droga po napisie
export const srodek = (v, droga = 'srodek') => { const D = DROGI[droga] ?? DROGI.srodek; if (v < 10.4) return D.u; const i = v > 13 ? 1 : 0, [a, b] = [gora[i], gora[i + 1]], k = min(1, max(0, (v - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * k; }; // nad dachem wykusza jest jedna droga dla wszystkich
// Obrysy liter z pliku kroju: lista zamkniętych łamanych w metrach ściany.
export function obrysy({ t, wys, u, v }) {
  const S = wys / LITERY.resolution, L = []; let x0 = 0, a = Infinity, b = -Infinity; for (const c of t) { const G = LITERY.glyphs[c], q = G.o.trim().split(/\s+/); let i = 0, l = null, x = 0, y = 0; const n = () => Number(q[i++]); while (i < q.length) { const op = q[i++]; if (op === 'm') { l = []; L.push(l); x = n(); y = n(); l.push([x0 + x * S, y * S]); } else if (op === 'l') { x = n(); y = n(); l.push([x0 + x * S, y * S]); } else if (op === 'q') { const ex = n(), ey = n(), cx = n(), cy = n(); for (let k = 1; k <= 4; k++) { const s = k / 4, m = 1 - s; l.push([x0 + (m * m * x + 2 * m * s * cx + s * s * ex) * S, (m * m * y + 2 * m * s * cy + s * s * ey) * S]); } x = ex; y = ey; } } x0 += G.ha * S; }
  for (const l of L) for (const p of l) { a = min(a, p[0]); b = max(b, p[0]); } const du = u - (a + b) / 2; return L.map((l) => l.map(([x, y]) => [x + du, y + v]));
}
const wSrodku = (L, x, y) => { let k = false; for (const l of L) for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [ax, ay] = l[i], [bx, by] = l[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) k = !k; } return k; };
const OBRYSY = NAPIS.teksty.map((q) => ({ ...q, L: obrysy(q) })), wLiterze = (x, y) => OBRYSY.some((q) => wSrodku(q.L, x, y));
// Górne krawędzie liter: kawałki obrysu prawie poziome, pod którymi jest blacha, a nad nimi powietrze.
function krawedzieLiter() {
  const K = []; for (const q of OBRYSY) for (const l of q.L) { let c = null; const n = l.length, zamknij = () => { if (c && c.b - c.a > 0.11) K.push({ u: (c.a + c.b) / 2, w: (c.b - c.a) / 2, v: c.s / c.d, d: q.d[1] }); c = null; }; for (let i = 0; i < n; i++) { const [ax, ay] = l[i], [bx, by] = l[(i + 1) % n], dx = bx - ax, dy = by - ay, mx = (ax + bx) / 2, my = (ay + by) / 2, L = hypot(dx, dy); if (L < 1e-5) continue; if (abs(dx) > 1e-5 && abs(dy / dx) < 0.5 && wSrodku(q.L, mx, my - 0.012) && !wSrodku(q.L, mx, my + 0.012)) { const lo = min(ax, bx), hi = max(ax, bx); if (!c) c = { a: lo, b: hi, s: my * L, d: L }; else { c.a = min(c.a, lo); c.b = max(c.b, hi); c.s += my * L; c.d += L; } } else zamknij(); } zamknij(); } return K;
}
// Cała elewacja. Zwraca chwyty; w polu `bryly` są wszystkie klocki do narysowania: { co, u0, u1, v0, v1, d0, d1, mat, id chwytu }.
export function chwyty(los = ziarno(8)) {
  const l = [], E = []; let golebie = 0; const kloc = (co, u0, u1, v0, v1, d1, mat, d0 = 0) => { const e = { co, u0: zaokr(u0), u1: zaokr(u1), v0: zaokr(v0), v1: zaokr(v1), d0, d1, mat }; E.push(e); return e; };
  const chwyt = (typ, u, v, w, d, x = {}, O = null) => { const T = TYPY[typ], k = 0.92 + los() * 0.16, m = O ? los() < O.mokre : false, z = O && !x.pion ? los() < O.luzne : false, g = !!O && golebie < 2 && v > 6 + golebie * 5 && !m && !z && !x.pion && los() < 0.2; if (g) golebie++; const h = { u: zaokr(u), v: zaokr(v), w: zaokr(w), h: 0, d, r: min(1, T.r * k), s: min(1, T.s * k), typ, mokry: m, luzny: z && !m, golab: g, ...x }; l.push(h); return h; };
  const oba = (typ, u, v, w, d, gr, mat, O, x = {}, d0 = 0) => { const e = kloc(typ, u - w, u + w, v - gr, v, d, mat, d0), h = chwyt(typ, u, v, w, d, x, O); e.h = h; return h; };
  POLKI.forEach((p, i) => { oba('polka', p.u, p.v, p.w, p.d, i ? 0.13 : 0.12, i === 3 ? 'stal' : 'kamien', null, { polka: true }); }); for (const g of GZYMSIKI) oba('polka', g.u, g.v, g.w, g.d, 0.1, 'kamien', null, { gzymsik: true, polka: true });
  for (const o of OKNA) {
    const f = o.p * PIETRO, G = f + 2.76; oba('parapet', o.u, o.v, 0.7, 0.2, 0.08, 'kamien', { mokre: o.u < -1 && o.u > -2.8 && o.p % 2 ? 0.7 : 0.04, luzne: 0 }, {}, SZYBA - 0.02); oba('nadokno', o.u, o.v + o.h + 0.15, 0.7, 0.13, 0.09, 'kamien', { mokre: 0.05, luzne: 0 }); if (o.p % 2 === 0) oba('pas', o.u, G, 0.55, 0.17, 0.12, 'kamien', { mokre: 0.05, luzne: 0 });
    for (const s of [-1, 1]) chwyt('wneka', o.u + (s * o.w) / 2, o.v + 0.78, 0, 0, { pion: true, h: 0.5, bok: -s, okno: o.nr });
  }
  // Filary z boniowaniem: w każdym rzędzie dwa kamienie obok siebie, każdy wysunięty inaczej. Krawędzią jest wierzch kamienia nad fugą.
  for (const [nazwa, D] of Object.entries(DROGI)) for (const s of [-1, 1]) {
    let v = 0; const c = D.u + s * PAS / 2, stop = (y) => POLKI.some((p) => p.v && y > p.v - 0.16 && y < p.v + 0.12) || (nazwa === 'prawa' && GZYMSIKI.some((g) => y > g.v - 0.14 && y < g.v + 0.1)) || (nazwa === 'prawa' && [1.72, 6.92].some((q) => y > q - 0.5 && y < q + 0.05));
    while (v < 10.2) { let t = v + D.co * (0.82 + los() * 0.4); for (const p of [5.2, 10.4]) if (v < p - 0.13 && t > p - 0.2) t = p - 0.13; const z = los(), d = z < D.duze ? 0.17 : z < 0.82 ? 0.11 : z < 0.93 ? 0.07 : 0.03, typ = d > 0.15 ? 'wystep' : d > 0.1 ? 'kamien' : 'kant', w = PAS / 2 - 0.012; if (t - v > 0.09) { const e = kloc('kamien', c - w, c + w, v + 0.018, t - 0.018, d, 'kamien'); if (d > 0.05 && !stop(t - 0.018) && t - 0.018 > 0.3) e.h = chwyt(typ, c, t - 0.018, w, d, {}, D); } v = t; if ([5.07, 10.27].some((q) => abs(q - v) < 1e-6)) v += 0.13; }
  }
  for (const s of [-1, 1]) for (let v = 0; v < 10.3; v += 0.52) kloc('kamien', s > 0 ? 3.3 : -B, s > 0 ? B : -3.3, v + 0.018, min(10.27, v + 0.502), v % 1.04 < 0.5 ? 0.05 : 0.07, 'kamien');
  // Lewy filar: rynna na obejmach. Prawy: dwa klimatyzatory.
  for (let i = 0; i < 8; i++) { const a = [0.1, 1.4, 2.7, 4, 5.3, 6.6, 7.9, 9.2][i], b = i === 3 ? 5.05 : i === 7 ? 10.2 : a + 1.3, u = DROGI.lewa.u; kloc('rura', u - 0.052, u + 0.052, a, b, 0.29, 'rura', 0.185).h = chwyt('rura', u, (a + b) / 2, 0, 0.285, { pion: true, h: (b - a) / 2 - 0.12, bok: 0 }, { mokre: 0.3, luzne: 0 }); if (i) oba('obejma', u, a + 0.03, 0.085, 0.3, 0.06, 'stal', { mokre: 0.2, luzne: 0.04 }, {}, 0); }
  for (const v of [1.72, 6.92]) oba('klima', 1.8, v, 0.29, 0.36, 0.42, 'klima', null);
  // Stelaż neonu: słupy, poziome belki i litery. Belka za literą nie jest chwytem, bo nie da się za nią włożyć dłoni.
  const SL = [-3.4, -1.7, 0, 1.7, 3.4]; for (const u of SL) kloc('slup', u - 0.04, u + 0.04, 10.4, SZCZYT + 0.02, 0, 'stal', -0.08); for (let v = 10.86, n = 0; v < SZCZYT - 0.25; v += 0.4, n++) for (let i = 0; i < 4; i++) { const a = SL[i], b = SL[i + 1], c = srodek(v); if (los() > (c > a - 0.5 && c < b + 0.5 ? 0.96 : 0.62)) continue; const y = v + (los() - 0.5) * 0.08, e = kloc('belka', a, b, y - 0.045, y, 0.05, 'stal'); let p = null; for (let u = a + 0.06; u <= b - 0.05; u += 0.03) { const wolne = !wLiterze(u, y) && !wLiterze(u, y - 0.03) && !wLiterze(u, y + 0.05); if (wolne) p ??= u; if (p !== null && (!wolne || u + 0.03 > b - 0.05)) { const k = wolne ? u : u - 0.03; if (k - p > 0.16) { const h = chwyt('belka', (p + k) / 2, y, (k - p) / 2, 0.05, {}, NAPIS); if (h.luzny && k - p > 0.7) h.luzny = false; e.h ??= h.luzny ? null : h; if (h.luzny) (e.luzne ??= []).push(h); } p = null; } } }
  for (const k of krawedzieLiter()) if (!POLKI.some((p) => p.v && abs(p.v - k.v) < 0.12)) chwyt('litera', k.u, k.v, k.w, k.d, {}, { mokre: 0.05, luzne: 0 });
  const H = l.filter((q) => q.polka || abs(q.u) <= SZER + 0.1).sort((a, b) => a.v - b.v); H.forEach((q, id) => { q.id = id; }); H.bryly = E; H.relief = relief(E); return H;
}
// Jak daleko od lica sięga najbardziej wysunięta rzecz w pobliżu (u ± a, od v0 do v1): po tym ciało wie, ile musi się odsunąć.
const relief = (E) => { const l = [...E.filter((e) => e.co !== 'slup' && !(e.co === 'polka' && e.v1 === 0)), ...NAPIS.teksty.map((q) => { const p = OBRYSY.find((o) => o.t === q.t).L.flat(); return { u0: min(...p.map((r) => r[0])), u1: max(...p.map((r) => r[0])), v0: min(...p.map((r) => r[1])), v1: max(...p.map((r) => r[1])), d1: q.d[1] }; })]; return (u, v0, v1, a = 0.17) => { let d = 0; for (const e of l) if (e.d1 > d && e.u1 > u - a && e.u0 < u + a && e.v1 > v0 && e.v0 < v1) d = e.d1; return d; }; };
export const wOkno = (u, v) => OKNA.find((o) => abs(u - o.u) < o.w / 2 && v > o.v && v < o.v + o.h);
