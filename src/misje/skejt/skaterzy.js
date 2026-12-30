// Jak dobrze gra każdy skater, z którym można zagrać albo spotkać się w turnieju (tabela: src/gracz/ranking.js): siła, repertuar, nerwy, forma, spryt i nauka na porażkach. Bez three.js; siły i ranking sprawdza symulacja w scripts/skejt-test.mjs.
//  sila 1–10 (skala wspólna z trudnością trików), rowny: jak ostro spada szansa powyżej siły (mniej = równiejszy), lubi: dodatki do siły dla cech triku, nerwy: ile siły traci pod presją,
//  ryzyko: o ile trudniejsze triki ustawia, niż pozwala siła, spryt 0–1: jak często celuje w to, co graczowi nie wychodzi, skora 0–1: odporność na docinki, reka: jak gra w kamień, papier, nożyce [kamień, papier, nożyce].
import { FLIPS } from '../../skate/tricks.js';
import { klucz, lista, mozliwy, trudnosc, zKlucza } from './triki.js';

const { exp, max, min, abs, sqrt, log, cos, PI, round } = Math, clamp = (v, a, b) => min(b, max(a, v));
const gauss = (r) => sqrt(-2 * log(1 - r())) * cos(2 * PI * r());
//  spot: gdzie stoi i gra (SPOTY w miejsce.js), od: ranking Oskara, od którego w ogóle zagra, popisowe: zadania, które ustawia najchętniej, zaczynając od pierwszego.
//  lubi: triki mocne (dodatnie) i słabe (ujemne); cechy() robi z tego zdanie dla gracza. Ta sama lista służy turniejom, a kolejność siły zgadza się z tabelą w ranking.js.
export const WSZYSCY = [
  { id: 'zosia', ona: true, imie: 'Zośka', kto: 'zosia', litera: 'Z', sila: 2.7, rowny: 1.3, nerwy: 0.5, ryzyko: 0.2, spryt: 0, skora: 0.5, reka: [0.2, 0.5, 0.3], tempo: 5.2, kolor: '#e58fb0', lubi: { '5050': 0.9, shove: 1, boardslide: 0.6, heel: -1.2, varial: -1, tailslide: -1.5, wy: -0.6, linia: -0.8, sw: -2.5, nollie: -2 }, popisowe: ['>5050>', 'shove>5050>'], opis: 'Pierwszy sezon. Uczy się szybciej niż wszyscy.' },
  { id: 'radek', imie: 'Radek od wiaduktu', kto: 'radek', litera: 'R', sila: 3.2, rowny: 1.4, nerwy: 0.8, ryzyko: 1, spryt: 0.1, skora: 0.2, reka: [0.5, 0.25, 0.25], tempo: 5.6, kolor: '#4f8f5b', lubi: { kick: 1.1, przez: 0.9, '50': 0.7, shove: -1.2, noseslide: -1.3, half: -0.5, linia: -0.6, sw: -2, nollie: -2 }, popisowe: ['kick>5050>', '>50>'], opis: 'Zawsze za szybko i zawsze z kickflipem.' },
  { id: 'kulka', imie: 'Kulka', kto: 'kulka', litera: 'K', spot: 'rurka', od: 0, sila: 3.7, rowny: 1.3, nerwy: 0.9, ryzyko: 0.4, spryt: 0.05, skora: 0.1, nagroda: 60, reka: [0.2, 0.7, 0.1], tempo: 5.3, kolor: '#d2503f', lubi: { '5050': 0.8, noseslide: 1.4, shove: 0.9, kick: -1, tailslide: -1.6, nosegrind: -0.6, wy: -0.3, linia: -0.4, sw: -2.5, nollie: -2 }, popisowe: ['>noseslide>', 'shove>5050>', '>5050>shove', 'shove + >noseslide>'], opis: 'Noseslide po całej rurce, a kickflipa się boi.' },
  { id: 'dany', imie: 'Dany', kto: 'dany', litera: 'N', spot: 'murek', od: 0, sila: 4.2, rowny: 1.25, nerwy: 0.7, ryzyko: 0.6, spryt: 0.15, skora: 0.2, nagroda: 80, reka: [0.7, 0.15, 0.15], tempo: 5.5, kolor: '#e0a92d', lubi: { nosegrind: 1.4, '5050': 0.4, wy: 0.3, shove: 0.7, heel: -1.2, tailslide: -1.5, linia: -0.2, sw: -2.5, nollie: -2 }, popisowe: ['>nosegrind>', '>5050>-1 kick', 'shove + >nosegrind>', 'kick>5050>'], opis: 'Na murku mieszka. Nosegrind to jego podpis.' },
  { id: 'domino', imie: 'Domino', kto: 'domino', litera: 'D', spot: 'belka', od: 940, sila: 4.6, rowny: 1.2, nerwy: 0.4, ryzyko: 0.6, spryt: 0.25, skora: 0.6, nagroda: 100, reka: [0.35, 0.3, 0.35], tempo: 5.5, kolor: '#3b82c4', lubi: { linia: 0.6, tre: 1.2, varial: 1, '50': 0.5, half: -1.1, nosegrind: -1.3, noseslide: -0.4, sw: -1.2, nollie: -0.8 }, popisowe: ['>50> + tre', '>50>', 'varial>5050>', '>5050> + varial', 'tre>5050>'], opis: 'Linie i tre flipy. Obrotów nie znosi.' },
  { id: 'gustaw', imie: 'Gustaw', kto: 'gustaw', litera: 'G', spot: 'granit', od: 970, sila: 4.8, rowny: 1.15, nerwy: 0.35, ryzyko: 0.1, spryt: 0.3, skora: 0.9, nagroda: 120, reka: [0.8, 0.1, 0.1], tempo: 5.3, kolor: '#8a6b45', lubi: { '5050': 0.6, '50': 1.1, nosegrind: 0.5, half: 0.7, varial: -1.3, tre: -1.6, heel: -0.9, linia: -0.3, sw: -1, nollie: -1 }, popisowe: ['>50>', '>50>-1', '>5050>1', '>nosegrind>1'], opis: 'Stara szkoła: grindy i obroty, mało flipów.' },
  { id: 'majka', ona: true, imie: 'Majka', kto: 'majka', litera: 'J', spot: 'schody', od: 970, sila: 5.1, rowny: 1.05, nerwy: 0.25, ryzyko: 0.6, spryt: 0.55, skora: 0.7, nagroda: 150, reka: [0.2, 0.2, 0.6], tempo: 5.4, kolor: '#6a4bd1', lubi: { boardslide: 0.7, lipslide: 1, heel: 1.2, przez: 0.4, linia: 0.5, belka: 0.7, shove: -0.9, noseslide: -1.2, tre: -0.8, sw: -0.8, nollie: 0.3 }, popisowe: ['>boardslide>', 'schody heel', 'belka:>5050> + >lipslide>', 'heel>5050>', 'heel + schody kick'], opis: 'Schody, rurka i belka. Patrzy, co ci nie wychodzi.' },
  { id: 'igla', ona: true, imie: 'Igła', kto: 'igla', litera: 'I', spot: 'scena', od: 1080, sila: 5.7, rowny: 1, nerwy: 0.5, ryzyko: 0.7, spryt: 0.4, skora: 0.4, nagroda: 180, reka: [0.15, 0.15, 0.7], tempo: 5.5, kolor: '#33b5a6', lubi: { wy: 1, kick: 0.9, tailslide: 1, noseslide: 0.6, '50': -1.5, half: -0.8, shove: -0.7, linia: -0.6, sw: -0.6, nollie: 0.2 }, popisowe: ['>tailslide>kick', 'kick>noseslide>', '>5050>heel', 'kick>5050>kick'], opis: 'Flip na wejściu, flip na zejściu, wszystko co do centymetra.' },
  { id: 'bolo', imie: 'Bolo', kto: 'bolo', litera: 'L', sila: 6.2, rowny: 1.1, nerwy: 0.6, ryzyko: 0.5, spryt: 0.4, skora: 0.5, reka: [0.5, 0.4, 0.1], tempo: 5.4, kolor: '#c9c0ae', lubi: { linia: 0.9, '50': 0.8, shove: 0.8, half: 0.5, heel: -1, lipslide: -1.2, tailslide: -0.8, sw: -0.4 }, popisowe: ['shove + >50>', '>50>-1 kick', '>nosegrind>'], opis: 'Prowadzi tabelę i linie dłuższe niż jego opowieści.' },
  { id: 'pola', ona: true, imie: 'Pola', kto: 'pola', litera: 'P', spot: 'porecz', od: 1190, sila: 6.6, rowny: 0.95, nerwy: 0.1, ryzyko: 0.5, spryt: 0.6, skora: 0.8, nagroda: 250, reka: [0.33, 0.34, 0.33], tempo: 5.4, kolor: '#d9d9e2', lubi: { boardslide: 0.9, lipslide: 1.2, '5050': 0.6, przez: 1, half: 0.4, noseslide: -1, varial: -1.2, tre: -0.7, linia: -0.4, sw: 0 }, popisowe: ['>5050>', '>lipslide>', 'kick>5050>', '>boardslide>'], opis: 'Długie poręcze. Im wyżej, tym spokojniej.' },
  { id: 'andrzej', imie: 'Pan Andrzej', kto: 'andrzej', litera: 'A', sila: 7.2, rowny: 0.85, nerwy: 0, ryzyko: 0.1, spryt: 0.5, skora: 1, reka: [0.34, 0.33, 0.33], tempo: 5.2, kolor: '#b9483a', lubi: { '5050': 0.6, '50': 1, nosegrind: 0.8, half: 1, nollie: 0.8, sw: 0.8, tre: -1.5, hard: -1.5, inward: -1.5, heel: -0.6 }, popisowe: ['>50>-1', '>nosegrind>1', 'shove>50>'], opis: 'Jeździ od 1989 roku. Nowych flipów nie uznaje.' },
];
export const SKATERZY = WSZYSCY.filter((s) => s.spot); // ci mają swój spot i grają od ręki
export const skater = (id) => WSZYSCY.find((s) => s.id === id);
export const NASTROJE = { luz: {}, docinki: { ryzyko: 0.9, forma: 0.15 }, szacunek: { ryzyko: -0.7, forma: -0.15 } }; // co zmienia rozmowa przed meczem

