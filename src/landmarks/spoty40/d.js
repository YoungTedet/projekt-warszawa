// Spoty z grudnia 2026, partia d. Opis, bryły i krawędzie; rysunek własnych przedmiotów: ../decor/spoty40/d.js. Bez three.js.
import { model, pacholki, rzad, tor, wlasny } from '../spoty-czesci.js';

const brzegi = (u, v, h) => [-1, 1].map((k) => [[-u, k * v, h], [u, k * v, h]]);
// Dostawa do baru: najazd aluminiowy (l = pół długości, w = pół szerokości), podest windy na wysokości h, przenośnik (u = pół długości, wysokości wierzchu na początku i końcu), auto w skali k tyłem do podestu.
export const DOSTAWA = { h: 0.5, najazd: { l: 1.2, w: 0.6 }, winda: { u: 1.2, v0: -0.95, v1: 0.78 }, rolki: { u: 2.3, w: 0.27, h0: 0.5, h1: 0.17 }, auto: { v: 3.95, k: 0.86 }, kegi: { u: 1.21, v: 0.41, h: 0.53 }, klapa: { a: 0.62, b: 0.5 } };
const D = DOSTAWA, rolka = (u) => D.rolki.h0 + ((D.rolki.h1 - D.rolki.h0) * (u + D.rolki.u)) / (2 * D.rolki.u);

// Wózki pod marketem: rurki wiaty (R), sznur wózków wsuniętych jeden w drugi co 0,24 m (S), blat na skrzynkach (N).
export const WOZKI = { rurka: { u: 2.1, h: 0.45, tor: 0.95, przod: -0.9 }, sznur: { u: -0.55, v0: 0.86, co: 0.24, n: 8 }, najazd: { u0: -4.7, u1: -2.45, w: 0.62, h: 0.56, v: 1.6 } };
const { rurka: R, sznur: S, najazd: N } = WOZKI;
// Najazdy pod warsztatem: najazd ma długość l, od połowy k łagodnie przechodzi w płaski koniec p na wysokości h (przy ostrym załamaniu deska wylatywała w powietrze przed przerwą); przerwa = odstęp między najazdami. Wydech leży na podstawkach.
export const WARSZTAT = { najazd: { l: 3.05, k: 1.7, p: 0.2, w: 0.27, h: 0.48 }, przerwa: 1.5, wydech: { u: 2, h: 0.42, r: 0.045 } };
const W = WARSZTAT; export const jazdaW = (u) => { const { l, k, p, h } = W.najazd, x = u + l / 2, c = l - p - k, s = h / (k + c / 2); return x < k ? s * Math.max(0, x) : x < k + c ? s * (x - (x - k) ** 2 / (2 * c)) : h; };
const najazdW = (k) => wlasny('najazdWarsztatu', (k * (W.przerwa + W.najazd.l)) / 2, 0.35, k > 0 ? 180 : 0, { pola: [{ u0: -W.najazd.l / 2, u1: W.najazd.l / 2, v0: -W.najazd.w, v1: W.najazd.w, h: W.najazd.h + 0.01, f: jazdaW }] });

