// Gdzie gra się w S.K.A.T.E.: Bolo z tabelą na Zagrodzie i dwa spoty, każdy ze swoim skaterem i swoją przeszkodą. Bez three.js.
// Spot: `punkt(u, v)` i `osie(x, z)` to osie wzdłuż jazdy (u rośnie w kierunku jazdy), `trasa` oddaje drogę dla pilota (../film/pilot.js) z całym zadaniem, `katalog` to wszystkie zadania, które rywal tam robi.
//  Nowy spot = wpis w SPOTY i skater z polem `spot` w skaterzy.js, potem npm run test:skejt.
import { toWorld } from '../../skate/zagroda.js';
import { MUREK } from '../../landmarks/palac-plac.js';
import { naBudowe, zBudowy } from '../../landmarks/budowa-tr.js';
import { Droga } from '../film/pilot.js';
import { S, T, lista, przez, trudnosc } from './triki.js';
const { atan2, PI } = Math, kat = (a, b) => atan2(b[1] - a[1], b[0] - a[0]);

// ---------- Bolo na Zagrodzie ----------
export const HOST = toWorld(-14.5, 3.2), ROZMOWA = toWorld(-15.3, 1.55), DESKA = toWorld(-16.9, 1.2), ANG_H = kat(HOST, ROZMOWA), DESKA_BOLA = toWorld(-15.95, 3.35);
const stopnie = ([x, z], cel) => ((atan2(cel[0] - x, z - cel[1]) * 180) / PI + 360) % 360;
export const startSkejt = () => { const p = toWorld(-15.5, -1.2); return [...p, stopnie(p, HOST), -2]; };

// ---------- spoty ----------
const GLEBY = ['Obrót niedokręcony', 'Deska niezłapana', 'Złapana bokiem'], USTAWIENIE = { '5050': {}, '50': { koniec: 'tail' }, nosegrind: { koniec: 'nose' }, boardslide: { skos: 1 }, lipslide: { skos: -1 }, noseslide: { skos: 1, koniec: 'nose' }, tailslide: { skos: -1, koniec: 'tail' } };
const WE = [null, 'kick', 'heel', 'shove', 'varial'], WY = [[0, null], [1, null], [-1, null], [0, 'kick'], [0, 'heel'], [0, 'shove'], [-1, 'kick'], [1, 'kick']], WZDLUZ = ['5050', '50', 'nosegrind'];
const slizgi = (rodzaje) => rodzaje.flatMap((g) => WE.flatMap((flip) => WY.filter(([h]) => !h || WZDLUZ.includes(g)).map(([half, wy]) => S(g, { flip, half, wy })))).filter((t) => trudnosc(t) < 8.2);
const PLASKIE = ['kick', 'heel', 'shove', 'fshove', 'varial', 'hard', 'tre'].map((f) => T(f)), PROSTE = ['kick', 'heel', 'shove'].map((f) => T(f));

