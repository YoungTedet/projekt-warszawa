// Turnieje S.K.A.T.E. bez three.js i DOM: pięć turniejów, goście spoza tabeli, drabinka dla 12 skaterów i mecze, w których Oskara nie ma. Zasady meczu i siła skaterów są w ../skejt/. Sprawdza scripts/turniej-test.mjs.
// Drabinka: czterech najwyżej rozstawionych ma wolny los, ośmiu gra pierwszą rundę, dalej ćwierćfinał, półfinał i finał. Oskar zagra więc trzy albo cztery mecze.
import { Rywal, skater } from '../skejt/skaterzy.js';
import { Mecz } from '../skejt/zasady.js';
import { START, TABELA, spodziewany } from '../../gracz/ranking.js';

export const JA = 'oskar', RUNDY = ['Pierwsza runda', 'Ćwierćfinał', 'Półfinał', 'Finał'];
// Goście grają tylko w turniejach. Ten sam format co w ../skejt/skaterzy.js; siła wynika z elo według tej samej skali co u Danego i Majki.
const gosc = (id, imie, skad, elo, kolor, lubi, popisowe = [], o = {}) => ({ id, imie, kto: `turniej-${id}`, litera: `T-${id}`, skad, elo, kolor, lubi, popisowe, gosc: true, sila: 4.2 + (elo - 1080) * 0.0028, rowny: 1.2, nerwy: 0.6, ryzyko: 0.5, spryt: 0.2, skora: 0.5, reka: [0.34, 0.33, 0.33], tempo: 5.4, ...o });
export const GOSCIE = [
  gosc('kuba', 'Kuba Zawias', 'z Ochoty', 700, '#b8433d', { kick: 0.9, heel: -1.4, linia: -0.8, wy: -0.6 }, [], { nerwy: 0.9 }),
  gosc('inga', 'Inga', 'z Bródna', 760, '#d3a24a', { shove: 1.1, half: 0.5, '5050': 0.4, kick: -0.8, linia: -0.5 }),
  gosc('eryk', 'Eryk', 'z Tarchomina', 820, '#3f6bb0', { '50': 1.2, '5050': 0.6, przez: -1.2, boardslide: -0.6 }),
  gosc('leon', 'Leon', 'z Kabat', 880, '#7d6b45', { boardslide: 1, noseslide: 0.9, tailslide: -1.1, nosegrind: -0.6 }, [], { skora: 0.15 }),
  gosc('eliza', 'Eliza', 'z Żoliborza', 940, '#7a8bb5', { heel: 1.2, noseslide: 0.5, varial: -0.9, tre: -0.8 }, [], { nerwy: 0.2 }),
  gosc('szymek', 'Szymek', 'z Ursusa', 1000, '#8a5a9e', { przez: 0.8, half: 0.9, wy: -0.8, nosegrind: -0.7 }, [], { ryzyko: 0.9 }),
  gosc('toska', 'Tośka', 'z Łodzi', 1130, '#c26a35', { lipslide: 1, tailslide: 0.9, shove: -0.9, '50': -0.6 }, [], { spryt: 0.4 }),
  gosc('kapi', 'Kapi', 'z Gdańska', 1220, '#2f8c8c', { linia: 0.8, kick: 0.6, hard: -1.1, przez: -0.5 }, [], { rowny: 1.05 }),
  gosc('zyga', 'Zyga', 'z Katowic', 1300, '#5b5f66', { przez: 1, hard: 0.8, inward: 0.6, noseslide: -0.9, linia: -0.4 }, [], { nerwy: 0.3, skora: 0.8 }),
  gosc('smok', 'Smok', 'z Krakowa', 1380, '#3f8f4d', { tre: 1.1, varial: 0.6, tailslide: -0.8, heel: -0.5 }, [], { ryzyko: 0.9, skora: 0.3 }),
  gosc('nela', 'Nela', 'z Poznania', 1460, '#b0447a', { nosegrind: 0.9, wy: 0.6, linia: 0.4, half: -0.8, przez: -0.6 }, [], { spryt: 0.6, nerwy: 0.25 }),
];
// Od najłatwiejszego. Następny otwiera się po wygraniu poprzedniego. od: najniższe elo Oskara, takie jak progi poziomów w ranking.js. litery: do ilu liter gra się w kolejnych rundach.
// nagroda: zł za pierwszą wygraną (kolejne płacą jedną trzecią), punkty: do rankingu, tylko raz.
const KROTKO = [3, 3, 3, 5], DLUGO = [3, 3, 5, 5];
export const TURNIEJE = [
  { id: 'trzepak', nazwa: 'Trzepak Open', poziom: 'łatwy', spot: 'murek', od: 980, litery: KROTKO, nagroda: 150, punkty: 20, sklad: ['zosia', 'radek', 'kulka', 'dany', 'domino', 'kuba', 'inga', 'eryk', 'leon', 'eliza', 'szymek'] },
  { id: 'srodmiescie', nazwa: 'Puchar Śródmieścia', poziom: 'średni', spot: 'schody', od: 1080, litery: KROTKO, nagroda: 250, punkty: 25, sklad: ['radek', 'kulka', 'dany', 'domino', 'gustaw', 'majka', 'leon', 'eliza', 'szymek', 'toska', 'kapi'] },
  { id: 'beton', nazwa: 'Betonowa Liga', poziom: 'trudny', spot: 'schody', od: 1190, litery: DLUGO, nagroda: 400, punkty: 30, sklad: ['kulka', 'dany', 'domino', 'gustaw', 'majka', 'igla', 'toska', 'kapi', 'zyga', 'smok', 'szymek'] },
  { id: 'syrenka', nazwa: 'Złota Syrenka', poziom: 'bardzo trudny', spot: 'murek', od: 1310, litery: DLUGO, nagroda: 650, punkty: 35, sklad: ['domino', 'gustaw', 'majka', 'igla', 'bolo', 'pola', 'toska', 'kapi', 'zyga', 'smok', 'nela'] },
  { id: 'mistrz', nazwa: 'Mistrzostwa Warszawy', poziom: 'mistrzowski', spot: 'schody', od: 1430, litery: DLUGO, nagroda: 1000, punkty: 50, sklad: ['gustaw', 'majka', 'igla', 'bolo', 'pola', 'andrzej', 'domino', 'kapi', 'zyga', 'smok', 'nela'] },
];
export const turniej = (id) => TURNIEJE.find((t) => t.id === id);
export const zawodnik = (id) => skater(id) ?? GOSCIE.find((g) => g.id === id);
export const eloStale = (id) => GOSCIE.find((g) => g.id === id)?.elo ?? TABELA.find((s) => s.id === id)?.elo ?? START;
// Czy Oskar może się zapisać: null albo { powod: 'poprzedni' | 'elo', … }.
export function zamkniety(T, { wygrane = [], elo }) { const i = TURNIEJE.indexOf(T), p = TURNIEJE[i - 1]; if (p && !wygrane.includes(p.id)) return { powod: 'poprzedni', nazwa: p.nazwa }; return elo < T.od ? { powod: 'elo', od: T.od, brak: T.od - elo } : null; }

