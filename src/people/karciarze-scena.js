// Karciarze na placu Centralnym: dwa stoły zbite z palet i skrzynek, ławki, gracze, kibice i widzowie. Same dane, kolizje i przebieg rozdania, bez three.js.
// Rysują: karciarze-widok.js (karty, ruch osób) i landmarks/decor/karciarze.js (meble). Wyzwanie i kamera: src/karty/wyzwanie.js.
import { STOL } from '../karty/miejsce.js';
const cm = (v) => Math.round(v * 100) / 100;
// Układ stołu: u wzdłuż blatu, v w poprzek; gracze siedzą po obu stronach (v = ±BIODRA) i patrzą na siebie.
export const STOLY = [{ x: STOL.x - 2.4, z: STOL.z + 0.35, obr: 0.1 }, { x: STOL.x + 2.4, z: STOL.z - 0.35, obr: -0.3 }];
export const BLAT = 0.755, POL = [0.6, 0.4], BIODRA = 0.68, LAWKA = { v: 0.74, L: 2.2 }; // wysokość blatu, połowy boków, odległość bioder i ławki od środka
export const naStole = (nr, u, v) => { const T = STOLY[nr], c = Math.cos(T.obr), s = Math.sin(T.obr); return [T.x + u * c - v * s, T.z + u * s + v * c]; };
export const katStolu = (nr, du, dv) => Math.atan2(dv, du) + STOLY[nr].obr;
export const SRODEK = [cm((STOLY[0].x + STOLY[1].x) / 2), cm((STOLY[0].z + STOLY[1].z) / 2)];

// Rywale: `talia` = klucz z TALIE (src/karty/dane.js), `poziom` 1–3.
export const RYWALE = {
  zosia: { imie: 'Zosia', opis: 'Studentka. Gra od tygodnia i mówi o tym głośno.', talia: 'drobne', poziom: 1, k: true },
  bartek: { imie: 'Bartek', opis: 'Kurier na przerwie. Lubi złotą godzinę.', talia: 'zbawix', poziom: 2 },
  kinga: { imie: 'Kinga', opis: 'Zna każdy rozkład jazdy i każdą kartę W ruchu.', talia: 'kolka', poziom: 2, k: true },
  heniek: { imie: 'Pan Heniek', opis: 'Siedzi pod Pałacem od zawsze. Rzadko przegrywa.', talia: 'palac', poziom: 3 },
};
const BEZ = ['tote', 'backpack', 'cross', 'phone', 'cup', 'bag', 'phones'];
const S = (id, stol, u, v, clip, opt, more = {}) => ({ id, stol, uv: [u, v], ang: katStolu(stol, 0, -Math.sign(v)), clip, opt: { ...opt, without: BEZ }, ...more });
const W = (id, stol, u, v, clip, opt) => ({ id, stol, uv: [u, v], ang: katStolu(stol, -u, -v), clip, opt: { ...opt, without: BEZ }, widz: true });
export const LUDZIE = [
  S('zosia', 0, 0, BIODRA, 'sitKarty', { woman: true, age: 0.3 }, { gracz: 0 }), S('heniek', 0, 0, -BIODRA, 'sitKarty', { woman: false, age: 0.9, style: 'bald' }, { gracz: 1 }),
  S('kibic1', 0, -0.76, BIODRA, 'sitTalk', { woman: false, age: 0.32 }), S('kibic2', 0, 0.76, BIODRA, 'sit', { woman: true, age: 0.45 }), S('kibic3', 0, -0.76, -BIODRA, 'sit', { woman: false, age: 0.7 }), S('kibic4', 0, 0.76, -BIODRA, 'sitTalk', { woman: true, age: 0.62 }),
  S('bartek', 1, 0, BIODRA, 'sitKarty', { woman: false, age: 0.36 }, { gracz: 0 }), S('kinga', 1, 0, -BIODRA, 'sitKarty', { woman: true, age: 0.42 }, { gracz: 1 }),
  S('kibic5', 1, 0.76, BIODRA, 'sit', { woman: true, age: 0.34 }), S('kibic6', 1, -0.76, -BIODRA, 'sitTalk', { woman: false, age: 0.5 }),
  W('widz1', 0, -0.62, -1.62, 'crossed', { woman: false, age: 0.4 }), W('widz2', 0, 0.55, -1.7, 'listen', { woman: true, age: 0.33 }), W('widz3', 0, -0.35, 1.68, 'listen', { woman: false, age: 0.55 }),
  W('widz4', 1, 0.5, -1.62, 'idle', { woman: false, age: 0.31 }), W('widz5', 1, -0.45, 1.66, 'crossed', { woman: true, age: 0.56 }), W('widz6', 1, 1.55, -0.2, 'listen', { woman: true, age: 0.36 }),
];
export const karciarzeMiejsca = () => LUDZIE.map(({ uv, ang, clip, opt, ...kto }, i) => { const [x, z] = naStole(kto.stol, ...uv); return { x: cm(x), z: cm(z), y: 0, ang, clip, seed: ((i * 0.377 + 0.113) % 1), opt, uv, rola: 'karty', ...kto }; });
// Miejsce, na które odchodzi gracz ustępujący Oskarowi: za własną ławką, więc poza kadrem.
export const USTAP = 2.35;
const prost = (nr, u, v, a, b) => [[[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, q]) => naStole(nr, u + p, v + q))];
export const karciarzeBryly = () => STOLY.flatMap((_, nr) => [{ id: 'stół karciarzy', y0: 0, y1: BLAT, rings: prost(nr, 0, 0, ...POL) }, ...[1, -1].map((s) => ({ id: 'ławka karciarzy', y0: 0, y1: 0.45, rings: prost(nr, 0, s * LAWKA.v, LAWKA.L / 2, 0.25) }))]);
// Najbliższy stół w zasięgu rozmowy albo −1.
export const ZASIEG = 3.8;
export function stolObok(x, z, y = 0) { let n = -1, d = ZASIEG; if (Math.abs(y) > 0.7) return n; STOLY.forEach((T, i) => { const q = Math.hypot(T.x - x, T.z - z); if (q < d) { d = q; n = i; } }); return n; }

