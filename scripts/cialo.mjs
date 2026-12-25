// Miernik całego ciała: te same liczby dla nagrań prawdziwego ruchu i dla naszej postaci, klatka po klatce (60 kl./s).
//   node scripts/cialo.mjs progi <pliki .bvh…>    rozkład wartości w nagraniach
// Punkty w układzie: y w górę. Kierunki liczone względem tułowia: +x przód, +y ku głowie, +z prawa strona.
import { J } from '../src/people/rig.js';
import { pathToFileURL } from 'node:url';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => a.map((v) => v * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), unit = (a) => mul(a, 1 / (len(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mid = (a, b) => mul(add(a, b), 0.5), D = 180 / Math.PI, ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b))))) * D;
export const NAMES = { łokieć: 'zgięcie łokcia (0 = prosty)', unos: 'ramię od zwisu', tył: 'dłoń za plecami (m)', środek: 'dłoń po drugiej stronie ciała (m)', głowa: 'dłoń nad barkiem (m)', zawias: 'łokieć przed linią bark–dłoń', kolano: 'zgięcie kolana', kolW: 'kolano cofnięte za linię biodro–stopa', szyja: 'głowa od osi tułowia', noga: 'ręka od nogi (−m)', vD: 'prędkość dłoni (m/s)', vŁ: 'prędkość łokcia (m/s)', aD: 'przyspieszenie dłoni (m/s²)', aŁ: 'przyspieszenie łokcia (m/s²)', vK: 'prędkość kolana (m/s)', aK: 'przyspieszenie kolana (m/s²)', vS: 'prędkość stopy (m/s)', aS: 'przyspieszenie stopy (m/s²)', vG: 'prędkość głowy (m/s)', aG: 'przyspieszenie głowy (m/s²)', ω: 'obrót tułowia (°/s)' };

// 16 macierzy 3×4 z solve() → stawy
const REST = { hip: [J.hipY, J.hipZ, 10], kn: [J.kneeY, J.hipZ, 12], ft: [J.ankleY, J.hipZ, 14], sh: [J.shoulderY, J.shoulderZ, 4], el: [J.elbowY, J.shoulderZ, 6], wr: [J.wristY, J.shoulderZ, 8] };
// Granice z nagrań prawdziwych ludzi: największa wartość z 31 plików CMU (15 na deskorolce, 16 żywych ruchów). Zmieniaj je tylko po nowym pomiarze nagrań (`cialo.mjs progi`), nigdy pod wynik gry.
export const LIMITS = { łokieć: 148, unos: 126, tył: 0.41, środek: 0.1, głowa: 0.37, zawias: 13, vD: 5.44, aD: 91, vŁ: 3.24, aŁ: 69, vK: 6.4, aK: 103, vS: 7.9, aS: 237, aG: 27 };
export const over = (list) => { const o = {}; for (const k in LIMITS) { let m = -99, at = 0; list.forEach((g, i) => { if (i > 3) for (const v of flat(g, k)) if (v > m) { m = v; at = i; } }); if (m > LIMITS[k]) o[k] = [m, at]; } return o; };
export function fromBones(d, o = 0) { const at = (b, p) => { const k = o + b * 12; return [0, 4, 8].map((r) => d[k + r] * p[0] + d[k + r + 1] * p[1] + d[k + r + 2] * p[2] + d[k + r + 3]); }, out = { neck: at(2, [0, J.neckY, 0]), top: at(3, [0, 1.7, 0]), pel: at(0, [0, J.hipY, 0]), wst: at(1, [0, J.chestY, 0]) }; for (const [n, [y, z, b]] of Object.entries(REST)) for (const s of [0, 1]) out[n + 'LR'[s]] = at(b + s, [0, y, s ? z : -z]); return out; }

