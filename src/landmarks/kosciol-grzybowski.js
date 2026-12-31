// Kościół Wszystkich Świętych i obie arkady przy placu Grzybowskim. Rzut, wysokości i kolory dachów z OpenStreetMap (building:part), podział elewacji ze zdjęć Tadeusza
// (docs/referencje-plac-grzybowski.md): wymiary okien, gzymsów i profili są przybliżone. Osie: u wzdłuż fasady na wschód, v w głąb kościoła, zero na środku fasady.
// Bryły i kolizje są tutaj, okna, pilastry, łuki, latarnie wież i kopułę rysuje decor/kosciol-grzybowski.js.
import { createKit, STYLE } from './kit.js';

export const KOSCIOL = { x: -183.2, z: -404.9, angle: -22.55 };
export const KREM = 0xf4dc9c, JASNY = 0xfaeecb, SZARY = 0xa49a87, SZARY2 = 0xbbb09a, MIEDZ = 0x74a688;
// Nawa, wieże [u0, u1], prześwit latarni, arkady: [koniec przy kościele, koniec wolny].
export const NAWA = { u0: -15.3, u1: 16, v0: 0.6, v1: 63.8, okap: 25 }, WIEZE = [[-18.5, -10.7], [10.7, 18.5]], WIEZA = { v1: 7.75, trzon: 25, dzwony: 35 };
export const PORTYK = { u0: -7.5, u1: 7.9, v0: -0.15 }, TRANSEPT = { u0: -20.6, u1: 20.9, v0: 48.6, v1: 63.75 }, CHOR = { u0: -6.5, u1: 7.1, v1: 80.8 }, BEBEN = { u: 0.4, v: 56.7, r: 6.7 };
export const ARKADY = { v0: 7.8, v1: 14, spod: 6.85, okap: 9.2, r: 1.55, luk: 5.2, os: [5.7, 9.9, 14.1], strony: [[18.5, 36.5], [-18.5, -37.8]] };
export const SCHODY_K = { n: 12, h: 0.15, d: 0.34, u0: -9.6, u1: 9.6, podest: 2.5 }, PODEST = SCHODY_K.n * SCHODY_K.h;
const gladko = (c, roof, o = {}) => ({ style: STYLE.BLANK, color: c, roof: roof ?? 0x8b8f8a, ...o });

export const kosciolGrzybowski = {
  id: 'kosciol-grzybowski', name: 'Kościół Wszystkich Świętych', osm: ['w27569981', 'w98345915', 'w98345922'],
  build() {
    const k = createKit(this.id, this.name, KOSCIOL), N = NAWA, dach = (cap, capHeight) => ({ cap, capHeight });
    k.box(N.u0, N.u1, N.v0, N.v1, 0, 31, gladko(SZARY, MIEDZ, dach('h', 6)));
    k.box(TRANSEPT.u0, TRANSEPT.u1, TRANSEPT.v0, TRANSEPT.v1, 0, 28, gladko(SZARY, MIEDZ, dach('g', 3)));
    k.box(CHOR.u0, CHOR.u1, N.v1 - 0.3, CHOR.v1, 0, 28, gladko(SZARY, MIEDZ, dach('g', 3)));
    for (const [a, b] of [[N.u0 + 0.1, CHOR.u0], [CHOR.u1, N.u1 - 0.1]]) k.box(a, b, N.v1 - 0.3, 77.6, 0, 14.5, gladko(SZARY, MIEDZ));
    k.box(PORTYK.u0, PORTYK.u1, PORTYK.v0, 9.7, 0, 28.4, gladko(KREM, MIEDZ, dach('g', 3.4)));
    for (const [a, b] of WIEZE) { k.box(a, b, 0, WIEZA.v1, 0, WIEZA.trzon, gladko(KREM)); k.box(a + 0.35, b - 0.35, 0.35, WIEZA.v1 - 0.35, WIEZA.trzon, WIEZA.dzwony, gladko(KREM, 0x9b9484)); }
    k.prism(k.ellipse(BEBEN.u, BEBEN.v, BEBEN.r, BEBEN.r, 28), N.okap, 33, gladko(SZARY2, MIEDZ));
    // Schody przed wejściem: stopnie z ciemnego granitu i podest.
    const S = SCHODY_K; for (let i = 0; i < S.n; i++) k.box(S.u0, S.u1, -(S.podest + (S.n - 1 - i) * S.d), PORTYK.v0 - 0.02, i * S.h, (i + 1) * S.h, { style: STYLE.BLANK, color: 0x6c6d70, roof: 0x747578, stairs: true, granite: true });
    for (const [a, b] of [[S.u0 - 0.9, S.u0], [S.u1, S.u1 + 0.9]]) k.box(a, b, -(S.podest + (S.n - 1) * S.d) - 0.2, -0.02, 0, PODEST + 0.12, { style: STYLE.BLANK, color: 0xb9b3a6, roof: 0xb9b3a6, granite: true });
    // Arkady: filary, pas nad łukami i dach z blachy; łuki i kraty dokłada rysunek, a przejście zamyka city.solids.
    for (const [a, b] of ARKADY.strony) {
      const s = Math.sign(b - a), A = ARKADY, brzegi = [0, ...A.os.flatMap((t) => [t - A.r, t + A.r]), Math.abs(b - a)];
      for (let i = 0; i < brzegi.length; i += 2) { const p = a + s * (brzegi[i] + (i ? 0 : 0.03)), q = a + s * brzegi[i + 1]; k.box(Math.min(p, q), Math.max(p, q), A.v0, A.v1, 0, A.spod, gladko(KREM)); }
      k.box(Math.min(a + s * 0.03, b), Math.max(a + s * 0.03, b), A.v0, A.v1, A.spod, 10, gladko(KREM, MIEDZ, dach('h', 0.8)));
    }
    return k.solids;
  },
};
// Kraty w łukach: tylko do kolizji.
export function kratySolids() {
  const k = createKit('kraty-kosciola', '', KOSCIOL), A = ARKADY;
  for (const [a, b] of A.strony) { const s = Math.sign(b - a); for (const t of A.os) for (const v of [A.v0 + 0.35, A.v1 - 0.6]) k.box(a + s * t - A.r, a + s * t + A.r, v, v + 0.25, 0, 3.4, { style: STYLE.BLANK }); }
  return k.solids.map((b) => ({ id: b.id, y0: 0, y1: 3.4, rings: [Array.from({ length: 4 }, (_, i) => [b.r[0][2 * i] / 100, b.r[0][2 * i + 1] / 100])] }));
}
