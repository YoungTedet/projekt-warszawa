// Tester zachodniej strony Pałacu (src/landmarks/palac-zachod.js): zjazd po tarasach, krawędzie na liście do ślizgu, puste rozbiegi i lądowania, rysunek bez błędów.
// node scripts/palac-zachod-test.mjs
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { Ground } from '../src/people/podloze.js';
import { cityEdges } from '../src/skate/edges.js';
import { Skater, LEVELS } from '../src/skate/skater.js';
import { PRACE } from '../src/data/graffiti-atlas.js';
import { CHEEK } from '../src/landmarks/palac-kultury.js';
import * as Z from '../src/landmarks/palac-zachod.js';
import { palacZachod } from '../src/landmarks/decor/palac-zachod.js';

const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), G = Ground.of(city), EDGES = cityEdges(city, W), DT = 1 / 60;
let zle = 0, dobre = 0; const ok = (n, good, info = '') => { if (!good) zle++; else dobre++; console.log(`${good ? 'OK  ' : 'BŁĄD'} ${n}${info ? `: ${info}` : ''}`); };
const C = Math.cos((70 * Math.PI) / 180), S = Math.sin((70 * Math.PI) / 180), kat = (du, dv) => Math.atan2(-(du * C - dv * S), -(du * S + dv * C)); // kierunek w osiach Pałacu → kąt deski
const jedz = (u, v, y, du, dv, pred, czas, co = () => {}) => { const ev = [], s = new Skater(W, EDGES, (t, d) => ev.push({ t, ...d })), [x, z] = Z.toWorld(u, v); s.help = LEVELS.normalny; s.place(x, z, kat(du, dv), y); s.v = pred; for (let t = 0; t < czas && !ev.some((e) => e.t === 'bail'); t += DT) { s.update({ fwd: 0, back: 0, side: 0, crouch: 0 }, DT); if (co(s, Z.toLocal(s.x, s.z), t) === false) break; } return { s, ev, at: Z.toLocal(s.x, s.z), gleba: ev.find((e) => e.t === 'bail') }; };
// Prostokąt w osiach Pałacu jest pusty: bez brył, latarni, drzew i przedmiotów, a podłoga leży na wysokości y.
const punkty = Object.values(city.tiles).flatMap((t) => { const o = []; for (let i = 0; i < t.trees.length; i += 2) o.push(['drzewo', t.trees[i], t.trees[i + 1]]); for (const n of ['lamps', 'parkLamps', 'cars']) for (let i = 0; i < (t[n]?.length ?? 0); i += 3) o.push([n, t[n][i], t[n][i + 1]]); for (let i = 0; i < (t.props?.length ?? 0); i += 5) o.push([`przedmiot ${t.props[i]}`, t.props[i + 1], t.props[i + 2]]); return o; }).map(([n, x, z]) => [n, ...Z.toLocal(x / 100, z / 100)]);
const pusto = (n, u0, u1, v0, v1, y) => { const bad = new Set(); for (let u = u0; u <= u1 + 1e-6; u += 0.25) for (let v = v0; v <= v1 + 1e-6; v += 0.25) { const [x, z] = Z.toWorld(u, v); if (W.hits(x, z, y, 0.25, 1.75)) bad.add('bryła'); if (Math.abs(W.floor(x, z, y + 0.1) - y) > 0.05) bad.add('inny poziom'); } for (const [co, u, v] of punkty) if (u > u0 - 0.3 && u < u1 + 0.3 && v > v0 - 0.3 && v < v1 + 0.3) bad.add(co); ok(`${n}: pusto`, !bad.size, [...bad].join(', ')); };
// Krawędzie do ślizgu wzdłuż odcinka (u, v, y) → (u, v, y): łączna długość na liście.
const krawedz = (n, a, b, ile = 0.7) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), du = (b[0] - a[0]) / L, dv = (b[1] - a[1]) / L; let len = 0; for (const e of EDGES) { const p = Z.toLocal(e.ax, e.az), q = Z.toLocal(e.bx, e.bz), t = [[p, e.y], [q, e.y2 ?? e.y]].map(([[u, v], y]) => { const k = (u - a[0]) * du + (v - a[1]) * dv; return [k, Math.abs((u - a[0]) * dv - (v - a[1]) * du), Math.abs(y - (a[2] + ((b[2] - a[2]) * k) / L))]; }); if (t.every(([k, d, h]) => d < 0.06 && h < 0.04 && k > -0.3 && k < L + 0.3)) len += Math.abs(t[1][0] - t[0][0]); } ok(`${n}: krawędź do ślizgu`, len > L * ile, `${len.toFixed(1)} z ${L.toFixed(1)} m`); };

