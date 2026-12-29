// Spoty na deskę, które wyglądają jak zwykłe życie miasta: roboty drogowe, przeprowadzka, rozbierana scena… Wszystkie są wymyślone, a miasto pod nimi zostaje bez zmian.
// Jeden opis (SPOTY) dla kolizji, deski (skate/rails.js), rysunku (decor/spoty.js) i modeli (world/spoty-modele.js); bez three.js. Pomysły zatwierdził Tadeusz 27.12.2026.
// Osie spotu: u wzdłuż jazdy, v w poprzek (na prawo od kierunku u), metry; `angle` w stopniach jak w kit.js.
import { PROP } from '../data/props.js';

import { tor, klocek, rura, model, plyta, rzecz, zapora, tasma, rzad, pacholki, cwiartka } from './spoty-czesci.js';
import { SPOTY40 } from './spoty40/index.js';

export const SPOTY = [
  { id: 'roboty', nr: 1, name: 'Roboty na Marszałkowskiej', opis: 'Dwa najazdy z desek i rurka między nimi', x: 188, z: -197, angle: 158, parts: [
    tor([[-5.4, 0], [-2.2, 0.62]], -0.75, 0.75), tor([[2.2, 0.62], [5.4, 0]], -0.75, 0.75), rura([-1.95, 0, 0.56], [1.95, 0, 0.56], { r: 0.045, look: 'ocynk', nogi: 3 }),
    model('koparka', 0.5, 5.4, 8), model('rury', -5.6, 3.6, 0), model('paleta', 5.9, 3.2, 14), rzecz('piach', -1.6, 3.1, 0, { r: 1.1 }), zapora(-3.2, 1.9, 0, 2.2), zapora(3.2, 1.9, 0, 2.2), ...pacholki([-6.3, 1.4], [-6.3, -1.4], [6.3, 1.4], [6.3, -1.4])] },
  { id: 'wykop', nr: 2, name: 'Skok przez wykop', opis: 'Najazd, wykop pod rurę i lądowanie z desek', x: 102, z: -219, angle: 70, parts: [
    tor([[-5.6, 0], [-2.1, 0.55]], -0.9, 0.9, 'sklejka'), tor([[2.1, 0.5], [5.8, 0]], -0.9, 0.9, 'sklejka'), { t: 'wykop', u0: -1.55, u1: 1.55, v0: -2.6, v1: 2.6, h: 0.3 },
    rzecz('piach', 0.2, 4.1, 0, { r: 1.25 }), rzecz('piach', -1.7, 3.8, 0, { r: 0.8 }), zapora(0, -3.3, 0, 2.4), zapora(-2.9, 2.2, 90, 1.6), zapora(2.9, 2.2, 90, 1.6), model('paleciak', 4.6, 3.2, 200), ...pacholki([-2.9, -2], [2.9, -2])] },
  { id: 'budowa', nr: 3, name: 'Budowa placu Centralnego', opis: 'Pomost na paletach kostki i rura obok', x: 160, z: -118, angle: 70, parts: [
    tor([[-6.4, 0], [-3.1, 0.6], [3.1, 0.6]], -0.62, 0.62, 'sklejka', { brzeg: true, palety: true }), rura([-3.4, 2.1, 0.5], [2.6, 2.1, 0.5], { r: 0.06, look: 'pomarancz', nogi: 4 }),
    model('plyty', 5.4, 3.7, 20), model('plyty', 5.2, -2.6, -8), model('paleta', -5.6, 3.5, 5), ...rzad(3, (i) => rzecz('worek', -4.4 + i * 0.5, 3.6)), zapora(0, 3.4, 0, 2.4), ...pacholki([4.1, 1.6], [4.1, -1.6])] },
  { id: 'kontener', nr: 4, name: 'Kontener na gruz', opis: 'Najazd na kontener przykryty blatami', x: -554, z: 153, angle: 250, parts: [
    tor([[-5.3, 0], [-1.35, 0.9], [1.35, 0.9], [4.9, 0]], -1, 1, 'sklejka', { brzeg: true }), model('kontener', 0, 0.6, 90, { bryla: false, wall: true }), klocek(-1.2, 1.2, 1.02, 3.85, 0.88, null, { ukryty: true }), klocek(-1.2, 1.2, -2.6, -1.02, 0.88, null, { ukryty: true }),
    rura([-1.2, 1.1, 0.89], [-1.2, 3.6, 0.89], { ukryty: true }), rura([1.2, 1.1, 0.89], [1.2, 3.6, 0.89], { ukryty: true }), ...rzad(3, (i) => rzecz('worek', 2.2 + i * 0.55, -2.4, i * 30)), rzecz('karton', 2.4, 2.2, 20), ...pacholki([-5.6, 1.6], [-5.6, -1.6])] },
  { id: 'przeprowadzka', nr: 5, name: 'Przeprowadzka', opis: 'Kartony, położona szafa i najazd z ciężarówki', x: -330, z: 74, angle: -20, parts: [
    tor([[-6.6, 0], [-4.1, 0.42]], -0.7, 0.7, 'stal'), klocek(-1.7, 0.8, -0.45, 0.45, 0.5, 'szafa'), klocek(1.6, 4.1, -0.42, 0.42, 0.42, 'szafa'), model('ciezarowka', -0.4, 3.5, 0), rzecz('sofa', 5.2, 2.6, -90), model('wozek', 4.6, -1.7, 30),
    ...[[-4.6, 1.7, 0], [2.6, -1.6, 10], [3.2, -1.7, -8]].map(([u, v, a]) => rzecz('karton', u, v, a)), rzecz('karton', 2.8, -1.65, 24, { y: 0.4 }), model('materac', 6.9, 2.9, 90), ...pacholki([-4.6, 5.3], [3.8, 5.4])] },
  { id: 'scena', nr: 6, name: 'Scena po koncercie', opis: 'Podest z najazdem, kratownica i skrzynie po sprzęcie', x: 238, z: 67, angle: 70, parts: [
    tor([[-7, 0], [-3.4, 0.6], [3.4, 0.6]], -2, 2, 'podest', { brzeg: true }), ...rzad(4, (i) => model('kratownica', -2.5 + i * 1.25, -3.8, 0, { bryla: false })), klocek(-3.1, 1.9, -3.93, -3.67, 0.29, null, { ukryty: true }), rura([-3.1, -3.8, 0.29], [1.9, -3.8, 0.29], { ukryty: true }),
    model('glosniki', 2.8, 2.9, 200), model('glosniki', -2.8, 2.9, 160), model('skrzynia', 5.4, 3.5, 8), model('skrzynia', 6.9, 3.4, -4), model('skrzynia', -5.2, 3.5, 4), model('najazd', -8, 0.6, 90), model('najazd', -8, -0.5, 90), rzecz('reflektor', 4.2, 3.6, 215)] },
  { id: 'targ', nr: 7, name: 'Targ śniadaniowy', opis: 'Długi stół, ławy i podest z palet', x: 189, z: 209, angle: -20, parts: [
    tor([[-4.8, 0], [-3, 0.32], [2.4, 0.32]], -0.7, 0.7, 'deski', { brzeg: true }), klocek(4.6, 8.6, -0.4, 0.4, 0.74, 'stol'), rura([4.6, 0.4, 0.74], [8.6, 0.4, 0.74], { ukryty: true }), klocek(4.7, 8.5, -1.15, -0.85, 0.45, 'lawa'), klocek(4.7, 8.5, 1.35, 1.65, 0.45, 'lawa'),
    model('namiot', -2.6, 3.9, 0), model('namiot', 4.6, 4.2, 3), ...[[-4.2, 2.3], [-3.5, 2.35], [0.2, 2.4]].map(([u, v], i) => rzecz('skrzynka', u, v, i * 14, { owoce: true })), rzecz('skrzynka', -3.9, 2.3, 9, { y: 0.28, owoce: true }), rzecz('karton', 1.1, 2.4, 14)] },
  { id: 'stluczka', nr: 8, name: 'Po stłuczce', opis: 'Złamana latarnia leży jako długa niska rurka', x: -240, z: -264, angle: 152, parts: [
    rura([-3.6, 0, 0.3], [3.4, 0, 0.26], { r: 0.085, look: 'latarnia', nogi: 0 }), tor([[-7.4, 0], [-5.4, 0.3]], -0.6, 0.6, 'sklejka'), rzecz('zderzak', 1.9, 1.7, 24), rzecz('szklo', 0.6, 1.2), rzecz('opona', 3.4, 1.9), zapora(-3.9, 1.9, 0, 2), tasma([-3, 1.9], [0.2, 2.5], [4.6, 2.3]), ...pacholki([4.4, -1.1], [4.7, 1.2], [-4.2, -1.2], [0, 2.5])] },
  // Pień leży od alejki do alejki, w poprzek trójkąta trawy między nimi (Tadeusz obrócił go o 90° w lewo 28.12): wskakuje się z jednej alejki, ślizga po pniu i zeskakuje na drugą. Oś u biegnie w stronę szczytu trójkąta, pień wzdłuż v.
  { id: 'pien', nr: 9, name: 'Powalony pień', opis: 'Ślizg po drzewie po wichurze, z alejki na alejkę', x: 62.2, z: -263.7, angle: 266, trawa: true, start: [-4.7, -11.7], kier: 328, parts: [
    { t: 'pien', a: [-0.15, 3.35], b: [-0.25, -3.35], r: 0.24, h: 0.5 }, rzecz('pniak', -2.5, 3.9), rzecz('polana', -2.6, 0.9, 12), rzecz('polana', -3.6, -1.7, -30), tasma([-4.6, -2.6], [-6.4, -0.2], [-4.8, 3.2])] },
  { id: 'wiadukt', nr: 10, name: 'Pod wiaduktem', opis: 'Miejscówka zbudowana przez skaterów: quarter, murek i rurka', x: -247, z: 492, angle: 251, parts: [
    tor(cwiartka(5.2, 1.15, 2.4), -1.35, 1.35, 'beton', { tyl: true }), klocek(-3, 1.6, -2.4, -1.8, 0.42, 'beton'), rura([-3.4, 1.9, 0.38], [1.4, 1.9, 0.38], { nogi: 3 }), tor([[-8.6, 0], [-6.6, 0.5], [-5.4, 0.5], [-3.4, 0]], -1.2, 1.2, 'beton', { brzeg: true }), rzecz('opona', 6, 2.5), rzecz('skrzynka', -1.4, 2.75, 20), rzecz('worek', 6.8, 2.3)] },
  { id: 'dworzec', nr: 11, name: 'Bagaże pod Dworcem', opis: 'Rząd wózków bagażowych i stos walizek', x: -132, z: 307, angle: 70, parts: [ // przeniesione spod Złotych Tarasów, bo tam jest zagłębiony plac
    tor([[-6.4, 0], [-4.2, 0.36]], -0.65, 0.65, 'stal'), ...rzad(6, (i) => model('wozek', -1.75 + i * 0.62, 0.65, -90, { bryla: false })), klocek(-2.05, 1.66, 0.06, 1.24, 0.28, null, { ukryty: true }), rura([-2.03, 0.08, 0.29], [1.64, 0.08, 0.29], { ukryty: true }), // uchwyty wózków są od strony v = 1,2, więc krawędź przy linii jazdy zostaje wolna
    ...[[3.4, -1.9, 0], [3.45, -1.56, 6], [3.35, -2.26, -4]].map(([u, v, a]) => rzecz('walizka', u, v, a)), rzecz('walizka', 0.8, 2.3, 40, { stoi: true }), rzecz('walizka', 1.5, 2.5, 10, { stoi: true }), rzecz('torba', 0.1, 2.2, 20), model('wozek', -3.4, 2.4, 25), ...pacholki([5.2, 1.3], [5.2, -1.3])] },
  { id: 'rozladunek', nr: 12, name: 'Rozładunek pod Złotymi Tarasami', opis: 'Rampa, dwie palety i paleciak', x: -119, z: 223, angle: 160, parts: [
    tor([[-5, 0], [-1.7, 0.7], [1.6, 0.7]], -0.62, 0.62, 'stal', { brzeg: true, palety: true }), rura([-3.6, -2, 0.42], [1.6, -2, 0.42], { r: 0.05, look: 'zolty', nogi: 3 }), model('paleciak', 3.4, 1.9, 150), model('paleta', -2.6, 2.3, 4), model('paleta', 4.8, -3.3, 12), rzecz('karton', -0.6, 2.2, 5), rzecz('karton', -0.1, 2.3, 30), rzecz('karton', -0.4, 2.2, 12, { y: 0.4 }), ...pacholki([-5.3, 1.3], [-5.3, -1.3])] },
  { id: 'rondo-onz', nr: 13, name: 'Objazd przy Rondzie ONZ', opis: 'Płyta stalowa, betonowa zapora i slalom', x: -513, z: -237, angle: 258, parts: [
    tor([[-7, 0], [-4.4, 0.5]], -0.9, 0.9, 'stal'), klocek(-1.9, 1.9, -0.28, 0.28, 0.76, 'zapora'), rura([-1.9, 0, 0.77], [1.9, 0, 0.77], { ukryty: true }), klocek(-1.6, 2.2, 2.02, 2.58, 0.76, 'zapora'), { t: 'blacha', u0: -10.4, u1: -7.8, v0: -1, v1: 1 }, ...rzad(5, (i) => rzecz('u21', -1.6 + i * 1.6, i % 2 ? -1.9 : -3)), zapora(-4.6, 3.1, 0, 2.2)] },
  { id: 'wystawa', nr: 14, name: 'Wystawa zdjęć w Pasażu Wiecha', opis: 'Betonowe kostki od plansz ustawione w rząd', x: 402, z: 68, angle: -110, parts: [
    ...rzad(4, (i) => [klocek(-6.2 + i * 3.4, -4 + i * 3.4, -0.32, 0.32, 0.45, 'beton'), rzecz('plansza', -5.1 + i * 3.4, 2, 0, { nr: i })])] },
  { id: 'ogrodek', nr: 15, name: 'Ogródek w budowie', opis: 'Drewniany podest z najazdem, jeszcze bez stolików', x: 431, z: 117, angle: -20, parts: [
    tor([[-6, 0], [-3.4, 0.36], [3.4, 0.36], [5.6, 0]], -1.3, 1.3, 'deski', { brzeg: true }), rura([-2.6, 2.2, 0.55], [2.6, 2.2, 0.55], { r: 0.04, look: 'czarny', nogi: 3 }), rzecz('krzesla', 4.4, 3.5, 10), rzecz('krzesla', 5.2, 3.6, -14), rzecz('deski', -4.2, 3.4, 4), rzecz('skrzynka', -5.6, 3.3, 30)] },
  { id: 'trzepak', nr: 16, name: 'Trzepak na podwórku', opis: 'Trzepak, stara sofa i najazd z drzwi', x: -564, z: 66, angle: 180, parts: [
    rura([-1.4, 0, 0.72], [1.4, 0, 0.72], { r: 0.028, look: 'zielony', nogi: 0, trzepak: 1.35 }), tor([[-5.6, 0], [-2.9, 0.5]], -0.55, 0.55, 'drzwi'), rzecz('sofa', 0.2, 2.6, 180), klocek(-1.2, 1.2, -2.7, -2, 0.44, 'beton'), rzecz('opona', 3.2, 1.7), rzecz('skrzynka', 2.2, 2.5, 20), rzecz('dywan', 0, 0, 0)] },
  { id: 'kino', nr: 17, name: 'Kino w parku', opis: 'Scena pod ekranem i skrzynie po projektorze', x: -24, z: -287, angle: 160, trawa: true, parts: [
    tor([[-5.4, 0], [-3.2, 0.4], [3.2, 0.4], [5.4, 0]], -0.7, 0.7, 'podest', { brzeg: true }), rzecz('ekran', 0, 2.2, 0), plyta(-10.2, -5.35, -1.22, 1.22), plyta(5.35, 10.2, -1.22, 1.22), ...rzad(6, (i) => model('lezak', -3.6 + (i % 3) * 3.4, -4.2 - Math.floor(i / 3) * 1.9, 90 + (i % 2) * 8)), model('skrzynia', 6.6, -3.4, 10), model('glosniki', 4.7, 2.2, 260), model('glosniki', -4.7, 2.2, 280)] },
  { id: 'plan-filmowy', nr: 18, name: 'Plan filmowy przy Pałacu', opis: 'Szyny kamery na podporach i najazd ze skrzyń', x: -124, z: 57, angle: 250, parts: [
    ...[-0.31, 0.31].map((v) => rura([-4.4, v, 0.34], [4.4, v, 0.34], { r: 0.028, look: 'ocynk', nogi: v < 0 ? 7 : 0, podklad: v < 0 })), tor([[-8, 0], [-6, 0.4]], -0.6, 0.6, 'sklejka'), model('skrzynia', 5.6, 2.2, 4), model('skrzynia', -4.4, 2.3, 92), rzecz('reflektor', -1.6, 2.5, 180), rzecz('reflektor', 2.4, 2.6, 165), model('kratownica', 3.9, 2.4, 6), tasma([-6.4, 2.9], [0, 3.3], [6.6, 3])] },
  { id: 'rzezby', nr: 19, name: 'Rzeźby przed Muzeum', opis: 'Skośna płyta, długi klocek i ławka z betonu', x: 158, z: -160, angle: 70, parts: [
    tor([[-7, 0], [-4, 0.95]], -1.4, 1.4, 'korten', { tyl: true }), klocek(-1.8, 2.8, -0.45, 0.45, 0.45, 'bialy'), tor([[5, 0], [7.4, 0.62], [8.6, 0.62]], -1.2, 1.2, 'korten', { tyl: true }), klocek(-1.2, 2, 2.4, 3.1, 0.6, 'korten'), rzecz('cokol', 0.4, 4.2)] },
  { id: 'laweta', nr: 20, name: 'Laweta na Emilii Plater', opis: 'Wjazd na platformę i skok z jej końca', x: -148, z: 150, angle: 160, parts: [
    tor([[-6.6, 0], [-3, 0.55], [1.5, 0.55]], -0.82, 0.82, 'stal', { brzeg: true, lekki: true }), model('przyczepa', 0, 0, 0, { bryla: false }), klocek(-2.8, 1.5, 0.84, 1.24, 0.55, null, { ukryty: true }), klocek(-2.8, 1.5, -1.24, -0.84, 0.55, null, { ukryty: true }), klocek(1.6, 2.8, -0.4, 0.4, 0.5, null, { ukryty: true }), rzecz('opona', -4.6, 1.9), ...pacholki([-6.9, 1.4], [-6.9, -1.4], [3.8, 0.9], [3.8, -0.9])] },
  { id: 'torowisko', nr: 22, name: 'Wymiana torów', opis: 'Zapasowe szyny i stos podkładów', x: 184, z: -233, angle: -22, parts: [
    ...[-3.7, 3.7].map((u) => model('tory', u, 0, 0, { bryla: false })), klocek(-7.3, 7.3, -1.2, 1.2, 0.2, null, { ukryty: true }), rura([-7.3, 0.75, 0.28], [7.3, 0.75, 0.28], { ukryty: true }), rura([-7.3, -0.75, 0.28], [7.3, -0.75, 0.28], { ukryty: true }), tor([[-11, 0], [-8.6, 0.32]], -0.8, 0.8, 'sklejka'), klocek(-3, 0.2, 2.5, 3.2, 0.52, 'podklady'), zapora(2.6, 4.1, 0, 2.4), zapora(5.4, 4.1, 0, 2.4), ...pacholki([8.4, 1.4], [8.4, -1.4])] },
  { id: 'stacja-rowerow', nr: 23, name: 'Pusta stacja rowerów', opis: 'Długa listwa po rowerach miejskich', x: 253, z: 108, angle: 70, parts: [
    klocek(-6, 3, -0.17, 0.17, 0.36, 'stacja'), ...rzad(3, (i) => model('stojak', -2.2 + i * 1.3, 2.7, 90)), rzecz('terminal', -7, 0.9, 0), tor([[-10.6, 0], [-8.4, 0.38]], -0.65, 0.65, 'sklejka')] },
  { id: 'dach', nr: 24, name: 'Dach pawilonu przy Patelni', opis: 'Wjazd po rusztowaniu, zjazd z dachu', x: 278.75, z: 190.85, angle: 250.2, trawa: true, start: [-15.6, 0], parts: [
    tor([[-10.8, 0], [-1.62, 2.56], [1.62, 2.56]], -1.05, 1.05, 'sklejka', { brzeg: true, rusztowanie: true }), rura([-1.5, 0.7, 2.94], [1.5, 0.7, 2.94], { nogi: 3, od: 2.56 }), plyta(-14, -10.75, -1.2, 1.2), plyta(-16.4, -14, -5.4, 1.2), ...pacholki([-11.2, 1.6], [-11.2, -1.6])] },
  { id: 'slup', nr: 25, name: 'Słup ogłoszeniowy przy Rotundzie', opis: 'Leżący słup przykryty deskami', x: 337, z: 205, angle: -20, parts: [
    tor([[-4.6, 0], [-3.4, 0.24], [-0.9, 0.93], [-0.35, 1.02], [0.35, 1.02], [0.9, 0.93], [3.4, 0.24], [4.6, 0]], -0.65, 0.65, 'sklejka', { lekki: true }), model('slup', 0, 1.25, 0, { k: 0.65, lezy: true, bryla: false }), klocek(-0.4, 0.4, 0.67, 1.2, 0.95, null, { ukryty: true }), klocek(-0.4, 0.4, -1.1, -0.67, 0.95, null, { ukryty: true }), tasma([-2.4, 2], [0, 2.3], [2.4, 2]), ...pacholki([-2.4, 2], [2.4, 2], [-2.4, -2], [2.4, -2])] },
  { id: 'materace', nr: 26, name: 'Materace przy Domach Centrum', opis: 'Wybicie i miękkie lądowanie na materacach', x: 322, z: -37, angle: 248, parts: [
    tor([[-7.6, 0], [-4.6, 0.72]], -0.7, 0.7, 'sklejka', { tyl: true }), ...rzad(3, (i) => model('materac', -3.68 + i * 1.82, 0, 0, { bryla: false })), klocek(-4.56, 0.86, -0.6, 0.6, 0.36, null, { ukryty: true }), rura([-4.5, 0.6, 0.35], [0.86, 0.6, 0.35], { ukryty: true }), rura([-4.5, -0.6, 0.35], [0.86, -0.6, 0.35], { ukryty: true }), rzecz('karton', -1.2, 2.2, 15), rzecz('karton', -0.6, 2.1, -6)] },
  { id: 'biurka', nr: 27, name: 'Biurka na Zielnej', opis: 'Rząd biurek z likwidowanego biura', x: 63, z: -420, angle: 250, parts: [
    ...rzad(4, (i) => klocek(-3 + i * 1.62, -1.44 + i * 1.62, -0.38, 0.38, 0.72, 'biurko')), rura([-3, 0.38, 0.72], [3.42, 0.38, 0.72], { ukryty: true }), rura([-3, -0.38, 0.72], [3.42, -0.38, 0.72], { ukryty: true }), tor([[-6.6, 0], [-3.9, 0.5]], -0.6, 0.6, 'drzwi', { tyl: true }), rzecz('fotel', 0.8, 1.7, 30), rzecz('fotel', 1.9, 1.8, -50), rzecz('fotel', -1.6, 1.6, 170), rzecz('karton', -3.4, 1.7, 10), rzecz('monitor', 4.6, 1.5, 40)] },
  { id: 'czerwony-dywan', nr: 28, name: 'Czerwony dywan przed Novotelem', opis: 'Podest z czerwonym dywanem i liny', x: 451, z: 167, angle: -20, parts: [
    tor([[-7.4, 0], [-4.6, 0.42], [4.6, 0.42], [7.4, 0]], -1.1, 1.1, 'dywan', { brzeg: true }), ...[-3.2, 0, 3.2].flatMap((u) => [model('liny', u, 2, 0), model('liny', u, -2, 0)]), rzecz('reflektor', -5.4, 2.6, 200), rzecz('scianka', 0, 3.2, 0)] },
  { id: 'podium-auto', nr: 29, name: 'Podium po premierze auta', opis: 'Błyszczący podest z najazdami', x: -239, z: -109, angle: 70, parts: [
    tor([[-6.8, 0], [-3.2, 0.5], [3.2, 0.5], [6.8, 0]], -1.7, 1.7, 'polysk', { brzeg: true }), rzecz('brama', 0, 0, 0), model('skrzynia', 4.8, 3, 6), model('skrzynia', -4.8, 3, 94), rzecz('reflektor', -3.8, 2.8, 205), rzecz('reflektor', 3.8, 2.8, 155)] },
  { id: 'teatr', nr: 30, name: 'Scenografia przy Teatrze Studio', opis: 'Schody donikąd i półksiężyc jako quarter', x: 68, z: 126, angle: 160, parts: [
    tor([[-5.6, 0], [-2.6, 0.68], [-0.2, 0.68]], -0.9, 0.9, 'podest', { brzeg: true }), ...rzad(3, (i) => klocek(-0.2 + i * 0.36, 0.16 + i * 0.36, -0.9, 0.9, 0.51 - i * 0.17, 'podest', { stopien: true })), rura([-1.5, 0.78, 1.04], [-0.2, 0.78, 1.04], { nogi: 2, od: 0.68 }), rura([-0.2, 0.78, 1.04], [1.35, 0.78, 0.42], { nogi: 1, od: 0.34 }),
    tor(cwiartka(5.4, 1.2, 1.9), -1.5, 1.5, 'ksiezyc', { tyl: true }), rzecz('ksiezyc', 7.75, 0, 0), rzecz('reflektor', 2.6, 2.7, 190), model('skrzynia', -4.6, 2.3, 5), rzecz('deski', 1.2, 2.6, 6)] },
  { id: 'neon', nr: 31, name: 'Neon przy Relaksie', opis: 'Zdjęte litery neonu na drewnianych belkach', x: 444, z: -41, angle: 160, parts: [
    klocek(-4.4, 4.4, -0.2, 0.2, 0.4, 'belka'), rzecz('neon', 0, 0.95, 0), tor([[-8.2, 0], [-6, 0.4]], -0.6, 0.6, 'deski'), klocek(-4.4, 4.4, 1.7, 2, 0.4, 'belka'), tasma([-5, 2.4], [0, 2.6], [5, 2.4]), ...pacholki([-5, 2.4], [5, 2.4])] },
  { id: 'bariery', nr: 32, name: 'Bariery na Jana Pawła II', opis: 'Stalowe bariery drogowe w linii', x: -477, z: 75, angle: 68, parts: [
    ...rzad(2, (i) => model('bariera', -2.18 + i * 4.35, 0, 180, { y: -0.44, bryla: false })), klocek(-4.35, 4.35, -0.17, 0.2, 0.6, null, { ukryty: true }), rura([-4.35, -0.15, 0.61], [4.35, -0.15, 0.61], { ukryty: true }), tor([[-8.6, 0], [-5.8, 0.48]], -0.75, 0.75, 'stal'), zapora(-1.6, 2, 0, 2.4), model('bariera', 0.5, 3.1, 0, { y: -0.44 }), ...pacholki([-5.4, 1.4], [5.4, 1], [5.4, -1])] },
  { id: 'bebny', nr: 33, name: 'Bębny po kablach', opis: 'Blat na trzech bębnach, wysoki zjazd', x: 158, z: -287, angle: 70, parts: [
    tor([[-6.2, 0], [-2.3, 0.94], [2.6, 0.94]], -0.6, 0.6, 'sklejka', { brzeg: true, lekki: true }), ...[-1.8, 0.1, 2].map((u) => model('beben', u, 0, u * 40, { bryla: false })), klocek(-2.2, 2.4, -0.42, 0.42, 0.88, null, { ukryty: true }), model('beben', -4.6, 2.2, 20), model('beben', -3.3, 2.5, 70), rzecz('kabel', 0.4, 2.2), zapora(3, 2.1, 0, 2), ...pacholki([4.6, 0.9], [4.6, -0.9])] },
  { id: 'lodowisko', nr: 34, name: 'Rozbierane lodowisko', opis: 'Podłoga lodowiska, stos band i zakręt jako banked', x: 161.7, z: -63.7, angle: 70, parts: [
    tor([[-7.4, 0], [-6, 0.24], [3, 0.24], [4.4, 0]], -2.4, 2.4, 'lod', { brzeg: true }), klocek(-4.2, 0.4, 3.3, 3.8, 0.5, 'bandy'), rzecz('banda', -5.4, -2.75, 0, { len: 5 }), rzecz('banda', 0, -2.75, 0, { len: 5 }), tor(cwiartka(7, 0.95, 2.2), -1.9, 1.9, 'bandy', { tyl: true }), rzecz('skrzynka', -0.6, 4.6, 10), rzecz('deski', -3, 4.7, 4)] },
  { id: 'iglica', nr: 37, name: 'Pokrywa i śmietnik pod iglicą', opis: 'Podważona pokrywa studzienki i betonowy śmietnik do przeskoczenia', x: 62, z: -203.3, angle: -20, parts: [ // prawdziwa miejscówka z filmów (docs/referencje-filmy.md); odstęp śmietnika jest większy niż na filmie, żeby dało się go przeskoczyć przy każdej prędkości
    tor([[-0.88, 0], [0, 0.14]], -0.42, 0.42, 'pokrywa'), rzecz('smietnik', 1.0, 0), rzecz('kostka', -0.44, 0), rzecz('kostka', 5.4, 0, 0, { pokrywa: true })] },
  { id: 'kafelki', nr: 21, name: 'Naprawa kafelków w przejściu', opis: 'Granitowa płyta na paczkach kafelków, pod Rotundą', x: 431.9, z: 186.6, angle: 260, y: -4, dol: true, parts: [
    klocek(-1.6, 1.6, -0.45, 0.05, 0.36, 'granit'), model('plyty', 0.9, 0.78, 90, { k: 0.8 }), rzecz('karton', -0.4, 0.75, 12), rzecz('karton', -1.05, 0.8, -6), rzecz('wiadro', -1.6, 0.8), rzecz('kafelki', -0.4, 1.35, 0), ...pacholki([-2.3, 0.75], [2.1, 0.6])] },
  { id: 'galeria', nr: 36, name: 'Przejście wokół Kongresowej', opis: 'Najazd, niska rurka i kamienny murek na tarasie', x: -109.4, z: 29, angle: 92, y: 1.4, rozbieg: 1.5, parts: [
    tor([[-7.8, 0], [-6.2, 0.34]], -0.6, 0.6, 'sklejka'), rura([-2.6, -0.35, 0.4], [1.8, -0.35, 0.4], { nogi: 3 }), klocek(4.6, 7.4, 0.35, 0.8, 0.42, 'granit')] },
  { id: 'galeria-2', nr: 36, name: 'Łuk przy Kongresowej', opis: 'Niski podest na łuku tarasu', x: -102.6, z: 58, angle: 48, y: 1.4, rozbieg: 1.5, parts: [
    tor([[-2.6, 0], [-1.4, 0.26], [1.6, 0.26]], -0.6, 0.6, 'deski', { brzeg: true })] },
  ...SPOTY40, // czterdzieści miejsc z grudnia 2026
];

