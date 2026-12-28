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
// Budki: ściana rozebranej budki jako najazd (l = pół długości), deski na leżącej budce, rura po kablach.
export const BUDKI = { najazd: { l: 1.05, w: 0.43, h: 0.56 }, murek: { u: 1.3, v: 0.36, h: 0.63 }, rura: { u: 2.2, h: 0.36, r: 0.032, podpory: [-1.7, 0, 1.7] } };
const B = BUDKI;
// Sala gimnastyczna: ławki zahaczone o obniżoną skrzynię na wysokości h, równoważnia i długa ławka.
export const SALA = { h: 0.5, najazd: { l: 1.2, w: 0.4 }, skrzynia: { u: 0.76, v: 0.25 }, belka: { u: 2.5, h: 0.42 }, lawka: { u: 2, v: 0.13, h: 0.33 } };
const G = SALA;
// Siłownia: dwa gryfy połączone w jedną rurkę, pomost na dwóch oponach, dwie ławeczki na styk.
export const SILOWNIA = { sztanga: { u: 2.2, h: 0.55, stojaki: [-1.75, 0, 1.75] }, pomost: { u: 1.25, v: 0.62, h: 0.37 }, lawka: { u: 1.28, v: 0.15, h: 0.45 } };
const Q = SILOWNIA;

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
    wlasny('wiataNaWozki', 0, R.przod, 0, { bryly: [[-R.u - 0.2, R.u + 0.2, -1.92, -1.78, 2.3], ...[0, -R.tor].map((v) => [-R.u - 0.12, R.u + 0.12, v - 0.03, v + 0.03, R.h - 0.01])], linie: [0, -R.tor].map((v) => [[-R.u, v, R.h], [R.u, v, R.h]]) }),
    ...rzad(3, (i) => model('wozek_sklepowy', -0.95 + i * S.co, R.przod - 1.42, 0)),
    wlasny('blatNaSkrzynkach', (N.u0 + N.u1) / 2, N.v, 0, { pola: [{ u0: (N.u0 - N.u1) / 2, u1: (N.u1 - N.u0) / 2, v0: -N.w, v1: N.w, h: N.h + 0.01, f: (u) => N.h * (u / (N.u1 - N.u0) + 0.5) }] }),
    ...rzad(S.n, (i) => model('wozek_sklepowy', S.u + Math.sin(i * 2.1) * 0.02, S.v0 + i * S.co, 90 + Math.sin(i * 1.7) * 1.5)),
    model('wozek_sklepowy', 5.4, 4.6, 205), wlasny('zgubyKlientow', 1.6, 0.6, 0)] },
  { id: 'warsztat', nr: 72, name: 'Najazdy pod warsztatem', opis: 'Dwa wąskie najazdy samochodowe z przerwą nad miską na olej i długi wydech na podstawkach', x: -677.5, z: 393, angle: 340, parts: [
    najazdW(-1), najazdW(1), wlasny('miskaNaOlej', 0, 0.35, 0),
    wlasny('wydech', 0, -1.1, 0, { bryly: [[-W.wydech.u, W.wydech.u, -0.04, 0.04, W.wydech.h - 0.01]], linie: [[[-W.wydech.u, 0, W.wydech.h], [W.wydech.u, 0, W.wydech.h]]] }), model('tlumik', 3.35, -2.03, 180),
    model('opony', -4.5, -2.02, 0), model('opony', -3.85, -2.1, 50), model('opony', -3.2, -2, 110), wlasny('szyldWulkanizacji', -5.5, -1.85, 0, { bryly: [[-0.31, 0.31, -0.31, 0.31, 0.2], [-0.5, 0.5, -0.05, 0.05, 1.75, 1.1]] }),
    wlasny('szafkaNarzedziowa', 4.75, -2.05, 0, { bryly: [[-0.36, 0.36, -0.24, 0.24, 0.92]] }), wlasny('zabaWarsztatowa', -2.25, -1.95, 14, { bryly: [[-0.36, 0.36, -0.17, 0.17, 0.2]] }), ...pacholki([-4.2, 1], [4.2, 1])] },
  { id: 'telefony', nr: 50, name: 'Budki telefoniczne', opis: 'Najazd ze ściany rozebranej budki, ślizg po leżącej i rurka po kablach', x: 34.2, z: -558, angle: 186, parts: [
    wlasny('najazdZBudki', -3.1, 0, 0, { pola: [{ u0: -B.najazd.l, u1: B.najazd.l, v0: -B.najazd.w, v1: B.najazd.w, h: B.najazd.h + 0.01, f: (u) => (B.najazd.h * (u / B.najazd.l + 1)) / 2 }] }),
    model('budka', -0.93, 0, 90, { lezy: true, bryla: false }), wlasny('deskiNaBudce', -0.2, 0, 0, { bryly: [[-B.murek.u, B.murek.u, -B.murek.v, B.murek.v, B.murek.h]], linie: brzegi(B.murek.u, B.murek.v, B.murek.h) }),
    wlasny('ruraPoKablach', 0.2, 2, 0, { bryly: [[-B.rura.u, B.rura.u, -0.04, 0.04, B.rura.h - 0.01], ...B.rura.podpory.map((u) => [u - 0.13, u + 0.13, -0.13, 0.13, B.rura.h - 0.06])], linie: [[[-B.rura.u, 0, B.rura.h], [B.rura.u, 0, B.rura.h]]] }),
    model('budka', 0.4, -2, 0), wlasny('plakatNaBudce', 0.4, -2, 0), ...[-3, -1.3].map((u, i) => wlasny('podstawaBudki', u, -2, i * 90, { bryly: [[-0.25, 0.25, -0.25, 0.25, 0.1]] })),
    wlasny('rzeczyZBudek', 1.75, -2, 0, { bryly: [[-0.62, 1.1, -0.28, 0.28, 0.32]] }), ...pacholki([-4.6, -1.4], [3.7, -1.5])] },
  { id: 'sala', nr: 52, name: 'Sala gimnastyczna', opis: 'Najazd z ławek na skrzynię, równoważnia jako rurka i długa ławka', x: 225.6, z: -446.3, angle: 336, parts: [
    wlasny('najazdZLawek', -3.98, -1.6, 0, { pola: [{ u0: -G.najazd.l, u1: G.najazd.l, v0: -G.najazd.w, v1: G.najazd.w, h: G.h + 0.01, f: (u) => (G.h * (u / G.najazd.l + 1)) / 2 }] }),
    wlasny('skrzyniaDoSkokow', -2, -1.6, 0, { bryly: [[-G.skrzynia.u, G.skrzynia.u, -G.skrzynia.v, G.skrzynia.v, G.h]], linie: brzegi(G.skrzynia.u, G.skrzynia.v, G.h) }),
    wlasny('rownowaznia', 0.3, 0.7, 0, { bryly: [[-G.belka.u, G.belka.u, -0.05, 0.05, G.belka.h - 0.01], ...[-1, 1].map((k) => [k * 1.7 - 0.1, k * 1.7 + 0.1, -0.34, 0.34, 0.1])], linie: [[[-G.belka.u, 0, G.belka.h], [G.belka.u, 0, G.belka.h]]] }),
    wlasny('dlugaLawka', -0.4, 2.9, 0, { bryly: [[-G.lawka.u, G.lawka.u, -G.lawka.v, G.lawka.v, G.lawka.h]], linie: brzegi(G.lawka.u, G.lawka.v, G.lawka.h) }),
    model('kon', 4.1, -3.9, 24, { k: 0.6 }), wlasny('materace', 0.6, -4.3, 0, { bryly: [[-1, 1, -0.5, 0.5, 0.42], [-0.95, 0.95, -0.85, -0.55, 1.35]] }), wlasny('pilkiLekarskie', 2.4, -3.9, 0, { bryly: [[-0.35, 0.35, -0.3, 0.3, 0.3]] }),
    wlasny('tablicaRemontu', -4.4, -4.1, -20, { bryly: [[-0.3, 0.3, -0.27, 0.27, 0.95]] }), ...pacholki([-5.6, -2.7], [4.9, 1.9])] },
  { id: 'silownia', nr: 68, name: 'Siłownia się wyprowadza', opis: 'Sztanga na stojakach jako rurka, manual na wielkich oponach i ślizg po ławeczkach', x: -330.1, z: -191.5, angle: 342, parts: [
    wlasny('sztangaNaStojakach', 0, -0.6, 0, { bryly: [[-Q.sztanga.u, Q.sztanga.u, -0.03, 0.03, Q.sztanga.h - 0.01], ...Q.sztanga.stojaki.map((u) => [u - 0.1, u + 0.1, -0.24, 0.24, Q.sztanga.h - 0.05])], linie: [[[-Q.sztanga.u, 0, Q.sztanga.h], [Q.sztanga.u, 0, Q.sztanga.h]]] }),
    wlasny('wielkieOpony', -0.3, 1.4, 0, { bryly: [[-Q.pomost.u, Q.pomost.u, -Q.pomost.v, Q.pomost.v, Q.pomost.h]], linie: brzegi(Q.pomost.u, Q.pomost.v, Q.pomost.h) }),
    wlasny('laweczki', 0.2, 3.5, 0, { bryly: [[-Q.lawka.u, Q.lawka.u, -Q.lawka.v, Q.lawka.v, Q.lawka.h]], linie: brzegi(Q.lawka.u, Q.lawka.v, Q.lawka.h) }),
    wlasny('stojakHantli', -1.5, -2.5, 0, { bryly: [[-0.75, 0.75, -0.25, 0.25, 0.8]] }), wlasny('kartonySilowni', 0.9, -2.5, 0, { bryly: [[-0.65, 0.75, -0.3, 0.3, 0.7]] }), wlasny('stojacaOpona', 3.45, -2.5, 12, { bryly: [[-0.6, 0.6, -0.18, 0.18, 1.18]] }),
    model('sztanga', 5.5, -2.2, 8), wlasny('tablicaPrzeprowadzki', -4, -2.4, -24, { bryly: [[-0.3, 0.3, -0.27, 0.27, 0.95]] }), wlasny('talerzeNaZiemi', 2.1, -2.35, 0), ...pacholki([-3.9, 2.5], [3.9, 2.7])] },
];
