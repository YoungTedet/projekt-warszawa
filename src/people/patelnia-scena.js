// Życie na patelni: zgromadzenie „Anti Peło”, akordeonista, kwiaciarka i drobny handel. Same dane i kolizje, bez three.js; rysuje patelnia-widok.js.
// Satyra bez nazwisk, znaków i barw partii. Źródła i to, co zmyślone: docs/referencje-patelnia.md.
import { FRAME, DEPTH, toWorld } from '../landmarks/patelnia.js';

const TURN = (FRAME.angle * Math.PI) / 180;
export const OBROT = TURN;
export const Y = -DEPTH;
// Układ przy murze: p wzdłuż niego, q w stronę placu. `to(p, q, P, Q)` = kąt patrzenia z (p, q) na (P, Q); `ang(k)`: 0 = plecami do muru.
const wall = (o, t) => { const L = Math.hypot(...t), T = [t[0] / L, t[1] / L], N = [T[1], -T[0]], a = Math.atan2(N[1], N[0]), ang = (k = 0) => a + k; return { uv: (p, q) => [o[0] + T[0] * p + N[0] * q, o[1] + T[1] * p + N[1] * q], ang, to: (p, q, P, Q) => ang(Math.atan2(P - p, Q - q)) }; };
export const WIEC = wall([-0.7, 42.6], [6.5, 1.5]);      // mur południowy, naprzeciw wyjścia z metra
export const GRAJEK = wall([-24.4, 27.75], [4.4, 2.7]);  // u stóp szerokich zachodnich schodów
export const KWIATY = wall([20.4, 23.7], [6, -6.5]);     // przeciwna strona, załamanie muru wschodniego
export const HANDEL = wall([-24.8, 9], [0, 1]);          // zachodni skraj, przy murze pochylni technicznej

export const BANER = 'ANTI PEŁO';
export const HASLA = ['PEŁO ZABRAŁO MI PARKING', 'DONALD, ODDAJ RONDO', 'ODDAJCIE LATO!', 'PARÓWKA ZA 8 ZŁ? HAŃBA!', 'NIE LUBIĘ PEŁO ANI PONIEDZIAŁKÓW', 'TU BYŁ LEPSZY PLAKAT, ALE ZMÓKŁ', 'DONALD, GDZIE MOJE KONKRETY?'];
export const TABLICZKI = { stolik: 'CAŁA PRAWDA O PEŁO|z tyłu przepis na sernik', kwiaty: 'TULIPANY 15 ZŁ|na przeprosiny większe', bulki: 'DROŻDŻÓWKI 5 ZŁ|z serem, z makiem, z wczoraj' };

