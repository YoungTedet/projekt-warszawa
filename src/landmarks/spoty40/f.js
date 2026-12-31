// Spoty z grudnia 2026, partia f. Opis, bryły i krawędzie; rysunek własnych przedmiotów: ../decor/spoty40/f.js. Bez three.js.
import { model, pacholki, wlasny, klocek } from '../spoty-czesci.js';

const brzegi = (u, v, h) => [-1, 1].map((s) => [[-u, s * v, h], [u, s * v, h]]);
const POTYKACZ = { bryly: [[-0.3, 0.3, -0.25, 0.25, 0.95]] };

// Przeskok: dwie rampy załadunkowe (l = długość, w = pół szerokości, h = wysokość progu), między nimi maluch bokiem; skacze się nad maską, bo auto jest cofnięte o `auto`. rampaW: wysokość od dołu rampy.
export const PRZESKOK = { l: 2.8, w: 0.6, h: 0.9, przerwa: 0.86, auto: -1.14, skala: 0.93, belka: { u: 1.75, v: 0.11, h: 0.42 } };
const K = PRZESKOK;
export const rampaW = (x) => { const t = Math.max(0, Math.min(1, x / K.l)); return K.h * t * (0.6 + 0.4 * t); };
// Półrura: wycinek rury o promieniu R, oś wzdłuż jazdy, u = pół długości, v = pół szerokości wycinka; na końcach blachy wjazdowe długości `wjazd`, które schodzą do ziemi, żeby deska nie wpadała na burtę. ruraW: wysokość powierzchni.
export const POLRURA = { R: 1.15, u: 2.25, v: 1, wjazd: 0.6, zeliwo: { u: 2, r: 0.11, h: 0.4 }, zawor: 5.5 };
const P = POLRURA;
export const ruraW = (u, v) => { const t = Math.max(0, Math.min(1, (P.u - Math.abs(u)) / P.wjazd)); return (P.R - Math.sqrt(P.R * P.R - v * v)) * t * t * (3 - 2 * t); };
// Fotele: n sztuk co `co`, h = grzbiet oparć. Scena: kawałek podestu.
export const FOTELE = { n: 7, co: 0.52, h: 0.66, scena: { u: 1.5, v: 0.7, h: 0.28 } };
const F = FOTELE, fu = (F.n * F.co) / 2;
// Zjeżdżalnia oparta o bale (l = długość, w = pół szerokości ślizgu, h = górny koniec), piaskownica z pokrywą, równoważnia. zjazdW: wysokość od dolnego końca.
export const ZJEZDZALNIA = { l: 3.1, w: 0.36, h: 0.74, piaskownica: { u: 1.6, v: 0.65, h: 0.3 }, bal: { u: 1.7, h: 0.4, r: 0.09 } };
const Z = ZJEZDZALNIA;
export const zjazdW = (x) => { const c = 0.5, s = Z.h / (Z.l - c / 2), t = Math.max(0, x); return t < c ? (s * t * t) / (2 * c) : s * (t - c / 2); };
// Kajaki dnem do góry: u = pół prostego kawałka stępki, L = pół długości, w = pół szerokości, h = stępka. Pomost: płaski podest na manual.
export const KAJAKI = { u: 1.65, L: 2.15, w: 0.31, h: 0.4, pomost: { u: 1.1, v: 0.55, h: 0.26 } };
const J = KAJAKI, kajak = (co, u, v) => wlasny(co, u, v, 0, { bryly: [[-J.u, J.u, -0.1, 0.1, J.h - 0.01], [-J.u, J.u, -J.w + 0.03, J.w - 0.03, 0.24]], linie: [[[-J.u, 0, J.h], [J.u, 0, J.h]]] });

