// Nagrane ruchy (CMU, docs/ruch-zrodla.md): miejsce w teksturze ruchu czeka od startu, a klatki dochodzą po wczytaniu miasta, po trochu na klatkę obrazu.
// Dopóki klipu nie ma, `jest(id)` zwraca false i ludzie używają ruchów z clips.js. Wiersze nagrań leżą w dalszych kolumnach tekstury (human.js), więc tekstura nie jest wyższa.
import { NAGRANIA, WIERSZE } from './nagrania-spis.js';
import { readPose, odbijPoze, krokMiedzy, przesunPoze, POSE } from './nagrania-format.js';
import { DODATKI, KLIPY_DODATKOW, STOI } from './dodatki.js';
import { solve, ROW } from './rig.js';
import { PRZEJAZDY, KLATEK } from './skaterzy-dane.js';
import { TOR } from './skaterzy-spis.js';
import { zapisz, SLEDZONE } from './wstawki.js';

const PARTIA = 48, LIMIT = 0.5, NARAZ = 8, WOLNO = 20, gotowe = new Set(); // wierszy w jednym dosłaniu; milisekundy pracy na klatkę obrazu i najwięcej wierszy liczonych w klatce; po klatce dłuższej niż WOLNO ms nie robimy nic
export const jest = (id) => gotowe.has(id), SPIS = new Map([...NAGRANIA, ...KLIPY_DODATKOW].map((c) => [c.id, c]));
export const dlaTestu = () => { for (const c of SPIS.values()) gotowe.add(c.id); }; // testy w Node nie wczytują klatek
// Ruchy scenek (typy-widok.js) liczymy pierwsze: bez nich scenka nie może stanąć, a później nowe osoby pojawiają się już tylko poza kadrem.
const PIERWSZE = ['pFit', 'nJog2', 'pSelfS', 'pTab', 'pTabThink', 'pTabSip', 'pLapW', 'pLapS', 'pSqz', 'pPeek'], KOLEJ = [...PIERWSZE.map((id) => SPIS.get(id)).filter(Boolean), ...NAGRANIA.filter((c) => !PIERWSZE.includes(c.id)).sort((a, b) => (b.stride > 0) - (a.stride > 0)) /* potem chody, bo idących widać najwięcej */];
// Przejazdy innych skaterów (scripts/skaterzy.mjs) mają własny plik i wchodzą do kolejki zaraz po ruchach scenek, żeby ekipa stanęła jak najwcześniej; gdy go nie ma, reszta działa bez nich. `tory()` to ich droga i ruch deski, null = jeszcze nie ma.
let tor = null; export const tory = () => tor; const zPliku = new Set(PRZEJAZDY);
// Dopisuje nagrania do CLIPS za ruchami z clips.js. Klip nie przechodzi przez granicę kolumny, bo sąsiednie wiersze są mieszane przez kartę. Zwraca liczbę kolumn.
export function dopisz(CLIPS, height) {
  let row = height; for (const c of [...NAGRANIA, ...PRZEJAZDY, ...KLIPY_DODATKOW]) { const n = c.n + 1 + (c.low || 0), left = height - (row % height); if (n > left) row += left; CLIPS[c.id] = { row, n: c.n, stride: c.stride, dur: c.dur, low: c.low, cykle: c.cykle ?? 1 }; row += n; }
  if (WIOTKIE > height - (row % height)) row += height - (row % height); zapas = row; row += WIOTKIE;
  return Math.max(1, Math.ceil(row / height));
}
// Wiersze na pozy liczone na żywo (bezwładne ciała, odskok-widok.js): tyle osób naraz może leżeć. Dopisane za wszystkimi klipami.
export const WIOTKIE = 6; let zapas = 0;
// Klatka albo liczy kilka wierszy, albo wysyła gotowy blok, nigdy jedno i drugie; razem najwyżej 1,2 ms. Blok jest ciągły, bo w Safari liczy się każde wywołanie (docs/ruch-zrodla.md).
// Pierwsze klatki liczą po jednym, dwa wiersze, bo kod nie jest jeszcze skompilowany.
export class Nagrania {
  constructor(CLIPS, tex, height, half, blok) { Object.assign(this, { CLIPS, tex, height, half, blok, at: 0, k: 0, n: 0, state: 'czeka', wyslij: false, ile: 1, out: new Float32Array(ROW * 4), done: [], was: 0, dod: {}, czeka: 0, A: new Int16Array(POSE), B: new Int16Array(POSE), C: new Int16Array(POSE) }); for (let i = 0; i < 30; i++) this.licz(new Int16Array(POSE), 0, 0); } // rozgrzewka przy wczytywaniu gry: pierwsze wywołanie kosztowało 2 ms
  licz(src, o, n) { const D = this.blok.image.data, W = ROW * 4, out = this.out, half = this.half, J = solve(readPose(src, o), out); for (let i = 0; i < W; i++) D[n * W + i] = half(out[i]); return J; }
  // Klatka `k` klipu do wiersza `n` bloku. Klip odbity i klip z dojściem (`pre` = tyle klatek kroku ze zwykłego stania i z powrotem) liczymy najpierw do klatki pomocniczej.
  klatka(c, k, n) {
    const zr = c.plik ? this.dod[c.plik] : null; let src = zr ?? (zPliku.has(c) ? this.src2 : this.src), o = (c.row + Math.max(0, Math.min(k - (c.pre || 0), c.zn ?? k))) * POSE; if (!c.pre && !c.odbij) return this.licz(src, o, n);
    if (c.odbij) { src = odbijPoze(src, o, this.A); o = 0; } if (c.wypal) { const T = c.wypal, j = Math.max(0, Math.min(k - c.pre, c.zn)) * 3; src = przesunPoze(src, o, T[j] / 100, T[j + 1] / 100, T[j + 2] / 100, this.C); o = 0; } if (c.pre && (k < c.pre || k > c.pre + c.zn)) { const S = STOI.row * POSE; src = k < c.pre ? krokMiedzy(this.src, S, src, o, k / c.pre, this.B) : krokMiedzy(src, o, this.src, S, (k - c.pre - c.zn) / c.pre, this.B); o = 0; } return this.licz(src, o, n);
  }
  // Woła main.js, gdy miasto jest wczytane. Po kolei: nagrania, przejazdy skaterów, dodatki (dodatki.js); brak któregoś pliku nie zatrzymuje reszty.
  start() {
    if (this.state !== 'czeka') return; this.state = 'pobiera'; this.czeka = 1 + DODATKI.length; const plik = (n) => fetch(`${import.meta.env?.BASE_URL ?? '/'}ruchy/${n}.bin`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }), dalej = (n, f) => plik(n).then(f).catch((e) => console.warn(`ruchy: ${n} niedostępne`, e)).then(() => { this.czeka--; });
    plik('klipy').then((b) => { if (b.byteLength !== WIERSZE * POSE * 2) throw new Error('plik z innej wersji niż spis'); this.src = new Int16Array(b); this.state = 'liczy'; }).then(async () => { await dalej('skaterzy', (b) => this.skaterzy(b)); for (const d of DODATKI) await dalej(d.plik, (b) => this.dodaj(d, b)); }).catch((e) => { console.warn('ruchy: nagrania niedostępne', e); this.state = 'gotowe'; });
  }
  dodaj(d, b) { if (b.byteLength !== d.wierszy * POSE * 2) throw new Error('plik z innej wersji niż spis'); this.dod[d.plik] = new Int16Array(b); KOLEJ.push(...KLIPY_DODATKOW.filter((c) => c.z === d.plik)); }
  skaterzy(b) { if (b.byteLength !== KLATEK * (POSE + TOR) * 2) throw new Error('plik z innej wersji niż spis'); const A = new Int16Array(b); this.src2 = A.subarray(0, KLATEK * POSE); tor = A.slice(KLATEK * POSE); const po = Math.max(this.at + 1, PIERWSZE.length), i = KOLEJ.findIndex((c) => c.id === 'nWaitB'), W = i > po ? KOLEJ.splice(i, 1) : []; KOLEJ.splice(po, 0, ...W, ...PRZEJAZDY); }
  tick(renderer) {
    if (this.state !== 'liczy' || !renderer) return; const t0 = performance.now(), slow = t0 - this.was > WOLNO && this.lazy !== true; this.was = t0; this.lazy = slow; if (slow) return; if (this.wyslij) return this.send(renderer); // najwyżej co druga klatka czeka, żeby na słabym sprzęcie nagrania też kiedyś doszły
    let send = false, left = this.ile; this.ile = Math.min(NARAZ, this.ile + 0.25);
    while (this.at < KOLEJ.length && left-- > 0 && performance.now() - t0 < LIMIT) {
      const c = KOLEJ[this.at], row = this.CLIPS[c.id].row + this.k; if (!this.n) this.row = row; else if (row !== this.row + this.n || row % this.height === 0) { send = true; break; } // koniec kolumny: wyślij, co jest
      const J = this.klatka(c, this.k, this.n++); if (c.stride > 0 || SLEDZONE.has(c.id)) zapisz(c, this.k, J); if (++this.k > c.n + (c.low || 0)) { this.k = 0; this.at++; this.done.push(c.id); } if (this.n === PARTIA) { send = true; break; }
    }
    this.wyslij = send || (this.at >= KOLEJ.length && this.n > 0) || this.koniec();
  }
  // Wiersz dla jednej osoby: wez() → numer albo −1, wpisz(numer, 16 macierzy), oddaj(numer). `wiersz(numer)` = wartość do rowA lub rowB. Wysyła je razem dosun(), raz na klatkę, po policzeniu ruchu wszystkich.
  wez() { const Z = (this.zajete ??= new Array(WIOTKIE).fill(false)), i = Z.indexOf(false); if (i >= 0) Z[i] = true; return i; }
  oddaj(i) { if (i >= 0) this.zajete[i] = false; }
  wiersz(i) { return zapas + i + 0.5; }
  wpisz(i, D) {
    const W = ROW * 4, T = this.zywe.image.data, I = this.tex.image, r = zapas + i, o = ((r % this.height) * I.width + Math.floor(r / this.height) * ROW) * 4; for (let k = 0; k < W; k++) I.data[o + k] = T[i * W + k] = this.half(D[k]); this.nowe = true; // także do kopii w pamięci: czytają ją przedmioty trzymane w dłoni
  }
  dosun(renderer) { if (!this.nowe || !renderer) return; this.nowe = false; this.box.max.set(ROW, WIOTKIE); this.to.set(Math.floor(zapas / this.height) * ROW, zapas % this.height, 0); renderer.copyTextureToTexture(this.zywe, this.tex, this.box, this.to); }
  koniec() { return this.at >= KOLEJ.length && this.czeka < 1; } // wszystkie pliki już doszły albo ich nie będzie
  // Ta sama partia trafia też do danych po stronie procesora: czyta je jedenastka (jedenastka/ruch.js), której kości liczy procesor.
  kopia() { const T = this.tex.image, D = T.data, S = this.blok.image.data, W = ROW * 4, x = this.to.x * 4; for (let i = 0; i < this.n; i++) D.set(S.subarray(i * W, (i + 1) * W), (this.to.y + i) * T.width * 4 + x); }
  send(renderer) {
    this.wyslij = false; if (this.n) { this.box.max.set(ROW, this.n); this.to.set(Math.floor(this.row / this.height) * ROW, this.row % this.height, 0); renderer.copyTextureToTexture(this.blok, this.tex, this.box, this.to); this.kopia(); } this.n = 0; for (const id of this.done) gotowe.add(id); this.done.length = 0; if (this.koniec()) { this.state = 'gotowe'; this.src = this.src2 = null; this.dod = {}; }
  }
}
export { PARTIA };
