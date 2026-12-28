// Pasaż Wiecha: zielone ściany domów towarowych, mur z plakatami przy Relaxie, ogródki, drewniane budki, stoły, gwiazdy w chodniku i betonowe słupy z reflektorami.
// Obrysy domów, drzewa i ciąg pieszy są z OSM. Co stoi po drodze, wiemy ze spacerów i zdjęć (docs/referencje-zlota-chmielna.md); dokładne miejsca przyjęliśmy sami, a szyldy, plakaty i nazwiska są zmyślone.
// Osie: u wzdłuż pasażu na południe (0 przy wieżowcu od strony Relaxu), v w poprzek: dodatnie do domów towarowych, ujemne do Relaxu i Zgody. Bez three.js; rysuje decor/pasaz-wiecha.js.
import { os } from './palac-plac.js';
import { PROP } from '../data/props.js';
import { signedArea } from '../geo/polygon.js';

export const PASAZ = os(306.3, -183, 70.03);
export const DOMY = 4.4; // lico pięter domów towarowych
// Ślepe ściany między witrynami: czarna krata od ziemi po dach, na niej winorośl. `g` = ile pnączy (0 sama krata), `y0` = spód (nad przejazdem Złotej krata wisi).
export const SCIANY = [{ u0: -28, u1: -19.2, g: 0.9 }, { u0: 32.1, u1: 41.8, g: 0.72 }, { u0: 120.2, u1: 131, g: 0.85 }, { u0: 131, u1: 142.4, g: 0 }, { u0: 163.3, u1: 173, g: 0.62 }, { u0: 196.4, u1: 200.4, g: 0, y0: 5.6 }, { u0: 211.4, u1: 215.6, g: 0, y0: 5.6 }, { u0: 259.7, u1: 270.2, g: 0.88 }].map((s) => ({ y0: 0, y1: 17.4, ...s }));
export const GRZADKA = { v0: 3.72, v1: 4.32, h: 0.14 }; // ziemia z krawężnikiem pod pnączami
// Betonowe słupy z reflektorami przy wejściach na pasaż.
export const SLUPY = [[-15.5, -3.6], [196.6, 3.1], [198.6, -6.9], [230.5, 2.7], [231.8, -6.4]], SLUP = { a: 0.24, h: 9.2 };
// Mur przy Relaxie: parterowa dobudówka, której północna część to brudny beton, a południowa restauracja.
export const MUR = { u0: 26.2, u1: 47.6, u2: 64.1, v: -5.7, h: 4.2 };
export const KAWIARNIA = { u0: 20, u1: 26.2, v: -5.7, h: 3.2 };
export const FOTO = { u0: 2.3, u1: 17.7, v: -5.7, d: 0.18, h: 4.3 }; // blaszana okładzina i zakład foto w parterze wieżowca
export const STOLIKI = [[21.4, -3.5, 8], [24.6, -3.9, -6], [27.9, -3.4, 4], [31, -4.1, -10]]; // składany stolik i dwa czerwone krzesła [u, v, obrót]
export const BIALE = [[50.4, -4.3, 2], [53.6, -4.2, -3], [56.8, -4.35, 4], [60, -4.2, 0]]; // białe stoły restauracji przy Relaxie
// Restauracje w parterze długiego bloku i ogródek przed nimi.
export const PARTER = { u0: 97.6, u1: 171.6, v: -10.6, h: 3.2, pietro: [100.4, 122.4, 6.6], blok: -13 };
export const PARASOLE = [...[103.6, 107.1, 110.6, 114.1, 117.6, 121.1].map((u) => [u, -7.9]), ...[133, 136.5, 140, 143.5].map((u) => [u, -8.1])];
export const BECZKI = [101.6, 105.3, 109, 112.7, 116.4, 120.1, 123.6].map((u, i) => ({ u, v: -5.55 - 0.1 * (i % 2), slup: i % 2 === 0 })), BECZKA = { r: 0.3, h: 0.9 };
export const SKRZYNIE = [131.4, 134.9, 138.4, 141.9, 145.4].map((u) => [u, -5.7]), KWIETNIKI = [276.6, 280.4, 284.2, 288, 291.8].map((u) => [u, -5.75]), SKRZYNIA = { a: 0.75, b: 0.24, h: 0.55 };
// Placyk przy Zgodzie: budki, długie stoły z ławami i egzotyczne rośliny w donicach.
export const BUDKI = [{ u0: 179, u1: 182.2, v0: 2.35, v1: 3.95, k: 0 }, { u0: 182.35, u1: 185.55, v0: 2.35, v1: 3.95, k: 1 }, { u0: 185.7, u1: 188.9, v0: 2.35, v1: 3.95, k: 2 }, { u0: 190.4, u1: 193.4, v0: -7.3, v1: -5.3, k: 3 }], BUDKA_H = 2.6;
export const ALTANY = [{ u0: 234.6, u1: 238, v0: -5.7, v1: -3.3, k: 0 }, { u0: 243.4, u1: 248, v0: 1.75, v1: 3.95, k: 1 }], ALTANA_H = 2.7; // otwarte drewniane ramy z podłogą
export const STOLY = [[176.6, -4.5], [181.4, -4.6], [186.2, -4.5]], STOL = { L: 1.6, a: 0.36, h: 0.75, lawa: 0.72, b: 0.17, hl: 0.45 };
export const DONICE = [[177.9, 2.9, 1], [189.9, 3.1, 0.9], [194.6, 2.7, 1.1], [189.4, -5.9, 0.8]];
export const TOTEMY = [[214.4, 2.9, 0], [239.8, 2.85, 1], [66.2, 2.95, 1]], TOTEM = { a: 0.58, b: 0.17, h: 2.35 };
export const RZEZBY = [{ u: 103.2, v: 3.0, h: 2.35, z: 7, a: 20 }, { u: 118.3, v: 3.05, h: 2.0, z: 23, a: 75 }, { u: 151.5, v: 3.0, h: 2.2, z: 41, a: 140 }]; // kamienne rzeźby na płaskich cokołach
export const WYSPA = { u: 208.4, v: -4.4, a: 1.6, b: 1.05, h: 0.45, hb: 0.8, kat: 24 }; // żółta wielokątna ławka z wyższym blatem w środku
export const GOFRY = { u0: 197, u1: 199.6, v0: 6.2, v1: 10.2, h: 2.8 }; // kiosk w kolorowe pola przy przejściu między domami towarowymi
export const PLANSZE_WARS = [[104.4, 9.8, 5.2, 5.6, 'wars0'], [110.4, 9.8, 5.2, 5.6, 'wars0'], [221.4, 9.8, 5.2, 5.6, 'wars1'], [227.4, 9.8, 5.2, 5.6, 'wars0'], [244, 9.8, 5.2, 5.6, 'wars1']]; // kolorowe folie na szkle domów towarowych [u, środek y, szerokość, wysokość, nadruk]
export const GAJ = { u0: 232.6, u1: 258.6, v0: -27.6, v1: -12.2, h: 5.6, slupy: [[232.6, -12.2], [245.6, -12], [258.6, -12.2], [232.6, -27.6], [245.4, -27.8], [259.2, -26.4]] }; // siatka żarówek między drzewami przy Zodiaku
// Gwiazdy: ciemna płyta 1,2 × 0,9 m i zmyślony aktor.
export const GWIAZDY = ['Mila Zorza', 'Edward Klapa', 'Zofia Szpula', 'Henryk Rampa', 'Lola Kurtyna', 'Wiktor Antrakt', 'Irena Reflektor', 'Bogdan Suflerski'], PLYTY = [174.6, 179.1, 183.6, 188.1, 192.6, 236.4, 240.9, 245.4].map((u) => [u, -2.55]);
// Girlandy żarówek: łamane [u, y, v]; słupki pod nimi stoją w `SLUPKI`.
export const SLUPKI = [[174, -7], [183, -7.1], [192, -7.8]].map(([u, v]) => [u, v, 3.5]);
export const GIRLANDY = [
  BECZKI.filter((b) => b.slup).map((b) => [b.u, 2.85, b.v]), [[101.6, 2.85, -5.55], [101.6, 3.05, -10.5]], [[123.6, 2.85, -5.55], [123.6, 3.05, -10.5]], [[109, 2.85, -5.55], [107, 3.05, -10.5]], [[116.4, 2.85, -5.55], [115, 3.05, -10.5]],
  SLUPKI.map(([u, v, h]) => [u, h, v]), [[174, 3.5, -7], [179.2, 2.75, 2.4]], [[183, 3.5, -7.1], [183.9, 2.75, 2.4]], [[192, 3.5, -7.8], [188.8, 2.75, 2.4]], [[192, 3.5, -7.8], [196.6, 5, 2.9]], [[230.5, 4.6, 2.5], [231.8, 4.6, -6.2]], [[45.6, 2.95, -3.95], [54, 2.85, -3.9], [62.6, 2.95, -3.95]],
];