export const PARTIA = [
  { id: 'dostawa', nr: 54, name: 'Dostawa do baru', opis: 'Najazd na windę ciężarówki, zjazd po przenośniku rolkowym i murek z kegów', x: 511.9, z: -507.5, angle: 345, parts: [
    wlasny('najazdDostawy', -4.4, 0, 0, { pola: [{ u0: -D.najazd.l, u1: D.najazd.l, v0: -D.najazd.w, v1: D.najazd.w, h: D.h + 0.01, f: (u) => (D.h * (u + D.najazd.l)) / (2 * D.najazd.l) }] }),
    wlasny('winda', -2, 0, 0, { bryly: [[-D.winda.u, D.winda.u, D.winda.v0, D.winda.v1, D.h]], linie: [[[-D.winda.u, D.winda.v0, D.h], [D.winda.u, D.winda.v0, D.h]]] }),
    wlasny('przenosnik', 1.5, 0, 0, { pola: [{ u0: -D.rolki.u, u1: D.rolki.u, v0: -D.rolki.w, v1: D.rolki.w, h: D.rolki.h0 + 0.01, f: rolka }], linie: [-1, 1].map((k) => [[-D.rolki.u, k * D.rolki.w, D.rolki.h0], [D.rolki.u, k * D.rolki.w, D.rolki.h1]]) }),
    wlasny('kegiNaPaletach', -2.4, -2.7, 0, { bryly: [[-D.kegi.u, D.kegi.u, -D.kegi.v, D.kegi.v, D.kegi.h]], linie: brzegi(D.kegi.u, D.kegi.v, D.kegi.h) }),
    wlasny('klapaPiwnicy', 4.5, -2.45, 0, { bryly: [[-0.72, 0.72, -0.6, 0.6, 0.6]] }),
    model('ciezarowka', -2, D.auto.v, 90, { k: D.auto.k }), model('beczka', 0.35, 1.5, 20), model('beczka', 0.82, 1.72, 140), model('beczka', 1.3, 1.45, 260), model('beczka', 2.7, 1.75, 35, { lezy: true }),
    wlasny('potykaczBaru', 5.6, 1.9, -62, { bryly: [[-0.3, 0.3, -0.25, 0.25, 0.95]] }), ...pacholki([3.55, -1.6], [5.45, -1.65])] },
  { id: 'wozki', nr: 49, name: 'Wózki pod marketem', opis: 'Skok z blatu na skrzynkach przez sznur wózków i ślizg po niskich rurkach wiaty', x: -99, z: -433.5, angle: 336, parts: [
    wlasny('wiataNaWozki', 0, R.przod, 0, { bryly: [[-R.u - 0.2, R.u + 0.2, -1.92, -1.78, 2.3]], linie: [0, -R.tor].map((v) => [[-R.u, v, R.h], [R.u, v, R.h]]) }),
    ...rzad(3, (i) => model('wozek_sklepowy', -0.95 + i * S.co, R.przod - 1.42, 0)),
    wlasny('blatNaSkrzynkach', (N.u0 + N.u1) / 2, N.v, 0, { pola: [{ u0: (N.u0 - N.u1) / 2, u1: (N.u1 - N.u0) / 2, v0: -N.w, v1: N.w, h: N.h + 0.01, f: (u) => N.h * (u / (N.u1 - N.u0) + 0.5) }] }),
    ...rzad(S.n, (i) => model('wozek_sklepowy', S.u + Math.sin(i * 2.1) * 0.02, S.v0 + i * S.co, 90 + Math.sin(i * 1.7) * 1.5)),
    model('wozek_sklepowy', 5.4, 4.6, 205), wlasny('zgubyKlientow', 1.6, 0.6, 0)] },
  { id: 'warsztat', nr: 72, name: 'Najazdy pod warsztatem', opis: 'Dwa wąskie najazdy samochodowe z przerwą nad miską na olej i długi wydech na podstawkach', x: -677.5, z: 393, angle: 340, parts: [
    najazdW(-1), najazdW(1), wlasny('miskaNaOlej', 0, 0.35, 0),
    wlasny('wydech', 0, -1.1, 0, { linie: [[[-W.wydech.u, 0, W.wydech.h], [W.wydech.u, 0, W.wydech.h]]] }), model('tlumik', 3.35, -2.03, 180),
    model('opony', -4.5, -2.02, 0), model('opony', -3.85, -2.1, 50), model('opony', -3.2, -2, 110), wlasny('szyldWulkanizacji', -5.5, -1.85, 0, { bryly: [[-0.31, 0.31, -0.31, 0.31, 0.2], [-0.5, 0.5, -0.05, 0.05, 1.75, 1.1]] }),
    wlasny('szafkaNarzedziowa', 4.75, -2.05, 0, { bryly: [[-0.36, 0.36, -0.24, 0.24, 0.92]] }), wlasny('zabaWarsztatowa', -2.25, -1.95, 14, { bryly: [[-0.36, 0.36, -0.17, 0.17, 0.2]] }), ...pacholki([-4.2, 1], [4.2, 1])] },
];
