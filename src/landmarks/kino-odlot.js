// Kino letnie „Odlot” przed południowym skrzydłem Pałacu: ekran na osi wieży, dwa sektory leżaków, kabina projekcyjna z kontenerów, bar i ścianka z samolotem.
// Układ spisany ze zdjęć i filmów prawdziwego kina letniego (docs/referencje-filmy-2.md, rozdział 5); nazwa, znaki i film na ekranie są nasze.
// Osie Pałacu: u na południe, v na zachód. Bez three.js; rysuje decor/kino-odlot.js, widzów sadza people/kino-widok.js.
import { os } from './palac-plac.js';
import { signedArea } from '../geo/polygon.js';

export const KINO = os(12.5, 5.7, 70);
export const EKRAN = { u: 154.4, b: 8, y0: 2, y1: 8.5, obraz: 5.75 }; // obraz: połowa szerokości projekcji 16:9, po bokach szare pola
export const WIEZE = 8.6, GLOSNIKI = 9.8, BALAST = 152.1;
export const BANER = { u: 155.1, b: 12.2, y0: 0.22, y1: 1.86 };
export const KABINA = { u0: 195.2, u1: 197.64, b: 3.03, h: 2.59 }; // jeden kontener; stoją dwa, jeden na drugim
export const BAR = { u0: 158.9, u1: 164.96, v0: -17.15, v1: -14.71, h: 2.59, lada: 1.08 };
export const NAMIOTY = [[167.6, -15.6], [171, -15.6]], NAMIOT = 1.45;
export const SCIANKA = { u0: 158.4, u1: 168.4, v: 16.9, h: 2.5 };
export const ZNAK = { u: 171.4, v: 14.4, h: 4.5 };
export const PALMY = [[158.9, 15.4, 1], [162.2, 15.7, 0.86], [165.4, 15.6, 1.08], [170.2, 16.6, 0.92]], RAMKA = [169.4, 12.9, 24];
export const PUFY = [-9.4, -7.5, -5.6, -3.7, 3.7, 5.6, 7.5, 9.4].map((v, i) => [171.65 + 0.16 * ((i * 5) % 3), v]);
export const BARIERKI = [[[155.3, 12.6], [155.3, 17.3]], [[155.3, 17.3], [158, 17.3]], [[155.3, -12.6], [155.3, -17.3]], [[155.3, -17.3], [158.6, -17.3]], [[177.6, 11.4], [189, 11.4]], [[177.6, -11.4], [189, -11.4]]], BARIERKA = 1.1;

// Leżaki: barwa 0 granat, 1 pomarańcz, 2 żółć, 3 biel, 4 czerń, 5 róż. `nr` porządkuje rzędy od ekranu.
export const KOLORY = ['#1d2f8f', '#e8742a', '#f0b632', '#eef0ee', '#1b1d20', '#e58aa8'], LEZAK = { a: 0.56, b: 0.33, h: 0.98 };
const RZAD = 1.36, KROK = 0.81, PRZOD = { u: 160.3, n: 8, v: 2.05, m: 12 }, TYL = { u: 178.5, n: 8, v: 2.05, m: 11 };
export const RZEDY = [PRZOD, TYL].flatMap((S, s) => Array.from({ length: S.n }, (_, r) => [-1, 1].map((k) => ({ s, r, k, u: S.u + r * RZAD, v0: S.v, v1: S.v + (S.m - 1) * KROK, m: S.m - (s && r > 4 ? 2 : 0) }))).flat());
const los = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
export const LEZAKI = [
  ...RZEDY.flatMap(({ s, r, k, u, v0, m }) => Array.from({ length: m }, (_, i) => ({ u: u + (los(r + s * 20, i * k + 40) - 0.5) * 0.09, v: k * (v0 + i * KROK), kat: (los(i + 9, r * k + s * 31) - 0.5) * 7, c: !s ? 0 : k < 0 ? [1, 1, 1, 2, 2, 0, 0, 4][r] : [3, 3, 3, 4, 4, 4, 3, 3][r], s, r, k, i }))),
  ...[[160.2, 14.2], [163.7, 14.3], [167, 14.1]].map(([u, v], i) => ({ u, v, kat: -90 + i * 6, c: 5, s: 2, r: 0, k: 1, i })), // różowe leżaki pod palmami
];
export const patrzy = (l) => ((KINO.angle + 180 + l.kat) * Math.PI) / 180; // kierunek, w którym siedzący ma twarz

