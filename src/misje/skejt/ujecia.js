// Ujęcia rywala jak ze skate wideo: osobno najazd, trik i odjazd, w cięciach. Bez three.js, więc każde ujęcie da się sprawdzić w teście (npm run test:skejt fizyka): czy kamera nie stoi w ścianie i czy nic nie zasłania skatera.
//  Wszystko w osiach spotu: u wzdłuż jazdy, v w bok, `bok` (±1) to wolna strona, z której patrzy kamera. Kamera zostaje po jednej stronie toru, żeby po cięciu skater nie jechał nagle w drugą stronę ekranu.
//  Nowe ujęcie = wpis w UJECIA i miejsce w MONTAZ.
const { atan2, atan, hypot, min, max, exp, sin, PI } = Math, clamp = (x, a, b) => min(b, max(a, x)), st = (r) => (r * 180) / PI;

// Kąt widzenia, przy którym skater zajmuje tę samą część kadru z każdej odległości. m: ile metrów mieści się w pionie.
const kadr = (m, d) => 2 * st(atan(m / 2 / max(0.5, d)));
// (q, s): q = { u0 wybicie, u1 lądowanie, v tor, y1 wysokość na lądowaniu, bok }, s = { u, v, y }. Zwraca miejsce kamery [u, v, y], punkt [u, v, y], na który patrzy, i kąt albo wysokość kadru w metrach.
export const UJECIA = {
  wozek: { lad: 7, f: (q, s) => ({ p: [s.u + 0.9, q.v + q.bok * 4.3, 1.15 + s.y * 0.4], c: [s.u + 0.35, s.v, s.y * 0.8 + 1.05], fov: 47 }) }, // wózek jedzie bokiem
  rybie: { lad: 11, trzesie: 1, f: (q, s) => ({ p: [s.u - 1.75, q.v + q.bok * 1.3, 0.42 + s.y * 0.6], c: [s.u + 0.55, s.v, s.y * 0.85 + 0.8], fov: 84 }) }, // filmowiec na desce, tuż za skaterem, rybie oko przy ziemi
  przodem: { lad: 11, trzesie: 1, f: (q, s) => ({ p: [s.u + 2.8, q.v + q.bok * 1.35, 0.5 + s.y * 0.6], c: [s.u - 0.1, s.v, s.y * 0.85 + 1.02], fov: 72 }) }, // jedzie przed skaterem i patrzy do tyłu
  niskie: { lad: 14, f: (q, s) => ({ p: [q.u1 + 1.6, q.v + q.bok * 2.7, 0.28], c: [s.u, s.v, s.y * 0.72 + 0.85], m: 3.1 + max(0, s.y) * 0.7, od: 26, dok: 68 }) }, // stoi przy ziemi tam, gdzie skater ląduje
  tele: { lad: 9, f: (q, s) => ({ p: [q.u1 + 11.5, q.v + q.bok * 1.5, 1.25], c: [s.u, s.v, s.y * 0.8 + 0.95], m: 3.4, od: 8, dok: 40 }) }, // długi obiektyw na wprost
  gora: { lad: 7, f: (q, s) => ({ p: [(q.u0 + q.u1) / 2 + 3.2, q.v + q.bok * 4.6, 4.1], c: [s.u, s.v, s.y + 0.75], m: 4.2, od: 30, dok: 62 }) }, // z góry, widać całą przeszkodę
  start: { lad: 8, f: (q, s) => ({ p: [q.u0 - 7.5, q.v + q.bok * 2.7, 0.35], c: [s.u, s.v, s.y + 0.9], m: 3, od: 24, dok: 66 }) }, // stoi przy rozbiegu, skater przelatuje obok
};
// Pary [najazd, trik]. Najazd kończy się cięciem tuż przed wybiciem; pary z tym samym ujęciem idą bez cięcia.
export const MONTAZ = [['tele', 'rybie'], ['start', 'niskie'], ['rybie', 'gora'], ['wozek', 'niskie'], ['start', 'przodem'], ['rybie', 'rybie'], ['tele', 'gora'], ['przodem', 'niskie'], ['start', 'wozek'], ['rybie', 'tele']];
export const CIECIE = 3.4; // tyle metrów przed wybiciem

