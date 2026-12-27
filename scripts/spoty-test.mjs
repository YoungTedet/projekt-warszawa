// Tester spotów (src/landmarks/spoty.js): stoją na wolnym miejscu, każdy najazd da się przejechać, na każdą krawędź da się wskoczyć, a rozbieg jest pusty.
// node scripts/spoty-test.mjs [id…]
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { Ground } from '../src/people/podloze.js';
import { Places } from '../src/audio-places.js';
import { cityEdges } from '../src/skate/edges.js';
import { Skater, LEVELS } from '../src/skate/skater.js';
import { SPOTY, osie, obrysy, zakres, spotySolids, spotyRails, start, profil } from '../src/landmarks/spoty.js';

const only = process.argv.slice(2), S = SPOTY.filter((s) => !only.length || only.includes(s.id)), city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), G = Ground.of(city), EDGES = cityEdges(city, W), P = new Places(city), DT = 1 / 60;
let zle = 0; const ok = (n, good, info = '') => { if (!good || process.env.WSZYSTKO) console.log(`${good ? 'OK  ' : 'BŁĄD'} ${n}${info ? `: ${info}` : ''}`); if (!good) zle++; return good; };
// To samo miasto bez spotów pokazuje, co stało tam wcześniej.
const obce = new CollisionWorld(city.bounds); for (const s of W.solids) if (s.id !== 'spot') obce.add(s); obce.under = W.under;
const drzewa = Object.values(city.tiles).flatMap((t) => { const o = []; for (let i = 0; i < t.trees.length; i += 2) o.push([t.trees[i] / 100, t.trees[i + 1] / 100]); return o; }), lampy = Object.values(city.tiles).flatMap((t) => ['lamps', 'parkLamps'].flatMap((n) => { const o = []; for (let i = 0; i < (t[n]?.length ?? 0); i += 3) o.push([t[n][i] / 100, t[n][i + 1] / 100]); return o; }));
let torow = 0, przejechane = 0, krawedzi = 0, wskoki = 0;
const jedz = (x, z, y, dir, v, n, f) => { const ev = [], s = new Skater(W, EDGES, (t, d) => ev.push({ t, ...d })); s.help = LEVELS.normalny; s.place(x, z, dir, y); s.v = v; for (let i = 0; i < n; i++) { s.update({ fwd: 1, back: 0, side: 0, crouch: 0 }, DT); if (f(s, ev, i) === false) break; } return { s, ev }; };
for (const s of S) {
  const { w, l } = osie(s), Y = s.y ?? 0, [u0, u1, v0, v1] = zakres(s), bad = {}, note = (k) => { bad[k] = (bad[k] ?? 0) + 1; };
  for (const o of obrysy(s)) { const [a, b, c, d] = o.q, nu = 5, nv = 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], [u, v] = m(m(a, b, i / nu), m(d, c, i / nu), j / nv), [x, z] = w(u, v); if (s.id !== 'dach' && obce.hits(x, z, Y, 0.05, Math.max(0.5, Math.min(2.5, o.h)))) note('coś tu stoi'); if (!Y && G.at(x, z, 0.1, false)) note('jezdnia'); if (Math.abs(obce.floor(x, z, Y + 0.5) - Y) > 0.06 && s.id !== 'dach') note('inny poziom'); if (drzewa.some(([X, Z]) => Math.hypot(X - x, Z - z) < 0.45)) note('drzewo'); if (lampy.some(([X, Z]) => Math.hypot(X - x, Z - z) < 0.15)) note('latarnia'); } }
  const [sx, sz, sa] = start(s); for (let u = s.start?.[0] ?? u0 - (s.rozbieg ?? 3.5); u < (s.start ? s.start[0] + 3 : u0 - 0.3); u += 0.25) for (const v of [-0.3, 0, 0.3]) { const [x, z] = w(u, v); if (W.hits(x, z, Y, 0.25, 1.75)) note('rozbieg zastawiony'); if (!Y && G.at(x, z, 0, false)) note('rozbieg na jezdni'); if (!s.trawa && P.at(x, z) === 'trawa') note('rozbieg na trawie'); } if (W.hits(sx, sz, Y, 0.35, 1.75)) note('start w ścianie');
  ok(`${s.nr} ${s.id}: wolne miejsce`, !Object.keys(bad).length, Object.entries(bad).map(([k, n]) => `${k} (${n})`).join(', '));
  for (const o of obrysy(s)) if (o.tor) { // najazd: z rozbiegu 1,2 m, z prędkością, jaką daje odpychanie
    const p = o.tor.p, top = Math.max(...p.map((q) => q[1])), at = p.find((q) => q[1] === top)[0], odwrotnie = p[0][1] > 0.05, m = (o.tor.v0 + o.tor.v1) / 2, dir = s.angle * (Math.PI / 180) + (odwrotnie ? Math.PI : 0), [x, z] = w(odwrotnie ? p.at(-1)[0] + 1.2 : p[0][0] - 1.2, m), stromy = p.some((q, i) => i && Math.abs(q[1] - p[i - 1][1]) > (q[0] - p[i - 1][0]) * 0.9); let high = 0, bok = 0;
    const r = jedz(x, z, Y, Math.atan2(-Math.cos(dir), -Math.sin(dir)), top > 1.5 ? 8 : 6.5, 360, (k, ev) => { high = Math.max(high, k.y - Y); const [u, v] = l(k.x, k.z); bok = Math.max(bok, Math.abs(v - m)); if (ev.some((e) => e.t === 'bail')) return false; return odwrotnie ? u > at - 0.2 : u < at + 0.4; }); torow++;
    if (ok(`${s.nr} ${s.id}: najazd do ${top.toFixed(2)} m`, high > top * (stromy ? 0.55 : 0.93), `najwyżej ${high.toFixed(2)} m, ${r.ev.map((e) => e.t + (e.reason ? ` ${e.reason}` : '')).slice(0, 4).join(', ')}`)) przejechane++;
  }
}
const wzory = spotyRails(city.bounds).filter(([n]) => S.some((s) => s.name === n));
for (const [n, a, b, y, y2] of wzory) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, on = EDGES.filter((e) => e.place === n && Math.abs((e.ax - a[0]) * uz - (e.az - a[1]) * ux) < 0.05 && Math.abs((e.bx - a[0]) * uz - (e.bz - a[1]) * ux) < 0.05 && Math.abs(e.y - y) < Math.abs(y2 - y) + 0.03), len = on.reduce((q, e) => q + Math.hypot(e.bx - e.ax, e.bz - e.az), 0); krawedzi++;
  const s = S.find((q) => q.name === n), Y = s.y ?? 0; if (!ok(`${n}: krawędź na ${(y - Y).toFixed(2)} m wolna`, len > L * 0.55, `${len.toFixed(1)} z ${L.toFixed(1)} m`)) continue; if (y - Y > 0.8 || y !== y2) { wskoki++; continue; } // wyżej wchodzi się tylko z podestu
  let good = false; for (const e of on) for (const k of [1, -1]) for (const kier of [1, -1]) for (const part of [0.15, 0.35, 0.55]) for (const ang of [8, 16, 28]) { if (good) break;
    const E = Math.hypot(e.bx - e.ax, e.bz - e.az), X = (e.bx - e.ax) / E * kier, Z = (e.bz - e.az) / E * kier, nx = Z * k, nz = -X * k, h = LEVELS.normalny, vy = 4.1 * h.pop, baza = W.floor((e.ax + e.bx) / 2 + nx * 0.7, (e.az + e.bz) / 2 + nz * 0.7, y - 0.05), T = (vy + Math.sqrt(Math.max(0, vy * vy - 2 * 9.4 * (y - baza)))) / 9.4, c = Math.cos((ang * Math.PI) / 180), q = Math.sin((ang * Math.PI) / 180), v = 4.5, cx = (kier > 0 ? e.ax : e.bx) + X * E * part, cz = (kier > 0 ? e.az : e.bz) + Z * E * part, ev = [], g = new Skater(W, EDGES, (t, d) => ev.push({ t, ...d })), dx = X * c - nx * q, dz = Z * c - nz * q;
    g.help = h; g.place(cx - dx * v * T, cz - dz * v * T, Math.atan2(-dx, -dz), baza); if (W.hits(g.x, g.z, baza, 0.25, 1.75, 0, 0.09)) continue; g.y = baza; g.v = v; g.charging = true; g.charge = 0.42; g.prevCrouch = true; for (let t = 0; t < 1.3 && !ev.some((q) => q.t === 'bail'); t += DT) { g.update({ fwd: 0, back: 0, side: 0, crouch: 0 }, DT); if (g.state === 'grind' && g.grind.time > 0.15) { good = true; break; } } }
  if (ok(`${n}: da się wskoczyć na ${(y - Y).toFixed(2)} m`, good)) wskoki++;
}
{ // rysunek: bez złych liczb i bez przesady z trójkątami; modele składają się we wszystkich poziomach
  const { spoty } = await import('../src/landmarks/decor/spoty.js'), { zloz, rozpakuj } = await import('../src/world/spoty-modele.js'), { gunzipSync } = await import('node:zlib'), g = gunzipSync(await readFile(new URL('../public/modele/spoty.dat', import.meta.url))), H = rozpakuj(g.buffer.slice(g.byteOffset, g.byteOffset + g.byteLength)); let trojkaty = 0, najw = [0, ''], modele = [0, 0, 0];
  for (const m of spoty()) { const p = m.geometry.attributes.position.array, n = m.geometry.attributes.normal.array; if (p.some((v) => !Number.isFinite(v)) || n.some((v) => !Number.isFinite(v))) ok(`${m.name}: rysunek`, false, 'złe liczby'); const t = m.geometry.index.count / 3; trojkaty += t; if (t > najw[0]) najw = [t, m.name]; for (let i = 1; i < p.length; i += 3) if (p[i] < -0.02) { ok(`${m.name}: rysunek nad ziemią`, false, p[i].toFixed(2)); break; } }
  for (const s of S) for (const q of s.parts) if (q.t === 'model') ok(`${s.id}: model ${q.key}`, !!H[q.key]); for (const s of S) for (const l of [0, 1, 2]) { const k = zloz(H, s, l); if (!k) continue; if (k.attributes.position.array.some((v) => !Number.isFinite(v))) ok(`${s.id}: modele`, false, 'złe liczby'); modele[l] = Math.max(modele[l], k.index.count / 3); }
  ok('trójkąty spotu', najw[0] < 9000 && modele[0] < 32000, `${najw[1]} ${najw[0]}, modele ${modele}`); console.log(`rysunek: ${trojkaty} trójkątów razem, najwięcej ${najw[1]} ${najw[0]}; modele jednego spotu najwyżej ${modele.join(' / ')}`);
}
console.log(`${zle ? 'BŁĄD' : 'OK  '} spoty: ${S.length} miejsc, najazdy ${przejechane} z ${torow}, krawędzie ${wskoki} z ${krawedzi}`); process.exit(zle ? 1 : 0);
