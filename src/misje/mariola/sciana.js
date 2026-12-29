// Ściana, po której wchodzi BTN: spis chwytów w metrach. u w prawo (tak, jak widzi wspinacz i Oskar z dołu), v w górę od tarasu nad wejściem. Bez three.js, wspólne dla zasad, rysunku i testu.
// Chwyt: { u, v, w połowa szerokości, r jakość dla dłoni 0–1, s jakość dla stopy 0–1, typ, mokry, luzny, golab }. Ściana jest zmyślona: to tor przeszkód do gry, a nie opis prawdziwej elewacji.
const { min, max, abs, floor, round } = Math;
export const ziarno = (s) => { let a = (s * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const SZER = 3.4; // m: połowa szerokości toru
export const PIETRO = 2.6, SZCZYT = 15.6;
// Półki, na których można stanąć, odpocząć i od których zaczyna się po odpadnięciu.
export const POLKI = [{ v: 0, u: 0, w: 3.4, nazwa: 'taras' }, { v: 5.2, u: 0, w: 2.5, nazwa: 'gzyms' }, { v: 10.4, u: 0, w: 2.5, nazwa: 'kosz do mycia okien' }, { v: SZCZYT, u: -0.1, w: 1.6, nazwa: 'dach napisu' }];
// Trzy drogi między oknami (u = środek pasa ściany). Lewa: krótsza, bo drabinka jest rzadsza i pewniejsza, ale leje się po niej woda. Środek: wieje i patrzą ludzie z okien. Prawa: drobniejsze chwyty, za to z gzymsikami do odpoczynku.
export const DROGI = { lewa: { u: -1.8, mokre: 0.38, luzne: 0.02, co: 0.31, typy: ['uchwyt', 'uchwyt', 'listwa', 'kratka'] }, srodek: { u: 0, mokre: 0.06, luzne: 0.08, co: 0.3, typy: ['listwa', 'uchwyt', 'kratka', 'listwa'] }, prawa: { u: 1.8, mokre: 0.05, luzne: 0.05, co: 0.27, typy: ['listwa', 'kant', 'kratka', 'listwa'] } };
export const PAS = 0.45; // m: pół szerokości ściany między oknami
export const GZYMSIKI = [2.62, 7.82].map((v) => ({ u: 1.8, v, w: 0.36 }));
export const TYPY = {
  listwa: { r: 0.72, s: 0.85, w: 0.24, n: 'listwa' }, uchwyt: { r: 1, s: 0.7, w: 0.08, n: 'uchwyt' }, kratka: { r: 0.86, s: 0.8, w: 0.17, n: 'kratka' }, sruba: { r: 0.42, s: 0.6, w: 0.04, n: 'śruba' }, kant: { r: 0.55, s: 0.7, w: 0.13, n: 'kant' }, litera: { r: 0.9, s: 0.92, w: 0.16, n: 'litera' }, polka: { r: 0.95, s: 1, w: 1.5, n: 'półka' },
};
// Napis nad koszem: jedna droga dla wszystkich.
export const NAPIS = { od: 10.4, do: SZCZYT, typy: ['litera', 'litera', 'litera', 'kant', 'sruba'], mokre: 0.06, luzne: 0.12 };
// Okna, w których ktoś może stanąć: { u, v (dół), w, h }.
export const OKNA = []; for (let p = 0; p < 4; p++) for (const u of [-2.7, -0.9, 0.9, 2.7]) OKNA.push({ u, v: 0.6 + p * PIETRO, w: 0.9, h: 1.4, p });
export const naSzybie = (u, v, w = 0) => OKNA.some((o) => Math.abs(u - o.u) < o.w / 2 + w + 0.02 && v > o.v - 0.06 && v < o.v + o.h + 0.03);
const gora = [[10.4, 0], [13, 0.8], [SZCZYT, -0.1]]; // którędy wiedzie droga po napisie
export const srodek = (v, droga = 'srodek') => { const D = DROGI[droga] ?? DROGI.srodek; if (v < 10.4) return D.u; let i = v > 13 ? 1 : 0; const [a, b] = [gora[i], gora[i + 1]], k = min(1, max(0, (v - a[0]) / (b[0] - a[0]))), x = a[1] + (b[1] - a[1]) * k; return x; }; // po koszu przechodzi się na środek
export function chwyty(los = ziarno(8)) {
  const l = []; for (const p of POLKI) l.push({ u: p.u, v: p.v, w: p.w, typ: 'polka', r: TYPY.polka.r, s: 1, polka: true }); for (const g of GZYMSIKI) l.push({ ...g, typ: 'polka', r: 0.95, s: 1, gzymsik: true }); let golebie = 0;
  const dodaj = (O, u, y) => { u = round(u * 100) / 100; y = round(y * 100) / 100; const typ = O.typy[floor(los() * O.typy.length)], T = TYPY[typ], k = 0.88 + los() * 0.24, m = los() < O.mokre, z = los() < O.luzne; if (abs(u) > SZER || naSzybie(u, y, T.w) || l.some((q) => abs(q.v - y) < 0.13 && abs(q.u - u) < q.w + T.w + 0.05)) return false; const g = golebie < 2 && y > 6 + golebie * 5 && !m && !z && los() < 0.2; if (g) golebie++; return l.push({ u, v: y, w: T.w, r: min(1, T.r * k), s: min(1, T.s * k), typ, mokry: m, luzny: z && !m, golab: g }); };
  // Pasy między oknami: przy samej drodze zawsze jest coś po lewej i po prawej, na szybach nic.
  for (const D of Object.values(DROGI)) { let n = 0; for (let v = 0.4; v < 10.2; v += D.co, n++) { if (POLKI.some((p) => v > p.v - 0.14 && v < p.v + 0.2 && p.v)) continue; const y = () => v + (los() - 0.5) * 0.12; for (const s of n % 2 ? [-1, 1] : [1, -1]) for (let i = 0; i < 8 && !dodaj(D, D.u + s * (0.1 + los() * 0.24), y()); i++); } }
  // Między piętrami można przejść w bok z jednej drogi na drugą.
  for (let p = 0; p < 4; p++) for (const v of [0.35, 2.3, 2.85]) { const y = v + p * PIETRO; if (y > 10.1 || (v === 0.35 && p) || POLKI.some((q) => q.v && abs(q.v - y) < 0.2)) continue; for (let u = -3; u <= 3.01; u += 0.5) if (los() < 0.8) dodaj(DROGI.srodek, u + (los() - 0.5) * 0.2, y + (los() - 0.5) * 0.1); }
  { let n = 0; for (let v = NAPIS.od + 0.4; v < NAPIS.do - 0.2; v += 0.29, n++) { const c = srodek(v + 0.4), y = () => v + (los() - 0.5) * 0.18; for (const s of n % 2 ? [-1, 1] : [1, -1]) for (let i = 0; i < 6 && !dodaj(NAPIS, c + s * (0.2 + los() * 0.26), y()); i++); for (const d of [-2.4, -1.75, -1.15, -0.75, 0.75, 1.15, 1.8, 2.45]) if (los() < (abs(d) < 1 ? 0.8 : v < 12 ? 0.6 : 0.34)) dodaj(NAPIS, c + d + (los() - 0.5) * 0.3, y()); } }
  return l.sort((a, b) => a.v - b.v).map((q, id) => ({ id, ...q }));
}
