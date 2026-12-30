// Jak dobrze gra każdy skater: siła, repertuar, nerwy, forma, spryt i nauka na porażkach. Bez three.js; siły i ranking sprawdza symulacja w scripts/skejt-test.mjs.
//  sila 1–10 (skala wspólna z trudnością trików), rowny: jak ostro spada szansa powyżej siły (mniej = równiejszy), lubi: dodatki do siły dla cech triku, nerwy: ile siły traci pod presją,
//  ryzyko: o ile trudniejsze triki ustawia, niż pozwala siła, spryt 0–1: jak często celuje w to, co graczowi nie wychodzi, skora 0–1: odporność na docinki, reka: jak gra w kamień, papier, nożyce [kamień, papier, nożyce].
import { FLIPS } from '../../skate/tricks.js';
import { WSZYSTKIE, klucz, mozliwy, trudnosc, zKlucza } from './triki.js';

const { exp, max, min, abs, sqrt, log, cos, PI, round } = Math, clamp = (v, a, b) => min(b, max(a, v));
const gauss = (r) => sqrt(-2 * log(1 - r())) * cos(2 * PI * r());
export const SKATERZY = [
  { id: 'dany', imie: 'Dany', kto: 'dany', litera: 'N', ranking: 800, sila: 2.4, rowny: 1.5, nerwy: 0.7, ryzyko: 0.9, spryt: 0, skora: 0.2, nagroda: 40, reka: [0.7, 0.15, 0.15], tempo: 3.9, kolor: '#e0a92d', lubi: { shove: 0.9, heel: -0.6, sw: -2.5, nollie: -2 }, opis: 'Dopiero się uczy, ale shove-ity ma we krwi.' },
  { id: 'domino', imie: 'Domino', kto: 'domino', litera: 'D', ranking: 1080, sila: 3.3, rowny: 1.45, nerwy: 0.5, ryzyko: 1.1, spryt: 0.2, skora: 0.45, nagroda: 60, reka: [0.2, 0.6, 0.2], tempo: 4.3, kolor: '#c8402f', lubi: { kick: 0.8, heel: -0.9, half: 0.5, sw: -1.8, nollie: -1.2 }, opis: 'Kręci wszystko z kickflipa. Heelflipów nie znosi.' },
  { id: 'majka', imie: 'Majka', kto: 'majka', litera: 'J', ranking: 1380, sila: 3.9, rowny: 1.15, nerwy: 0.25, ryzyko: 0.5, spryt: 0.55, skora: 0.7, nagroda: 80, reka: [0.2, 0.2, 0.6], tempo: 4.4, kolor: '#6a4bd1', lubi: { heel: 1.2, tre: -0.5, half: 0.3, sw: -0.8, nollie: 0.3 }, opis: 'Równa jak chodnik po remoncie. Patrzy, co ci nie wychodzi.' },
  { id: 'bolo', imie: 'Bolo', kto: 'bolo', litera: 'L', ranking: 1560, sila: 5.0, rowny: 1.5, nerwy: 0.45, ryzyko: 1.3, spryt: 0.35, skora: 0.35, nagroda: 120, reka: [0.34, 0.33, 0.33], tempo: 4.8, kolor: '#1f8a5b', lubi: { tre: 1.2, varial: 0.7, shove: -0.5, nollie: 0.5, sw: -0.3 }, opis: 'Rządzi tabelą na Zagrodzie. Lubi ryzyko i 360 flipy.' },
  { id: 'andrzej', imie: 'Pan Andrzej', kto: 'andrzej', litera: 'A', ranking: 1850, sila: 5.0, rowny: 1.2, nerwy: 0.2, ryzyko: 0.5, spryt: 0.8, skora: 0.95, nagroda: 200, reka: [0.34, 0.33, 0.33], tempo: 4.2, kolor: '#22252b', lubi: { sw: 1.2, nollie: 0.9, shove: 0.8, laser: -1, half: 0.2 }, opis: 'Na desce od 1989 roku. Switch to dla niego zwykły spacer.' },
];
export const skater = (id) => SKATERZY.find((s) => s.id === id);
export const NASTROJE = { luz: {}, docinki: { ryzyko: 0.9, forma: 0.15 }, szacunek: { ryzyko: -0.7, forma: -0.15 } }; // co zmienia rozmowa przed meczem

// O ile lepiej albo gorzej robi ten trik niż inne: ulubione flipy, obroty, switch, nollie i to, czego się od gracza nauczył.
export function oswojenie(K, t, umie = {}) {
  const L = K.lubi, f = t.flip, cechy = []; if (f) { cechy.push(f); if (/^f?shove/.test(f) && f !== 'shove') cechy.push('shove'); if (FLIPS[f].axis === 'roll' && !L[f]) cechy.push(FLIPS[f].dir > 0 ? 'kick' : 'heel'); } if (t.half) cechy.push('half'); if (t.sw) cechy.push('sw'); if (t.nollie) cechy.push('nollie');
  return [...new Set(cechy)].reduce((s, c) => s + (L[c] ?? 0) * (c === 'kick' || c === 'heel' ? 0.7 : 1), 0) + (umie[klucz(t)] ?? 0);
}