// rola: co robi (prowadzi patelnia-widok.js); rzecz: co trzyma; h: numer hasła; id: nazwa miejsca głosu.
const NIC = ['tote', 'backpack', 'cross'], MOWCA = [0, 2.3];
const M = (id, rola, c, p, q, ang, clip, opt = {}, more = {}) => ({ id, rola, uv: c.uv(p, q), ang, clip, opt: { ...opt, without: [...NIC, ...(opt.without ?? [])] }, ...more });
const listen = (id, p, q, clip, opt, more) => M(id, 'tlum', WIEC, p, q, WIEC.to(p, q, ...MOWCA), clip, opt, more);
export const OSOBY = [
  M('mowca', 'mowca', WIEC, ...MOWCA, WIEC.ang(), 'mowa', { woman: false, age: 0.83, fit: 'shirt', style: 'bald', with: ['glasses'], without: ['hat', 'cap', 'sun', 'phones'] }),
  // Za mówcą, twarzą do placu.
  M('plakat1', 'tlum', WIEC, -1.35, 1.35, WIEC.ang(-0.1), 'plakat', { woman: true, age: 0.8 }, { rzecz: 'plakat', h: 0 }), M('plakat2', 'tlum', WIEC, 1.4, 1.3, WIEC.ang(0.1), 'plakat', { woman: false, age: 0.6 }, { rzecz: 'plakat', h: 1 }),
  M('flaga1', 'tlum', WIEC, -2.45, 1.5, WIEC.ang(-0.25), 'plakat', { woman: false, age: 0.9 }, { rzecz: 'flaga' }), M('flaga2', 'tlum', WIEC, 2.3, 1.2, WIEC.ang(0.2), 'plakat', { woman: true, age: 0.35 }, { rzecz: 'flaga' }),
  M('grazynka', 'stolik', WIEC, 4.3, 1.7, WIEC.ang(), 'barista', { woman: true, age: 0.78, style: 'curly', with: ['glasses'] }),
  // Półkole słuchaczy.
  listen('tlum1', -3.3, 4.1, 'transparent', { woman: true, age: 0.55 }, { rzecz: 'tablica', h: 2 }), listen('tlum2', -2.3, 5.4, 'listen', { woman: false, age: 0.88 }), listen('tlum3', -1.1, 6.05, 'plakat', { woman: false, age: 0.5 }, { rzecz: 'plakat', h: 3 }),
  listen('tlum4', 0.1, 5.5, 'crossed', { woman: true, age: 0.62 }), listen('nagrywa', 1.1, 6.15, 'photo', { woman: false, age: 0.26, with: ['phone'] }), listen('tlum5', 2.2, 5.45, 'transparent', { woman: false, age: 0.76 }, { rzecz: 'tablica', h: 4 }),
  listen('tlum6', 3.35, 4.7, 'listen', { woman: true, age: 0.92 }), listen('tlum7', -3.7, 5.7, 'plakat', { woman: true, age: 0.42 }, { rzecz: 'plakat', h: 5 }), listen('tlum8', 3.6, 6.1, 'plakat', { woman: false, age: 0.66 }, { rzecz: 'plakat', h: 6 }),
  // Sprzeczka z boku: przechodzień i zwolennik.
  M('przechodzien', 'klotnia', WIEC, -6.6, 4.4, WIEC.to(-6.6, 4.4, -5.7, 3.9), 'crossed', { woman: false, age: 0.46, fit: 'polo' }), M('zwolennik', 'klotnia', WIEC, -5.7, 3.9, WIEC.to(-5.7, 3.9, -6.6, 4.4), 'talk', { woman: false, age: 0.7, fit: 'camp' }),
  // Ulotki przy ścieżce.
  M('ulotki1', 'ulotki', WIEC, -5.4, 8.2, WIEC.ang(-0.15), 'ulotkaCzeka', { woman: true, age: 0.72, fit: 'blouse' }, { rzecz: 'ulotki' }), M('ulotki2', 'ulotki', WIEC, 5.2, 7.2, WIEC.ang(0.1), 'ulotkaCzeka', { woman: false, age: 0.3, fit: 'jeans' }, { rzecz: 'ulotki' }),
  M('grajek', 'grajek', GRAJEK, 0, 1.05, GRAJEK.ang(0.15), 'akordeon', { woman: false, age: 0.86, fit: 'shirt', with: ['hat'], without: ['sun', 'phones'] }, { rzecz: 'akordeon' }),
  M('sluchacz', 'postac', GRAJEK, 3.6, 2.3, GRAJEK.to(3.6, 2.3, 0, 1.05), 'listen', { woman: true, age: 0.5 }),
  M('kwiaciarka', 'kwiaciarka', KWIATY, 0, 0.9, KWIATY.ang(), 'barista', { woman: true, age: 0.9, fit: 'blouse', style: 'bun', without: ['hat', 'sun', 'phones'] }), M('klient', 'postac', KWIATY, -1.6, 1.9, KWIATY.to(-1.6, 1.9, 0, 0.9), 'talk', { woman: false, age: 0.38, fit: 'shirt' }),
  M('bulki', 'postac', HANDEL, 0, 0.75, HANDEL.ang(), 'wait', { woman: true, age: 0.84, fit: 'skirt' }), M('bulki-klient', 'postac', HANDEL, 0.35, 2.5, HANDEL.to(0.35, 2.5, 0, 0.75), 'eat', { woman: false, age: 0.3, with: ['wrap'] }),
];
// Przedmioty; `b` = połowy boków (w przód, w bok) i wysokość bryły w kolizjach.
const T = (kind, c, p, q, k = 0, b = null) => ({ kind, uv: c.uv(p, q), ang: c.ang(k), b });
export const RZECZY = [
  T('kolumna', WIEC, -3.5, 2.1, -0.2, [0.28, 0.28, 1.9]), T('kolumna', WIEC, 3.0, 2.4, 0.2, [0.28, 0.28, 1.9]), T('stolik', WIEC, 4.3, 2.5, 0, [0.36, 0.8, 0.75]), T('karton', WIEC, 5.6, 1.7, 0.3, [0.2, 0.28, 0.4]), T('kosz', WIEC, -8.6, 7.4, 0, [0.24, 0.24, 0.9]),
  T('stolek', GRAJEK, 0, 1.0, 0.15), T('futeral', GRAJEK, 0.12, 2.1, 0.15), T('kwiaty', KWIATY, 0, 1.7, 0, [0.42, 1.0, 0.6]), T('krzeslo', KWIATY, 1.25, 0.7, -0.3, [0.3, 0.3, 0.45]),
  T('bulki', HANDEL, 0, 1.55, 0, [0.35, 0.6, 0.9]), T('wieszak', HANDEL, -2.6, 0.9, 0, [0.28, 0.85, 1.5]),
];
export const KOSZ = WIEC.uv(-8.6, 7.4), FUTERAL = GRAJEK.uv(0.12, 2.1);