// Bryły modeli do kolizji: [x0, x1, z0, z1, wysokość] w osiach modelu (docs/spoty-modele.md); kilka brył tam, gdzie jedna byłaby za duża.
const BRYLY = {
  konik: [[-0.6, 0.45, -0.12, 0.12, 0.95], [0.4, 0.75, -0.07, 0.07, 1.34]],
  antena: [[-0.7, 0.7, -0.3, 0.3, 0.75]],
  fortepian: [[-0.95, 0.86, -0.1, 0.74, 1.07], [-0.1, 0.86, -0.4, -0.1, 1.07], [0.2, 0.86, -0.74, -0.4, 1.07], [0.86, 1.03, -0.75, 0.75, 0.83]],
  maluch: [[-1.45, 1.5, -0.74, 0.74, 0.87], [-1, 0.5, -0.6, 0.6, 1.38]],
  rozek: [[-0.3, 0.3, -0.3, 0.3, 1.95]],
  ul: [[-0.58, 0.58, -0.36, 0.36, 1.2]],
  wanna: [[-0.75, 0.75, -0.41, 0.41, 0.63]],
  skarbiec: [[-2.39, -1.42, -2.07, -1.24, 3.13], [0.74, 2.39, -2.07, -1.24, 3.13], [-1.42, 0.74, -2.07, -1.24, 0.34], [-0.07, 1.51, -0.5, 2.11, 2.81]],
  zawor: [[0.03, 0.11, -0.04, 0.02, 0.24], [-0.136, 0.03, -0.04, 0.02, 0.12]],
  // modele z paczki spoty40 (docs/spoty-modele.md)
  beczka: [[-0.18, 0.18, -0.18, 0.18, 0.36]], wozek_sklepowy: [[-0.45, 0.45, -0.27, 0.27, 0.75]], budka: [[-0.33, 0.33, -0.29, 0.29, 2]], kon: [[-0.82, 0.82, -0.17, 0.17, 1.06]], opony: [[-0.28, 0.28, -0.28, 0.28, 0.72]], tlumik: [[-0.6, 0.23, -0.18, 0.18, 0.37], [0.23, 0.6, -0.09, 0.09, 0.27]],
  sztanga: [[-0.8, -0.66, -0.2, 0.2, 0.45], [0.66, 0.8, -0.2, 0.2, 0.45]],
  koparka: [[-2.6, 2.4, -1.5, 1.5, 3], [2.4, 5, -0.5, 0.5, 2.2]], ciezarowka: [[-3.6, 3.6, -1.3, 1.3, 3.2]], kontener: [[-3.25, 3.25, -1.21, 1.21, 0.88]], paleta: [[-0.6, 0.6, -0.54, 0.54, 0.68]], plyty: [[-0.67, 0.67, -0.56, 0.56, 0.5]],
  namiot: [[-3, -2.86, -1.5, -1.36, 2.5], [2.86, 3, -1.5, -1.36, 2.5], [-3, -2.86, 1.36, 1.5, 2.5], [2.86, 3, 1.36, 1.5, 2.5]], rury: [[-2.5, 2.5, -1, 1, 1.8]], skrzynia: [[-0.6, 0.6, -0.39, 0.39, 1.04]], glosniki: [[-0.45, 0.45, -0.35, 0.35, 1.84]], kratownica: [[-0.62, 0.62, -0.14, 0.14, 0.29]], najazd: [],
  wozek: [[-0.6, 0.6, -0.29, 0.29, 0.27]], paleciak: [[0.35, 0.78, -0.25, 0.25, 1.2]], lezak: [[-0.5, 0.5, -0.33, 0.33, 0.6]], stojak: [[-1.06, 1.06, -0.05, 0.05, 0.75]], rusztowanie: [], slup: [[-0.78, 0.78, -0.77, 0.77, 3.6]], materac: [[-0.9, 0.9, -0.6, 0.6, 0.36]], liny: [[-1.5, 1.5, -0.1, 0.1, 0.95]], bariera: [[-2.17, 2.17, -0.18, 0.18, 1.05]], beben: [[-0.42, 0.42, -0.42, 0.42, 0.89]], przyczepa: [[-2.8, 2.8, -1.25, 1.25, 0.53]], tory: [[-3.6, 3.6, -1.2, 1.2, 0.27]],
};
// Bryły drobiazgów: [pół długości, pół szerokości, wysokość]; czego tu nie ma, to się omija bez kolizji (pachołek ustępuje).
export const BANDA = 0.55; // wysokość bandy lodowiska (m): połowa prawdziwej, żeby dało się na nią wskoczyć
const DROBNE = { smietnik: [0.25, 0.25, 0.62], karton: [0.3, 0.25, 0.4], wiadro: [0.17, 0.17, 0.33], skrzynka: [0.3, 0.2, 0.28], walizka: [0.36, 0.17, 0.25], torba: [0.3, 0.18, 0.3], sofa: [1, 0.45, 0.8], opona: [0.33, 0.33, 0.2], pniak: [0.3, 0.3, 0.42], polana: [0.6, 0.2, 0.2], plansza: [0.95, 0.12, 2.1], ekran: [2.6, 0.2, 3.6], scianka: [2, 0.15, 2.4], cokol: [0.3, 0.3, 1.1], krzesla: [0.28, 0.28, 1.1], terminal: [0.25, 0.18, 1.7], fotel: [0.3, 0.3, 0.9], monitor: [0.28, 0.12, 0.45], kamera: [0.4, 0.4, 1.4], reflektor: [0.25, 0.25, 2], u21: [0.1, 0.08, 1], zapora: null, banda: null, piach: null };

