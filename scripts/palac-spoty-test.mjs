// Tester ostatnich spotów wokół Pałacu (src/landmarks/palac-spoty.js): przedmioty stoją w wolnym miejscu, krawędzie są na liście do ślizgu i da się na nie wskoczyć,
// na skos przy metrze wjeżdża się i zjeżdża bez gleby, z portyku skacze się obok donicy, a miejsca z mapy w telefonie dają się osiągnąć i mają wolny rozbieg.
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { Ground } from '../src/people/podloze.js';
import { distToSegment } from '../src/geo/polygon.js';
import { cityEdges } from '../src/skate/edges.js';
import { Skater, LEVELS } from '../src/skate/skater.js';
import { DONICA, BLOKI, LAWY, BARIERY, SKOS, PRZY_PALACU, spotyPalacuSolids } from '../src/landmarks/palac-spoty.js';
import { palacSpoty } from '../src/landmarks/decor/palac-spoty.js';

const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), G = Ground.of(city), E = cityEdges(city, W), MOJE = spotyPalacuSolids(), DT = 1 / 60;
let zle = 0; const ok = (n, good, info = '') => { console.log(`${good ? 'OK  ' : 'BŁĄD'} ${n}${info ? `: ${info}` : ''}`); if (!good) zle++; };
const swoje = new Set(MOJE.map((s) => s.id)), obce = new CollisionWorld(city.bounds); for (const s of W.solids) if (!swoje.has(s.id) && !(s.id === 'płot' && Math.hypot(s.x0 - DONICA.x, s.z0 - DONICA.z) < DONICA.r)) obce.add(s); obce.under = W.under;
const lista = (n, k) => Object.values(city.tiles).flatMap((t) => { const o = []; for (let i = 0; i < (t[n]?.length ?? 0); i += k) o.push([t[n][i] / 100, t[n][i + 1] / 100]); return o; }), drzewa = lista('trees', 2), lampy = [...lista('lamps', 3), ...lista('parkLamps', 3)];
const co = (x, z, y = 0, r = 0.25) => { if (W.hits(x, z, y, r, 1.75)) return W.solids.find((q) => q.y0 < y + 1.75 && q.y1 > y + 0.02 && !q.canopy && x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r)?.id ?? 'bryła'; if (drzewa.some(([X, Z]) => Math.hypot(X - x, Z - z) < 0.5)) return 'drzewo'; return lampy.some(([X, Z]) => Math.hypot(X - x, Z - z) < 0.35) ? 'latarnia' : ''; };

{ const bad = {}; for (const s of MOJE) { if (s.id === 'szkło metra') continue; const r = s.rings[0], cx = r.reduce((q, p) => q + p[0], 0) / r.length, cz = r.reduce((q, p) => q + p[1], 0) / r.length;
  r.forEach((a, i) => { const b = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4)); for (let k = 0; k < n; k++) for (const m of [0, 0.5, 0.97]) { const x = (a[0] + (b[0] - a[0]) * k / n) * m + cx * (1 - m), z = (a[1] + (b[1] - a[1]) * k / n) * m + cz * (1 - m), zle = (w) => (bad[`${s.id}: ${w}`] = 1);
    if (obce.hits(x, z, 0, 0.03, s.y1)) zle('coś tu stoi'); if (G.at(x, z, 0.1, false)) zle('jezdnia'); if (Math.abs(obce.floor(x, z, 0.5)) > 0.02) zle('inny poziom'); if (drzewa.some(([X, Z]) => Math.hypot(X - x, Z - z) < 0.5)) zle('drzewo'); if (lampy.some(([X, Z]) => Math.hypot(X - x, Z - z) < 0.3)) zle('latarnia'); } }); }
  ok(`${MOJE.length} brył stoi w wolnych miejscach`, !Object.keys(bad).length, Object.keys(bad).join(', ')); }