const cm = (v) => Math.round(v * 100), pier = (P) => { const r = P.map(([u, v]) => KINO.w(u, v)); return signedArea(r) > 0 ? r : r.reverse(); }, prost = (u0, u1, v0, v1) => pier([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
const odcinek = ([a, b], g) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / l) * g, ((b[0] - a[0]) / l) * g]; return pier([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]]); };
export const kinoSolids = () => {
  const o = [], add = (id, y1, ring, y0 = 0) => o.push({ id, y0, y1, rings: [ring] });
  add('ekran kina', EKRAN.y1 + 0.5, prost(EKRAN.u - 0.16, EKRAN.u + 0.16, -EKRAN.b - 0.75, EKRAN.b + 0.75), EKRAN.y0 - 0.3); add('płot kina: baner', BANER.y1, prost(BANER.u - 0.05, BANER.u + 0.05, -BANER.b, BANER.b));
  for (const k of [-1, 1]) { add('wieża ekranu', EKRAN.y1 + 0.5, prost(EKRAN.u - 0.2, EKRAN.u + 0.2, k * WIEZE - 0.2, k * WIEZE + 0.2)); add('balast ekranu', 1.05, prost(BALAST - 0.6, BALAST + 0.6, k * WIEZE - 0.6, k * WIEZE + 0.6)); add('głośnik kina', 1.1, prost(EKRAN.u + 0.9, EKRAN.u + 1.75, k * GLOSNIKI - 0.62, k * GLOSNIKI + 0.62)); }
  for (const r of RZEDY) { const a = r.k * (r.v0 - LEZAK.b), b = r.k * (r.v0 + (r.m - 1) * KROK + LEZAK.b); add('mebel kina: leżaki', 0.82, prost(r.u - LEZAK.a + 0.06, r.u + LEZAK.a - 0.08, Math.min(a, b), Math.max(a, b))); }
  for (const l of LEZAKI) if (l.s === 2) add('mebel kina: leżak', 0.82, prost(l.u - LEZAK.b, l.u + LEZAK.b, l.v - 0.5, l.v + 0.5));
  add('kabina projekcyjna', KABINA.h * 2, prost(KABINA.u0, KABINA.u1, -KABINA.b, KABINA.b)); add('bar kina', BAR.h, prost(BAR.u0, BAR.u1, BAR.v0, BAR.v1)); add('ścianka kina', SCIANKA.h, prost(SCIANKA.u0, SCIANKA.u1, SCIANKA.v - 0.16, SCIANKA.v + 0.16));
  add('znak kina', ZNAK.h, prost(ZNAK.u - 0.3, ZNAK.u + 0.3, ZNAK.v - 1.15, ZNAK.v + 1.15)); for (const [u, v] of PUFY) add('mebel kina: pufa', 0.42, prost(u - 0.36, u + 0.36, v - 0.36, v + 0.36)); for (const [u, v] of PALMY) add('donica z palmą', 0.55, prost(u - 0.3, u + 0.3, v - 0.3, v + 0.3));
  for (const [u, v] of NAMIOTY) { for (const a of [-1, 1]) for (const b of [-1, 1]) add('namiot kina', 2.2, prost(u + a * NAMIOT - 0.04, u + a * NAMIOT + 0.04, v + b * NAMIOT - 0.04, v + b * NAMIOT + 0.04)); add('namiot kina: stół', 0.76, prost(u - 0.95, u + 0.95, v + 0.5, v + 1.15)); }
  for (const b of BARIERKI) add('barierka kina', BARIERKA, odcinek(b, 0.03)); return o;
};

