// Misja „Człowiek-Ściana” (src/misje/mariola): boty przechodzą każdą część, a przed hotelem sprawdzamy miejsca i teksty. Bez przeglądarki.
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { STALI, OSOBY } from '../src/people/obsada.js';
import { chwyty, ziarno } from '../src/misje/mariola/sciana.js';
import { Wspinaczka, KONCZYNY } from '../src/misje/mariola/wspinaczka.js';
import { Szafa } from '../src/misje/mariola/winda.js';
import { Zagadywanie, KRYJOWKI } from '../src/misje/mariola/ochrona.js';
import { Pietro } from '../src/misje/mariola/pietro.js';
import { Gonitwa } from '../src/misje/mariola/gonitwa.js';
import { Wozek, trasa, naTrasie } from '../src/misje/mariola/wozek.js';
import * as P from '../src/misje/mariola/miejsce.js';
import * as K from '../src/misje/mariola/kwestie.js';
let zle = 0; const ok = (co, w, info = '') => { console.log(w ? 'OK  ' : 'BŁĄD', co, info); if (!w) zle++; }, { hypot, abs, min, max, floor } = Math, sr = (l) => l.reduce((a, b) => a + b, 0) / l.length;

// ---------- winda ----------
{ const r = []; let b = 0; for (let i = 0; i < 300; i++) { const S = new Szafa(ziarno(i)); let n = 0; while (!S.gotowe && n < 40 && S.pomoz()) n++; if (!S.gotowe || S.alarm) b++; r.push(n); } ok('każda szafa ma rozwiązanie, a alarm milczy', !b, `kostek do obrócenia ${min(...r)}–${max(...r)}`); }

// ---------- Zenon: `um` = jak często gracz trafia w temat, `reak` = refleks w sekundach ----------
const zenon = (s, um, reak, trudniej = 0) => { const r = ziarno(s), Z = new Zagadywanie({ los: r, trudniej }); let t = 0, o = 6, zar = 0; while (!Z.koniec && t < 400) { t += 0.05; if ((o -= 0.05) < 0) { o = 12.5; Z.odpowiedz(r() < um ? 'trafia' : r() < 0.5 ? 'obok' : 'zle'); } zar = Z.stan === 'slucha' ? 0 : zar + 0.05; const cel = KRYJOWKI[Z.i + 1] ?? 0; Z.krok(0.05, zar < reak ? (Z.stan === 'slucha' && Z.uwaga > 0.2) || Z.biegnie : abs(cel - Z.r) < 1.6 && Z.biegnie); } return [Z.koniec === 'przeszedl', Z.wpadki, t]; };
{ const g = (um, re, tr) => { const l = []; for (let s = 0; s < 120; s++) l.push(zenon(s, um, re, tr)); return [sr(l.map((q) => +q[0])), sr(l.map((q) => q[2]))]; }, a = g(0.9, 0.35), b = g(0.6, 0.45, 2); ok('Zenon: dobry rozmówca przeprowadza BTN-a w minutę', a[0] === 1 && a[1] < 70, `${a[1].toFixed(0)} s`); ok('Zenon: przeciętny też, nawet gdy Zenon jest już czujny', b[0] > 0.95 && b[1] > a[1], `${b[1].toFixed(0)} s`);
  let wp = 0; for (let s = 0; s < 60; s++) { const Z = new Zagadywanie({ los: ziarno(s) }); for (let t = 0; t < 200 && !Z.koniec; t += 0.05) Z.krok(0.05, t % 9 > 4); if (Z.koniec !== 'przeszedl' || Z.wpadki) wp++; } ok('Zenon: puszczanie BTN-a na ślepo się mści', wp > 30, `${wp} z 60`); }