// ---------- drabinka ----------
// Stan zawodów (zapis w przeglądarce): { id, lista: 12 osób od najwyżej rozstawionej, wyniki: { 'runda-numer': { w: kto wygrał, l: [litery pierwszego, litery drugiego] } } }.
const PIERWSZA = [[8, 9], [5, 12], [7, 10], [6, 11]], WOLNI = [1, 4, 2, 3]; // kto z kim w pierwszej rundzie i kto na zwycięzcę czeka; numery rozstawienia
export const nowe = (T, elo, eloKogo = eloStale) => ({ id: T.id, wyniki: {}, lista: [JA, ...T.sklad].map((id) => [id, id === JA ? elo : eloKogo(id)]).sort((a, b) => b[1] - a[1]).map(([id]) => id) });
export const numer = (Z, id) => Z.lista.indexOf(id) + 1;
// Cała drabinka: cztery rundy meczów { r, i, kto: [id albo null, id albo null], wynik }.
export function drabinka(Z) {
  const m = (r, i, a, b) => ({ r, i, kto: [a, b], wynik: Z.wyniki[`${r}-${i}`] ?? null }), z = (n) => Z.lista[n - 1], w = (q) => q.wynik?.w ?? null, A = PIERWSZA.map(([a, b], i) => m(0, i, z(a), z(b))), B = WOLNI.map((n, i) => m(1, i, z(n), w(A[i]))), C = [0, 1].map((i) => m(2, i, w(B[i * 2]), w(B[i * 2 + 1])));
  return [A, B, C, [m(3, 0, w(C[0]), w(C[1]))]];
}
const wszystkie = (Z) => drabinka(Z).flat();
export const mojMecz = (Z) => wszystkie(Z).find((m) => !m.wynik && m.kto.includes(JA)) ?? null; // następny mecz Oskara, także gdy nie zna jeszcze rywala
export const odpadl = (Z) => wszystkie(Z).some((m) => m.wynik && m.kto.includes(JA) && m.wynik.w !== JA);
export const mistrz = (Z) => drabinka(Z)[3][0].wynik?.w ?? null;
export const zapiszWynik = (Z, m, w, l) => { Z.wyniki[`${m.r}-${m.i}`] = { w, l }; return Z; };
export const rywalOskara = (m) => m.kto.find((k) => k !== JA);

