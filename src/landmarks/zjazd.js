// Zjazd pod obeliskiem przy Pałacu: droga między dwiema ścianami schodzi z placu ok. 8 m w dół do tunelu pod teatrem i muzeum (OSM: w1186504681 `cutting=yes`, wjazd n11020001621, mur w953602884). Wysokości i linie: ../geo/wzgorze.js, rysowanie ścian: decor/zjazd.js,
// wygląd spisany z filmów (docs/referencje-filmy.md): jasne ściany z płyt, opaska z kostki, granitowy krawężnik, przejście i słupki u góry, okrągłe włazy.
import { distToSegment, inPolygon, signedArea } from '../geo/polygon.js';
import { wzgorze, gladka, ZEWN, WEWN, NISKA, ZJAZD, JEZDNIA, KORYTARZ, MUR, GORA, PLAC, DOL, BRAMA } from '../geo/wzgorze.js';
import { wlaczWzgorze } from '../obszar.js';
import { PROP } from '../data/props.js';
import { LINE } from '../data/markings.js';

const cm = (v) => Math.round(v * 100), doLinii = (x, z, L) => { let d = 1e9; for (let i = 1; i < L.length; i++) d = Math.min(d, distToSegment(x, z, ...L[i - 1], ...L[i])); return d; };
export const NISKI = { h: 0.5, w: 0.5 }; // murek przy ścieżce na zachód od zjazdu
export const KONCE = [[WEWN[0], 0.62]]; // zaokrąglony koniec ściany: środek i promień
export const NADPROZE = 4.85, GLEB = 3.25; // prześwit pod progiem stropu i odległość lica portalu od uskoku terenu
export const PORTAL = { pas: -0.75, tunel: 16 }; // spód pasa płyt nad otworem i długość widocznego tunelu
const pierscien = (r) => (signedArea(r) > 0 ? r : r.slice().reverse());

