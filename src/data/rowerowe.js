// Oznakowanie dróg rowerowych: rower (P-23), strzałka na wprost (P-8a mini) i pasy dla pieszych (P-10). Tylko rozmieszczenie, bez three.js; rysuje world/markings.js.
// Wymiary i miejsca: Dz.U. 2015 poz. 1314, pkt 5.2.9.1 (rower 2,00 × 1,10 m, mini 1,30 × 0,715 m; na początku drogi i za każdym skrzyżowaniem, na dwukierunkowej osobno dla każdego kierunku po prawej).
// Liczone przy wczytaniu gry, po landmarkach. Wynik: tile.rowerowe, szóstki [typ, x, z (cm), kąt·1000, p, q]; znak należy do jednego kafla, więc nie dzieli go granica.
import { boxGrid } from '../geo/grid.js';
import { PROP } from './props.js';
import { JEDEN, PASY } from './rowerowe-osm.js';

export const ZNAK = { ROWER: 0, STRZALKA: 1, PASY: 2 }; // p, q: skala·1000 roweru i strzałki; długość pasów i szerokość drogi w cm
export const ROWER = [2, 1.1], MINI = 0.65, STRZALKA = [4, 0.72], PASEK = 0.3; // [długość, szerokość] w metrach przy skali 1; pasy 0,3 m co 0,3 m
const CO = 60, RAZEM = 5; // najdalej co tyle metrów rower; pasy łączone, gdy ciągi pieszych są bliżej siebie
const ODSTEP = [7, 7, 16, 30], ZEBRA = 14; // odstęp pasów według rangi: przedłużenie zebry, pasy z OSM, przystanek lub metro, alejka; do tylu metrów od zebry chodnik jest jej przedłużeniem
const KRATA = [[0.5, 0.34], [1.5, 1.5], [1.2, 0.6], [0.22, 0.22], null, [0.95, 0.62], [0.3, 2.6]]; // włazy i kratki jak COVER_SIZE w ground.js

// Osie białych pasów w poprzek drogi o szerokości w.
export const paski = (w) => { const n = Math.max(1, Math.floor((w - 0.16 + PASEK) / (2 * PASEK))); return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 2 * PASEK); };

const metry = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
const pary = (f, L) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([Math.max(0, f[i] / 100), Math.min(L, f[i + 1] / 100)]); return o; };
const reszta = (P, L) => { const o = []; let s = 0; for (const [a, b] of [...P].sort((p, q) => p[0] - q[0])) { if (a > s) o.push([s, a]); s = Math.max(s, b); } if (s < L) o.push([s, L]); return o; };
const klucz = (p) => Math.round(p[0] * 100) * 1e7 + Math.round(p[1] * 100), dal = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ramka = (q) => { const x = Math.abs(q.c) * q.l + Math.abs(q.s) * q.w, z = Math.abs(q.s) * q.l + Math.abs(q.c) * q.w; return [q.x - x, q.z - z, q.x + x, q.z + z]; }; // prostokąt: środek, kierunek, pół długości, pół szerokości
const wRamce = (q, x, z, m) => { const dx = x - q.x, dz = z - q.z; return Math.abs(dx * q.c + dz * q.s) < q.l + m && Math.abs(dz * q.c - dx * q.s) < q.w + m; };
const odcinek = (a, b, w, e = 0, more) => { const L = dal(a, b) || 1e-6; return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, c: (b[0] - a[0]) / L, s: (b[1] - a[1]) / L, l: L / 2 + e, w, ...more }; };