const RAD = Math.PI / 180;
export const osie = (s) => { const c = Math.cos(s.angle * RAD), n = Math.sin(s.angle * RAD); return { w: (u, v) => [s.x + u * c - v * n, s.z + u * n + v * c], l: (x, z) => [(x - s.x) * c + (z - s.z) * n, (z - s.z) * c - (x - s.x) * n] }; };
export const profil = (p, u) => { if (u <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (u <= p[i][0]) return p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * (u - p[i - 1][0])) / (p[i][0] - p[i - 1][0]); return p.at(-1)[1]; };
export const obrot = (u, v, rot) => { const c = Math.cos(rot * RAD), s = Math.sin(rot * RAD); return (x, z) => [u + x * c - z * s, v + x * s + z * c]; };
const kwadrat = (f, x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => f(x, z));

// Obrysy w osiach spotu: { q: czworokąt, h, y0?, tor? }. Z nich powstają kolizje, szukanie wolnego miejsca i test.
export function obrysy(s) {
  const out = [], put = (q, h, o = {}) => out.push({ q, h, ...o });
  for (const p of s.parts) {
    if (p.t === 'tor') put(kwadrat((u, v) => [u, v], p.p[0][0], p.p.at(-1)[0], p.v0, p.v1), Math.max(...p.p.map((q) => q[1])), { tor: p });
    else if (p.t === 'klocek' || p.t === 'wykop') put(kwadrat((u, v) => [u, v], p.u0, p.u1, p.v0, p.v1), p.h, { stopien: p.stopien });
    else if (p.t === 'pien') { const du = p.b[0] - p.a[0], dv = p.b[1] - p.a[1], k = p.r / Math.hypot(du, dv), n = [-dv * k, du * k]; put([[p.a[0] - n[0], p.a[1] - n[1]], [p.b[0] - n[0], p.b[1] - n[1]], [p.b[0] + n[0], p.b[1] + n[1]], [p.a[0] + n[0], p.a[1] + n[1]]], p.h); }
    else if (p.t === 'rura' && !p.ukryty && p.a[2] === p.b[2] && !p.od) put([[p.a[0], p.a[1] - p.r], [p.b[0], p.b[1] - p.r], [p.b[0], p.b[1] + p.r], [p.a[0], p.a[1] + p.r]], p.a[2], { cienki: true });
    else if (p.t === 'model' && p.bryla !== false) for (const [a, b, c, d, h] of BRYLY[p.key] ?? []) put(kwadrat(obrot(p.u, p.v, p.rot), a * p.k, b * p.k, c * p.k, d * p.k), p.y + h * p.k, { y0: Math.max(0, p.y) });
    else if (p.t === 'wlasny') {
      const f = obrot(p.u, p.v, p.rot), c = Math.cos(p.rot * RAD), n = Math.sin(p.rot * RAD);
      for (const [a, b, d, e, h, y0 = 0, stopien = false] of p.bryly) put(kwadrat(f, a, b, d, e), p.y + h, { y0: p.y + y0, stopien });
      for (const k of p.pola) put(kwadrat(f, k.u0, k.u1, k.v0, k.v1), p.y + k.h, { pole: (u, v) => { const x = u - p.u, z = v - p.v; return p.y + k.f(x * c + z * n, z * c - x * n); } });
    }
    else if (p.t === 'rzecz') {
      const f = obrot(p.u, p.v, p.rot);
      if (p.co === 'zapora') put(kwadrat(f, -p.len / 2, p.len / 2, -0.06, 0.06), 1.05); else if (p.co === 'banda') put(kwadrat(f, -p.len / 2, p.len / 2, -0.06, 0.06), BANDA);
      else if (p.co === 'piach') put(kwadrat(f, -p.r * 0.6, p.r * 0.6, -p.r * 0.6, p.r * 0.6), p.r * 0.45); else if (p.co === 'brama') for (const v of [-2.05, 2.05]) put(kwadrat(obrot(p.u, p.v + v, 0), -0.17, 0.17, -0.17, 0.17), 3.2);
      else if (p.co === 'ksiezyc') put(kwadrat(f, -0.08, 0.08, -1.6, 1.6), 3); else if (p.co === 'neon') put(kwadrat(f, -4.2, 4.2, -0.6, 0.6), 0.2);
      else if (DROBNE[p.co]) { const [a, b, h] = DROBNE[p.co]; put(kwadrat(f, -a, a, -b, b), (p.y ?? 0) + (p.stoi ? 0.62 : h), { y0: p.y ?? 0 }); }
    }
  }
  return out;
}
// Prostokąt całego spotu w jego osiach: [u0, u1, v0, v1].
export function zakres(s) { const o = [1e9, -1e9, 1e9, -1e9], add = (u, v) => { o[0] = Math.min(o[0], u); o[1] = Math.max(o[1], u); o[2] = Math.min(o[2], v); o[3] = Math.max(o[3], v); }; for (const { q } of obrysy(s)) for (const [u, v] of q) add(u, v); for (const p of s.parts) if (p.t === 'plyta') { add(p.u0, p.v0); add(p.u1, p.v1); } return o; }