function murek() {
  const P = MUREK.w, katalog = slizgi(['5050', '50', 'nosegrind', 'noseslide', 'tailslide']), latwe = katalog.filter((t) => trudnosc(t) < 5.2);
  return {
    id: 'murek', nazwa: 'Długi murek pod Pałacem', co: 'murek', slowo: 'Bez murka się nie liczy', punkt: P, osie: MUREK.l, start: [-36, 2.2], stop: 27, wzor: ['przed', 'murek', 'po'],
    stoi: P(-31.5, 4.6), rozmowa: P(-31.1, 3.05), deska: P(-33, 2.6), patrzy: P(20, 4.7), kamera: (u) => [...P(u + 0.9, 5.6), 1.15],
    na: (x, z) => { const [u, v] = MUREK.l(x, z); return u > -12.9 && u < 7.4 && Math.abs(v) < 1.1 ? null : false; }, przez: () => false, glowny: (t) => !!t.slizg,
    droga: [[-36, 2.2], [-22, 2.2], [-13, 1.25], [8, 1.6], [16, 2.2], [40, 2.4]], tempo: 5.6,
    miejsca: (l) => { const i = l.findIndex((t) => t.slizg); return l.map((t, k) => (k < i ? { u: -25.5, v: 2.2 } : k === i ? { u: -13.6, v: 1.3, na: P(-7, 0.55), zejdz: 5 } : { u: 14, v: 2 })); },
    katalog: [...katalog, ...PLASKIE.flatMap((a) => latwe.map((b) => [a, b])), ...latwe.flatMap((a) => PLASKIE.filter(() => !a.half).map((b) => [a, b])), ...PROSTE.flatMap((a) => ['5050', '50', 'nosegrind', 'noseslide', 'tailslide'].flatMap((g) => PROSTE.filter((c) => c !== a).map((c) => [a, S(g), c])))],
  };
}
function schody() {
  const rurka = slizgi(['5050', '50', 'nosegrind', 'boardslide', 'lipslide', 'noseslide', 'tailslide']), latwe = rurka.filter((t) => trudnosc(t) < 4.6), nad = [null, 'kick', 'heel', 'shove', 'fshove', 'varial', 'hard', 'inward', 'tre'].flatMap((f) => [0, 1, -1].map((h) => przez(T(f, h)))).filter((t) => (t.flip || t.half) && trudnosc(t) < 8.2), belka = ['5050', '50', 'nosegrind', 'noseslide', 'tailslide'].map((g) => S(g, { na: 'belka' }));
  return {
    id: 'schody', nazwa: 'Schody z rurką na budowie teatru', co: 'schody albo rurka', slowo: 'Musi być rurka albo skok przez schody', punkt: naBudowe, osie: zBudowy, start: [-124, 42.6], stop: -90.6, wzor: ['przed', 'schody'],
    stoi: naBudowe(-119, 40.2), rozmowa: naBudowe(-118.4, 41.7), deska: naBudowe(-120.4, 42), patrzy: naBudowe(-97.5, 46.2), kamera: (u, y) => [...naBudowe(u + 1.3, 38.4), 1.25 + y * 0.5],
    na: (x, z) => { const [u, v] = zBudowy(x, z); return u > -98 && u < -92.5 && Math.abs(v - 43.4) < 2 ? null : u > -117.2 && u < -106.8 && Math.abs(v - 43.4) < 0.9 ? 'belka' : false; },
    przez: (a, b) => { const p = zBudowy(a[0], a[2]), q = zBudowy(b[0], b[2]); return a[1] > 0.95 && p[0] < -95.4 && q[0] > -94.4 && b[1] < 0.1 && Math.abs(q[1] - 43.4) < 3.5; }, glowny: (t) => (!!t.slizg && !t.na) || !!t.przez,
    droga: [[-124, 42.6], [-119, 42.75], [-88.8, 42.75]], tempo: 5.4,
    miejsca: (l) => l.map((t) => (t.na ? { u: -118.2, v: 42.8, na: naBudowe(-112, 43.24), zejdz: 0 } : t.slizg ? { u: -98.4, v: 42.75, na: naBudowe(-94.6, /boardslide|lipslide/.test(t.slizg) ? 41.95 : 42.2), zejdz: t.wy || t.half ? 1.5 : 0 } : t.przez ? { u: -97.1, v: 42.75, tempo: 5.6 } : { u: -113.5, v: 42.75 })),
    katalog: [...rurka, ...nad, ...PLASKIE.flatMap((a) => latwe.map((b) => [a, b])), ...PROSTE.flatMap((a) => nad.filter((t) => !t.half && trudnosc(t) < 5.5).map((b) => [a, b])), ...belka.flatMap((a) => latwe.filter((t) => !t.flip && !t.wy && !t.half).map((b) => [a, b]))],
  };
}
export const SPOTY = Object.fromEntries([murek(), schody()].map((q) => { const [a, b] = [q.punkt(...q.droga.at(-2)), q.punkt(...q.droga.at(-1))], s = q.punkt(...q.start), d = q.punkt(...q.droga[1]); return [q.id, { ...q, kurs: atan2(-(d[0] - s[0]), -(d[1] - s[1])), kier: [(b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]), (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1])], ang: kat(q.stoi, q.rozmowa) }]; }));
export const startSpotu = (id) => { const q = SPOTY[id], [u, v] = q.osie(...q.rozmowa), p = q.punkt(u + 1.8, v + (q.id === 'murek' ? -1 : 0.9)); return [...p, stopnie(p, q.stoi), -2]; };

// Czy taki układ kawałków da się przejechać na tym spocie: przeszkoda dokładnie raz, najwyżej jeden trik przed nią i (przy murku) jeden po niej.
export function uklad(P, z) { const l = lista(z), i = l.findIndex(P.glowny); if (i < 0) return 'brak'; if (i > 1 || l.length > i + (P.wzor.includes('po') ? 2 : 1) || l.slice(i + 1).some((t) => t.slizg) || (i === 1 && l[0].slizg && !l[0].na)) return 'za duzo'; return null; }
// Trasa pilota z całym zadaniem. ok: false → rywal pada na najtrudniejszym kawałku.
export function trasa(P, z, { ok = true, tempo = P.tempo, los = Math.random } = {}) {
  const l = lista(z), pkt = P.miejsca(l), pierwszy = pkt[0].u, droga = P.droga.map((q) => [...q]); if (pierwszy > droga[0][0] + 13) { while (droga.length > 2 && droga[1][0] < pierwszy - 13) droga.shift(); droga[0] = [Math.max(droga[0][0], pierwszy - 14.5), droga[0][1]]; } // krótszy rozbieg, gdy pierwszy trik jest daleko
  const ost = pkt.at(-1), W = droga.map((q) => P.punkt(...q)), D = new Droga(W), zle = ok ? -1 : l.reduce((b, t, i) => (trudnosc(t) > trudnosc(l[b]) ? i : b), 0);
  const triki = l.map((t, i) => { const m = pkt[i], s = D.metr(...P.punkt(m.u, m.v)), kon = i === zle ? { gleba: true, powod: t.flip ? GLEBY[Math.floor(los() * GLEBY.length)] : GLEBY[0] } : null; return t.slizg ? { s, co: 'slizg', na: m.na, tempo: m.tempo, zejdz: m.zejdz, flip: t.flip, flip2: t.wy, obrot2: t.half, trik: t, ...USTAWIENIE[t.slizg], ...kon } : { s, co: t.flip ?? 'ollie', obrot: t.half * (t.sw ? -1 : 1), nollie: t.nollie, tempo: m.tempo, trik: t, ...kon }; });
  return { droga: W, tempo, sw: !!l[0].sw && !l[0].slizg, triki, koniec: ost.u + (l.at(-1).slizg && P.id === 'murek' ? 21 : 9) };
}
