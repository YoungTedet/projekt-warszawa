// Gra w trzy kubki bez three.js i bez DOM: tasowanie, trzy oszustwa, okno na złapanie za rękę, poziomy i stawki. Rysuje stolik.js, prowadzi kubki.js, sprawdza scripts/kubki-test.mjs.
// Kubek ma numer (0–2), a miejsce na stoliku to osobna liczba 0–2 od lewej ręki Oskara. Położenia oddaje poloz() w metrach w osiach stolika: r w bok (dodatnie = lewa strona Oskara), f w stronę Oskara, y nad blatem.
export const ODSTEP = 0.185, LUK = 0.094, WPADEK = 3, STAWKI = [10, 50], KASA = 60; // KASA: tyle Waldek może przegrać uczciwie, potem oszukuje w każdej kolejce
export const ziarno = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k), okno = (k, a, b) => ease(clamp((k - a) / (b - a)));
export const POZIOMY = [{ ile: 6, czas: 0.66 }, { ile: 8, czas: 0.54 }, { ile: 9, czas: 0.47 }, { ile: 10, czas: 0.41 }]; // ile zamian i jak długo trwa jedna (s)
export const rekordowy = (n) => ({ ile: 6 + Math.min(8, Math.floor(n * 0.8)), czas: Math.max(0.2, 0.56 * 0.92 ** n) }); // uczciwa gra na rekord: n = seria trafień
export const OSZUSTWA = ['dlon', 'przerzut', 'uwaga']; // kulka znika w dłoni, kulka przeskakuje do innego kubka, wspólnik odwraca uwagę i kulka znika w dłoni
export const CZAS = { dlon: 1.15, przerzut: 1.25 }, ZAPAS = 0.75; // ile trwa ruch i ile sekund po nim można jeszcze złapać za rękę
const MIEJSCE = (m) => (1 - m) * ODSTEP;

// Czy w tej kolejce oszukuje: pierwsza jest na zachętę, dwie uczciwe z rzędu się nie zdarzają, a po KASA zł straty nie ma już uczciwych.
export function oszukuje({ kolejka, uczciwaPrzed, stracil }, los = Math.random) { return kolejka > 0 && (uczciwaPrzed || stracil >= KASA || los() > 0.25); }

