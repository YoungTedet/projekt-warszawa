// Trasa wyścigu z brokułami: oś co 2 m z trasa-dane.js (generuje ją scripts/wyscig-trasa.mjs). `s` = metry od startu, `off` = metry w prawo od osi. Bez three.js.
import { OS } from './trasa-dane.js';

const { hypot, atan2, sin, cos, min, max, floor, PI } = Math, KROK = 2, N = OS.length / 4;
export const wrap = (a) => atan2(sin(a), cos(a));
const P = Array.from({ length: N }, (_, i) => ({ x: OS[i * 4] / 10, z: OS[i * 4 + 1] / 10, l: OS[i * 4 + 2] / 10, r: OS[i * 4 + 3] / 10 }));
P.forEach((p, i) => { const a = P[max(0, i - 1)], b = P[min(N - 1, i + 1)]; p.a = atan2(b.z - a.z, b.x - a.x); });
P.forEach((p, i) => { const a = P[max(0, i - 2)], b = P[min(N - 1, i + 2)]; p.k = wrap(b.a - a.a) / ((min(N - 1, i + 2) - max(0, i - 2)) * KROK); }); // krzywizna: + w prawo
export const DL = (N - 1) * KROK;
export const START_S = 32; // wcześniej trasa przecina płytkie niecki Zagrody, więc linia startu jest za nimi
export const META = DL - 9; // za metą zostaje kawałek na hamowanie
// Punkt trasy: { x, z, ang, k krzywizna, l, r wolne miejsce w lewo i w prawo }.
export function punkt(s, off = 0) { const f = max(0, min(N - 1.001, s / KROK)), i = floor(f), t = f - i, a = P[i], b = P[i + 1], ang = a.a + wrap(b.a - a.a) * t, m = (k) => a[k] + (b[k] - a[k]) * t, za = s < 0 ? s : s > DL ? s - DL : 0; return { x: m('x') - sin(ang) * off + cos(ang) * za, z: m('z') + cos(ang) * off + sin(ang) * za, ang, k: m('k'), l: m('l'), r: m('r') }; }
// Gdzie na trasie jest punkt (x, z); `blisko` = poprzednie s, szuka tylko w jego okolicy.
export function rzut(x, z, blisko = null, zasieg = 40) {
  const i0 = blisko === null ? 0 : max(0, floor((blisko - zasieg) / KROK)), i1 = blisko === null ? N - 2 : min(N - 2, floor((blisko + zasieg) / KROK)); let best = 1e9, o = { s: 0, off: 0, d: 0 };
  for (let i = i0; i <= i1; i++) { const a = P[i], b = P[i + 1], dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1, t = max(0, min(1, ((x - a.x) * dx + (z - a.z) * dz) / L)), d = hypot(a.x + dx * t - x, a.z + dz * t - z); if (d < best) { best = d; o = { s: (i + t) * KROK, off: ((z - a.z) * dx - (x - a.x) * dz) / Math.sqrt(L), d }; } } return o;
}
// Zakręty trasy: { a, b początek i koniec, strona +1 w prawo, kat w stopniach }. Służą strzałce na ekranie, tablicom i pachołkom.
export const ZAKRETY = (() => { const l = []; for (let s = START_S + 6; s < META; s++) { const q = punkt(s).k; if (Math.abs(q) < 0.045) continue; const c = l.at(-1); if (c && Math.sign(q) === c.strona && s - c.b < 5) { c.b = s; c.kat += Math.abs(q) * 57.3; } else l.push({ a: s, b: s, strona: Math.sign(q), kat: Math.abs(q) * 57.3 }); } return l.filter((c) => c.kat > 14); })();
export const nastepny = (s, przed = 48) => ZAKRETY.find((c) => c.b > s + 1 && c.a - s < przed) ?? null;
// Największa krzywizna na odcinku przed jadącym, do wskazówek i rywala.
export function zakret(s, ile = 30) { let k = 0, gdzie = s; for (let d = 0; d <= ile; d += 2) { const q = punkt(s + d).k; if (Math.abs(q) > Math.abs(k)) { k = q; gdzie = s + d; } } return { k, d: gdzie - s }; }
// Czy punkt jest przy trasie: w trakcie wyścigu znikają stamtąd zwykli przechodnie i auta (siatka 4 m).
const POLE = 4, S = new Map(); export function przyTrasie(m) { if (!S.has(m)) { const q = new Set(); for (const p of P) for (let a = -m; a <= m; a += POLE) for (let b = -m; b <= m; b += POLE) if (a * a + b * b <= m * m) q.add(floor((p.x + a) / POLE) * 4099 + floor((p.z + b) / POLE)); S.set(m, q); } const q = S.get(m); return (x, z) => q.has(floor(x / POLE) * 4099 + floor(z / POLE)); }