export const PARTIA = [
  { id: 'przeskok', nr: 58, name: 'Przeskok na Przeskoku', opis: 'Z rampy na rampę nad maską zepsutego malucha, obok belka odbojowa', x: 527.5, z: -121, angle: 25, parts: [
    ...[-1, 1].map((s) => wlasny('rampaZaladunkowa', s * (K.przerwa + K.l / 2), 0, s < 0 ? 0 : 180, { pola: [{ u0: -K.l / 2, u1: K.l / 2, v0: -K.w, v1: K.w, h: K.h + 0.01, f: (u) => rampaW(u + K.l / 2) }] })),
    model('maluch', 0, K.auto, 90, { k: K.skala }), wlasny('awaria', 0, K.auto, 0),
    wlasny('belkaOdbojowa', 0.4, 1.75, 0, { bryly: [[-K.belka.u, K.belka.u, -K.belka.v, K.belka.v, K.belka.h]], linie: brzegi(K.belka.u, K.belka.v, K.belka.h) }),
    wlasny('narzedziaMechanika', 1.75, -2.1, 0, { bryly: [[-0.45, 0.45, -0.3, 0.3, 0.4]] }), wlasny('potykaczPrzeskok', -2.3, -1.9, 24, POTYKACZ),
    klocek(-18.4, -15.2, -1.55, -1, 0.42, 'beton')] }, // blok przed maluchem: linia „Nad maluchem”
  { id: 'polrura', nr: 75, name: 'Półrura z Filtrów', opis: 'Przecięta rura wodociągowa jako mini halfpipe, żeliwna rura do ślizgu i wielki zawór', x: -703.7, z: 623.5, angle: 342, start: [-7.2, 0.6], parts: [
    wlasny('polowaRury', 0, 0.6, 0, { pola: [{ u0: -P.u, u1: P.u, v0: -P.v, v1: P.v, h: ruraW(0, P.v) + 0.01, f: ruraW }], linie: brzegi(P.u - P.wjazd, P.v, ruraW(0, P.v)) }),
    wlasny('zeliwnaRura', 0.2, -1.7, 0, { bryly: [[-P.zeliwo.u, P.zeliwo.u, -0.08, 0.08, P.zeliwo.h - 0.01]], linie: [[[-P.zeliwo.u, 0, P.zeliwo.h], [P.zeliwo.u, 0, P.zeliwo.h]]] }),
    model('zawor', 0.9, 2.7, 0, { k: P.zawor }), wlasny('kolnierze', -1.5, 2.6, 0, { bryly: [[-0.5, 0.5, -0.4, 0.4, 0.35]] }), wlasny('potykaczRura', -3.6, 2.1, 18, POTYKACZ), ...pacholki([3.6, 2.2])] },
  { id: 'fotele', nr: 43, name: 'Rząd siódmy', opis: 'Ślizg po oparciach siedmiu foteli i manual na kawałku sceny', x: -77.3, z: 102.7, angle: 198, start: [-7, -0.2], parts: [
    wlasny('rzadFoteli', -1.8, 0, 0, { bryly: [[-fu, fu, -0.05, 0.05, F.h - 0.01], [-fu, fu, 0.05, 0.5, 0.42]], linie: [[[-fu, 0, F.h], [fu, 0, F.h]]] }),
    wlasny('drugiRzad', -1.5, 1.45, 0, { bryly: [[-1.35, 1.35, -0.06, 0.5, 0.66]] }), wlasny('poduchyIReflektor', 0.7, 1.8, 0, { bryly: [[-0.45, 0.5, -0.3, 0.3, 0.45]] }),
    wlasny('kawalekSceny', 2.7, 0.1, 0, { bryly: [[-F.scena.u, F.scena.u, -F.scena.v, F.scena.v, F.scena.h]], linie: brzegi(F.scena.u, F.scena.v, F.scena.h) }),
    wlasny('slupkiZLina', 2.6, 1.75, 0, { bryly: [-0.8, 0.8].map((u) => [u - 0.12, u + 0.12, -0.12, 0.12, 0.95]) }), wlasny('potykaczFotele', -3.9, 1.75, 16, POTYKACZ)] },
  { id: 'zjezdzalnia', nr: 69, name: 'Zjeżdżalnia', opis: 'Po zdjętej zjeżdżalni pod górę, skok na pokrywę piaskownicy i ślizg po równoważni', x: -419.9, z: -114.4, angle: 234, parts: [
    wlasny('zdjetaZjezdzalnia', -2.35, 0.2, 0, { pola: [{ u0: -Z.l / 2, u1: Z.l / 2, v0: -Z.w, v1: Z.w, h: Z.h + 0.01, f: (u) => zjazdW(u + Z.l / 2) }] }),
    wlasny('piaskownica', 1.95, 0.2, 0, { bryly: [[-Z.piaskownica.u, Z.piaskownica.u, -Z.piaskownica.v, Z.piaskownica.v, Z.piaskownica.h]], linie: brzegi(Z.piaskownica.u, Z.piaskownica.v, Z.piaskownica.h) }),
    wlasny('rownowaznia', 0, -1.55, 0, { bryly: [[-Z.bal.u, Z.bal.u, -0.07, 0.07, Z.bal.h - 0.01]], linie: [[[-Z.bal.u, 0, Z.bal.h], [Z.bal.u, 0, Z.bal.h]]] }),
    wlasny('malaKaruzela', -0.4, 2.25, 0, { bryly: [[-0.6, 0.6, -0.6, 0.6, 0.75]] }), wlasny('wiaderko', 1.8, 1.6, 0), wlasny('potykaczZjezdzalnia', -3.6, 1.9, 18, POTYKACZ)] },
  { id: 'kajaki', nr: 70, name: 'Kajaki do góry dnem', opis: 'Dwa kajaki jako obłe murki i kawałek pomostu na manual', x: -433, z: -9.1, angle: 66, parts: [
    kajak('kajakZolty', -1.5, -1.35), kajak('kajakNiebieski', -0.4, 0.35),
    wlasny('kawalekPomostu', 3.1, -1.35, 0, { bryly: [[-J.pomost.u, J.pomost.u, -J.pomost.v, J.pomost.v, J.pomost.h]], linie: brzegi(J.pomost.u, J.pomost.v, J.pomost.h) }),
    wlasny('przyczepaZKajakami', 0.6, 2, 0, { bryly: [[-1.5, 1.5, -0.6, 0.6, 1.1]] }), wlasny('stojakNaWiosla', -2.6, 2.4, 0, { bryly: [[-0.6, 0.6, -0.2, 0.2, 1.1]] }), wlasny('potykaczKajaki', 3.4, 1.8, -20, POTYKACZ)] },
];