export const wMiescie = (s, B) => s.x > B.minX && s.x < B.maxX && s.z > B.minZ && s.z < B.maxZ;
// `dol` w spocie: stoi w przejściu podziemnym, więc jego bryły dokłada plan podziemi (underground/plan.js), a siatki należą do poziomu „below”.
export function spotySolids(B, dol = false) {
  const out = [];
  for (const s of SPOTY) if (!!s.dol === dol && (dol || wMiescie(s, B))) {
    const { w, l } = osie(s), Y = s.y ?? 0;
    for (const o of obrysy(s)) {
      const rings = [o.q.map(([u, v]) => w(u, v))], y0 = Y + (o.y0 ?? 0), y1 = Y + o.h;
      if (o.tor) out.push({ id: 'spot', y0, y1, rings, ramp: (x, z) => Y + profil(o.tor.p, l(x, z)[0]) }); else if (o.pole) out.push({ id: 'spot', y0, y1, rings, ramp: (x, z) => Y + o.pole(...l(x, z)) }); else out.push({ id: 'spot', y0, y1, rings, ...(o.stopien ? { stairs: true } : {}) });
    }
  }
  return out;
}
// Krawędzie do ślizgu, których nie widać z samych brył: rurki, brzegi podestów, ścianki kontenera. [nazwa, a, b, y, y2]
export function spotyRails(B) {
  const out = [];
  for (const s of SPOTY) if (wMiescie(s, B)) {
    const { w } = osie(s), Y = s.y ?? 0;
    for (const p of s.parts) {
      if (p.t === 'rura') out.push([s.name, w(p.a[0], p.a[1]), w(p.b[0], p.b[1]), Y + p.a[2], Y + p.b[2]]);
      else if (p.t === 'wlasny') { const f = obrot(p.u, p.v, p.rot); for (const [a, b] of p.linie) out.push([s.name, w(...f(a[0], a[1])), w(...f(b[0], b[1])), Y + p.y + a[2], Y + p.y + b[2]]); }
      else if (p.t === 'pien') out.push([s.name, w(...p.a), w(...p.b), Y + p.h, Y + p.h]);
      else if (p.t === 'tor' && p.brzeg) for (let i = 1; i < p.p.length; i++) { const [a, h] = p.p[i - 1], [b, k] = p.p[i]; if (h === k && b - a > 1.2) for (const v of [p.v0, p.v1]) out.push([s.name, w(a, v), w(b, v), Y + h, Y + h]); }
    }
  }
  return out;
}
// Miejsce startu na desce: przed pierwszą przeszkodą, przodem do niej; `kier` = własny kierunek startu w stopniach (gdy rozbieg biegnie alejką, a nie osią spotu).
export const start = (s) => { const [u0] = zakres(s), { w } = osie(s), [u, v] = s.start ?? [u0 - (s.rozbieg ?? 3.5), 0]; return [...w(u, v), (s.kier ?? s.angle) * RAD, s.y ?? 0]; };