{ const T = Z.TARASY, dol = T.v + T.n * T.d; // szerokie tarasy
  pusto('tarasy, rozbieg w portyku', T.u - 0.4, T.u + 0.4, T.v - 3.6, T.v - 0.3, T.F); pusto('tarasy, lądowanie', T.u - 4, T.u + 4, dol + 0.35, dol + 6, 0);
  for (const v of [2.5, 4, 5.5, 7]) for (const o of [-0.6, 0.6]) { let lot = 0; const r = jedz(T.u + o, T.v - 3.5, T.F, 0, 1, v, 6, (s, [, q]) => { if (s.state === 'air') lot++; return q < dol + 1; }); ok(`tarasy: zjazd ${v} m/s`, !r.gleba && r.at[1] > dol && Math.abs(r.s.y) < 0.05, r.gleba ? `gleba ${r.gleba.reason}` : `v ${r.at[1].toFixed(1)}, y ${r.s.y.toFixed(2)}, w powietrzu ${lot} klatek`); }
  for (const s of [-1, 1]) { const [x, z] = Z.toWorld(T.u + s * (T.w + T.wall / 2), dol - 1); ok('tarasy: ściana boczna', W.hits(x, z, 0.3, 0.1, 1.4)); }
  const [x, z] = Z.toWorld(T.u, dol + 1), r = jedz(T.u, dol + 1, 0, 0, -1, 3, 2); ok('tarasy: od dołu stopień zatrzymuje', r.s.y < 0.05, `y ${r.s.y.toFixed(2)}`); void x; void z;
}
{ const H = Z.HUBBA, dol = H.v + H.n * H.d; // kamienny hubba
  pusto('hubba, rozbieg w portyku', H.u - 0.3, H.u + 0.3, H.v - 3.6, H.v - 0.3, H.F); pusto('hubba, lądowanie', H.u - 7, H.u + 7, H.v1 + 0.35, H.v1 + 5, 0);
  for (const s of [-1, 1]) for (const g of [0, H.gr]) { const u = H.u + s * (H.w + g); krawedz(`hubba ${s * (H.w + g)}, skos`, [u, H.v0, H.top], [u, H.v1, H.end], 0.9); if (!g) krawedz(`hubba ${s * H.w}, płaski początek`, [u, H.v - 4, H.top], [u, H.v0, H.top]); }
  for (let i = 1; i <= H.n; i++) { const [x, z] = Z.toWorld(H.u, H.v + (i - 0.5) * H.d); if (!W.stairs(x, z, Z.hubbaTop(i))) ok(`hubba: stopień ${i} ma znacznik stairs`, false); }
  for (const s of [-1, 1]) { // wskok na płaski początek i zjazd po skosie aż na ziemię
    let naj = 0, dobry = null; for (const kat0 of [8, 14, 20]) for (const pred of [3.5, 4.5]) for (const part of [1.2, 1.8, 2.4]) { if (dobry) break; const q = (kat0 * Math.PI) / 180, vy = 4.1 * LEVELS.normalny.pop, T = (vy + Math.sqrt(vy * vy - 2 * 9.4 * CHEEK)) / 9.4, u = H.u + s * H.w, cv = H.v0 - part, uu = u - s * Math.sin(q) * pred * T, vv = cv - Math.cos(q) * pred * T;
      const [x, z] = Z.toWorld(uu, vv), ev = [], g = new Skater(W, EDGES, (t, d) => ev.push({ t, ...d })); if (W.hits(x, z, H.F, 0.25, 1.7)) continue; g.help = LEVELS.normalny; g.place(x, z, kat(s * Math.sin(q), Math.cos(q)), H.F); g.y = H.F; g.v = pred; g.charging = true; g.charge = 0.42; g.prevCrouch = true; let slizg = 0;
      for (let t = 0; t < 4 && !ev.some((e) => e.t === 'bail'); t += DT) { g.update({ fwd: 0, back: 0, side: 0, crouch: 0 }, DT); if (g.state === 'grind') slizg = Math.max(slizg, Z.toLocal(g.x, g.z)[1]); } naj = Math.max(naj, slizg); if (slizg > H.v1 - 0.4 && !ev.some((e) => e.t === 'bail')) dobry = { kat0, pred, part }; }
    ok(`hubba ${s > 0 ? 'południowy' : 'północny'}: ślizg do końca skosu`, !!dobry, dobry ? `najazd ${dobry.kat0}°, ${dobry.pred} m/s` : `najdalej v ${naj.toFixed(1)} z ${H.v1}`); }
  void dol;
}
{ const K = Z.SKARPA, N = Z.PLATFORMA, m = (K.u0 + K.u1) / 2 + 0.6; // skarpa i platforma
  pusto('skarpa, rozbieg za kolumnami portyku', m - 0.3, m + 0.3, 62, K.v1 - 0.3, K.h); pusto('skarpa, lądowanie', K.u0 + 0.5, K.u1 - 0.5, K.v1 + 0.35, K.v1 + 7, 0);
  for (const v of [3, 4.5, 6]) { const r = jedz(m, 70, K.h, 0, 1, v, 6, (s, [, q]) => q < K.v1 + 5); ok(`skarpa: zeskok ${v} m/s`, !r.gleba && r.at[1] > K.v1 + 3 && Math.abs(r.s.y) < 0.05, r.gleba ? `gleba ${r.gleba.reason}` : `v ${r.at[1].toFixed(1)}`); }
  krawedz('murek skarpy', [K.u0 + K.murek, K.v0, K.h + K.murek], [K.u0 + K.murek, K.v1, K.h + K.murek]);
  krawedz('platforma', [N.u0, N.v1, N.h], [N.u1, N.v1, N.h]); pusto('platforma, blat', N.u0 + 0.5, N.u1 - 0.5, N.v0 + 1.2, N.v1 - 0.3, N.h); for (const [a, b] of [[N.u0 - 4, N.u0 - 0.35], [N.u1 + 0.35, N.u1 + 4]]) pusto('platforma, rozbieg', a, b, N.v0 + 1.2, N.v1, 0);
}
{ const B = Z.BALUSTRADA, wolny = B.koniec + B.slimak; // taras z balustradą
  pusto('taras z balustradą, rozbieg', B.u0 + 0.8, B.u1 - 0.3, B.v0 + 1.2, B.v1 - B.gr - 0.4, B.h); pusto('taras z balustradą, lądowanie', wolny + 0.6, B.u1, B.v1 + 0.35, B.v1 + 3.6, 0);
  krawedz('otwarty brzeg tarasu', [wolny + 0.3, B.v1, B.h], [B.u1, B.v1, B.h]);
  for (const v of [3, 5]) { const r = jedz(wolny + 1.5, B.v0 + 1.2, B.h, 0.5, 0.87, v, 1.6, (s, [, q]) => q < B.v1 + 2); ok(`taras z balustradą: zeskok ${v} m/s`, !r.gleba && r.at[1] > B.v1 + 1 && Math.abs(r.s.y) < 0.05, r.gleba ? `gleba ${r.gleba.reason}` : `v ${r.at[1].toFixed(1)}`); }
  for (let i = 1; i <= B.n; i++) { const [x, z] = Z.toWorld(B.u1 + (i - 0.5) * B.d, B.v0 + 1.5); if (!W.stairs(x, z, B.h * (1 - i / (B.n + 1)))) ok(`taras: stopień ${i} ma znacznik stairs`, false); }
}
{ // graffiti: w całości na ścianie i nad stopniem
  const D = Z.zachodGraffiti(), sciany = Z.zachodSolids().filter((s) => s.id === 'pkin/ściana'); for (let k = 0; k < D.length; k += 8) { const [nr, X, Y, ZZ, A, H] = D.slice(k, k + 8), [, , , , w, h] = PRACE[nr], L = (H * w) / h / 200, a = A / 1000, zlych = [-1, -0.5, 0, 0.5, 1].filter((t) => { const x = X / 100 + Math.cos(a) * L * t - Math.sin(a) * 0.03, z = ZZ / 100 - Math.sin(a) * L * t - Math.cos(a) * 0.03, [px, pz] = [x + Math.sin(a) * 0.1, z + Math.cos(a) * 0.1], f = W.floor(px, pz, 1.5); const [u, v] = Z.toLocal(x, z); return !sciany.some((s) => { const q = s.rings[0].map((p) => Z.toLocal(...p)); return u > Math.min(...q.map((p) => p[0])) && u < Math.max(...q.map((p) => p[0])) && v > Math.min(...q.map((p) => p[1])) && v < Math.max(...q.map((p) => p[1])); }) || (Y - H / 2) / 100 < f + 0.02 || (Y + H / 2) / 100 > Z.TARASY.h; }); ok(`graffiti ${nr}`, !zlych.length, zlych.join(' ')); } }
{ // chodnik nie wchodzi w nowe bryły ani na jezdnię
  let zlych = 0, metrow = 0; for (const t of Object.values(city.tiles)) for (const p of t.paths) if (p.k === 'f') for (let i = 2; i < p.p.length; i += 2) { const [ax, az, bx, bz] = p.p.slice(i - 2, i + 2).map((q) => q / 100), L = Math.hypot(bx - ax, bz - az); for (let d = 0.3; d < L - 0.3; d += 0.4) { const x = ax + ((bx - ax) * d) / L, z = az + ((bz - az) * d) / L, [u, v] = Z.toLocal(x, z); if (v < 80 || v > 97.5 || Math.abs(u) < 63 || Math.abs(u) > 126) continue; metrow++; if (W.hits(x, z, 0, 0.3, 1.7) || G.at(x, z, 0, false)) zlych++; } } ok('chodnik obok wolny', !zlych, `${zlych} z ${metrow} punktów`); }
{ const mesh = palacZachod({ propMaterial: new THREE.MeshLambertMaterial() }); for (const m of mesh) for (const [n, g] of [['blisko', m.geometry], ['daleko', m.userData.lod.far]]) { const p = g.attributes.position.array, q = g.attributes.normal.array; let low = 0; for (let i = 1; i < p.length; i += 3) low = Math.min(low, p[i]); ok(`rysunek ${n}`, p.every(Number.isFinite) && q.every(Number.isFinite) && low > -0.001 && g.index.count / 3 < (n === 'blisko' ? 40000 : 2500), `${g.index.count / 3} trójkątów`); } }
console.log(`${zle ? 'BŁĄD' : 'OK  '} zachodnia strona Pałacu: ${dobre} dobrych, ${zle} złych`); process.exit(zle ? 1 : 0);