// Mecz dwóch skaterów bez obrazu: ta sama klasa Rywal i te same zasady, co w meczu z Oskarem.
export function rozegraj(a, b, { katalog, ile = 5, r = Math.random }) {
  const c = Math.floor(r() * 4), K = katalog.filter((_, i) => i % 4 === c); katalog = K.length > 20 ? K : katalog; // ćwierć zadań wystarcza, a liczy się cztery razy krócej
  const g = { ja: new Rywal(zawodnik(a), { katalog, r }), on: new Rywal(zawodnik(b), { katalog, r }) }, m = new Mecz(r() < 0.5 ? 'ja' : 'on', ile); let n = 0;
  while (!m.koniec && n++ < 500) { const k = m.teraz, t = m.faza === 'ustawia' ? g[k].wybiera(m.uzyte) : m.trik; m.wynik(g[k].probuje(t, { litery: m.litery[k], powtarza: m.faza !== 'ustawia' }), t); }
  if (!m.koniec) m.poddaj(r() < spodziewany(eloStale(a), eloStale(b)) ? 'on' : 'ja'); if (m.litery[m.koniec === 'ja' ? 'on' : 'ja'] < ile) m.litery[m.koniec === 'ja' ? 'on' : 'ja'] = ile; return { w: m.koniec === 'ja' ? a : b, l: [m.litery.ja, m.litery.on] };
}
// Rozgrywa mecze bez Oskara: do jego następnego meczu, a gdy odpadł albo wygrał, do końca zawodów. Oddaje klucze nowych meczów (do podkreślenia na drabince).
export function dograj(Z, { katalog, r = Math.random }) {
  const T = turniej(Z.id), nowe = []; for (let k = 0; k < 4 && k <= (mojMecz(Z)?.r ?? 9); k++) for (const { i } of drabinka(Z)[k]) { const m = drabinka(Z)[k][i]; if (m.wynik || m.kto.includes(JA) || m.kto.includes(null)) continue; const w = rozegraj(...m.kto, { katalog, ile: T.litery[k], r }); zapiszWynik(Z, m, w.w, w.l); nowe.push(`${k}-${i}`); } return nowe;
}