// Mocne i słabe triki słowami, od najwyraźniejszych. Switch i nollie są trudne dla każdego, więc pokazujemy je dopiero wtedy, gdy ktoś jest w nich dobry.
const CECHY = { '5050': '50-50', '50': '5-0', nosegrind: 'nosegrind', boardslide: 'boardslide', lipslide: 'lipslide', noseslide: 'noseslide', tailslide: 'tailslide', kick: 'kickflip', heel: 'heelflip', shove: 'shove-it', varial: 'varial kickflip', tre: '360 flip', hard: 'hardflip', inward: 'inward heelflip', wy: 'flipy na zejściu', half: 'obroty o 180', linia: 'linie', belka: 'ślizg po belce', przez: 'skoki przez schody', sw: 'switch', nollie: 'nollie' };
export function cechy(K, ile = 3) { const l = Object.entries(K.lubi).filter(([k]) => CECHY[k]).sort((a, b) => b[1] - a[1]), n = (q) => q.slice(0, ile).map(([k]) => CECHY[k]); return { mocne: n(l.filter(([, v]) => v >= 0.5)), slabe: n(l.filter(([k, v]) => v <= -0.5 && k !== 'sw' && k !== 'nollie').reverse()) }; }

// O ile lepiej albo gorzej robi to zadanie niż inne: ulubione flipy, ślizgi, obroty, skoki przez schody, linie i to, czego się od gracza nauczył. W linii liczy się średnia z kawałków.
const lubiany = (L, t) => { const c = [], f = t.flip; if (t.slizg) { c.push(t.slizg); if (t.wy) c.push('wy', t.wy); if (t.na) c.push(t.na); } if (f) { c.push(f); if (/^f?shove/.test(f) && f !== 'shove') c.push('shove'); if (FLIPS[f].axis === 'roll' && !L[f]) c.push(FLIPS[f].dir > 0 ? 'kick' : 'heel'); } if (t.half) c.push('half'); if (t.sw) c.push('sw'); if (t.nollie) c.push('nollie'); if (t.przez) c.push('przez'); return [...new Set(c)].reduce((s, q) => s + (L[q] ?? 0) * (q === 'kick' || q === 'heel' ? 0.7 : 1), 0); };
export function oswojenie(K, z, umie = {}) { const l = lista(z); return l.reduce((s, t) => s + lubiany(K.lubi, t), 0) / l.length + (l.length > 1 ? K.lubi.linia ?? 0 : 0) + (umie[klucz(z)] ?? 0); }

