// Prawdziwe kształty dachów z modeli LoD2 GUGiK (scripts/budynki/dachy-gugik.json, opis: docs/geoportal-wysokosci.md). Czyste funkcje, bez I/O.
// Bryła dostaje `da`: p = połacie [pierścienie x, z, wysokość nad ścianą], s = uskoki [x1, z1, x2, z2, góra 1, góra 2, dół 1, dół 2]; cm, x i z od pierwszego rogu bryły. `y1` staje się poziomem okapu.
import { pietra } from './skan.js';

// Ostatni krok budowania danych: podmienia dach i wysokość ścian, a w grupach z kilkoma bryłami liczy na nowo odsłonięte kawałki ścian (`w`).
export function prawdziweDachy(city, { dachy }) {
  const B = Object.values(city.tiles).flatMap((t) => t.buildings), grupy = new Map(); for (const b of B) { if (!grupy.has(b.g)) grupy.set(b.g, []); grupy.get(b.g).push(b); }
  const zmienione = [];
  for (const b of B) {
    const d = dachy[b.id]; if (!d || b.da || b.y1 !== d.z) continue; // wysokość inna niż przy liczeniu dachu: trzeba policzyć od nowa
    const G = grupy.get(b.g), razem = G.length > 1 && G.some((o) => o.w); if (razem && !zgodne(G)) continue;
    b.y1 = d.t; delete b.rs; delete b.rh; b.da = { p: d.p, s: d.s }; if (b.fl) b.fl = pietra(b.fl, (b.y1 - b.y0) / 100);
    if (razem) odslon(G); zmienione.push(b.id);
  }
  return zmienione;
}
const krawedzie = (G) => { const E = new Map(); for (const b of G) b.r.forEach((r, ri) => { const n = r.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = `${r[i * 2]},${r[i * 2 + 1]}|${r[j * 2]},${r[j * 2 + 1]}`; if (!E.has(k)) E.set(k, []); E.get(k).push({ b, k: `${ri}:${i}` }); } }); return E; };
const wytnij = (iv, a, b) => iv.flatMap(([p, q]) => (b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([m, n]) => n - m > 1)));
function licz(G) { // ta sama zasada co w normalize.js: ze ścian wspólnych zostaje to, czego nie zasłania druga bryła
  const E = krawedzie(G), W = new Map(G.map((b) => [b, {}])), gora = (b) => b.y1 - (b.rh || 0);
  for (const [k, list] of E) {
    const [p, q] = k.split('|'), facing = E.get(`${q}|${p}`) ?? [], done = [];
    for (const e of list) { let iv = [[e.b.y0, gora(e.b)]]; for (const [a, c] of done) iv = wytnij(iv, a, c); for (const f of facing) if (f.b !== e.b) iv = wytnij(iv, f.b.y0, gora(f.b)); done.push([e.b.y0, gora(e.b)]); if (iv.length !== 1 || iv[0][0] !== e.b.y0 || iv[0][1] !== gora(e.b)) W.get(e.b)[e.k] = iv.flat(); }
  }
  return W;
}
const zgodne = (G) => { const W = licz(G); return G.every((b) => { const a = W.get(b), c = b.w ?? {}, K = new Set([...Object.keys(a), ...Object.keys(c)]); return [...K].every((k) => a[k] && c[k] && a[k].length === c[k].length && a[k].every((v, i) => Math.abs(v - c[k][i]) <= 1)); }); };
const odslon = (G) => { for (const [b, w] of licz(G)) { if (Object.keys(w).length) b.w = w; else delete b.w; } };
