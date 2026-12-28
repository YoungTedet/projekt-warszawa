// Misja „Trzy kubki” (src/misje/kubki): tasowanie i oszustwa na tysiącach rozdań, okno na złapanie, teksty, miejsce na Patelni. Bez przeglądarki.
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { patelniaMiejsca, patelniaBryly, patelniaChodzacy } from '../src/people/patelnia-scena.js';
import { PEOPLE, toWorld } from '../src/landmarks/patelnia.js';
import { STALI, OSOBY } from '../src/people/obsada.js';
import * as Z from '../src/misje/kubki/zasady.js';
import * as M from '../src/misje/kubki/miejsce.js';
import * as K from '../src/misje/kubki/kwestie.js';
let zle = 0; const ok = (co, w, info = '') => { console.log(w ? 'OK  ' : 'BŁĄD', co, info); if (!w) zle++; };

// ---------- rozdania ----------
const rozegraj = (o, dt = 1 / 60) => {
  const R = new Z.Rozdanie(o), start = R.kulka; let sledzony = start, skok = 0, blisko = 9, okno = [], poza = 0, widac = 0, przed = null, t = 0, koniec = 0;
  while (!R.koniec && t < 60) { for (const z of R.krok(dt)) if (z.co === 'koniec') koniec++; t += dt; const P = R.poloz(); if (przed) P.kubki.forEach((q, i) => { skok = Math.max(skok, Math.hypot(q.r - przed[i].r, q.f - przed[i].f) / dt); }); przed = P.kubki; for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) blisko = Math.min(blisko, Math.hypot(P.kubki[a].r - P.kubki[b].r, P.kubki[a].f - P.kubki[b].f)); if (P.kubki.some((q) => Math.abs(q.r) > 0.3 || Math.abs(q.f) > 0.17)) poza++; if (P.kulka.widac) widac += dt; if (R.lap()) okno.push(R.t); }
  for (let k = 0; k < 90; k++) { R.t += dt; if (R.lap()) okno.push(R.t); } return { R, start, sledzony, skok, blisko, okno: okno.length * dt, poza, widac, t, koniec };
};
for (const co of [null, ...Z.OSZUSTWA]) {
  let zgubiona = 0, zla = 0, okno = [9, 0], widac = 9, blisko = 9, poza = 0, skok = 0, czas = 0, miejsca = new Set(), przeskok = 0;
  for (let s = 0; s < 1500; s++) { const w = rozegraj({ poziom: Z.POZIOMY[s % 4], oszustwo: co, los: Z.ziarno(s) }), { R } = w; if (w.koniec !== 1) zla++; if ([...R.miejsca].sort().join('') !== '012') zla++; if (R.kulka === null) zgubiona++; else if (R.kulka !== w.start) przeskok++; if (R.kulka !== null) { const t = [0, 1, 2].filter((m) => R.trafiony(m)); if (t.length !== 1) zla++; miejsca.add(t[0]); } else if ([0, 1, 2].some((m) => R.trafiony(m))) zla++; okno = [Math.min(okno[0], w.okno), Math.max(okno[1], w.okno)]; widac = Math.min(widac, w.widac); blisko = Math.min(blisko, w.blisko); poza += w.poza; skok = Math.max(skok, w.skok); czas = Math.max(czas, w.t); }
  const n = co ?? 'uczciwie', gubi = co === 'dlon' || co === 'uwaga'; ok(`${n}: kubki zostają na trzech miejscach, a kulka jest najwyżej pod jednym`, !zla); ok(`${n}: kulka ${gubi ? 'zawsze znika' : co ? 'zawsze zmienia kubek' : 'zostaje pod swoim kubkiem'}`, gubi ? zgubiona === 1500 : zgubiona === 0 && przeskok === (co ? 1500 : 0)); ok(`${n}: kubki nie przenikają się i nie spadają ze stolika`, blisko > 0.0895 && !poza, `najbliżej ${(blisko * 100).toFixed(1)} cm, najszybciej ${skok.toFixed(1)} m/s, najdłużej ${czas.toFixed(1)} s`);
  if (co) { ok(`${n}: oszustwo widać i jest czas, żeby złapać`, widac > 0.35 && okno[0] > 1.5, `kulka widoczna co najmniej ${widac.toFixed(2)} s, okno ${okno[0].toFixed(2)}–${okno[1].toFixed(2)} s`); } else { ok('uczciwie: nie ma czego łapać', okno[1] === 0); ok('uczciwie: kulka kończy na każdym miejscu', miejsca.size === 3); }
}
{ const g = Z.ziarno(5); let S = { kolejka: 0, uczciwaPrzed: false, stracil: 0 }, z = 0, podRzad = 0, przed = false; for (let i = 0; i < 4000; i++) { const k = Z.oszukuje({ ...S, kolejka: i }, g); if (i === 0 && k) z++; if (!k && przed) podRzad++; przed = !k; S.uczciwaPrzed = !k; } ok('pierwsza kolejka jest uczciwa, a dwóch uczciwych z rzędu nie ma', !z && !podRzad); let po = 0; for (let i = 0; i < 500; i++) if (!Z.oszukuje({ kolejka: 3, uczciwaPrzed: false, stracil: Z.KASA }, g)) po++; ok('na Waldku nie da się zarabiać bez końca', !po); }
{ let p = 9; for (let n = 0; n < 40; n++) { const q = Z.rekordowy(n); if (q.czas > p) p = -1; p = Math.min(p, q.czas); } ok('gra na rekord przyspiesza i zatrzymuje się na granicy', p === 0.2); }