// ---------- ściana ----------
const wspin = (seed, wolno) => {
  const r = ziarno(seed), S = new Wspinaczka({ lista: chwyty(ziarno(8)), los: r }); let t = 0, cel = null, mysl = 0, stoi = 0; const inna = () => { stoi = 0; cel = null; S.wybierz(KONCZYNY[floor(r() * 4)]); };
  while (t < 600 && S.stan !== 'szczyt') {
    const dt = 1 / 60, we = { x: 0, y: 0 }; t += dt; if (S.stan === 'spada') { if (S.wisi > 0.5) S.poOdpadnieciu(); S.krok(dt); continue; } mysl -= dt; const wolna = S.k[S.akt].wolna, czeka = !wolna && ((S.okno && S.okno.t > 1) || S.wiatr);
    if (!czeka && mysl < 0) { const zm = max(S.zm.LR, S.zm.PR); if (S.odp || (zm > 0.72 && !wolna && S.nogi > 0.5)) { S.odp = zm > 0.3; we.trzep = S.odp; } else {
      if (!cel || (cel.k !== S.akt && (wolna || S.k[cel.k].h === cel.h))) { let c = S.rada(); if (!c || (c.e < 0.25 && !wolna)) { const l = KONCZYNY.map((k) => ({ k, c: S.rada(k) })).filter((q) => q.c).sort((a, b) => b.c.e - a.c.e); if (l[0] && !wolna) { S.wybierz(l[0].k); c = l[0].c; } } cel = c ? { ...c, k: S.akt } : null; }
      if (cel) { const a = S.k[S.akt], dx = cel.u - (a.cu ?? a.u), dy = cel.v - (a.cv ?? a.v), d = hypot(dx, dy); if (hypot(cel.u - a.u, cel.v - a.v) < 0.07 && a.wolna) { we.chwyc = true; cel = null; mysl = 0.12 * wolno; stoi = 0; } else { stoi += dt; if (d > 0.01) { const m = max(0.25, min(1, d * 8)); we.x = (dx / d) * m; we.y = (dy / d) * m; if (stoi > 2.5) inna(); } else if (stoi > 1.5) inna(); } } } }
    S.krok(dt, we);
  }
  return { szczyt: S.stan === 'szczyt', t, odp: S.odpadl };
};
{ const l = []; for (let s = 1; s <= 4; s++) for (const w of [1, 5]) l.push(wspin(s, w)); ok('BTN dochodzi na szczyt, także powolny gracz', l.every((q) => q.szczyt), `średnio ${sr(l.map((q) => q.t)).toFixed(0)} s, odpadnięć ${l.reduce((a, q) => a + q.odp, 0)}`); }

// ---------- piętro ----------
{ let b = 0; for (let s = 0; s < 300; s++) { const p = new Pietro({ los: ziarno(s) }), q = p.D[p.cel]; if (p.D.filter((d) => d.swiatlo === q.swiatlo && d.klamka === q.klamka && d.prog === q.prog).length !== 1) b++; } ok('trzy wskazówki zawsze wskazują jeden pokój', !b); }

// ---------- radiowęzeł ----------
const goni = (s, um) => { const r = ziarno(s), g = new Gonitwa({ los: ziarno(s + 9) }); let c = 0; while (!g.koniec && g.t < 300) { g.krok(0.05); if ((c -= 0.05) < 0 && g.cisza <= 0) { c = um > 0.5 ? 0.8 : 2; const n = g.L.filter((q) => q.stan === 'goni').sort((a, b) => abs(a.p - g.b) - abs(b.p - g.b))[0]; let i = g.opcje.findIndex((o) => o.typ === n?.lubi); if (r() > um) i = floor(r() * 3); if (n && (abs(n.p - g.b) < 9 || um < 0.5) && i >= 0) g.nadaj(i); } if (g.winda === 'naprawia' && r() < um * 0.1) g.bezpiecznik(); } return g.koniec === 'dach'; };
{ const g = (um) => { let n = 0; for (let s = 0; s < 150; s++) n += goni(s, um); return n / 150; }, a = g(0.95), b = g(0); ok('radiowęzeł: komunikaty pomagają', a > 0.85 && b < 0.5, `dobrze dobrane ${(a * 100).toFixed(0)}%, byle jakie ${(b * 100).toFixed(0)}%`); }