export function zbudujZjazd(city) {
  const t = city.tiles['0,-2'], s = city.tiles['0,-1']; if (!t || !s || !t.roads.some((r) => r.p[0] === 4565 && r.p[1] === -19973)) return; const T = wzgorze(); wlaczWzgorze(T);
  const stary = (f) => { let n = 0; for (let i = 0; i < f.p.length; i += 2) { const x = f.p[i] / 100, z = f.p[i + 1] / 100; if (doLinii(x, z, ZEWN) < 1.6 || doLinii(x, z, WEWN) < 1.6 || doLinii(x, z, NISKA) < 1.6) n++; } return n > (f.p.length / 2) * 0.6; };
  const w = (x, z) => inPolygon(x, z, [KORYTARZ]) || doLinii(x, z, ZJAZD.slice(0, 3)) < 5.6 || Math.hypot(x - BRAMA.x, z - BRAMA.z) < 8; // stary koniec drogi, teraz nad tunelem
  for (const q of [t, s]) {
    q.fences = q.fences.filter((f) => f.k !== 'w' || !stary(f));
    // Stare krawężniki czterometrowej drogi: zostają tylko kawałki poza zjazdem.
    q.kerbs = (q.kerbs ?? []).flatMap((f) => { let X = 0, Z = 0, run = [], any = false; const out = [], zamknij = () => { if (run.length > 1) { let px = 0, pz = 0; out.push([f[0], ...run.flatMap(([x, z, h, k]) => { const o = [x - px, z - pz, h, k]; px = x; pz = z; return o; })]); } run = []; }; for (let i = 1; i < f.length; i += 4) { X += f[i]; Z += f[i + 1]; if (w(X / 100, Z / 100)) { any = true; zamknij(); } else run.push([X, Z, f[i + 2], f[i + 3]]); } if (!any) return [f]; zamknij(); return out; });
    for (const [k, n] of [['fills', 6]]) if (q[k]) { const o = []; for (let i = 0; i < q[k].length; i += n) if (!w(q[k][i] / 100, q[k][i + 1] / 100)) o.push(...q[k].slice(i, i + n)); q[k] = o; }
    { const o = []; for (let i = 0; i < q.trees.length; i += 2) if (!w(q.trees[i] / 100, q.trees[i + 1] / 100)) o.push(q.trees[i], q.trees[i + 1]); q.trees = o; } // drzewo stało na wyjeździe
    q.fillers = (q.fillers ?? []).filter((f) => !w(f[0] / 100, f[1] / 100)); if (q.covers) { const o = []; for (let i = 0; i < q.covers.length; i += 4) if (!w(q.covers[i + 1] / 100, q.covers[i + 2] / 100)) o.push(...q.covers.slice(i, i + 4)); q.covers = o; }
  }
  const os = gladka(ZJAZD, 1.5), plaska = (L) => L.flatMap(([x, z]) => [cm(x), cm(z)]);
  Object.assign(t.roads.find((r) => r.p[0] === 4565 && r.p[1] === -19973), { w: cm(JEZDNIA), p: plaska([...os.slice(0, -3), os.at(-1)]), f: 3 });
  // Ostatni odcinek jest dłuższy niż pół szerokości drogi, bo okrągłe złącza odcinków wystawałyby na plac nad tunelem.
  const dojazd = s.roads.find((r) => r.p.at(-2) === 4565 && r.p.at(-1) === -19973); if (dojazd) dojazd.p.splice(-2, 2, cm(ZJAZD[0][0]), cm(ZJAZD[0][1]));
  t.areas.push({ k: 'plaza', r: [KORYTARZ.flatMap(([x, z]) => [cm(x), cm(z)])] });
  // Krawężniki: od strony zewnętrznej wysoki, granitowy, od wewnętrznej zwykły; na obu końcach wtopione.
  const n = os.length - 1, linia = (d, h, a, b) => os.slice(a, b).map(([x, z, nx, nz], i, l) => [cm(x + nx * d), cm(z + nz * d), i < 1 || i > l.length - 2 ? 2 : h, 2]), zapis = (L) => { let px = 0, pz = 0; return [1, ...L.flatMap(([x, z, h, k]) => { const o = [x - px, z - pz, h, k]; px = x; pz = z; return o; })]; };
  (t.kerbs ??= []).push(zapis(linia(JEZDNIA / 2, 12, 2, n)), zapis(linia(-JEZDNIA / 2, 17, 2, n).reverse()));
  (t.paint ??= []).push([LINE.DOUBLE, ...plaska(os.slice(4, n - 2))]);
  for (const [k, d] of [[17, -2.6], [19, -2.9], [21, -2.5], [26, 1.3], [36, -1.2]]) { const [x, z, nx, nz] = os[k]; (t.covers ??= []).push(1, cm(x + nx * d), cm(z + nz * d), Math.round(1000 * k)); (t.gole ??= []).push(cm(x + nx * d), cm(z + nz * d)); } // trzy przy ścianie zewnętrznej, jeden na środku, jeden bliżej portalu; bez łat asfaltu
  // Przejście dla pieszych na wylocie: pasy w poprzek zjazdu, po bokach słupki z kulą.
  { const [x, z, nx, nz] = os[1], a = Math.atan2(nz, nx); for (let d = -3.6; d <= 3.7; d += 1) (t.zebra ??= []).push(cm(x + nx * d), cm(z + nz * d), Math.round(a * 1000)); for (const d of [-7.6, -6, -4.9, 4.9, 6]) for (const u of [-2.4, 2.4]) (s.props ??= []).push(PROP.BOLLARD, cm(x + nx * d - nz * u), cm(z + nz * d + nx * u), 0, 0); }
  // Ściany dla kolizji: dwie połowy grubości, każda z wysokością liczoną od gruntu po swojej stronie, bo po jednej stronie ściany jest plac, a po drugiej dół.
  const b = (city.solids ??= []), mur = (L, polowa, gora) => { const p = gladka(L, 2.6); for (let i = 1; i < p.length; i++) for (const k of [-1, 1]) { const at = ([x, z, nx, nz], d) => [x + nx * d * k, z + nz * d * k], [A, B] = [p[i - 1], p[i]], h = [A, B].map((q) => gora(...at(q, polowa)) - T.y(...at(q, polowa))); b.push({ id: 'mur zjazdu', y0: 0, y1: Math.min(...h), rings: [pierscien([at(A, 0), at(B, 0), at(B, polowa), at(A, polowa)])] }); } };
  mur(ZEWN, MUR / 2, () => PLAC + GORA); mur(WEWN, MUR / 2, () => PLAC + GORA); mur(NISKA, NISKI.w / 2, (x, z) => szczytNiskiej(x, z));
  // Portal: krata, nad nią strop, a od strony placu murek. Uskok terenu leży tuż za kratą.
  { const at = (a, n) => [BRAMA.x + BRAMA.a[0] * a + BRAMA.n[0] * n, BRAMA.z + BRAMA.a[1] * a + BRAMA.n[1] * n], W = BRAMA.w, box = (n0, n1, y0, y1) => b.push({ id: 'portal tunelu', y0, y1, rings: [pierscien([at(-W, n0), at(W, n0), at(W, n1), at(-W, n1)])] }), H = PLAC + GORA - DOL; box(0.1, 0.4, 0, H); box(0.4, GLEB, NADPROZE, H); box(-0.4, -0.1, 0, GORA); }
  for (const [[x, z], r] of KONCE) b.push({ id: 'mur zjazdu', y0: 0, y1: PLAC + GORA - Math.max(...[0, 1, 2, 3].map((k) => T.y(x + [r, 0, -r, 0][k], z + [0, r, 0, -r][k]))), rings: [pierscien(Array.from({ length: 10 }, (_, k) => [x + Math.cos((k / 5) * Math.PI) * r, z + Math.sin((k / 5) * Math.PI) * r]))] });
}
// Wierzch niskiego murka: pół metra nad ścieżką po jego południowej stronie.
export function szczytNiskiej(x, z) { return wzgorze().y(x + 0.12, z + 0.7) + NISKI.h; }