// Dwoje ludzi, którzy chodzą w kółko: jedna bierze ulotkę i wyrzuca ją do kosza, drugi wrzuca monetę. Krok: [dokąd, zwrot, ruch, sekundy, zdarzenie].
const krok = (c, p, q, P, Q, ...rest) => [c.uv(p, q), c.to(p, q, P, Q), ...rest];
export const CHODZACY = [
  { id: 'z-ulotka', seed: 0.231, opt: { woman: true, age: 0.44, fit: 'jeans', without: NIC }, kroki: [krok(WIEC, -4.9, 6.5, ...MOWCA, 'listen', 9), krok(WIEC, -6.3, 8.1, -5.4, 8.2, 'ulotka', 1.8, 'bierze'), krok(WIEC, -7.2, 8.6, -7, 10, 'phone', 4.5), krok(WIEC, -7.95, 7.5, -8.6, 7.4, 'ulotka', 1.6, 'wyrzuca'), krok(WIEC, -7.2, 6.6, ...MOWCA, 'crossed', 11)] },
  { id: 'z-moneta', seed: 0.713, opt: { woman: false, age: 0.52, fit: 'polo', without: NIC }, kroki: [krok(GRAJEK, 2.7, 3.2, 0, 1.05, 'listen', 12), krok(GRAJEK, 0.4, 2.9, 0.12, 2.1, 'ulotka', 1.8, 'moneta'), krok(GRAJEK, 1.9, 3.6, 0, 1.05, 'clap', 6)] },
];

// Skąd idzie głos i muzyka: { id, x, y, z, kto, kwestie }. Numer rozmowy jak w docs/glosy.md; `glosnik`: dźwięk idzie z kolumn.
const cm = ([u, v]) => { const [x, z] = toWorld(u, v); return { x: +x.toFixed(2), z: +z.toFixed(2) }; }, at = (id) => cm(OSOBY.find((q) => q.id === id).uv);
const V = (id, kto, kwestie, h = 1.5, more = {}) => ({ id, ...at(id), y: Y + h, kto, kwestie, ...more });
export const GLOSY = [
  V('mowca', 'mówca z mikrofonem, emeryt', 71, 1.5, { glosnik: RZECZY.filter((r) => r.kind === 'kolumna').map((r) => ({ ...cm(r.uv), y: Y + 1.6 })) }),
  V('tlum4', 'tłum, środek półkola', 72), V('ulotki1', 'kobieta z ulotkami', 73), V('ulotki2', 'chłopak z ulotkami', 73), V('przechodzien', 'przechodzień, który się kłóci', 74), V('kwiaciarka', 'kwiaciarka', 75), V('grajek', 'akordeonista: muzyka i podziękowania', 76, 1),
];

export const patelniaMiejsca = () => OSOBY.map((o, i) => { const [x, z] = toWorld(...o.uv); return { x, z, y: Y, ang: o.ang + TURN, clip: o.clip, seed: (i * 0.6180339 + 0.137) % 1, opt: o.opt, rola: o.rola, id: o.id, rzecz: o.rzecz ?? null, h: o.h ?? 0 }; });
export const patelniaRzeczy = () => RZECZY.map((r) => { const [x, z] = toWorld(...r.uv); return { ...r, x, z, ang: r.ang + TURN }; });
export const patelniaBryly = () => patelniaRzeczy().filter((r) => r.b).map((r) => { const [a, b, h] = r.b, c = Math.cos(r.ang), s = Math.sin(r.ang); return { id: 'patelnia-scena', y0: Y, y1: Y + h, rings: [[[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [r.x + u * c - v * s, r.z + u * s + v * c])] }; });
export const patelniaChodzacy = () => CHODZACY.map((w) => ({ ...w, kroki: w.kroki.map(([uv, ang, ...rest]) => [toWorld(...uv), ang + TURN, ...rest]) }));
