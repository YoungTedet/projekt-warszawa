// Spoty z grudnia 2026, partia c. Opis, bryły i krawędzie; rysunek własnych przedmiotów: ../decor/spoty40/c.js. Bez three.js.
import { model, pacholki, rzad, tor, wlasny } from '../spoty-czesci.js';

// Estakada w skali 1:50: najazd, dwa łuki w przeciwne strony, między nimi prosty odcinek na łuku mostowym, zjazd. w = pół szerokości pomostu, n = prostych kawałków na łuk.
export const ESTAKADA = { R: 4, kat: Math.PI / 6, prosta: 2.6, rampa: 2.35, h: 0.42, w: 0.55, n: 3 };
const E = ESTAKADA, LUK = E.R * E.kat, BOK = 2 * E.R * (1 - Math.cos(E.kat)) + E.prosta * Math.sin(E.kat), DL = 2 * E.rampa + 2 * E.R * Math.sin(E.kat) + E.prosta * Math.cos(E.kat);
export const TRASA = { a: E.rampa, b: E.rampa + LUK, c: E.rampa + LUK + E.prosta, d: E.rampa + 2 * LUK + E.prosta, k: 2 * E.rampa + 2 * LUK + E.prosta, bok: BOK, dl: DL };
// Punkt osi jezdni po przejechaniu s metrów: [u, v, kierunek w radianach]; w połowie trasy wypada (0, 0).
export function naTrasie(s) {
  const T = TRASA, u0 = -DL / 2, v0 = -BOK / 2, S = Math.sin(E.kat), C = Math.cos(E.kat);
  if (s <= T.a) return [u0 + s, v0, 0]; if (s >= T.d) return [DL / 2 - (T.k - s), BOK / 2, 0];
  if (s <= T.b) { const t = (s - T.a) / E.R; return [u0 + T.a + Math.sin(t) * E.R, v0 + (1 - Math.cos(t)) * E.R, t]; }
  if (s <= T.c) return [u0 + T.a + S * E.R + (s - T.b) * C, v0 + (1 - C) * E.R + (s - T.b) * S, E.kat];
  const t = (T.d - s) / E.R; return [DL / 2 - E.rampa - Math.sin(t) * E.R, BOK / 2 - (1 - Math.cos(t)) * E.R, t];
}
export const wysTrasy = (s) => E.h * Math.max(0, Math.min(1, s / E.rampa, (TRASA.k - s) / E.rampa));
// Prosty kawałek pomostu do kolizji; na łuku brzeg zewnętrzny jest dłuższy od wewnętrznego.
const kawalek = (s0, s1) => {
  const a = naTrasie(s0), b = naTrasie(s1), L = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, dk = (b[2] - a[2]) / 2, pol = (v) => L - v * Math.tan(dk), M = Math.max(pol(E.w), pol(-E.w));
  return wlasny('estakada', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, { ukryty: true, bryly: [[-M, M, -E.w, E.w, E.h]], linie: [-1, 1].map((k) => [[-pol(k * E.w), k * E.w, E.h], [pol(k * E.w), k * E.w, E.h]]) });
};
const naLuku = (s0) => rzad(E.n, (i) => [kawalek(s0 + (LUK * i) / E.n, s0 + (LUK * (i + 1)) / E.n)]);
const pomost = [...naLuku(TRASA.a), kawalek(TRASA.b, TRASA.c), ...naLuku(TRASA.c)];
const podjazd = (k) => { const x = E.rampa / 2; return wlasny('estakada', k * (DL / 2 - x), (k * BOK) / 2, 0, { ukryty: true, pola: [{ u0: -x, u1: x, v0: -E.w, v1: E.w, h: E.h + 0.01, f: (u) => (E.h * (x - k * u)) / E.rampa }] }); };
export const PRZESLO = { u: 1.3, w: 0.5, h: 0.42 }; // zapasowe przęsło obok: połowy długości i szerokości
// Moduł automatu leży na boku: L = długość jednego z dwóch modułów, g = pół głębokości, y0 = wierzch palety, h = wierzch; pad, padH = pół długości i wysokość daszka.
export const AUTOMAT = { L: 2.05, g: 0.3, y0: 0.144, h: 0.544, pad: 1.2, padH: 0.34 };
const A = AUTOMAT, AL = A.L + 0.025, brzegi = (u, v, h) => [-1, 1].map((k) => [[-u, k * v, h], [u, k * v, h]]);
// Schody ruchome: pochylnia z n stopni od u0 do zera, h = wysokość końca, w = pół szerokości stopnia; por = balustrada z poręczą, sto = murek z luźnych stopni (l długość stopnia, g pół głębokości).
export const SCHODY = { u0: -4.1, h: 0.72, w: 0.5, n: 10, por: { u: 2.5, h: 0.55 }, sto: { n: 3, l: 1, g: 0.2, h: 0.37 } };
const R = SCHODY, SL = (R.sto.n * (R.sto.l + 0.02) - 0.02) / 2;
// Pozostałe spoty, połowy długości i szerokości (u, v) i wysokości (h): części wiaty; gondola z przednią poręczą h i tylną ht oraz wózkiem przeciwwag; tablica reklamowa od u0 do u1; dach kiosku z płaskim szczytem o boku 2a.
export const WIATA = { dach: { u: 2, v: 0.68, h: 0.41 }, plyty: { u: 2, v: 0.25, h: 0.45 }, lawka: { u: 0.95, v: 0.2, h: 0.46 } };
export const GONDOLA = { u: 3, v: 0.36, h: 0.46, ht: 0.68, waga: { u: 0.62, v: 0.26, h: 0.38 } };
export const BILLBOARD = { u0: -3.3, u1: -1.18, v: 2.3, h: 0.6, drab: { u: 1.8, v: 0.19, h: 0.5 }, rol: { l: 1.05, r: 0.17 } };
export const KIOSK = { dach: { u: 1.75, v: 1.4, a: 0.32, h: 0.55 }, lada: { u: 1.6, v: 0.27, h: 0.48 } };
const murek = (o) => ({ bryly: [[-o.u, o.u, -o.v, o.v, o.h]], linie: brzegi(o.u, o.v, o.h) }), znak = (w = 0.55, h = 1.4) => ({ bryly: [[-w, w, -0.05, 0.1, h]] });
const W = WIATA, G = GONDOLA, B = BILLBOARD, K = KIOSK;

