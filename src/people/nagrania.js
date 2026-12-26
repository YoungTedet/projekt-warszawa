// Nagrane ruchy (CMU, docs/ruch-zrodla.md): miejsce w teksturze ruchu czeka od startu, a klatki dochodzą po wczytaniu miasta, po trochu na klatkę obrazu.
// Dopóki klipu nie ma, `jest(id)` zwraca false i ludzie używają ruchów z clips.js. Wiersze nagrań leżą w dalszych kolumnach tekstury (human.js), więc tekstura nie jest wyższa.
import { NAGRANIA, WIERSZE } from './nagrania-spis.js';
import { readPose, POSE } from './nagrania-format.js';
import { solve, ROW } from './rig.js';
import { PRZEJAZDY, KLATEK } from './skaterzy-dane.js';
import { TOR } from './skaterzy-spis.js';

const PARTIA = 48, LIMIT = 0.5, NARAZ = 8, WOLNO = 20, gotowe = new Set(); // wierszy w jednym dosłaniu; milisekundy pracy na klatkę obrazu i najwięcej wierszy liczonych w klatce; po klatce dłuższej niż WOLNO ms nie robimy nic
export const jest = (id) => gotowe.has(id), SPIS = new Map(NAGRANIA.map((c) => [c.id, c]));
export const dlaTestu = () => { for (const c of NAGRANIA) gotowe.add(c.id); }; // testy w Node nie wczytują klatek
// Ruchy scenek (typy-widok.js) liczymy pierwsze: bez nich scenka nie może stanąć, a później nowe osoby pojawiają się już tylko poza kadrem.
const PIERWSZE = ['pFit', 'nJog2', 'pSelfS', 'pTab', 'pTabThink', 'pTabSip', 'pLapW', 'pLapS', 'pSqz', 'pPeek'], KOLEJ = [...PIERWSZE.map((id) => SPIS.get(id)).filter(Boolean), ...NAGRANIA.filter((c) => !PIERWSZE.includes(c.id)).sort((a, b) => (b.stride > 0) - (a.stride > 0)) /* potem chody, bo idących widać najwięcej */], SAME = KOLEJ.length;
// Przejazdy innych skaterów (scripts/skaterzy.mjs) mają własny plik i wchodzą do kolejki zaraz po ruchach scenek, żeby ekipa stanęła jak najwcześniej; gdy go nie ma, reszta działa bez nich. `tory()` to ich droga i ruch deski, null = jeszcze nie ma.
let tor = null; export const tory = () => tor; const zPliku = new Set(PRZEJAZDY);
// Dopisuje nagrania do CLIPS za ruchami z clips.js. Klip nie przechodzi przez granicę kolumny, bo sąsiednie wiersze są mieszane przez kartę. Zwraca liczbę kolumn.
export function dopisz(CLIPS, height) {
  let row = height; for (const c of [...NAGRANIA, ...PRZEJAZDY]) { const n = c.n + 1 + (c.low || 0), left = height - (row % height); if (n > left) row += left; CLIPS[c.id] = { row, n: c.n, stride: c.stride, dur: c.dur, low: c.low, cykle: c.cykle ?? 1 }; row += n; }
  return Math.max(1, Math.ceil(row / height));
}
// Klatka albo liczy kilka wierszy, albo wysyła gotowy blok, nigdy jedno i drugie; razem najwyżej 1,2 ms. Blok jest ciągły, bo w Safari liczy się każde wywołanie (docs/ruch-zrodla.md).
// Pierwsze klatki liczą po jednym, dwa wiersze, bo kod nie jest jeszcze skompilowany.
export class Nagrania {
  constructor(CLIPS, tex, height, half, blok) { Object.assign(this, { CLIPS, tex, height, half, blok, at: 0, k: 0, n: 0, state: 'czeka', wyslij: false, ile: 1, out: new Float32Array(ROW * 4), done: [], was: 0 }); for (let i = 0; i < 30; i++) this.licz(new Int16Array(POSE), 0, 0); } // rozgrzewka przy wczytywaniu gry: pierwsze wywołanie kosztowało 2 ms
  licz(src, o, n) { const D = this.blok.image.data, W = ROW * 4, out = this.out, half = this.half; solve(readPose(src, o), out); for (let i = 0; i < W; i++) D[n * W + i] = half(out[i]); }
  // Woła main.js, gdy miasto jest wczytane.
  start() { if (this.state !== 'czeka') return; this.state = 'pobiera'; fetch(`${import.meta.env?.BASE_URL ?? '/'}ruchy/klipy.bin`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => { if (b.byteLength !== WIERSZE * POSE * 2) throw new Error('plik z innej wersji niż spis'); this.src = new Int16Array(b); this.state = 'liczy'; }).then(() => fetch(`${import.meta.env?.BASE_URL ?? '/'}ruchy/skaterzy.bin`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => this.skaterzy(b)).catch((e) => { console.warn('ruchy: przejazdy skaterów niedostępne', e); this.brak = true; })).catch((e) => { console.warn('ruchy: nagrania niedostępne', e); this.state = 'gotowe'; }); }
  skaterzy(b) { if (b.byteLength !== KLATEK * (POSE + TOR) * 2) throw new Error('plik z innej wersji niż spis'); const A = new Int16Array(b); this.src2 = A.subarray(0, KLATEK * POSE); tor = A.slice(KLATEK * POSE); const po = Math.max(this.at + 1, PIERWSZE.length), i = KOLEJ.findIndex((c) => c.id === 'nWaitB'), W = i > po ? KOLEJ.splice(i, 1) : []; KOLEJ.splice(po, 0, ...W, ...PRZEJAZDY); }
  tick(renderer) {
    if (this.state !== 'liczy' || !renderer) return; const t0 = performance.now(), slow = t0 - this.was > WOLNO && this.lazy !== true; this.was = t0; this.lazy = slow; if (slow) return; if (this.wyslij) return this.send(renderer); // najwyżej co druga klatka czeka, żeby na słabym sprzęcie nagrania też kiedyś doszły
    let send = false, left = this.ile; this.ile = Math.min(NARAZ, this.ile + 0.25);
    while (this.at < KOLEJ.length && left-- > 0 && performance.now() - t0 < LIMIT) {
      const c = KOLEJ[this.at], row = this.CLIPS[c.id].row + this.k; if (!this.n) this.row = row; else if (row !== this.row + this.n || row % this.height === 0) { send = true; break; } // koniec kolumny: wyślij, co jest
      this.licz(zPliku.has(c) ? this.src2 : this.src, (c.row + this.k) * POSE, this.n++); if (++this.k > c.n + (c.low || 0)) { this.k = 0; this.at++; this.done.push(c.id); } if (this.n === PARTIA) { send = true; break; }
    }
    this.wyslij = send || (this.at >= KOLEJ.length && this.n > 0) || this.koniec();
  }
  koniec() { return this.at >= KOLEJ.length && (KOLEJ.length > SAME || !!this.brak); } // drugi plik już doszedł albo go nie będzie
  send(renderer) {
    this.wyslij = false; if (this.n) { this.box.max.set(ROW, this.n); this.to.set(Math.floor(this.row / this.height) * ROW, this.row % this.height, 0); renderer.copyTextureToTexture(this.blok, this.tex, this.box, this.to); } this.n = 0; for (const id of this.done) gotowe.add(id); this.done.length = 0; if (this.koniec()) { this.state = 'gotowe'; this.src = this.src2 = null; }
  }
}
export { PARTIA };