export class Rozdanie {
  // poziom: { ile, czas }, oszustwo: null albo wpis z OSZUSTWA, zapas: ile sekund po ruchu można łapać.
  constructor({ poziom = POZIOMY[0], oszustwo = null, zapas = ZAPAS, los = Math.random } = {}) {
    this.los = los; this.oszustwo = oszustwo; this.zapas = zapas; this.t = 0; this.nr = 0; this.w = 0; this.miejsca = [0, 1, 2]; this.kulka = Math.floor(los() * 3); /* numer kubka albo null, gdy jest w dłoni */ this.bylo = null; this.koniec = false; this.kroki = this.plan(poziom, oszustwo);
  }
  plan({ ile, czas }, co) {
    const l = [], los = this.los, m = [0, 1, 2]; let kto = this.kulka, przed = ''; // m[kubek] = miejsce, śledzone przy układaniu, żeby przerzut trafił w parę z kulką
    const zamien = (a, b, o = {}) => { l.push({ typ: 'zamiana', a, b, czas: czas * (Math.abs(m[a] - m[b]) === 2 ? 1.25 : 1), luk: los() < 0.5 ? 1 : -1, ...o }); [m[a], m[b]] = [m[b], m[a]]; }, kiedy = co ? Math.floor(ile * (0.45 + 0.3 * los())) : -1;
    for (let i = 0; i < ile; i++) {
      if (i === kiedy) {
        if (co === 'przerzut') { const b = [0, 1, 2].filter((q) => q !== kto && Math.abs(m[q] - m[kto]) === 1), cel = b[Math.floor(los() * b.length)]; zamien(kto, cel, { typ: 'przerzut', czas: CZAS.przerzut }); kto = cel; przed = ''; continue; }
        if (co === 'uwaga') l.push({ typ: 'uwaga', czas: 0.7 }); l.push({ typ: 'dlon', a: kto, czas: CZAS.dlon });
      }
      let a, b, para; do { a = Math.floor(los() * 3); b = (a + 1 + Math.floor(los() * 2)) % 3; para = [a, b].sort().join(''); } while (para === przed); przed = para; zamien(a, b);
    }
    return l;
  }
  get krokT() { return this.kroki[this.nr] ?? null; }
  // Popycha czas; zwraca zdarzenia: { co: 'zamiana' | 'przerzut' | 'dlon' | 'uwaga' | 'koniec' } na początku każdego ruchu.
  krok(dt) {
    const z = []; if (this.koniec) return z; this.t += dt; if (!this.ruszyl) { this.ruszyl = true; this.zacznij(z); }
    this.w += dt; while (!this.koniec && this.w >= this.krokT.czas) {
      const K = this.krokT; this.w -= K.czas; if (K.b !== undefined) { const M = this.miejsca; [M[K.a], M[K.b]] = [M[K.b], M[K.a]]; } if (K.typ === 'przerzut') this.kulka = K.b; if (K.typ === 'dlon') this.kulka = null;
      this.nr++; if (this.nr >= this.kroki.length) { this.koniec = true; this.w = 0; z.push({ co: 'koniec' }); } else this.zacznij(z);
    }
    return z;
  }
  zacznij(z) { const K = this.krokT; if (K.typ === 'dlon' || K.typ === 'przerzut') this.bylo = { co: K.typ, od: this.t - this.w, do: this.t - this.w + K.czas + this.zapas }; z.push({ co: K.typ, a: K.a, b: K.b }); }
  // Ile trwa cały ruch oszustwa (0–1) albo −1.
  get trwa() { const K = this.krokT; return K && (K.typ === 'dlon' || K.typ === 'przerzut') ? this.w / K.czas : -1; }
  // „Mam cię!”: nazwa oszustwa, jeżeli właśnie trwa albo przed chwilą było, inaczej null. Pierwsze 0,12 s ruchu to jeszcze strzał w ciemno.
  lap() { const B = this.bylo; return B && this.t >= B.od + 0.12 && this.t <= B.do ? B.co : null; }
  kubekW(miejsce) { return this.miejsca.indexOf(miejsce); }
  trafiony(miejsce) { return this.kulka !== null && this.kubekW(miejsce) === this.kulka; }
  // Kubki { r, f, y, pochyl (góra w stronę Oskara, więc unosi się tylny brzeg), bok (w stronę +r) } i kulka { r, f, y, widac, reka }: reka 0–1 = ile jej już jest w dłoni.
  poloz() {
    const K = this.koniec ? null : this.krokT, k = K ? clamp(this.w / K.czas) : 0, L = this.miejsca.map((m) => ({ r: MIEJSCE(m), f: 0, y: 0, pochyl: 0, bok: 0 })), B = { r: 0, f: 0, y: 0, widac: false, reka: 0 };
    if (K?.b !== undefined) { const e = ease(k), a = L[K.a], b = L[K.b], ra = a.r, rb = b.r, w = Math.sin(Math.PI * e) * LUK * K.luk; a.r = ra + (rb - ra) * e; b.r = rb + (ra - rb) * e; a.f = w; b.f = -w; }
    if (this.kulka === null) return { kubki: L, kulka: { ...B, reka: 1 } }; const q = L[this.kulka]; Object.assign(B, { r: q.r, f: q.f });
    if (K?.typ === 'dlon') { const c = L[K.a], p = okno(k, 0.05, 0.3) - okno(k, 0.72, 0.95), tyl = okno(k, 0.22, 0.52), gora = okno(k, 0.5, 0.85); c.pochyl = 0.62 * p; c.y = 0.025 * p; B.f = q.f - 0.125 * tyl; B.y = 0.075 * gora; B.widac = k > 0.2 && k < 0.88; B.reka = okno(k, 0.6, 0.88); }
    // Kubki mijają się jeden przed drugim: oba unoszą brzeg od wewnątrz, a kulka przelatuje między nimi.
    if (K?.typ === 'przerzut') { const a = L[K.a], b = L[K.b], p = okno(k, 0.24, 0.42) - okno(k, 0.62, 0.8), s = okno(k, 0.4, 0.62), z = Math.sign(K.luk); a.pochyl = 0.6 * p * z; b.pochyl = -0.6 * p * z; a.y = b.y = 0.025 * p; B.r = a.r + (b.r - a.r) * s; B.f = a.f + (b.f - a.f) * s; B.widac = k > 0.34 && k < 0.7; }
    return { kubki: L, kulka: B };
  }
}