// Przed settle(): alejka na osi Pałacu kończy się przed widownią, a przy kabinie ją omija.
export function furnishKino(city) {
  const B = city.bounds; if (!(B.minX < 40 && B.maxX > 120 && B.minZ < 130 && B.maxZ > 210)) return;
  const W = (u, v) => KINO.w(u, v).map(cm);
  const bez = (l, n) => { const o = []; for (let i = 0; i < (l?.length ?? 0); i += n) { const [u, v] = KINO.l(l[i] / 100, l[i + 1] / 100); if (!(u > 151 && u < 192 && Math.abs(v) < 17.6)) o.push(...l.slice(i, i + n)); } return o; };
  for (const t of Object.values(city.tiles)) {
    if (t.signs) t.signs = bez(t.signs, 4); if (t.tact) t.tact = bez(t.tact, 4); // znak drogowy i pas dla niewidomych, które wypadły na widowni
    const nowe = []; t.paths = t.paths.filter((p) => {
      const q = []; for (let i = 0; i < p.p.length; i += 2) q.push(KINO.l(p.p[i] / 100, p.p[i + 1] / 100)); const os0 = q.every(([, v]) => Math.abs(v) < 0.8), n = q.length;
      if (os0 && q.every(([u]) => u > 131 && u < 153)) return false; // przejście pod ekranem
      if (os0 && q.some(([u]) => Math.abs(u - 152.5) < 0.6) && q.some(([u]) => u > 174 && u < 182)) { const o = []; q.forEach(([u], i) => { if (u > 170) o.push(p.p[i * 2], p.p[i * 2 + 1]); }); p.p = o; return o.length > 2; }
      const na = q.findIndex(([u, v]) => Math.abs(u - 192) < 0.5 && Math.abs(v) < 0.8); if (na < 0) return true;
      if (os0 && q.some(([u]) => u > 220)) { // objazd kabiny od wschodu
        const daleko = q.findIndex(([u]) => u > 220), blisko = q.findIndex(([u]) => u < 188), P = (i) => p.p.slice(i * 2, i * 2 + 2); if (blisko >= 0) nowe.push({ ...p, p: [...P(na), ...P(blisko)] }); p.p = [...P(daleko), ...W(203, -0.6), ...W(200.2, -5.5), ...W(192, -5.5)]; return true; }
      if (n > 2 && na > 0 && na < n - 1) { const k = q[na + 1][1] < q[na][1] ? na + 1 : na; p.p.splice(k * 2, 0, ...W(192, -5.5)); }
      return true;
    }); t.paths.push(...nowe);
  }
  city.kino = true; (city.solids ??= []).push(...kinoSolids()); const omijaj = (city.omijaj ??= []); for (const [u, v] of [[170.6, 14.4], [171.8, 13.6], [167.6, -13.6], [171, -13.6]]) omijaj.push([...KINO.w(u, v), 1]);
}

// Kto przychodzi wieczorem: zajęte leżaki (towarzystwa siadają obok siebie), kolejka do baru i obsługa.
export const WIDZOWIE = LEZAKI.map((l, i) => ({ l, nr: i, seed: los(i, 5) })).filter(({ l }) => (l.s === 2 ? l.i < 2 : los(Math.floor((l.i + l.r) / 3) + l.k * 7, l.r + l.s * 50) < (l.s ? 0.5 : 0.8) && los(l.i * 3 + l.k, l.r + 90) < 0.92));
export const STOJACY = [
  { u: 160.6, v: -15.45, na: 90, clip: 'barista', opt: { inside: 2 } }, { u: 163.2, v: -15.4, na: 90, clip: 'barista', opt: { inside: 2 } },
  { u: 161.2, v: -13.5, na: -90, clip: 'wait' }, { u: 161.5, v: -12.7, na: -84, clip: 'phone' }, { u: 163.4, v: -13.45, na: -90, clip: 'hip' }, { u: 163.1, v: -12.65, na: -100, clip: 'talk' }, { u: 163.9, v: -12.6, na: 170, clip: 'listen' },
  { u: 170.4, v: -13.3, na: -90, clip: 'wait' }, { u: 171.2, v: -16.2, na: 90, clip: 'barista' },
].map((s, i) => { const [x, z] = KINO.w(s.u, s.v); return { ...s, x, z, ang: ((KINO.angle + s.na) * Math.PI) / 180, seed: los(i + 3, 77) }; });