export function rowerowe(city, { jeden = JEDEN, pasy = PASY } = {}) {
  const T = city.tileSize, tiles = Object.values(city.tiles), drogi = [], znaki = []; for (const t of tiles) t.rowerowe = [];
  const jedno = new Map(jeden.map((q) => [q.slice(0, 4).join(), q[4]]));
  for (const t of tiles) for (const w of t.paths) if (w.k === 'c') {
    const p = metry(w.p).filter((q, i, l) => !i || dal(q, l[i - 1]) > 0.005), at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + dal(p[i - 1], p[i])); const L = at.at(-1); if (p.length < 2) continue;
    const czerwone = pary(w.r ?? [], L); drogi.push({ t, p, at, L, h: w.w / 200, x: !!w.x, czerwone, szare: w.x ? reszta(czerwone, L) : w.e ? pary(w.e, L) : [[0, L]], jeden: jedno.get([w.p[0], w.p[1], w.p.at(-2), w.p.at(-1)].join()) ?? 0 });
  }
  if (!drogi.length) return znaki;
  // Pola 8 m w pobliżu dróg rowerowych (bit 1) i do 50 m od styku z chodnikiem (bit 2): resztę miasta pomijamy.
  const B = 8, X0 = Math.floor((Math.min(...drogi.map((d) => Math.min(...d.p.map((q) => q[0])))) - 80) / B), Z0 = Math.floor((Math.min(...drogi.map((d) => Math.min(...d.p.map((q) => q[1])))) - 80) / B), X1 = Math.ceil((Math.max(...drogi.map((d) => Math.max(...d.p.map((q) => q[0])))) + 80) / B), Z1 = Math.ceil((Math.max(...drogi.map((d) => Math.max(...d.p.map((q) => q[1])))) + 80) / B), N = X1 - X0 + 1;
  const pola = new Uint8Array(N * (Z1 - Z0 + 1)), pole = (x, z) => { const i = Math.floor(x / B), j = Math.floor(z / B); return i < X0 || i > X1 || j < Z0 || j > Z1 ? 0 : pola[(j - Z0) * N + i - X0]; }, blisko = (x, z) => pole(x, z) & 1;
  const zaznacz = (x, z, r, bit) => { const i = Math.floor(x / B), j = Math.floor(z / B); for (let v = Math.max(Z0, j - r); v <= Math.min(Z1, j + r); v++) for (let u = Math.max(X0, i - r); u <= Math.min(X1, i + r); u++) pola[(v - Z0) * N + u - X0] |= bit; };
  for (const d of drogi) for (let i = 1; i < d.p.length; i++) { const [a, b] = [d.p[i - 1], d.p[i]], n = Math.ceil(dal(a, b) / 7); for (let k = 0; k <= n; k++) zaznacz(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, 1, 1); }

  // ---------- gdzie jest szary asfalt, a gdzie coś na nim leży ----------
  const wycinek = (d, a, b) => { const o = []; for (let i = 1; i < d.p.length; i++) { const L = d.at[i] - d.at[i - 1], u = Math.max(a, d.at[i - 1]) - d.at[i - 1], v = Math.min(b, d.at[i]) - d.at[i - 1]; if (v - u < 0.01) continue; const P = d.p[i - 1], Q = d.p[i], w = (t) => [P[0] + ((Q[0] - P[0]) * t) / L, P[1] + ((Q[1] - P[1]) * t) / L]; o.push([w(u), w(v)]); } return o; };
  const asfalt = [], zle = [];
  for (const d of drogi) {
    for (const [a, b] of d.szare) { const o = wycinek(d, a, b); o.forEach(([p, q], i) => asfalt.push(odcinek(p, q, d.h, 0, { f0: i === 0 && (d.x || a > 0.05), f1: i === o.length - 1 && (d.x || b < d.L - 0.05) }))); } // f0, f1: płaski koniec, jak w cycleway() w ground.js
    for (const [a, b] of d.czerwone) for (const [p, q] of wycinek(d, a, b)) zle.push(odcinek(p, q, d.h + 0.28, 0.15));
  }
  for (const t of tiles) {
    for (const r of t.rails) { const p = metry(r); for (let i = 1; i < p.length; i++) zle.push(odcinek(p[i - 1], p[i], 1.45, 0.2)); }
    for (const f of t.kerbs ?? []) { let x = 0, z = 0, bylo = 0; for (let i = 1; i < f.length; i += 4) { const px = x, pz = z; x += f[i]; z += f[i + 1]; const jest = blisko(x / 100, z / 100); if (i > 1 && (bylo || jest)) zle.push(odcinek([px / 100, pz / 100], [x / 100, z / 100], 0.65, 0.3)); bylo = jest; } } // kamień i spadek za nim
    for (const [l, w] of [[t.tact, 0.42], [t.guide, 0.32]]) for (let i = 0; i < (l?.length ?? 0); i += 4) if (blisko(l[i] / 100, l[i + 1] / 100)) zle.push({ x: l[i] / 100, z: l[i + 1] / 100, c: Math.cos(l[i + 2] / 1000), s: Math.sin(l[i + 2] / 1000), l: l[i + 3] / 200, w });
    const k = t.covers ?? []; for (let i = 0; i < k.length; i += 4) if (KRATA[k[i]] && blisko(k[i + 1] / 100, k[i + 2] / 100)) zle.push({ x: k[i + 1] / 100, z: k[i + 2] / 100, c: Math.cos(k[i + 3] / 1000), s: Math.sin(k[i + 3] / 1000), l: KRATA[k[i]][0] / 2, w: KRATA[k[i]][1] / 2, wlaz: true });
  }
  const A = boxGrid(asfalt, ramka, 2.5, 12), Z = boxGrid(zle, ramka, 0.5, 6);
  const naAsfalcie = (x, z, m) => { for (const q of A.at(x, z)) { const dx = x - q.x, dz = z - q.z, u = dx * q.c + dz * q.s, v = dz * q.c - dx * q.s, o = Math.abs(u) - q.l; if (o <= 0 ? Math.abs(v) < q.w - m : !(u < 0 ? q.f0 : q.f1) && Math.hypot(o, v) < q.w - m) return true; } return false; };
  const czysto = (x, z, znak) => { for (const q of Z.at(x, z)) if ((znak || !q.wlaz) && wRamce(q, x, z, znak ? 0.05 : 0)) return false; return true; };

  // ---------- ciągi: odcinki OSM połączone tam, gdzie spotykają się tylko dwa ----------
  const wezly = new Map(), wezel = (p) => { const k = klucz(p); let w = wezly.get(k); if (!w) wezly.set(k, (w = { konce: [], ramiona: 0, h: 0 })); return w; };
  for (const d of drogi) d.p.forEach((p, i) => { const w = wezel(p), e = i === 0 ? 0 : i === d.p.length - 1 ? 1 : -1; if (e >= 0) w.konce.push({ d, e }); w.ramiona += e >= 0 ? 1 : 2; w.h = Math.max(w.h, d.h); });
  const uzyte = new Set(), ciagi = [], dalej = (d, e) => { const w = wezel(e ? d.p.at(-1) : d.p[0]); if (w.ramiona !== 2 || w.konce.length !== 2) return null; const q = w.konce.find((k) => k.d !== d); return q && !uzyte.has(q.d) ? q : null; };
  for (const d of drogi) {
    if (uzyte.has(d)) continue; uzyte.add(d); const l = [{ d, k: 1 }]; let q;
    while ((q = dalej(l.at(-1).d, l.at(-1).k > 0 ? 1 : 0))) { uzyte.add(q.d); l.push({ d: q.d, k: q.e ? -1 : 1 }); }
    while ((q = dalej(l[0].d, l[0].k > 0 ? 0 : 1))) { uzyte.add(q.d); l.unshift({ d: q.d, k: q.e ? 1 : -1 }); }
    const S = { l, V: [], at: [], L: 0, przerwy: [], pasy: [], rowery: [] };
    for (const c of l) { const { d, k } = c, n = d.p.length; c.s0 = S.L; for (let i = 0; i < n; i++) { const j = k > 0 ? i : n - 1 - i; if (i || !S.V.length) { S.V.push(d.p[j]); S.at.push(c.s0 + (k > 0 ? d.at[j] : d.L - d.at[j])); } } S.L += d.L; c.s1 = S.L; for (const [a, b] of reszta(d.szare, d.L)) S.przerwy.push(k > 0 ? [c.s0 + a, c.s0 + b, 1] : [c.s1 - b, c.s1 - a, 1]); }
    S.V.forEach((p, i) => { const w = wezel(p); if (w.ramiona > 2) S.przerwy.push([S.at[i] - w.h - 0.4, S.at[i] + w.h + 0.4, 1]); }); ciagi.push(S);
  }
  const punkt = (S, s) => { let i = 1; while (i < S.at.length - 1 && S.at[i] < s) i++; const P = S.V[i - 1], Q = S.V[i], t = (s - S.at[i - 1]) / (S.at[i] - S.at[i - 1] || 1); return [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]; };
  const czesc = (S, s) => S.l.find((c) => s <= c.s1) ?? S.l.at(-1);
  // Prostokąt na ciągu wokół s, w osiach cięciwy; kierunek d, przesunięcie w prawo od kierunku jazdy.
  const kadr = (S, s, len, w, d = 1, off = 0) => { const P = punkt(S, s - (d * len) / 2), Q = punkt(S, s + (d * len) / 2), q = odcinek(P, Q, w / 2); q.l = len / 2; q.x -= q.s * off; q.z += q.c * off; return q; };
  const stoi = [], wolny = (q, nu, m, znak, vs) => { // siatka punktów prostokąta, najpierw jego końce
    const obok = stoi.filter((o) => Math.abs(o.x - q.x) < 7 && Math.abs(o.z - q.z) < 7);
    for (let j = 0; j <= nu; j++) { const i = j % 2 ? nu - (j >> 1) : j >> 1, u = (i / nu - 0.5) * 2 * q.l; for (const v of vs) { const x = q.x + u * q.c - v * q.s, z = q.z + u * q.s + v * q.c; if (obok.some((o) => wRamce(o, x, z, 0.4)) || !naAsfalcie(x, z, m) || !czysto(x, z, znak)) return false; } } return true;
  };
  const zapisz = (S, s, typ, q, p, r) => { q.typ = typ; stoi.push(q); const x = Math.round(q.x * 100), z = Math.round(q.z * 100), a = Math.round(Math.atan2(q.s, q.c) * 1000), t = city.tiles[`${Math.floor(x / 100 / T)},${Math.floor(z / 100 / T)}`] ?? czesc(S, s).d.t; t.rowerowe.push(typ, x, z, a, p, r); const e = { typ, x: x / 100, z: z / 100, a: a / 1000, p, q: r, S, s }; znaki.push(e); return e; };

  // ---------- pasy dla pieszych ----------
  const osie = ciagi.flatMap((S) => S.V.slice(1).map((q, i) => ({ S, a: S.V[i], b: q, s: S.at[i] }))), O = boxGrid(osie, ({ a, b }) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])], 1, 8), styk = new Map(), stopy = [];
  for (const t of tiles) {
    for (let i = 0; i < (t.props?.length ?? 0); i += 5) if (t.props[i] === PROP.SHELTER || t.props[i] === PROP.METRO || t.props[i] === PROP.UNDERPASS) stopy.push([t.props[i + 1] / 100, t.props[i + 2] / 100]);
    for (const w of t.paths) if (w.k === 'f') { const f = w.p; for (let i = 2; i < f.length; i += 2) {
      const ax = f[i - 2] / 100, az = f[i - 1] / 100, vx = f[i] / 100 - ax, vz = f[i + 1] / 100 - az, M = Math.hypot(vx, vz), n = Math.ceil(M / 3); if (M < 0.01) continue; let near = null;
      for (let k = 0; k <= n; k++) { const x = ax + (vx * k) / n, z = az + (vz * k) / n; if (blisko(x, z)) for (const o of O.at(x, z)) (near ??= new Set()).add(o); } if (!near) continue; const a = [ax, az], b = [ax + vx, az + vz];
      for (const o of near) { const ux = o.b[0] - o.a[0], uz = o.b[1] - o.a[1], det = ux * vz - uz * vx, sin = Math.abs(det) / (Math.hypot(ux, uz) * M); if (sin < 0.77) continue; const e = 0.005, t1 = ((o.a[0] - a[0]) * -vz + (o.a[1] - a[1]) * vx) / det, u = ((o.a[0] - a[0]) * -uz + (o.a[1] - a[1]) * ux) / det; if (t1 < -e || t1 > 1 + e || u < -e || u > 1 + e) continue;
        const s = o.s + t1 * Math.hypot(ux, uz), k = `${ciagi.indexOf(o.S)},${Math.round(s * 2)}`, h = styk.get(k), P = [o.a[0] + ux * t1, o.a[1] + uz * t1]; if (h) { h.sin = Math.max(h.sin, sin); h.x ||= !!w.x; } else styk.set(k, { S: o.S, s, sin, x: !!w.x, P, a, b }); }
    } }
  }
  // Sieć chodników wokół styków: dokąd prowadzi każda strona przejścia (zebra, przystanek, dalszy chodnik) do 20 m drogi.
  for (const h of styk.values()) zaznacz(...h.P, 6, 2);
  const G = new Map(), krok = (k, e) => { const l = G.get(k); if (l) l.push(e); else G.set(k, [e]); };
  for (const t of tiles) for (const w of t.paths) if (w.k === 'f') { const f = w.p; let bylo = pole(f[0] / 100, f[1] / 100) & 2; for (let i = 2; i < f.length; i += 2) { const jest = pole(f[i] / 100, f[i + 1] / 100) & 2; if (bylo || jest) { const a = [f[i - 2] / 100, f[i - 1] / 100], b = [f[i] / 100, f[i + 1] / 100], L = dal(a, b), ka = klucz(a), kb = klucz(b), x = !!w.x; if (L > 0.01) { krok(ka, { k: kb, p: b, L, x }); krok(kb, { k: ka, p: a, L, x }); } } bylo = jest; } }
  const obejdz = (P, e, zakaz) => { const D = new Map([[e.k, e.L]]), Q = [[e.L, e.k, e.p]]; let zebra = 99, daleko = 0, stop = 99; while (Q.length) { let m = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[m][0]) m = i; const [d, k, p] = Q.splice(m, 1)[0]; if (d > D.get(k)) continue; daleko = Math.max(daleko, dal(p, P)); if (d < 20) for (const q of stopy) stop = Math.min(stop, d + dal(p, q)); if (d > 20) continue; for (const f of G.get(k) ?? []) { if (f.k === zakaz) continue; if (f.x) zebra = Math.min(zebra, d); const n = d + f.L; if (n < (D.get(f.k) ?? 1e9)) { D.set(f.k, n); Q.push([n, f.k, f.p]); } } } return { zebra, daleko, stop }; };
  const chetni = [];
  for (const h of styk.values()) {
    const k = klucz(h.P), w = G.get(k), ramiona = w ?? [{ k: klucz(h.a), p: h.a, L: dal(h.a, h.P) }, { k: klucz(h.b), p: h.b, L: dal(h.b, h.P) }]; if (ramiona.length < 2) continue; // ścieżka kończy się na drodze rowerowej
    const boki = ramiona.map((e) => obejdz(h.P, e, w ? k : ramiona.find((q) => q !== e).k)), osm = pasy.find((q) => Math.hypot(q[0] / 100 - h.P[0], q[1] / 100 - h.P[1]) < 3)?.[2];
    h.zebra = h.x ? 0 : Math.min(...boki.map((b) => b.zebra)); h.ranga = h.zebra <= ZEBRA ? 0 : osm ? 1 : osm === 0 ? 9 : Math.min(...boki.map((b) => b.stop)) < 20 ? 2 : h.sin > 0.9 && boki.filter((b) => b.daleko > 12).length > 1 ? 3 : 9; h.osm = osm; if (h.ranga < 9) chetni.push(h);
  }
  chetni.sort((a, b) => a.ranga - b.ranga || a.zebra - b.zebra || a.s - b.s);
  for (const h of chetni) {
    const { S } = h; if (S.pasy.some((q) => Math.abs(q.s - h.s) < ODSTEP[h.ranga]) || znaki.some((q) => Math.hypot(q.x - h.P[0], q.z - h.P[1]) < Math.min(ODSTEP[h.ranga], 12))) continue;
    let a = h.s, b = h.s; if (h.ranga < 2) for (const q of chetni) if (q.S === S && q.ranga < 2 && Math.abs(q.s - h.s) < RAZEM) { a = Math.min(a, q.s); b = Math.max(b, q.s); } // bliskie ciągi pieszych dostają wspólne pasy
    const chce = h.ranga ? 3 : 4, mid = (a + b) / 2, waska = czesc(S, mid).d.h < 0.9; let best = null;
    for (const len of [Math.min(waska ? 4 : 6, chce + b - a), 4, 3, 2.5]) for (let i = 0; i <= 12; i++) { const s = mid + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5, koszt = Math.abs(s - mid) + (chce + b - a - len) * 0.6; if (len > chce + b - a + 0.01 || (best && koszt >= best.koszt) || s - len / 2 < 0.2 || s + len / 2 > S.L - 0.2 || S.przerwy.some((p) => s + len / 2 > p[0] - 0.1 && s - len / 2 < p[1] + 0.1)) continue; const w = czesc(S, s).d.h * 2, q = kadr(S, s, len, w), o = paski(w).flatMap((v) => [v - PASEK / 2, v + PASEK / 2]); if (wolny(q, 8, 0.03, false, o)) best = { koszt, s, len, w, q }; }
    if (!best) continue; const e = zapisz(S, best.s, ZNAK.PASY, best.q, Math.round(best.len * 100), Math.round(best.w * 100)); Object.assign(e, { ranga: h.ranga, osm: h.osm, zebra: h.zebra }); S.pasy.push(e);
  }

  // ---------- rowery i strzałki ----------
  const rower = (S, s, d) => { // null, gdy znak się nie mieści albo wypada na zakręcie
    const { d: D, k } = czesc(S, s), sam = D.jeden * k; if (sam && sam !== d) return null; const pol = sam ? 2 * D.h : D.h, duzy = pol >= ROWER[1] + 0.2, m = duzy ? 1 : MINI, len = ROWER[0] * m, w = ROWER[1] * m, off = sam ? 0 : Math.min(D.h / 2, D.h - 0.1 - w / 2);
    if ((!sam && off < 0.02) || pol < w / 2 + 0.1 || s - len / 2 < 0.1 || s + len / 2 > S.L - 0.1 || S.rowery.some((q) => Math.abs(q.s - s) < (q.d === d ? 12 : 2.6))) return null;
    const q = kadr(S, s, len, w, d, off), [x, z] = punkt(S, s); if (Math.hypot(q.x + q.s * off - x, q.z - q.c * off - z) > 0.06) return null; return wolny(q, 6, 0.05, true, [-w / 2, -w / 6, w / 6, w / 2]) ? { q, m, len, off, d } : null;
  };
  for (const S of ciagi) {
    const P = []; for (const p of S.przerwy.sort((a, b) => a[0] - b[0])) if (P.length && p[0] < P.at(-1)[1] + 0.3) P.at(-1)[1] = Math.max(P.at(-1)[1], p[1]); else P.push([...p]);
    for (const [a, b] of reszta(P, S.L)) {
      const L = b - a, od = P.some((p) => Math.abs(p[1] - a) < 0.01), po = P.some((p) => Math.abs(p[0] - b) < 0.01); if (L < (od && po ? 12 : 7)) continue; // azyl między jezdniami jest za krótki na znak
      const n = Math.max(1, Math.ceil((L - 10) / CO));
      for (const d of [1, -1]) for (let i = 0; i < n; i++) {
        const start = (d > 0 ? a : b) + d * ((i * L) / n + (i ? 0 : 1.7)); let r = null, s = start;
        for (let k = 0; k <= 28 && !r; k++) { s = start + d * k * 0.5; if (s < a + 1 || s > b - 1) break; r = rower(S, s, d); }
        if (!r) continue; const e = zapisz(S, s, ZNAK.ROWER, r.q, r.m * 1000, 0); e.d = d; S.rowery.push(e);
        if (i || L < 20 || !(d > 0 ? od : po)) continue; const sk = 0.5, len = STRZALKA[0] * sk, w = STRZALKA[1] * sk, s2 = s + d * (r.len / 2 + 0.5 + len / 2); if (s2 < a + 1.2 || s2 > b - 1.2) continue; // za wjazdem z jezdni: strzałka przed rowerem
        const q = kadr(S, s2, len, w, d, r.off); if (wolny(q, 4, 0.05, true, [-w / 2, 0, w / 2])) zapisz(S, s2, ZNAK.STRZALKA, q, sk * 1000, 0).d = d;
      }
    }
  }
  return znaki;
}
