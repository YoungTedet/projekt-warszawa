// Dziesięć linii do nagrania (misje/film/seria): miejsce, droga i triki, każda w wersji spokojnej i ostrej. Bez three.js, wspólne dla gry, map i testu. Opis trasy: ../pilot.js.
// os(x, z, k): osie linii, u wzdłuż jazdy od początku krawędzi, v w prawo. `bok`: po której stronie skatera jedzie kamerzysta (m w prawo, ujemne w lewo). Po zmianie: npm run test:film.
const { cos, sin } = Math;
const os = (x, z, k) => (u, v = 0) => [+(x + u * cos(k) - v * sin(k)).toFixed(2), +(z + u * sin(k) + v * cos(k)).toFixed(2)];
// Prosta linia: v = odsunięcie od krawędzi, od/do = metry osi u; `s` w trikach podajemy w osi u, a zamieniamy na metry drogi.
// luk: punkty [u, v] pomiędzy, gdy trzeba coś ominąć po drodze (odchylenie do metra, więc długość się prawie nie zmienia).
const linia = (A, v, od, doo, tempo, triki, luk = []) => ({ droga: [A(od, luk[0]?.[1] ?? v), ...luk.map((p) => A(...p)), A(doo, v)], tempo, triki: triki.map((q) => ({ ...q, s: +(q.u - od).toFixed(2), ...(q.doU !== undefined ? { do: +(q.doU - od).toFixed(2) } : null), ...(q.na !== undefined ? { na: A(q.na, q.nv ?? 0) } : null) })) });
const f = (u, co, o) => ({ u, co, ...o }), slizg = (u, o) => ({ u, co: 'slizg', na: u + 2.8, ...o }), man = (u, doU) => ({ u, co: 'manual', doU });

const SCENA = os(242.3, 67.4, -1.92), WYSTAWA = os(403.1, 71.9, 1.22), DYWAN = os(446.3, 167.5, -0.35), ROBOTY = os(186.2, -196.3, -0.38), PRZESKOK = os(525.6, -120.1, 0.44), DWORZEC = os(-132.6, 309, -1.92), BIURKA = os(63.7, -417.1, -1.92), PLAN = os(-122.8, 61.3, -1.92), SILOWNIA = os(-332.4, -191.4, -0.31), KINO = os(-29.3, -291.6, -0.32);
const BARIERKI = [[-16, 2.4], [-8, 0]]; // najpierw obok ogrodzenia robót, potem najazdem na rurkę
export const LINIE = {
  scena: { luz: linia(SCENA, -1, -42, 34, 4.7, [f(-29, 'ollie'), slizg(-1.6), f(20, 'shove')]), ostro: linia(SCENA, -1, -42, 34, 5.2, [f(-29, 'kick'), slizg(-1.6, { flip2: 'shove', zejdz: 3 }), f(20, 'heel')]), bok: 1.4 },
  wystawa: { luz: linia(WYSTAWA, 1, -40, 28, 4.9, [f(-26, 'kick'), slizg(-1.6), f(16, 'heel')]), ostro: linia(WYSTAWA, 1, -40, 28, 5.4, [f(-26, 'varial'), slizg(-1.6, { flip: 'kick' }), f(16, 'tre')]), bok: 1.4 },
  dywan: { luz: linia(DYWAN, -1, -18, 32, 5, [f(-10.5, 'ollie'), slizg(-1.6, { zejdz: 6 }), f(20, 'kick')]), ostro: linia(DYWAN, -1, -18, 32, 5.5, [f(-10.5, 'kick'), slizg(-2.35, { tempo: 5.2, zejdz: 5, flip2: 'heel' }), f(20, 'hard')]), bok: -1.4 },
  roboty: { luz: linia(ROBOTY, 0, -36, 23, 5, [f(-25, 'shove'), slizg(-2.6), f(12.5, 'kick')], BARIERKI), ostro: linia(ROBOTY, 0, -36, 23, 5.5, [f(-25, 'heel'), slizg(-2.6, { flip: 'kick' }), f(12.5, 'tre')], BARIERKI), bok: -1.25 },
  przeskok: { luz: linia(PRZESKOK, 1, -44, 40, 4.2, [f(-33, 'ollie'), man(-22, -14), slizg(-1.6), f(16, 'shove'), man(26, 33)]), ostro: linia(PRZESKOK, 1, -44, 40, 4.8, [f(-33, 'shove'), man(-22, -12), slizg(-1.6), f(16, 'fshove'), man(26, 34)]), bok: -1.4 },
  dworzec: { luz: linia(DWORZEC, -1, -30, 24, 4.9, [f(-18, 'kick'), slizg(-1.6), f(14, 'heel')]), ostro: linia(DWORZEC, -1, -30, 24, 5.5, [f(-18, 'hard'), slizg(-1.6, { flip: 'kick' }), f(14, 'tre')]), bok: -1.4 },
  biurka: { luz: linia(BIURKA, -1, -15.5, 46, 5, [slizg(-1.6), f(18, 'kick'), f(33, 'heel')]), ostro: linia(BIURKA, -1, -15.5, 46, 5.5, [slizg(-1.6, { zejdz: 4, flip2: 'kick' }), f(18, 'varial'), f(33, 'tre')]), bok: -0.2 },
  plan: { luz: linia(PLAN, 1, -37, 44, 5, [f(-27, 'kick'), man(-19, -11), slizg(-1.6), f(20, 'shove'), f(33, 'heel')]), ostro: linia(PLAN, 1, -37, 44, 5.6, [f(-27, 'tre'), man(-19, -10), slizg(-1.6, { zejdz: 7, flip2: 'kick' }), f(20, 'hard'), f(33, 'varial')]), bok: -1.4 },
  silownia: { luz: linia(SILOWNIA, 0.7, -40, 44, 5.8, [f(-28, 'kick'), slizg(-1.6), f(16, 'shove'), f(31, 'heel')]), ostro: linia(SILOWNIA, 0.7, -40, 44, 6.6, [f(-28, 'tre'), slizg(-1.6, { tempo: 5.9, flip: 'kick' }), f(16, 'hard'), f(31, 'varial')]), bok: 0 },
  kino: { luz: linia(KINO, -1, -44, 50, 5.4, [f(-32, 'kick'), man(-21, -12), slizg(-1.6, { zejdz: 8, poprzek: 1 }), f(26, 'heel'), f(39, 'shove')]), ostro: linia(KINO, -1, -44, 50, 6, [f(-32, 'tre'), man(-21, -11), slizg(-1.6, { flip: 'kick', zejdz: 7, flip2: 'heel' }), f(26, 'hard'), f(39, 'varial')]), bok: -0.9 },
};
