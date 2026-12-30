// Jak dobrze gra każdy skater, z którym można zagrać (reszta tabeli: src/gracz/ranking.js): siła, repertuar, nerwy, forma, spryt i nauka na porażkach. Bez three.js; siły i ranking sprawdza symulacja w scripts/skejt-test.mjs.
//  sila 1–10 (skala wspólna z trudnością trików), rowny: jak ostro spada szansa powyżej siły (mniej = równiejszy), lubi: dodatki do siły dla cech triku, nerwy: ile siły traci pod presją,
//  ryzyko: o ile trudniejsze triki ustawia, niż pozwala siła, spryt 0–1: jak często celuje w to, co graczowi nie wychodzi, skora 0–1: odporność na docinki, reka: jak gra w kamień, papier, nożyce [kamień, papier, nożyce].
import { FLIPS } from '../../skate/tricks.js';
import { klucz, lista, mozliwy, trudnosc, zKlucza } from './triki.js';

const { exp, max, min, abs, sqrt, log, cos, PI, round } = Math, clamp = (v, a, b) => min(b, max(a, v));
const gauss = (r) => sqrt(-2 * log(1 - r())) * cos(2 * PI * r());
//  spot: gdzie stoi i gra (SPOTY w miejsce.js), od: ranking Oskara, od którego w ogóle zagra, popisowe: zadania, które ustawia najchętniej, zaczynając od pierwszego.
export const SKATERZY = [
  { id: 'dany', imie: 'Dany', kto: 'dany', litera: 'N', spot: 'murek', od: 0, sila: 4.2, rowny: 1.25, nerwy: 0.7, ryzyko: 0.6, spryt: 0.15, skora: 0.2, nagroda: 80, reka: [0.7, 0.15, 0.15], tempo: 5.5, kolor: '#e0a92d', lubi: { nosegrind: 1.3, '5050': 0.4, wy: 0.3, shove: 0.6, heel: -0.7, tailslide: -0.8, linia: -0.2, sw: -2.5, nollie: -2 }, popisowe: ['>nosegrind>', '>5050>-1 kick', 'shove + >nosegrind>', 'kick>5050>'], opis: 'Na murku mieszka. Nosegrind to jego podpis.' },
  { id: 'majka', imie: 'Majka', kto: 'majka', litera: 'J', spot: 'schody', od: 970, sila: 5.1, rowny: 1.05, nerwy: 0.25, ryzyko: 0.6, spryt: 0.55, skora: 0.7, nagroda: 150, reka: [0.2, 0.2, 0.6], tempo: 5.4, kolor: '#6a4bd1', lubi: { boardslide: 0.7, lipslide: 0.9, heel: 1.1, przez: 0.4, linia: 0.5, belka: 0.7, tre: -0.5, sw: -0.8, nollie: 0.3 }, popisowe: ['>boardslide>', 'schody heel', 'belka:>5050> + >lipslide>', 'heel>5050>', 'heel + schody kick'], opis: 'Schody, rurka i belka. Patrzy, co ci nie wychodzi.' },
];
export const skater = (id) => SKATERZY.find((s) => s.id === id);
export const NASTROJE = { luz: {}, docinki: { ryzyko: 0.9, forma: 0.15 }, szacunek: { ryzyko: -0.7, forma: -0.15 } }; // co zmienia rozmowa przed meczem

// O ile lepiej albo gorzej robi to zadanie niż inne: ulubione flipy, ślizgi, obroty, skoki przez schody, linie i to, czego się od gracza nauczył. W linii liczy się średnia z kawałków.
const lubiany = (L, t) => { const c = [], f = t.flip; if (t.slizg) { c.push(t.slizg); if (t.wy) c.push('wy', t.wy); if (t.na) c.push(t.na); } if (f) { c.push(f); if (/^f?shove/.test(f) && f !== 'shove') c.push('shove'); if (FLIPS[f].axis === 'roll' && !L[f]) c.push(FLIPS[f].dir > 0 ? 'kick' : 'heel'); } if (t.half) c.push('half'); if (t.sw) c.push('sw'); if (t.nollie) c.push('nollie'); if (t.przez) c.push('przez'); return [...new Set(c)].reduce((s, q) => s + (L[q] ?? 0) * (q === 'kick' || q === 'heel' ? 0.7 : 1), 0); };
export function oswojenie(K, z, umie = {}) { const l = lista(z); return l.reduce((s, t) => s + lubiany(K.lubi, t), 0) / l.length + (l.length > 1 ? K.lubi.linia ?? 0 : 0) + (umie[klucz(z)] ?? 0); }

// Skater w jednym meczu. pamiec: { wygrane, przegrane, seria, umie } z zapisu (`wygrane` to zwycięstwa gracza nad nim), nastroj: klucz z NASTROJE.
export class Rywal {
  constructor(K, { katalog = [], pamiec = {}, nastroj = 'luz', proste = false, znane = {}, r = Math.random } = {}) {
    const N = NASTROJE[nastroj] ?? {}; this.K = K; this.r = r; this.katalog = katalog; /* zadania, które robi na tym spocie */ this.proste = proste; this.znane = znane; /* statystyki gracza: klucz → [próby, udane] */ this.umie = pamiec.umie ?? {}; this.proby = 0; this.zbity = 0;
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
  // Wybiera zadanie do ustawienia: najpierw popisowe, a dalej takie, które sam zwykle robi, trudne dla gracza i jeszcze nieużyte. Im bliżej końca, tym częściej linia.
  wybiera(uzyte) {
    const K = this.K, wolne = (k) => !uzyte.has(k), P = (K.popisowe ?? []).filter((k) => wolne(k) && mozliwy(zKlucza(k), this.proste)); if (P.length && (uzyte.size < 1 || this.r() < 0.4)) return zKlucza(P[0]);
    const L = this.katalog.filter((t) => wolne(klucz(t)) && mozliwy(t, this.proste)), cel = this.sila - 0.4 + this.ryzyko; let s = 0;
    const w = L.map((t) => { const o = oswojenie(K, t, this.umie), d = trudnosc(t) - o * 0.7 - cel, q = exp(-(d * d) / (d > 0 ? 0.7 : 1.8)) * this.szansa(t) * exp(0.9 * min(1.5, o)) * (1 - K.spryt + K.spryt * 3 * (1 - this.gracz(t)) ** 2) * (lista(t).length > 1 ? 0.32 : 1); s += q; return q; });
    let x = this.r() * s; for (let i = 0; i < L.length; i++) if ((x -= w[i]) <= 0) return L[i]; return L.at(-1) ?? zKlucza('>5050>');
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

// Poziom i ranking Oskara są wspólne dla całej gry: src/gracz/ranking.js.