const frame = (p) => { const m = mid(p.hipL, p.hipR), Y = unit(sub(mid(p.shL, p.shR), m)), r = sub(p.shR, p.shL), Z = unit(sub(r, mul(Y, dot(r, Y)))), X = cross(Y, Z); return { o: mid(p.shL, p.shR), X, Y, Z }; }, into = (f, p) => { const d = sub(p, f.o); return [dot(d, f.X), dot(d, f.Y), dot(d, f.Z)]; };
// P: stawy kolejnych klatek co 1/60 s. Zwraca dla każdej klatki { miara: [lewa, prawa] albo liczba }.
export function body(P, H = 3) {
  const F = P.map(frame), loc = P.map((p, i) => Object.fromEntries(Object.keys(p).map((k) => [k, into(F[i], p[k])]))), T = H / 60, n = P.length, out = [];
  const pel = P.map((p, i) => { const c = mid(p.hipL, p.hipR), z = unit(sub(p.hipR, p.hipL)), Y = [0, 1, 0], Z = unit(sub(z, mul(Y, dot(z, Y)))), X = cross(Y, Z); return (q) => { const d = sub(q, c); return [dot(d, X), d[1], dot(d, Z)]; }; }), leg = P.map((p, i) => Object.fromEntries(['knL', 'knR', 'ftL', 'ftR'].map((k) => [k, pel[i](p[k])])));
  const v = (L, k, i) => (i < 1 ? 0 : len(sub(L[i][k], L[i - 1][k])) * 60), a = (L, k, i) => (i < H || i >= n - H ? 0 : len(add(sub(L[i + H][k], mul(L[i][k], 2)), L[i - H][k])) / (T * T));
  for (let i = 0; i < n; i++) { const q = loc[i], p = P[i], g = {}, two = (k, f) => (g[k] = ['L', 'R'].map((s, j) => f(s, j ? 1 : -1)));
    two('łokieć', (s) => ang(sub(p['el' + s], p['sh' + s]), sub(p['wr' + s], p['el' + s]))); two('unos', (s) => ang(sub(q['el' + s], q['sh' + s]), [0, -1, 0])); two('tył', (s) => -q['wr' + s][0]); two('środek', (s, e) => -e * q['wr' + s][2]); two('głowa', (s) => q['wr' + s][1]);
    two('zawias', (s, e) => { const w = sub(q['wr' + s], q['sh' + s]), x = sub(q['el' + s], q['sh' + s]), u = unit(w), h = sub(x, mul(u, dot(x, u))), l = len(h); return l < 0.03 ? -90 : Math.asin(Math.max(-1, Math.min(1, dot(unit(h), unit([1, 0.35, -e * 0.5]))))) * D; }); // + = łokieć z przodu, u góry i do środka, czyli w złą stronę
    two('kolano', (s) => ang(sub(p['kn' + s], p['hip' + s]), sub(p['ft' + s], p['kn' + s]))); two('kolW', (s) => { const h = into(F[i], p['hip' + s]), k = sub(q['kn' + s], h), w = sub(q['ft' + s], h), u = unit(w), z = sub(k, mul(u, dot(k, u))); return len(z) < 0.03 ? -90 : -Math.asin(Math.max(-1, Math.min(1, unit(z)[0]))) * D; });
    g.szyja = ang(sub(p.top, p.neck), F[i].Y); two('noga', (s) => -Math.min(...['L', 'R'].flatMap((l) => [gap(p['el' + s], p['wr' + s], p['hip' + l], p['kn' + l]), gap(p['el' + s], p['wr' + s], p['kn' + l], p['ft' + l])])));
    two('vD', (s) => v(loc, 'wr' + s, i)); two('vŁ', (s) => v(loc, 'el' + s, i)); two('aD', (s) => a(loc, 'wr' + s, i)); two('aŁ', (s) => a(loc, 'el' + s, i)); two('vK', (s) => v(leg, 'kn' + s, i)); two('aK', (s) => a(leg, 'kn' + s, i)); two('vS', (s) => v(leg, 'ft' + s, i)); two('aS', (s) => a(leg, 'ft' + s, i)); g.vG = v(loc, 'top', i); g.aG = a(loc, 'top', i);
    g.ω = i ? Math.max(ang(F[i].Y, F[i - 1].Y), ang(F[i].Z, F[i - 1].Z)) * 60 : 0; out.push(g); }
  return out;
}
// najmniejsza odległość dwóch odcinków (przedramię i udo albo goleń), liczona po punktach
function gap(a, b, c, d) { const u = sub(d, c), l = dot(u, u) || 1; let m = 9; for (let i = 0; i <= 8; i++) { const p = add(a, mul(sub(b, a), i / 8)), t = Math.max(0, Math.min(1, dot(sub(p, c), u) / l)); m = Math.min(m, len(sub(p, add(c, mul(u, t))))); } return m; }
export const flat = (g, k) => [g[k]].flat();
export const quant = (l, q) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv[2] === 'progi') {
  const { open, mapBones, joints } = await import('./bvh.mjs'), all = {}; let total = 0;
  for (const f of process.argv.slice(3)) { let b, M; try { b = open(f); M = mapBones(b); } catch (e) { console.log('pomijam', f, e.message.slice(0, 80)); continue; } const N = (i) => b.joints[i].name, fps = b.fps ?? 1 / (b.dt ?? b.time ?? 1 / 120), step = fps / 60, P = [];
    for (let x = 0; Math.round(x) < b.n; x += step) { const q = joints(b, Math.round(x)), pt = (k, s) => q[N(M[k][s])], p = { neck: q[N(M.neck)], pel: q[N(M.pelvis)] }; for (const [k, m] of [['hip', 'hip'], ['kn', 'knee'], ['ft', 'foot'], ['sh', 'shoulder'], ['el', 'elbow'], ['wr', 'hand']]) for (const s of [0, 1]) p[k + 'LR'[s]] = pt(m, s); const hd = q[N(M.head)]; p.top = add(hd, mul(unit(sub(hd, p.neck)), 0.08)); p.wst = q.Spine1 ?? mid(p.pel, p.neck); P.push(p); }
    if (P.length < 12) continue; const B = body(P).slice(4, -4); total += B.length; for (const g of B) for (const k in g) (all[k] ??= []).push(...flat(g, k)); }
  console.log(`klatek: ${total}\n${'miara'.padEnd(42)}${['1%', '50%', '95%', '99%', '99,9%', 'najw.'].map((x) => x.padStart(8)).join('')}`); for (const k in all) console.log(`${(k + ' ' + (NAMES[k] ?? '')).padEnd(42)}${[0.01, 0.5, 0.95, 0.99, 0.999, 1].map((q) => quant(all[k], q).toFixed(Math.abs(quant(all[k], 0.99)) < 5 ? 2 : 0).padStart(8)).join('')}`);
}