const cm = (v) => Math.round(v * 100);
const prost = (u0, u1, v0, v1, o = PASAZ) => { const r = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => o.w(u, v)); return signedArea(r) > 0 ? r : r.reverse(); };
const wokol = (u, v, a, b, kat = 0) => prost(-a, a, -b, b, os(...PASAZ.w(u, v), PASAZ.angle + kat));

// Dobudówka przy Relaxie jako dwie bryły: beton od północy i ciemne witryny od południa (skórkę witryn daje srodmiescie.js).
export function murPrzyRelaxie(b) {
  const { u0, u1, u2, v, h } = MUR, ring = (a, c) => prost(a, c, -10.3, v).flatMap(([x, z]) => [cm(x), cm(z)]), baza = { ...b, w: undefined, sh: undefined, y1: cm(h) };
  return [{ ...baza, id: `${b.id}/mur`, r: [ring(u0, u1)] }, { ...baza, id: `${b.id}/lokal`, r: [ring(u1, u2)] }];
}

// Szklane piętro nad niskimi lokalami przy pasażu.
export const restauracje = (b) => { const [a, c, h] = PARTER.pietro; return { ...b, id: `${b.id}/piętro`, w: undefined, sh: undefined, n: undefined, y0: b.y1, y1: cm(h), r: [prost(a, c, PARTER.blok - 0.05, PARTER.v - 0.02).flatMap(([x, z]) => [cm(x), cm(z)])] }; };