// Rozdanie na pokaz: gracze kładą karty na zmianę, po pięciu ktoś wygrywa, stół się czyści. W partii z Oskarem (`gosc`) ruchy podaje partia.
export const REKA = 5, RUCH = 1.7, KLADZIE = [0.28, 0.62]; // karty w dłoni, czas ruchu ręki (s), część ruchu, w której karta leci na stół
export class Rozdanie {
  constructor(talie, los = Math.random) { this.talie = talie; this.los = los; this.gosc = -1; this.t = 0; this.nowe(); this.ile = [Math.floor(los() * 3), 0]; this.ile[1] = this.ile[0]; this.lezy.forEach((l, s) => { for (let i = 0; i < this.ile[s]; i++) l.push({ karta: this.wez(s), t: -9 }); }); }
  nowe() { this.lezy = [[], []]; this.ile = [0, 0]; this.kto = this.los() < 0.5 ? 0 : 1; this.nast = this.t + 2 + this.los() * 2; this.ruch = [-9, -9]; this.koniec = 0; this.wygral = -1; }
  wez(s) { const T = this.talie[s]; return T[Math.floor(this.los() * T.length)]; }
  poloz(s, karta = this.wez(s), zakryta = false) { if (this.lezy[s].length >= REKA + 3) this.lezy[s].shift(); this.lezy[s].push({ karta, zakryta, t: this.t }); this.ile[s]++; this.ruch[s] = this.t; }
  reka(s) { return Math.max(this.gosc >= 0 ? 2 : 0, REKA - this.ile[s]); }
  // Faza ruchu ręki 0–1 albo −1, gdy gracz tylko trzyma karty.
  faza(s) { const q = (this.t - this.ruch[s]) / RUCH; return q >= 0 && q < 1 ? q : -1; }
  siada(gosc) { this.gosc = gosc; this.nowe(); }
  wstaje() { this.gosc = -1; this.nowe(); }
  krok(dt) {
    this.t += dt; if (this.gosc >= 0) return;
    if (this.koniec) { if (this.t > this.koniec) this.nowe(); return; } if (this.t < this.nast) return;
    if (this.ile[0] >= REKA && this.ile[1] >= REKA) { this.wygral = this.los() < 0.5 ? 0 : 1; this.koniec = this.t + 5.5; return; }
    this.poloz(this.kto); this.kto = 1 - this.kto; this.nast = this.t + 3 + this.los() * 4.5;
  }
}