// Skater w jednym meczu. pamiec: { wygrane, przegrane, seria, umie } z zapisu (`wygrane` to zwycięstwa gracza nad nim), nastroj: klucz z NASTROJE.
export class Rywal {
  constructor(K, { katalog = [], pamiec = {}, nastroj = 'luz', proste = false, znane = {}, r = Math.random } = {}) {
    const N = NASTROJE[nastroj] ?? {}; this.K = K; this.r = r; this.katalog = katalog; this.popisowe = K.popisowe.filter((k) => !katalog.length || (this.klucze ??= new Set(katalog.map(klucz))).has(k)); /* na cudzym spocie odpadają popisy, których tam nie ma */ /* zadania, które robi na tym spocie */ this.proste = proste; this.znane = znane; /* statystyki gracza: klucz → [próby, udane] */ this.umie = pamiec.umie ?? {}; this.proby = 0; this.zbity = 0;
    this.forma = clamp(gauss(r) * 0.35, -0.7, 0.7) + (N.forma ?? 0) + postep(pamiec); this.ryzyko = K.ryzyko + (N.ryzyko ?? 0);
  }
  get sila() { return this.K.sila + this.forma; }
  // Szansa, że ustoi trik. litery: ile sam ma, powtarza: czy broni się przed literą.
  szansa(t, { litery = 0, powtarza = false } = {}) {
    const K = this.K, zimny = this.proby < 2 ? 0.3 : 0, nerwy = powtarza ? K.nerwy * (litery >= 4 ? 1 : litery === 3 ? 0.4 : 0) : 0; const osw = oswojenie(K, t, this.umie); return clamp(1 / (1 + exp(-(this.sila + 0.7 + osw - zimny - nerwy - this.zbity - trudnosc(t)) / K.rowny)), 0.03, max(0.5, 0.92 + 0.14 * min(0, osw))); // słaby trik zawodzi czasem nawet najlepszych
  }
  probuje(t, stan) { const ok = this.r() < this.szansa(t, stan); this.proby++; this.zbity = 0; return ok; }
  // Jak często ten trik wychodzi graczowi, z ostrożnym założeniem dla nieznanych.
  gracz(t) { const [n, ok] = this.znane[klucz(t)] ?? [0, 0]; return (ok + 1.2) / (n + 2); }
  // Wybiera zadanie do ustawienia: najpierw popisowe, a dalej takie, które sam zwykle robi, trudne dla gracza i jeszcze nieużyte. Im bliżej końca, tym częściej linia.
  wybiera(uzyte) {
    const K = this.K, wolne = (k) => !uzyte.has(k), P = this.popisowe.filter((k) => wolne(k) && mozliwy(zKlucza(k), this.proste)); if (P.length && (uzyte.size < 1 || this.r() < 0.4)) return zKlucza(P[0]);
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