// ---------- teksty ----------
{ const l = [], idz = (v) => { if (!v || typeof v !== 'object') return; if (v.tekst) l.push(v); for (const q of Object.values(v)) idz(q); }; idz({ ...K }); const nr = l.map((q) => q.nr); ok('każda kwestia ma własny numer i znaną osobę', new Set(nr).size === nr.length && l.every((q) => q.kto === 'O' || K.IMIE[q.kto]), `${nr.length} kwestii, ${l.reduce((s, q) => s + q.tekst.length, 0)} znaków`); ok('wszystkie oszustwa mają podpowiedź i wpadkę', Z.OSZUSTWA.every((k) => K.PODPOWIEDZ[k] && K.WPADKA[k]) && K.PO_WPADCE.length === Z.WPADEK - 1); const s = new Set(); idz.s = s; for (const w of [K.WEJSCIE, ...K.PO_WPADCE]) for (const o of w.wybor) s.add(o.skutek); ok('każda odpowiedź coś zmienia', [...s].every((q) => ['naiwny', 'czujny', 'cynk'].includes(q)) && K.WYROK.wybor.every((o) => K.NAGRODA[o.wynik])); }

// ---------- miejsce ----------
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city), osie = city.lowPaths.map((l) => { const o = []; for (let i = 0; i < l.p.length; i += 2) o.push([l.p[i] / 100, l.p[i + 1] / 100]); return o; });
const doOdcinka = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - k * dx, z - a[1] - k * dz); }, odSciezki = (x, z) => Math.min(...osie.flatMap((l) => l.slice(1).map((b, i) => doOdcinka(x, z, l[i], b))));
{ const P = [...M.LUDZIE.map((o) => [o.id, ...o.p]), ['Oskar', ...M.zeStolika(...M.OSKAR)], ['deska', ...M.zeStolika(...M.DESKA)], ['start', ...M.startKubkow().slice(0, 2)]], bad = P.filter(([, x, z]) => Math.abs(w.floor(x, z, M.DNO + 0.3) - M.DNO) > 0.03 || w.hits(x, z, M.DNO, 0.25, 1.7)); ok('wszyscy stoją na dnie Patelni, z dala od ścian', !bad.length, bad.map((q) => q[0]).join(' ')); const d = Math.min(...P.slice(0, -1).map(([, x, z]) => odSciezki(x, z))); ok('gra nie zagradza ścieżek', d > 1.3, `najbliżej ${d.toFixed(2)} m`);
  const inni = [...patelniaMiejsca().map((o) => [o.x, o.z]), ...PEOPLE.map(([u, v]) => toWorld(u, v)), ...patelniaBryly().flatMap((b) => b.rings[0]), ...patelniaChodzacy().flatMap((c) => c.kroki.map((k) => k[0]))], e = Math.min(...P.slice(0, -1).flatMap(([, x, z]) => inni.map(([a, b]) => Math.hypot(a - x, b - z)))); ok('nikt inny z Patelni nie stoi w tym miejscu', e > 1.2, `najbliżej ${e.toFixed(2)} m`);
  let r = 9; for (const a of P.slice(0, 7)) for (const b of P.slice(0, 7)) if (a !== b) r = Math.min(r, Math.hypot(a[1] - b[1], a[2] - b[2])); ok('ludzie przy stoliku nie wchodzą na siebie', r > 0.6, `najbliżej ${r.toFixed(2)} m`); ok('każda osoba jest w obsadzie i tylko raz', M.LUDZIE.every((o) => OSOBY.some((q) => q.id === STALI[o.id])) && new Set(Object.values(STALI)).size >= Object.keys(STALI).length - 1); }
console.log(zle ? `błędów: ${zle}` : 'wszystko w porządku'); process.exit(zle ? 1 : 0);