// [nazwa, osie, u0, u1, v krawędzi, wysokość, strona najazdu]
const KR = [...LAWY.lista.map((o, i) => [`ława ${i + 1}`, o, -LAWY.L, LAWY.L, -LAWY.W, LAWY.h, -1]), ['bariery wzdłuż płotu', BARIERY.lista[0], -1, 3.04, 0.13, BARIERY.h, 1], ['blok betonowy', BLOKI.lista[0], -BLOKI.L, BLOKI.L, BLOKI.W, BLOKI.h, 1]];
for (const [n, o, u0, u1, v, h, k] of KR) {
  const a = o.w(u0, v), b = o.w(u1, v), L = u1 - u0, na = E.filter((e) => Math.abs(e.y - h) < 0.02 && [[e.ax, e.az], [e.bx, e.bz]].every((p) => distToSegment(...p, ...a, ...b) < 0.14)), len = na.reduce((q, e) => q + Math.hypot(e.bx - e.ax, e.bz - e.az), 0); ok(`${n}: na liście do ślizgu`, len > L * 0.9, `${len.toFixed(1)} z ${L.toFixed(1)} m na ${h} m`);
  if (n.startsWith('blok')) continue; const stoi = {}; for (let u = u0 - 4; u <= u1 + 4; u += 0.3) for (const d of [0.5, 0.9]) { const q = co(...o.w(u, v + k * d)); if (q) stoi[q] = u.toFixed(1); } ok(`${n}: rozbieg i zeskok wolne`, !Object.keys(stoi).length, Object.entries(stoi).map((q) => q.join(' ')).join(', '));
  for (const kier of [1, -1]) { let good = false; for (const part of [0.15, 0.3, 0.5]) for (const ang of [8, 14, 20, 28]) for (const pop of [0.42, 0.7, 1]) { if (good) break;
    const q = (ang * Math.PI) / 180, d = LEVELS.normalny, vy = 4.1 * d.pop, T = (vy + Math.sqrt(Math.max(0, vy * vy - 2 * 9.4 * h))) / 9.4, V = 4.5, du = Math.cos(q) * kier, dv = -k * Math.sin(q), u = (kier > 0 ? u0 + L * part : u1 - L * part) - du * V * T, w = v - dv * V * T, [x, z] = o.w(u, w), [x2, z2] = o.w(u + du, w + dv), ev = [], s = new Skater(W, E, (t, i) => ev.push({ t, ...i }));
    s.help = d; s.place(x, z, Math.atan2(-(x2 - x), -(z2 - z)), 0); s.v = V; s.charging = true; s.charge = pop; s.prevCrouch = true; for (let t = 0; t < 1.3 && !ev.some((i) => i.t === 'bail'); t += DT) { s.update({ fwd: 0, back: 0, side: 0, crouch: 0 }, DT); if (s.state === 'grind' && s.grind.time > 0.15) { good = true; break; } } } ok(`${n}: da się wskoczyć (${kier > 0 ? 'w stronę +u' : 'w stronę −u'})`, good); }
}
{ // skos: wjazd prosto z rozpędu, samo cofnięcie i zjazd; wysokość odczytana z deski
  for (const v of [2.5, 3.5, 4.5]) { const ev = [], [x, z] = SKOS.w(-7, 0.4), s = new Skater(W, E, (t, d) => ev.push({ t, ...d })); s.help = LEVELS.normalny; const [a, b] = SKOS.w(0, 0.4); s.place(x, z, Math.atan2(-(a - x), -(b - z)), 0); s.v = v; let naj = 0; for (let t = 0; t < 5; t += DT) { s.update({ fwd: 0, back: 0, side: 0, crouch: 0 }, DT); naj = Math.max(naj, s.y); if (ev.some((e) => e.t === 'bail')) break; } const gl = ev.find((e) => e.t === 'bail'); ok(`skos przy metrze: wjazd z ${v} m/s`, naj > (v * v) / 25 && naj < 2.4 && !gl, `do ${naj.toFixed(2)} m${gl ? `, gleba ${gl.reason}` : ''}`); }
  const [x, z] = SKOS.w(-1.5, 0); ok('skos: po płycie da się wejść', Math.abs(W.floor(x, z, 1) - 0.53) < 0.06, W.floor(x, z, 1).toFixed(2)); }
for (const m of PRZY_PALACU) { const [x, z, a, y] = m.skate, f = W.floor(x, z, y + 0.4), st = co(x, z, y, 0.3); let d = 0; while (d < 5 && !co(x + Math.cos(a) * d, z + Math.sin(a) * d, W.floor(x + Math.cos(a) * d, z + Math.sin(a) * d, y + 0.5) + 0.02)) d += 0.25; ok(`miejsce „${m.name}”`, Math.abs(f - y) < 0.1 && !st && d >= 3 && (m.id === 'zjazd' || !G.at(x, z, 0, false)), `podłoga ${f.toFixed(2)}, wolne ${d.toFixed(1)} m${st ? `, stoi ${st}` : ''}`); }
{ let tr = 0, nan = 0, dol = 0, odw = 0; for (const m of palacSpoty({ propMaterial: undefined })) { const g = m.geometry, p = g.attributes.position.array, n = g.attributes.normal.array, ix = g.index.array; for (const a of [p, n, g.attributes.color.array]) for (const v of a) if (!Number.isFinite(v)) nan++; for (let i = 1; i < p.length; i += 3) if (p[i] < -0.001) dol++; let o = 0;
  for (let i = 0; i < ix.length; i += 3) { const [a, b, d] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], e = [0, 1, 2].map((k) => p[b + k] - p[a + k]), f = [0, 1, 2].map((k) => p[d + k] - p[a + k]), q = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], L = Math.hypot(...q); if (L > 1e-7 && q.reduce((s, v, k) => s + v * (n[a + k] + n[b + k] + n[d + k]), 0) < -0.2 * L) o++; } tr += ix.length / 3; if (o) console.log(`     ${m.name}: ${o} odwróconych`); odw += o; }
  ok('rysunek', !nan && !dol && odw < 20 && tr < 60000, `${tr} trójkątów, złe liczby ${nan}, pod ziemią ${dol}, odwrócone ${odw}`); }
console.log(zle ? `BŁĄD spoty wokół Pałacu: ${zle}` : 'OK   spoty wokół Pałacu'); process.exit(zle ? 1 : 0);