// Złota godzina: widzowie dopiero się schodzą. `kiedy` = sekunda od początku tej pory, w której widz rusza do leżaka; −1 siedzi od razu, Infinity przychodzi dopiero na noc.
// Połówka rzędu zapełnia się od środka na boki, więc nikt nie przeciska się obok siedzących: pierwsza połowa miejsc ma dojście od środka widowni, druga od zewnątrz.
const OD_RAZU = 0.22, PRZYJDZIE = 0.5, CO_ILE = 7;
const miejsc = (l) => (l.s === 2 ? 2 : RZEDY.find((r) => r.s === l.s && r.r === l.r && r.k === l.k).m), odSrodka = (l) => l.s !== 2 && l.i < miejsc(l) / 2;
{
  const G = new Map(); for (const q of WIDZOWIE) { q.kiedy = Infinity; const { l } = q, k = [l.s, l.r, l.k, odSrodka(l)].join(); G.has(k) ? G.get(k).push(q) : G.set(k, [q]); }
  const fale = []; for (const L of G.values()) { const x = los(L[0].nr, 23), n = Math.round(L.length * PRZYJDZIE + x * 0.8); L.sort((a, b) => (odSrodka(a.l) ? b.l.i - a.l.i : a.l.i - b.l.i)); for (let j = 0; j < Math.min(n, L.length); j += 2) fale.push({ k: (j + x) / L.length, os: L.slice(j, Math.min(j + 2, n)) }); }
  fale.sort((a, b) => a.k - b.k); const razem = fale.reduce((n, f) => n + f.os.length, 0); let byly = 0, t = 4; for (const f of fale) { const od = byly < razem * OD_RAZU; byly += f.os.length; f.os.forEach((q, j) => { q.kiedy = od ? -1 : t + j * 1.5; }); if (!od) t += CO_ILE * (0.5 + los(byly, 9)); }
}
// Skąd przychodzą: od Pałacu obejściem kabiny i z obu boków placu. `dojscie` prowadzi do miejsca przed leżakiem (punkty u, v).
export const WEJSCIA = [[[214, -1.4], [203, -1.4], [200.2, -5.5], [191.6, -5.5]], [[175, 31]], [[175, -31]]];
export const przedLezakiem = (l) => { const a = ((180 + l.kat) * Math.PI) / 180; return l.s === 2 ? [l.u + 0.66 * Math.cos(a), l.v + 0.66 * Math.sin(a)] : [l.u - 0.65, l.v]; };
export function dojscie(l, nr) {
  const W = WEJSCIA[nr], cel = przedLezakiem(l), P = W.map((p) => [...p]), tyl = nr === 0, r = l.k * (odSrodka(l) ? 0.95 : 10.95), b = l.k * (odSrodka(l) ? 0.95 : 11.75);
  if (tyl) P.push([191.6, r]); if (l.s === 2) { if (tyl) P.push([175, r]); P.push([175, 12.4], [l.u + 1.1, 12.4], [l.u + 1.1, cel[1]], cel); return P; }
  if (l.s) { if (!tyl) P.push([175, r]); P.push([cel[0], r]); } else { if (tyl) P.push([175.4, r]); P.push([174.6, b], [cel[0], b]); } P.push(cel); return P;
}