export const PARTIA = [
  { id: 'schody-ruchome', nr: 60, name: 'Stare schody ruchome', opis: 'Bank z równej wstęgi stopni, gumowa poręcz jako rurka i murek z luźnych stopni', x: 341.9, z: 21.1, angle: 84, parts: [
    wlasny('schody', 0, 0, 0, { bryly: [[0, 0.28, -0.58, 0.58, 0.5]], pola: [{ u0: R.u0, u1: 0, v0: -0.58, v1: 0.58, h: R.h + 0.01, f: (u) => (R.h * (u - R.u0)) / -R.u0 }] }),
    wlasny('porecz', 1.2, 1.7, 0, { bryly: [[-R.por.u, R.por.u, -0.05, 0.05, 0.5], [2.6, 3.3, -0.24, 0.44, 0.15]], linie: [[[-R.por.u + 0.12, 0, R.por.h], [R.por.u - 0.12, 0, R.por.h]]] }),
    wlasny('stopnie', 1.3, -1.55, 0, { bryly: [[-SL, SL, -R.sto.g, R.sto.g, R.sto.h]], linie: brzegi(SL, R.sto.g, R.sto.h) }),
    wlasny('silnik', -2.1, -2.75, 0, { bryly: [[-0.6, 0.6, -0.4, 0.4, 0.58]] }), wlasny('tablicaSchodow', -4.3, 2.8, -66, { bryly: [[-0.55, 0.55, -0.05, 0.1, 1.4]] }), ...pacholki([-4.5, -0.95], [5.2, 0.4])] },
  { id: 'paczki', nr: 64, name: 'Automat na paczki', opis: 'Najazd z desek na długą, przewróconą szafę na paczki i niski pad z jej daszka', x: -661.4, z: -260.2, angle: -15, parts: [
    tor([[-4.75, 0], [-2.33, A.h]], -0.75, 0.05, 'deski'),
    wlasny('automat', -0.25, -0.35, 0, { bryly: [[-AL, AL, -A.g, A.g, A.h]], linie: brzegi(AL, A.g, A.h) }),
    wlasny('daszek', 2.5, 1.3, 0, { bryly: [[-A.pad, A.pad, -0.37, 0.37, A.padH]], linie: brzegi(A.pad, 0.37, A.padH) }),
    model('paleciak', -4.2, 2.4, 180), wlasny('kartony', -4.0, 2.4, 0, { bryly: [[-0.6, 0.62, -0.4, 0.4, 0.75], [1.2, 1.7, -0.5, 0.4, 0.2]] }), wlasny('tablicaAutomatu', -4.9, -1.45, -72, { bryly: [[-0.55, 0.55, -0.05, 0.1, 1.4]] }), ...pacholki([2.6, -1.5], [4.3, 0.55])] },
  { id: 'przystanek-czesci', nr: 62, name: 'Przystanek w częściach', opis: 'Dach wiaty na paletach jako pad, murek z płyt peronowych i ławka', x: -616.1, z: -423, angle: 72, parts: [
    wlasny('dachWiaty', -1.6, -0.2, 0, murek(W.dach)), wlasny('plyty', 2.2, 1.35, 0, murek(W.plyty)), wlasny('lawka', 2.5, -1.6, 0, murek(W.lawka)),
    wlasny('szyby', -2.9, 2.45, 0, { bryly: [[-0.68, 0.68, -0.42, 0.42, 1.5], [0.78, 2.75, -0.25, 0.25, 0.13]] }), wlasny('tablicaPrzystanku', -4.4, -1.8, -106, znak()), ...pacholki([4.8, 0.1], [-4.2, 1.5])] },
  { id: 'gondola', nr: 66, name: 'Gondola do mycia okien', opis: 'Dwie poręcze sześciometrowej gondoli i skok między wózkami z przeciwwagami', x: -398.5, z: -303.7, angle: 150, parts: [
    wlasny('gondola', 0.2, 0, 0, { bryly: [[-G.u, G.u, -G.v, G.v, 0.12], [-G.u, G.u, -G.v, -G.v + 0.06, G.h - 0.02], [-G.u, G.u, G.v - 0.06, G.v, G.ht - 0.02]], linie: [[[-G.u, -G.v + 0.03, G.h], [G.u, -G.v + 0.03, G.h]], [[-G.u, G.v - 0.03, G.ht], [G.u, G.v - 0.03, G.ht]]] }),
    wlasny('przeciwwagi', 0.3, -1.75, 0, murek(G.waga)), wlasny('przeciwwagi', 2.7, -1.75, 0, murek(G.waga)), wlasny('liny', -0.6, 1.25, 0, { bryly: [[-0.35, 0.35, -0.35, 0.35, 0.1], [0.48, 1.12, 0.28, 0.64, 0.25]] }), wlasny('znakWysokosci', -3.2, 1.45, -72, znak(0.36, 1.5)), ...pacholki([3.7, 0.95])] },
  { id: 'billboard', nr: 76, name: 'Leżący billboard', opis: 'Szeroki bank z reklamą kremu do asfaltu i drabina jako podwójna rurka', x: -256.9, z: 580.6, angle: -24, parts: [
    wlasny('billboard', 0, 0, 0, { pola: [{ u0: B.u0, u1: B.u1, v0: -B.v, v1: B.v, h: B.h + 0.01, f: (u) => (B.h * (u - B.u0)) / (B.u1 - B.u0) }] }),
    wlasny('drabina', 2.5, 1.3, 0, murek(B.drab)), wlasny('rolka', 1.75, -1.0, 187, { bryly: [[-B.rol.l, B.rol.l, -B.rol.r, B.rol.r, 0.34], [B.rol.l + 0.35, B.rol.l + 0.65, -0.1, 0.2, 0.27]] }), ...pacholki([4.4, 0.1])] },
  { id: 'kiosk-czesci', nr: 77, name: 'Kiosk w częściach', opis: 'Dach kiosku jako niska piramida, lada jako murek i stojaki z gazetami', x: 30, z: 497, angle: -16, parts: [
    wlasny('dachKiosku', -1.5, 0, 0, { pola: [{ u0: -K.dach.u, u1: K.dach.u, v0: -K.dach.v, v1: K.dach.v, h: K.dach.h + 0.01, f: (u, v) => K.dach.h * Math.max(0, Math.min(1, (K.dach.u - Math.abs(u)) / (K.dach.u - K.dach.a), (K.dach.v - Math.abs(v)) / (K.dach.v - K.dach.a))) }] }),
    wlasny('lada', 2.4, -2.05, 0, murek(K.lada)), wlasny('gazety', 1.7, 2.1, 0, { bryly: [[-0.4, 0.4, -0.25, 0.35, 1.1], [0.55, 1.4, -0.2, 0.45, 1.1], [-1.35, -0.55, -0.1, 0.35, 0.3], [1.55, 1.95, 0.08, 0.48, 0.24]] }), wlasny('okienko', -3.9, 2.05, -62, { bryly: [[-0.74, 0.74, -0.2, 0.75, 1.6]] }), ...pacholki([-3.9, -1.9], [4.6, 0.3])] },
  { id: 'estakada', nr: 74, name: 'Miniatura estakady', opis: 'Kręty przejazd po betonowym modelu wiaduktu i murek z zapasowego przęsła', x: -259.5, z: 406.8, angle: 10, parts: [
    wlasny('estakada', 0, 0, 0), podjazd(-1), ...pomost, podjazd(1),
    wlasny('przeslo', 2.15, -1.5, 0, { bryly: [[-PRZESLO.u, PRZESLO.u, -PRZESLO.w, PRZESLO.w, PRZESLO.h]], linie: [-1, 1].map((k) => [[-PRZESLO.u, k * PRZESLO.w, PRZESLO.h], [PRZESLO.u, k * PRZESLO.w, PRZESLO.h]]) }),
    wlasny('pomiary', -2.3, 1.55, 0, { bryly: [[-0.62, 0.62, -0.42, 0.42, 0.42], [1.05, 1.55, -0.2, 0.2, 0.62]] }), wlasny('tablicaModelu', -4.55, 0.75, -78, { bryly: [[-0.6, 0.6, -0.05, 0.1, 1.5]] }), ...pacholki([4.9, 0.15], [-4.2, -2.75])] },
];