// Płyty na trawie niosą deskę, a meble i drobiazgi z ulicy ustępują miejsca spotowi i rozbiegowi.
export function clearSpoty(city) {
  city.omijaj ??= []; city.pulapki = []; // pułapki: zamknięte miejsca, z których wychodzi się wspinając (src/player/wspinaczka.js)
  for (const s of SPOTY) if (!s.dol && wMiescie(s, city.bounds)) {
    const { w, l } = osie(s), [u0, u1, v0, v1] = zakres(s), T = city.tileSize;
    for (const p of s.parts) if (p.t === 'plyta') { const [x, z] = w((p.u0 + p.u1) / 2, (p.v0 + p.v1) / 2); (city.deski ??= []).push({ x, z, a: s.angle * RAD, len: p.u1 - p.u0, w: p.v1 - p.v0 }); }
      else if (p.t === 'tor' && s.trawa && !p.rusztowanie) { const a = p.p[0][0], b = p.p.at(-1)[0], [x, z] = w((a + b) / 2, (p.v0 + p.v1) / 2); (city.deski ??= []).push({ x, z, a: s.angle * RAD, len: b - a, w: p.v1 - p.v0 }); }
    // Rampy i niskie rurki nie są ścianą, więc idący dostają je jako słupki: koła o promieniu trochę większym niż pół szerokości, co pół szerokości.
    for (const { q, h, tor, pole } of obrysy(s)) if (tor || pole || h < 0.45) {
      const [A, B, , D] = q, L = Math.hypot(B[0] - A[0], B[1] - A[1]), W = Math.hypot(D[0] - A[0], D[1] - A[1]), m = Math.min(L, W), g = Math.max(L, W), r = m * 0.56 + 0.16, n = Math.max(1, Math.ceil(g / Math.max(0.5, m * 0.55)));
      for (let i = 0; i <= n; i++) { const k = Math.min(0.5, (m * 0.42) / g), e = k + (i / n) * (1 - 2 * k), [a, b] = L > W ? [e, 0.5] : [0.5, e], [x, z] = w(A[0] + (B[0] - A[0]) * a + (D[0] - A[0]) * b, A[1] + (B[1] - A[1]) * a + (D[1] - A[1]) * b); (city.omijaj ??= []).push([x, z, r, true]); }
    }
    if (s.pulapka) city.pulapki.push({ id: s.id, o: s.pulapka, l });
    // Nowe spoty to całe sceny (wykop, mural, szachownica), więc ludzie obchodzą cały ich obszar, a nie pojedyncze przedmioty.
    if (s.nr > 40) { const L = u1 - u0, W = v1 - v0, nu = Math.max(1, Math.round(L / 1.3)), nv = Math.max(1, Math.round(W / 1.3)), a = L / nu, b = W / nv, r = Math.max(a, b) * 0.62; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) city.omijaj.push([...w(u0 + (i + 0.5) * a, v0 + (j + 0.5) * b), r, true]); }
    const zajete = (x, z) => { const [u, v] = l(x, z); return (u > u0 - 0.5 && u < u1 + 0.5 && v > v0 - 0.5 && v < v1 + 0.5) || (u > u0 - 4 && u < u1 + 4 && Math.abs(v) < 1.2); };
    for (let i = Math.floor((s.x - 20) / T); i <= Math.floor((s.x + 20) / T); i++) for (let j = Math.floor((s.z - 20) / T); j <= Math.floor((s.z + 20) / T); j++) {
      const t = city.tiles[`${i},${j}`]; if (!t) continue; const q = t.props ?? [], o = [];
      for (let k = 0; k < q.length; k += 5) if (q[k] === PROP.METRO || q[k] === PROP.UNDERPASS || !zajete(q[k + 1] / 100, q[k + 2] / 100)) o.push(...q.slice(k, k + 5)); t.props = o;
      for (const n of ['lamps', 'parkLamps', 'cars']) if (t[n]) { const a = []; for (let k = 0; k < t[n].length; k += 3) if (!zajete(t[n][k] / 100, t[n][k + 1] / 100)) a.push(t[n][k], t[n][k + 1], t[n][k + 2]); t[n] = a; }
    }
  }
}