// Kawałki przejazdu w osiach spotu. metry: ile leci od wybicia do lądowania.
export const metry = (P, t) => (t.przez ? 3.9 : !t.slizg ? 3.2 : t.na ? 11.5 : P.dlugosc);
export const kawalki = (P, l) => P.miejsca(l).map((m, i) => ({ u0: m.u, u1: m.u + metry(P, l[i]), v: m.v, bok: P.bok, glowny: !!P.glowny(l[i]) }));

// Ujęcie na spocie, na którym zjeżdża się w dół: P.grunt(u) to poziom ziemi wzdłuż jazdy. Wzory w UJECIA liczą od ziemi, a tu dochodzi jej wysokość pod kamerą i pod skaterem.
const kadruj = (P, q, nazwa, s) => { const U = UJECIA[nazwa]; if (!P.grunt) return U.f(q, s); const g = P.grunt(s.u), w = U.f(q, { ...s, y: s.y - g }); w.p[2] += P.grunt(w.p[0]); w.c[2] += g; return w; };

// Kamera jednego przejazdu. plan: po parze ujęć na każdy kawałek. Zwraca { p: [x, y, z], c: [x, y, z], fov, trzesie }.
export class Kamera {
  constructor(P, l, plan, { zajete = null, dobre: ok = null } = {}) { this.zajete = zajete; this.ok = ok; this.odC = 0; this.zasl = 0; this.gdzie = ''; this.P = P; this.K = kawalki(P, l); this.plan = plan; this.t = 0; this.teraz = null; this.po = 0; }
  // Które ujęcie i dla którego kawałka: najazd od końca poprzedniego triku, trik od cięcia aż do chwili po lądowaniu.
  wybor(u) { const K = this.K; let i = 0; while (i < K.length - 1 && u > K[i].u1 + 1.4) i++; return [i, u > K[i].u0 - CIECIE ? 1 : 0]; }
  // Przechodzień przed obiektywem: przy cięciu wybieramy inne ujęcie, a w trakcie tniemy, gdy zasłania dłużej niż mgnienie. zajete(miejsce kamery, skater) pyta o ludzi teraz.
  pilnuj(dt, q, i, k, s) {
    const tu = `${i} ${k}`, nowe = tu !== this.gdzie, zle = (n) => { const w = kadruj(this.P, q, n, s); return this.zajete(this.P.punkt(w.p[0], w.p[1]), this.P.punkt(s.u, s.v), w.p[2] - (this.P.grunt?.(w.p[0]) ?? 0)); }; this.gdzie = tu; this.odC = nowe ? 0 : this.odC + dt; if (!this.zajete) return;
    const plan = this.plan[i]; this.zasl = zle(plan[k]) ? this.zasl + dt : 0; if (!(nowe ? this.zasl : this.zasl > 0.2 && this.odC > 0.9)) return; const n = Object.keys(UJECIA).find((m) => m !== plan[k] && m !== 'start' && this.ok(q, m, !!k) && !zle(m)); if (n) { plan[k] = n; this.odC = this.zasl = 0; }
  }
  klatka(dt, x, y, z, gleba = false) {
    const P = this.P, [u, v] = P.osie(x, z), [i, k] = this.wybor(u), q = this.K[i]; this.pilnuj(dt, q, i, k, { u, v, y }); const nazwa = this.plan[i][k], U = UJECIA[nazwa], klucz = nazwa + (U.lad === 14 || nazwa === 'tele' || nazwa === 'gora' || nazwa === 'start' ? i : ''), w = kadruj(P, q, nazwa, { u, v, y });
    this.t += dt; this.po = gleba ? this.po + dt : 0; const [px, pz] = P.punkt(w.p[0], w.p[1]), [cx, cz] = P.punkt(w.c[0], w.c[1]), p = [px, w.p[2], pz], c = [cx, w.c[2] - (gleba ? 0.3 : 0), cz], d = hypot(px - cx, w.p[2] - w.c[2], pz - cz), fov = (w.fov ?? clamp(kadr(w.m, d), w.od, w.dok)) * (1 - 0.16 * min(1, this.po / 1.6)); // po glebie powolne zbliżenie
    if (klucz !== this.teraz) { this.teraz = klucz; this.stan = { p, c, fov }; } else { const S = this.stan, a = 1 - exp(-dt * U.lad), b = 1 - exp(-dt * 13); for (let j = 0; j < 3; j++) { S.p[j] += (p[j] - S.p[j]) * a; S.c[j] += (c[j] - S.c[j]) * b; } S.fov += (fov - S.fov) * (1 - exp(-dt * 8)); }
    const t = this.t, T = U.trzesie ? 0.006 : 0.0016; return { ...this.stan, nazwa, trzesie: [T * (sin(t * 7.3) + 0.6 * sin(t * 13.1)), T * (sin(t * 6.1 + 1) + 0.6 * sin(t * 11.7)), T * 1.6 * sin(t * 4.7)] };
  }
}

