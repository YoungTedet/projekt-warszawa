// Tor wyzwania bez three.js: którędy naprawdę jedzie deska. Linię i trudne wyzwanie przejeżdża pilot na tej samej fizyce, po kawałku na klatkę, a zwykłe wyzwanie dostaje prosty tor od startu do najbliższej krawędzi.
import { Droga, Pilot } from '../film/pilot.js';

const { hypot, sin, cos, max, min } = Math, KLATKA = 1 / 60, NARAZ = 25, PROSTO = 10;
// Generator: oddaje undefined, dopóki liczy, a na końcu { p: [[x, y, z], …], kropki: [[x, y, z], …] }. `skater(emit)` tworzy deskę, `start` to miejsce, od którego zaczyna gracz.
export function* zapisz(skater, trasa, start) {
  const p = [[start[0], 0, start[1]]], kropki = []; let s = null; const S = skater((t) => { if (t === 'pop') kropki.push([s.x, s.y, s.z]); }); s = S; const P = new Pilot(s, trasa); P.staw(); P.jedzie = true; let n = 0;
  const dodaj = () => { const [x, y, z] = p.at(-1); if (hypot(s.x - x, s.y - y, s.z - z) > 0.22) p.push([s.x, s.y, s.z]); };
  while (!P.koniec && n < 1800 && (P.nr < trasa.triki.length || s.state !== 'roll')) { s.update(P.wejscie(KLATKA), KLATKA); dodaj(); if (++n % NARAZ === 0) yield; }
  return P.gleba ? { p: [p[0], ...trasa.droga.map(([x, z]) => [x, 0, z])], kropki: trasa.triki.map((t) => { const [x, z] = P.droga.punkt(t.s); return [x, 0, z]; }) } : { p, kropki };
}
// Wyzwanie bez trasy: od startu do krawędzi przed deską i po niej do 6 m; gdy krawędzi nie ma, prosto przed siebie.
// Tory, które biegną po tym samym pasie: widać wtedy tylko ten, którego start jest bliżej gracza. Dopisuje każdemu torowi z trasą listę `obok`.
export function pasy(tory) {
  const P = tory.filter((T) => T.trasa).map((T) => { const D = new Droga(T.trasa.droga); return { T, p: Array.from({ length: Math.ceil(D.dl) }, (_, i) => D.punkt(i)) }; });
  for (const { T, p } of P) T.obok = P.filter((U) => U.T !== T && p.filter(([x, z]) => U.p.some(([a, b]) => Math.hypot(a - x, b - z) < 1.6)).length > 5).map((U) => U.T);
}
export function prosty([x, z, a], krawedzie) {
  const fx = -sin(a), fz = -cos(a); let naj = null, d = Infinity;
  for (const e of krawedzie) {
    if (e.kerb || e.y > 1.2) continue; const L = hypot(e.bx - e.ax, e.bz - e.az); if (L < 1) continue; const ux = (e.bx - e.ax) / L, uz = (e.bz - e.az) / L, zgodnie = ux * fx + uz * fz; if (Math.abs(zgodnie) < 0.85) continue;
    const k = max(0, min(L, (x + fx * 9 - e.ax) * ux + (z + fz * 9 - e.az) * uz)), px = e.ax + ux * k, pz = e.az + uz * k, przod = (px - x) * fx + (pz - z) * fz, bok = Math.abs((px - x) * fz - (pz - z) * fx); if (przod < 5 || przod > 16 || bok > 4) continue;
    const w = Math.abs(przod - 9) + bok * 1.5; if (w < d) { d = w; const g = zgodnie > 0 ? 1 : -1, dl = min(6, g > 0 ? L - k : k); naj = { w: [px, e.y, pz], do: [px + ux * g * dl, e.y, pz + uz * g * dl], przod }; }
  }
  if (!naj) return { p: [[x, 0, z], [x + fx * PROSTO, 0, z + fz * PROSTO]], kropki: [[x + fx * PROSTO, 0, z + fz * PROSTO]] };
  const [px, , pz] = naj.w, dx = px - x, dz = pz - z, D = hypot(dx, dz), t = max(0.3, 1 - 2.6 / D), wyb = [x + dx * t, 0, z + dz * t], luk = [1, 2, 3, 4, 5, 6].map((i) => { const k = i / 6; return [wyb[0] + (px - wyb[0]) * k, naj.w[1] * k + sin(k * Math.PI) * 0.35, wyb[2] + (pz - wyb[2]) * k]; });
  return { p: [[x, 0, z], wyb, ...luk, naj.do], kropki: [wyb] };
}