// Przed settle(): schodzą zastępcze donice i latarnie parkowe ze środka pasażu, dochodzą parasole i kolizje.
export function furnishPasaz(city) {
  const B = city.bounds; if (!(B.minX < 300 && B.maxX > 420 && B.minZ < -190 && B.maxZ > 110)) return;
  const wPasazu = (x, z) => { const [u, v] = PASAZ.l(x, z); return u > -34 && u < 306 && Math.abs(v) < 4.4; }, T = city.tileSize;
  for (const t of Object.values(city.tiles)) {
    if (t.props?.length) { const o = []; for (let i = 0; i < t.props.length; i += 5) if (t.props[i] !== PROP.PLANTER || !wPasazu(t.props[i + 1] / 100, t.props[i + 2] / 100)) o.push(...t.props.slice(i, i + 5)); t.props = o; }
    if (t.parkLamps?.length) { const o = []; for (let i = 0; i < t.parkLamps.length; i += 3) if (!wPasazu(t.parkLamps[i] / 100, t.parkLamps[i + 1] / 100)) o.push(...t.parkLamps.slice(i, i + 3)); t.parkLamps = o; }
  }
  // Placyki przy Zgodzie i Zodiaku mają te same duże płyty co pasaż, a nie drobną kostkę.
  for (const t of Object.values(city.tiles)) for (const a of t.areas) if (a.k === 'plaza') { const r = a.r[0]; let n = 0; for (let i = 0; i < r.length; i += 2) { const [u, v] = PASAZ.l(r[i] / 100, r[i + 1] / 100); if (u > 165 && u < 266 && v > -34 && v < 12) n++; } if (n >= 6 && n * 4 >= r.length) a.plyty = 1; }
  for (const [u, v] of PARASOLE) { const [x, z] = PASAZ.w(u, v); (city.tiles[`${Math.floor(x / T)},${Math.floor(z / T)}`].props ??= []).push(PROP.CAFE, cm(x), cm(z), Math.round(PASAZ.a * 1000), 80); }
  const s = (city.solids ??= []), add = (id, y1, ring, y0 = 0) => s.push({ id, y0, y1, rings: [ring] }), omijaj = (city.omijaj ??= []), kolo = (u, v, r) => omijaj.push([...PASAZ.w(u, v), r]);
  for (const q of SCIANY) if (!q.y0) add('zielona ściana', q.y1, prost(q.u0, q.u1, q.g ? GRZADKA.v0 : 4.2, 6)); else add('krata pasażu', q.y1, prost(q.u0, q.u1, 4.15, 4.6), q.y0);
  for (const [u, v] of SLUPY) { add('słup pasażu', SLUP.h, wokol(u, v, SLUP.a, SLUP.a)); kolo(u, v, 0.55); }
  for (const [u, v, a] of [...STOLIKI, ...BIALE]) { add('stolik w pasażu', 0.74, wokol(u, v, 1, 0.34, a)); for (const k of [-0.6, 0.6]) kolo(u + k, v, 0.75); }
  for (const b of BECZKI) add('beczka z kwiatami', b.slup ? 2.9 : BECZKA.h, wokol(b.u, b.v, BECZKA.r, BECZKA.r));
  for (const [u, v] of [...SKRZYNIE, ...KWIETNIKI]) add('skrzynia z kwiatami', SKRZYNIA.h, wokol(u, v, SKRZYNIA.a, SKRZYNIA.b));
  for (const q of BUDKI) { add('budka w pasażu', BUDKA_H, prost(q.u0, q.u1, q.v0, q.v1)); for (let u = q.u0 + 0.4; u < q.u1; u += 0.8) kolo(u, (q.v0 + q.v1) / 2, 1); }
  for (const q of ALTANY) { // podłoga jest niska, więc da się na nią wejść; pełna jest tylko ściana z listew i słupki
    const tyl = q.k ? q.v1 : q.v0, d = q.k ? -0.08 : 0.08; add('altana: podłoga', 0.14, prost(q.u0, q.u1, q.v0, q.v1)); add('altana: ściana', ALTANA_H, prost(q.u0, q.u1, Math.min(tyl, tyl + d), Math.max(tyl, tyl + d)), 0);
    for (const u of [q.u0, q.u1]) add('altana: słupek', ALTANA_H, wokol(u + (u === q.u0 ? 0.06 : -0.06), q.k ? q.v0 + 0.06 : q.v1 - 0.06, 0.06, 0.06)); add('altana: kostka', 0.55, wokol(q.k ? q.u0 + 1.1 : q.u0 + 1.5, (q.v0 + q.v1) / 2 + (q.k ? 0.5 : -0.3), 0.45, 0.3)); for (let u = q.u0; u <= q.u1; u += 0.8) kolo(u, (q.v0 + q.v1) / 2, 1.35);
  }
  for (const [u, v] of STOLY) { add('długi stół', STOL.h, wokol(u, v, STOL.L, STOL.a)); for (const k of [-1, 1]) add('ława przy stole', STOL.hl, wokol(u, v + k * STOL.lawa, STOL.L, STOL.b)); for (const k of [-1.2, 0, 1.2]) kolo(u + k, v, 1.05); }
  for (const [u, v, k] of DONICE) { add('donica w pasażu', 0.5 * k, wokol(u, v, 0.26 * k, 0.26 * k)); kolo(u, v, 0.6); }
  for (const [u, v] of TOTEMY) { add('słup ogłoszeniowy pasażu', TOTEM.h, wokol(u, v, TOTEM.b, TOTEM.a)); kolo(u, v, 0.8); }
  for (const r of RZEZBY) { add('rzeźba w pasażu', r.h, wokol(r.u, r.v, 0.55, 0.45, r.a)); kolo(r.u, r.v, 0.95); }
  for (const [u, v, h] of SLUPKI) add('słupek girlandy', h, wokol(u, v, 0.05, 0.05));
  add('zakład foto', FOTO.h, prost(FOTO.u0, FOTO.u1, FOTO.v - 0.3, FOTO.v + FOTO.d)); add('kawiarnia: skrzynki', 0.95, prost(20.3, 24.2, -5.6, -5.05)); add('kiosk z goframi', GOFRY.h, prost(GOFRY.u0, GOFRY.u1, GOFRY.v0, GOFRY.v1));
  { const o = os(...PASAZ.w(WYSPA.u, WYSPA.v), PASAZ.angle + WYSPA.kat); add('ławka-wyspa', WYSPA.h, prost(-WYSPA.a, WYSPA.a, -WYSPA.b, WYSPA.b, o)); add('ławka-wyspa: blat', WYSPA.hb, prost(-0.7, 0.7, -0.3, 0.3, o)); kolo(WYSPA.u - 0.8, WYSPA.v, 1.3); kolo(WYSPA.u + 0.8, WYSPA.v, 1.3); }
  for (const [u, v] of GAJ.slupy) { add('słup z żarówkami', GAJ.h, wokol(u, v, 0.07, 0.07)); kolo(u, v, 0.4); }
}
