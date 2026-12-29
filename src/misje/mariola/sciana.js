// Ściana, po której wchodzi BTN: spis chwytów w metrach. u w prawo (tak, jak widzi wspinacz i Oskar z dołu), v w górę od tarasu nad wejściem. Bez three.js, wspólne dla zasad, rysunku i testu.
// Chwyt: { u, v, w połowa szerokości, r jakość dla dłoni 0–1, s jakość dla stopy 0–1, typ, mokry, luzny, golab }. Ściana jest zmyślona: to tor przeszkód do gry, a nie opis prawdziwej elewacji.
const { min, max, abs, floor, round } = Math;
export const ziarno = (s) => { let a = (s * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const SZER = 3.4; // m: połowa szerokości toru
export const PIETRO = 3.45, SZCZYT = 15.6;
// Półki, na których można stanąć, odpocząć i od których zaczyna się po odpadnięciu.
export const POLKI = [{ v: 0, u: 0, w: 3.4, nazwa: 'taras' }, { v: 5.2, u: -0.6, w: 1.5, nazwa: 'gzyms' }, { v: 10.4, u: 0.6, w: 1.5, nazwa: 'kosz do mycia okien' }, { v: SZCZYT, u: -0.1, w: 1.6, nazwa: 'dach napisu' }];
export const TYPY = {
  listwa: { r: 0.72, s: 0.85, w: 0.24, n: 'listwa' }, uchwyt: { r: 1, s: 0.7, w: 0.08, n: 'uchwyt' }, kratka: { r: 0.86, s: 0.8, w: 0.17, n: 'kratka' }, sruba: { r: 0.42, s: 0.6, w: 0.04, n: 'śruba' }, kant: { r: 0.55, s: 0.7, w: 0.13, n: 'kant' }, litera: { r: 0.9, s: 0.92, w: 0.16, n: 'litera' }, polka: { r: 0.95, s: 1, w: 1.5, n: 'półka' },
};
// Odcinki toru: [od, do, wagi typów, co przeszkadza].
export const ODCINKI = [
  { od: 0, do: 5.2, typy: ['listwa', 'listwa', 'uchwyt', 'kratka', 'uchwyt'], mokre: 0, luzne: 0, golebie: 0 },
  { od: 5.2, do: 10.4, typy: ['listwa', 'uchwyt', 'kratka', 'kant', 'listwa'], mokre: 0.28, luzne: 0.05, golebie: 0.05 },
  { od: 10.4, do: SZCZYT, typy: ['litera', 'litera', 'litera', 'kant', 'sruba'], mokre: 0.06, luzne: 0.12, golebie: 0.1 },
];
// Okna, w których ktoś może stanąć: { u, v (dół), w, h }.
export const OKNA = []; for (let p = 0; p < 5; p++) for (const u of [-2.25, -0.75, 0.75, 2.25]) OKNA.push({ u, v: 0.95 + p * PIETRO, w: 1.24, h: 1.75, p });
const srodek = (v) => { const l = [[0, 0], [2.6, 0.5], [5.2, -0.6], [7.8, -0.9], [10.4, 0.6], [13, 0.9], [SZCZYT, -0.1]]; let i = 0; while (i < l.length - 2 && l[i + 1][0] < v) i++; const [a, b] = [l[i], l[i + 1]], k = min(1, max(0, (v - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * k; }; // którędy wiedzie droga
export { srodek };
export function chwyty(los = ziarno(8)) {
  const l = []; for (const p of POLKI) if (p.v > 0 || p.nazwa === 'taras') l.push({ u: p.u, v: p.v, w: p.w, typ: 'polka', ...{ r: TYPY.polka.r, s: 1 }, polka: true });
  const dodaj = (O, u, y) => { const typ = O.typy[floor(los() * O.typy.length)], T = TYPY[typ], k = 0.88 + los() * 0.24, m = los() < O.mokre, z = los() < O.luzne, g = los() < O.golebie; if (abs(u) > SZER || l.some((q) => abs(q.v - y) < 0.13 && abs(q.u - u) < q.w + T.w + 0.06)) return false; return l.push({ u: round(u * 100) / 100, v: round(y * 100) / 100, w: T.w, r: min(1, T.r * k), s: min(1, T.s * k), typ, mokry: m, luzny: z && !m, golab: g }); };
  for (const O of ODCINKI) { let n = 0; for (let v = O.od + 0.4; v < O.do - 0.2; v += 0.29, n++) {
    const c = srodek(v + 0.4), y = () => v + (los() - 0.5) * 0.18; for (const s of n % 2 ? [-1, 1] : [1, -1]) for (let i = 0; i < 6 && !dodaj(O, c + s * (0.2 + los() * 0.26), y()); i++); // przy samej drodze zawsze jest coś po lewej i po prawej
    for (const d of [-2.4, -1.75, -1.15, -0.75, 0.75, 1.15, 1.8, 2.45]) if (los() < (abs(d) < 1 ? 0.8 : 0.34)) dodaj(O, c + d + (los() - 0.5) * 0.3, y());
  } }
  return l.sort((a, b) => a.v - b.v).map((q, id) => ({ id, ...q }));
}