// ---------- wózek ----------
const jedz = (s, um) => { const T = trasa(ziarno(s)), w = new Wozek({ T }); while (!w.koniec && w.t < 120) { const p = T.R.find((o) => o.s > w.s && o.s < w.s + 9 && !o.trafiony), cel = max(-1.1, min(1.1, p ? (p.x > 0 ? p.x - 1.05 : p.x + 1.05) : 0)), k = naTrasie(T, w.s).k; w.krok(1 / 60, um ? { skret: max(-1, min(1, (cel - w.x) * 2.2 - w.vx * 0.5 + k * w.v * w.v * 0.05)), balans: w.p > 0.22 ? -1 : w.p < -0.22 ? 1 : 0, sprint: false } : {}); } return w.koniec === 'uciekli'; };
{ const g = (um) => { let n = 0; for (let s = 0; s < 80; s++) n += jedz(s, um); return n / 80; }, a = g(1), b = g(0); ok('wózek: kto kieruje i balansuje, ucieka', a > 0.95 && b < 0.5, `${(a * 100).toFixed(0)}%, bez rąk ${(b * 100).toFixed(0)}%`); }

// ---------- teksty ----------
{ const l = [], idz = (v) => { if (!v || typeof v !== 'object') return; if (v.tekst && v.nr) l.push(v); for (const q of Object.values(v)) idz(q); }; idz({ ...K }); const nr = l.map((q) => q.nr); ok('każda kwestia ma własny numer i znaną osobę', new Set(nr).size === nr.length && l.every((q) => q.kto === 'O' || K.IMIE[q.kto]), `${nr.length} kwestii, ${l.reduce((s, q) => s + q.tekst.length, 0)} znaków`); ok('w tekstach nie ma prawdziwych nazw', !l.some((q) => /marriot|banot|\bbnt\b/i.test(q.tekst))); ok('w każdym temacie Zenona są trzy odpowiedzi, a następny temat istnieje', Object.values(K.TEMATY).every((q) => q.o.length === 3 && q.z.length === 3 && q.z.every(([, n]) => !n || K.TEMATY[n]))); }

// ---------- miejsce ----------
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city);
{ const m = { BTN: P.BTN_CZEKA, 'rozmowa z BTN-em': P.ROZMOWA_B, Zenon: P.ZENON, 'rozmowa z Zenonem': P.ROZMOWA_Z, wyjście: P.WYJSCIE, ...Object.fromEntries(P.ZASLONY.map((r, i) => [`wózek ${i}`, [P.F_ZASLONY, r]])), ...Object.fromEntries(Object.entries(P.FINAL).map(([k, v]) => [`finał ${k}`, v])) }, l = [...Object.entries(m).map(([k, v]) => [k, ...P.zWejscia(...v)]), ['drzwi', ...P.DRZWI_G], ['lornetka', ...P.LORNETKA], ['start', ...P.startMariola().slice(0, 2)]], bad = l.filter(([, x, z]) => w.hits(x, z, 0, 0.28, 1.7)); ok('miejsca przed hotelem są wolne', !bad.length, bad.map((q) => q[0]).join(', '));
  const bieg = []; for (let r = KRYJOWKI.at(-1); r <= KRYJOWKI[0]; r += 0.25) if (w.hits(...P.zWejscia(P.F_BIEG, r), 0, 0.2, 1.7)) bieg.push(r); ok('BTN ma wolną drogę między kryjówkami', !bieg.length, bieg.join(' ')); const F = Object.values(P.FINAL); let d = 9; F.forEach((a, i) => F.forEach((b, j) => { if (i < j) d = min(d, hypot(a[0] - b[0], a[1] - b[1])); })); ok('w finale nikt nie wchodzi na drugiego', d > 0.7, `najbliżej ${d.toFixed(2)} m`);
  const dach = Object.entries(P.DACH).filter(([, [x, z]]) => abs(w.floor(x, z, P.DACH_Y + 0.3) - P.DACH_Y) > 0.15); ok('na dachu wszyscy stoją na dachu', !dach.length, dach.map(([k, [x, z]]) => `${k} ${w.floor(x, z, P.DACH_Y + 0.3).toFixed(2)}`).join(', ')); ok('każda osoba misji jest w obsadzie', ['btn', 'zenon', 'bozena', 'janusz', 'wrona', 'dariusz', 'gosc', 'spacerowiczka'].every((k) => OSOBY.some((q) => q.id === STALI[k]))); }
console.log(zle ? `błędów: ${zle}` : 'wszystko w porządku'); process.exit(zle ? 1 : 0);