// Czy między kamerą a skaterem nic nie stoi: bryły z kolizji W i koła pni i latarni [x, z, promień].
export function widac(W, slupy, [ax, ay, az], [bx, by, bz]) {
  const dx = bx - ax, dz = bz - az, d = hypot(dx, dz), n = Math.ceil(d / 0.4); for (let i = 1; i < n; i++) { const k = i / n; if ((1 - k) * d < 0.45) break; if (W.hits(ax + dx * k, az + dz * k, ay + (by - ay) * k, 0.03, 0.06, 0, 0)) return false; }
  return !slupy.some(([x, z, r]) => { const k = clamp(((x - ax) * dx + (z - az) * dz) / (d * d), 0, 1); return hypot(ax + dx * k - x, az + dz * k - z) < r; });
}
// Czy z tego ujęcia widać skatera przez cały kawałek. wolne(x, y, z) = kamera ma tu miejsce, grunt(x, z) = wysokość podłogi, widac(a, b) = nic nie stoi między punktami.
export function dobre(P, q, nazwa, trik, { wolne, widac, grunt }) {
  const od = trik ? q.u0 - CIECIE : max(P.start[0], q.u0 - 12), dok = trik ? q.u1 + 2 : q.u0 - CIECIE; let zle = 0, n = 0;
  for (let u = od; u <= dok; u += 0.5) { const [a, b] = P.punkt(u, q.v), y = grunt(a, b) + (trik && u > q.u0 && u < q.u1 ? 0.45 : 0), w = kadruj(P, q, nazwa, { u, v: q.v, y }), [x, z] = P.punkt(w.p[0], w.p[1]); n++; if (!wolne(x, w.p[2], z)) return false; const k = [x, w.p[2], z]; if (!widac(k, [a, y + 1.1, b])) zle++; else if (!widac(k, [a, y + 0.3, b])) zle += 0.5; }
  return zle <= n * 0.15; // cienki pień może mignąć przed kamerą, jak w prawdziwym nagraniu
}
// Plan ujęć na przejazd: główny kawałek z MONTAZ (po kolei, żeby się nie powtarzały), a w linii pozostałe dostają inne ujęcia. nr rośnie z każdym przejazdem, ok(kawałek, nazwa, trik) odrzuca zasłonięte.
export function ustalPlan(K, nr, ok = () => true) {
  const zapas = (q, trik, bez) => ['wozek', 'rybie', 'przodem', 'tele', 'gora', 'niskie'].find((n) => n !== bez && ok(q, n, trik)) ?? 'wozek'; let poprz = null;
  return K.map((q, i) => { let para = null; for (let j = 0; j < MONTAZ.length && !para; j++) { const m = MONTAZ[(nr * 3 + i * 4 + j) % MONTAZ.length]; if ((i === 0 || (m[0] !== 'start' && m[0] !== 'tele')) && m[1] !== poprz && ok(q, m[0], false) && ok(q, m[1], true)) para = m; } para ??= [zapas(q, false, null), zapas(q, true, null)]; poprz = para[1]; return [...para]; });
}
// Zwolnienie: główny trik w powietrzu i pierwsza chwila gleby. Dotyczy tylko rywala, miasto żyje swoim tempem.
export const zwolnienie = ({ lot, glowny, gleba }) => (gleba !== null ? (gleba < 0.5 ? 0.45 : 1) : lot && glowny ? 0.5 : 1);