// Skater w jednym meczu. pamiec: { wygrane, przegrane, seria, umie } z zapisu (`wygrane` to zwycięstwa gracza nad nim), nastroj: klucz z NASTROJE.
export class Rywal {
  constructor(K, { pamiec = {}, nastroj = 'luz', proste = false, znane = {}, r = Math.random } = {}) {
    const N = NASTROJE[nastroj] ?? {}; this.K = K; this.r = r; this.proste = proste; this.znane = znane; /* statystyki gracza: klucz → [próby, udane] */ this.umie = pamiec.umie ?? {}; this.proby = 0; this.zbity = 0;
    this.forma = clamp(gauss(r) * 0.35, -0.7, 0.7) + (N.forma ?? 0) + postep(pamiec); this.ryzyko = K.ryzyko + (N.ryzyko ?? 0);
  }
  get sila() { return this.K.sila + this.forma; }
  // Szansa, że ustoi trik. litery: ile sam ma, powtarza: czy broni się przed literą.
  szansa(t, { litery = 0, powtarza = false } = {}) {
    const K = this.K, zimny = this.proby < 2 ? 0.3 : 0, nerwy = powtarza ? K.nerwy * (litery >= 4 ? 1 : litery === 3 ? 0.4 : 0) : 0; return clamp(1 / (1 + exp(-(this.sila + 0.7 + oswojenie(K, t, this.umie) - zimny - nerwy - this.zbity - trudnosc(t)) / K.rowny)), 0.03, 0.92);
  }
  probuje(t, stan) { const ok = this.r() < this.szansa(t, stan); this.proby++; this.zbity = 0; return ok; }
  // Jak często ten trik wychodzi graczowi, z ostrożnym założeniem dla nieznanych.
  gracz(t) { const [n, ok] = this.znane[klucz(t)] ?? [0, 0]; return (ok + 1.2) / (n + 2); }
  // Wybiera trik do ustawienia: taki, który sam zwykle robi, trudny dla gracza i jeszcze nieużyty.
  wybiera(uzyte) {
    const K = this.K, L = WSZYSTKIE.filter((t) => (t.flip || t.half || t.nollie || t.sw) && !uzyte.has(klucz(t)) && mozliwy(t, this.proste) && !(t.sw && t.nollie && K.sila < 5.5)); let s = 0; const cel = this.sila - 0.4 + this.ryzyko;
    const w = L.map((t) => { const p = this.szansa(t), d = trudnosc(t) - oswojenie(K, t, this.umie) * 0.7 - cel, q = exp(-(d * d) / (d > 0 ? 0.7 : 3.2)) * p * exp(0.9 * min(1.5, oswojenie(K, t))) * (1 - K.spryt + K.spryt * 3 * (1 - this.gracz(t)) ** 2) * (abs(t.half) === 2 ? 0.35 : t.half ? 0.6 : 1) * (t.sw && t.nollie ? 0.3 : 1); s += q; return q; });
    let x = this.r() * s; for (let i = 0; i < L.length; i++) if ((x -= w[i]) <= 0) return L[i]; return L.at(-1) ?? zKlucza('shove');
  }
  reka() { const x = this.r(), [a, b] = this.K.reka; return x < a ? 'kamien' : x < a + b ? 'papier' : 'nozyce'; }
  // Docinek gracza tuż przed próbą: miękka skóra traci pewność, twarda się nakręca.
  docinek() { const ok = this.r() > this.K.skora; this.zbity = ok ? 1.3 : -0.6; return ok; }
}
// Trening między meczami: każde zwycięstwo gracza dodaje rywalowi siły, a seria porażek gracza ją zdejmuje, żeby dało się przejść dalej.
export const postep = ({ wygrane = 0, seria = 0 } = {}) => min(0.9, wygrane * 0.3) - (seria < -1 ? min(1, (-seria - 1) * 0.3) : 0);
// Po meczu: `wygral` = gracz. Rywal uczy się trików, na których stracił litery.
export function nauka(pamiec, wygral, stracone = []) {
  const p = { wygrane: 0, przegrane: 0, seria: 0, umie: {}, ...pamiec }; p.umie = { ...p.umie }; if (wygral) { p.wygrane++; p.seria = max(0, p.seria) + 1; } else { p.przegrane++; p.seria = min(0, p.seria) - 1; } for (const t of stracone) p.umie[klucz(t)] = min(2, (p.umie[klucz(t)] ?? 0) + 0.7); return p;
}

// ---------- poziom gracza ----------
export const RANKING0 = 900;
export const POZIOMY = [[0, 'Świeżak'], [860, 'Z osiedla'], [960, 'Miejscowy'], [1070, 'Stały bywalec'], [1190, 'Lokals'], [1310, 'Techniczny'], [1430, 'Gwiazda betonu'], [1560, 'Postrach Zagrody'], [1700, 'Profesor'], [1850, 'Legenda Zagrody']];
export function poziom(ranking) { let i = 0; while (i < POZIOMY.length - 1 && ranking >= POZIOMY[i + 1][0]) i++; const [od] = POZIOMY[i], dok = POZIOMY[i + 1]?.[0] ?? null; return { nr: i + 1, nazwa: POZIOMY[i][1], do: dok, k: dok ? clamp((ranking - od) / (dok - od), 0, 1) : 1 }; }
// Ranking jak w szachach (Elo): szansa = 1 / (1 + 10^(różnica / 400)). Pierwsze mecze ważą więcej, żeby poziom szybko się ustalił.
export const spodziewany = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));
export const poMeczu = (ranking, rywal, wygral, mecze) => max(600, round(ranking + (mecze < 5 ? 64 : 36) * ((wygral ? 1 : 0) - spodziewany(ranking, rywal))));
