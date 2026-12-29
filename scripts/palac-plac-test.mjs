// Tester placu przed Pałacem (src/landmarks/palac-plac.js): krawędzie są na liście do ślizgu i da się na nie wskoczyć, rozbieg i zeskok są wolne, nic nie stoi w drzewie, ścianie ani na jezdni.
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { Ground } from '../src/people/podloze.js';
import { Places } from '../src/audio-places.js';
import { walkGraph } from '../src/traffic/network.js';
import { distToSegment, inPolygon } from '../src/geo/polygon.js';
import { cityEdges } from '../src/skate/edges.js';
import { Skater, LEVELS } from '../src/skate/skater.js';
import { MUREK, LAWA_GLAZ, GRANIT, LAWA, LAWKI, KRAG, placSolids } from '../src/landmarks/palac-plac.js';
import { RURKI, MEBLE } from '../src/landmarks/plac-meble.js';
import { FANGORA } from '../src/landmarks/fangora.js';
import { probny } from './proba-slizgu.mjs';
import { palacPlac } from '../src/landmarks/decor/palac-plac.js';

const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), G = Ground.of(city), P = new Places(city), E = cityEdges(city, W), MOJE = placSolids(), DT = 1 / 60;
let zle = 0; const ok = (n, good, info = '') => { console.log(`${good ? 'OK  ' : 'BŁĄD'} ${n}${info ? `: ${info}` : ''}`); if (!good) zle++; };
const obce = new CollisionWorld(city.bounds); for (const s of W.solids) if (!/^plac: /.test(s.id)) obce.add(s); obce.under = W.under;
const lista = (n, k) => Object.values(city.tiles).flatMap((t) => { const o = []; for (let i = 0; i < (t[n]?.length ?? 0); i += k) o.push([t[n][i] / 100, t[n][i + 1] / 100]); return o; }), drzewa = lista('trees', 2), lampy = [...lista('lamps', 3), ...lista('parkLamps', 3)], sciezki = walkGraph(city);

for (const s of MOJE) { // wolne miejsce: punkty na obrysie i w środku
  const bad = {}, r = s.rings[0], cx = r.reduce((q, p) => q + p[0], 0) / r.length, cz = r.reduce((q, p) => q + p[1], 0) / r.length; let droga = 9;
  r.forEach((a, i) => { const b = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4)); for (let k = 0; k < n; k++) for (const m of [0, 0.5, 1]) { const x = (a[0] + (b[0] - a[0]) * k / n) * m + cx * (1 - m), z = (a[1] + (b[1] - a[1]) * k / n) * m + cz * (1 - m); if (s.rings[1] && m < 1) continue;
    if (obce.hits(x, z, 0, 0.05, s.y1)) bad['coś tu stoi'] = 1; if (G.at(x, z, 0.3, false)) bad.jezdnia = 1; if (Math.abs(obce.floor(x, z, 0.5)) > 0.02) bad['inny poziom'] = 1; if (drzewa.some(([X, Z]) => Math.hypot(X - x, Z - z) < 0.55)) bad.drzewo = 1; if (lampy.some(([X, Z]) => Math.hypot(X - x, Z - z) < 0.3)) bad.latarnia = 1;
    for (const e of sciezki) for (let j = 1; j < e.p.length; j++) droga = Math.min(droga, distToSegment(x, z, ...e.p[j - 1], ...e.p[j])); } });
  if (MOJE.some((q) => q !== s && r.some(([x, z]) => inPolygon(x, z, q.rings)))) bad['własna bryła'] = 1; if (droga < 1.2) bad['środek alejki'] = 1;
  ok(`${s.id}: wolne miejsce`, !Object.keys(bad).length, `${Object.keys(bad).join(', ')}${droga < 9 ? ` oś alejki ${droga.toFixed(1)} m` : ''}`);
}

// Krawędzie do ślizgu: [nazwa, osie, u0, u1, v, wysokość, strona najazdu (znak v)].
const D = LAWA_GLAZ, dl = (i) => { const a = D.ring[i], b = D.ring[(i + 1) % D.ring.length]; return [a, b]; }, [ga, gb] = dl(5);
const KR = [['murek od chodnika', MUREK, MUREK.u0, MUREK.u1, MUREK.v1, MUREK.h, 1], ['głaz-ława', D, gb[0], ga[0], (ga[1] + gb[1]) / 2 + D.v, D.h, 1], ['granit od chodnika', GRANIT, GRANIT.u0, GRANIT.u1, GRANIT.v0, GRANIT.h, -1], ['ława, prosta krawędź', LAWA, -LAWA.L, LAWA.L, -LAWA.W, LAWA.h, -1], ['ława, skośna krawędź', LAWA, -LAWA.L, LAWA.L, LAWA.W - LAWA.skos / 2, LAWA.h, 1]];
for (const [n, o, u0, u1, v, h, k] of KR) {
  const a = o.w(u0, v), b = o.w(u1, v), L = u1 - u0, na = E.filter((e) => Math.abs(e.y - h) < 0.02 && [[e.ax, e.az], [e.bx, e.bz]].every((p) => distToSegment(...p, ...a, ...b) < 0.1)), len = na.reduce((q, e) => q + Math.hypot(e.bx - e.ax, e.bz - e.az), 0); ok(`${n}: na liście do ślizgu`, len > L * 0.95, `${len.toFixed(1)} z ${L.toFixed(1)} m na ${h} m`);
  const stoi = {}; for (const [e, g] of [[u0, -1], [u1, 1]]) for (let t = 0.35; t <= 4; t += 0.2) for (const d of [0.25, 0.6]) { const [x, z] = o.w(e + g * t, v + k * d); if (W.hits(x, z, 0, 0.25, 1.75)) stoi.przeszkoda = t.toFixed(1); if (G.at(x, z, 0, false)) stoi.jezdnia = 1; if (P.at(x, z) === 'trawa') stoi.trawa = t.toFixed(1); if (drzewa.some(([X, Z]) => Math.hypot(X - x, Z - z) < 0.5)) stoi.drzewo = 1; }
  for (let u = u0 - 4; u <= u1 + 4; u += 0.3) { const [x, z] = o.w(u, v + k * 0.7); if (W.hits(x, z, 0, 0.25, 1.75)) stoi['obok krawędzi'] = u.toFixed(1); } ok(`${n}: rozbieg i zeskok z obu stron`, !Object.keys(stoi).length, Object.entries(stoi).map((q) => q.join(' ')).join(', '));
  for (const kier of [1, -1]) { let good = false; for (const part of [0.15, 0.3, 0.5]) for (const ang of [8, 14, 20, 28]) for (const pop of [0.42, 0.7]) { if (good) break; // wskok z najazdu po skosie, jak w spoty-test.mjs
      const q = (ang * Math.PI) / 180, d = LEVELS.normalny, vy = 4.1 * d.pop, T = (vy + Math.sqrt(Math.max(0, vy * vy - 2 * 9.4 * h))) / 9.4, V = 4.5, du = Math.cos(q) * kier, dv = -k * Math.sin(q), u = (kier > 0 ? u0 + L * part : u1 - L * part) - du * V * T, w = v - dv * V * T, [x, z] = o.w(u, w), [x2, z2] = o.w(u + du, w + dv), ev = [], s = new Skater(W, E, (t, i) => ev.push({ t, ...i }));
      s.help = d; s.place(x, z, Math.atan2(-(x2 - x), -(z2 - z)), 0); s.v = V; s.charging = true; s.charge = pop; s.prevCrouch = true; for (let t = 0; t < 1.3 && !ev.some((i) => i.t === 'bail'); t += DT) { s.update({ fwd: 0, back: 0, side: 0, crouch: 0 }, DT); if (s.state === 'grind' && s.grind.time > 0.15) { good = true; break; } } } ok(`${n}: da się wskoczyć (${kier > 0 ? 'w stronę +u' : 'w stronę −u'})`, good); }
}
// Wyjazdy za oboma końcami, wobec wszystkich brył świata (także landmarków), drzew i latarni: [nazwa, osie, u0, u1, v0, v1, metry za końcem, metry na boki].
for (const [n, o, u0, u1, v0, v1, daleko, bok] of [['murek', MUREK, MUREK.u0, MUREK.u1, MUREK.v0, MUREK.v1, 6, 1.5], ['głaz-ława', D, -1.42, 1.42, D.v - 0.75, D.v + 0.74, 5, 0.6], ['granit', GRANIT, GRANIT.u0, GRANIT.u1, GRANIT.v0, GRANIT.v1, 6, 1.5], ['ława, prosta krawędź', LAWA, -LAWA.L, LAWA.L, -LAWA.W, 0, 6, 1.5], ['ława, skośna krawędź', LAWA, -LAWA.L, LAWA.L, 0, LAWA.W, 6, 1.5]]) for (const [k, e, g] of [['+u', u1, 1], ['−u', u0, -1]]) {
  let stoi = ''; const wolno = (t, v) => { const [x, z] = o.w(e + g * t, v); if (W.hits(x, z, 0, 0.12, 1.75) || W.floor(x, z, 0.5) > 0.02) { const s = W.solids.find((q) => q.y0 < 1.75 && q.y1 > 0.02 && !q.canopy && x > q.x0 - 0.13 && x < q.x1 + 0.13 && z > q.z0 - 0.13 && z < q.z1 + 0.13); return s?.id ?? 'bryła'; } if (drzewa.some(([X, Z]) => Math.hypot(X - x, Z - z) < 0.3)) return 'drzewo'; return lampy.some(([X, Z]) => Math.hypot(X - x, Z - z) < 0.2) ? 'latarnia' : ''; };
  for (let t = 0.2; t <= daleko && !stoi; t += 0.15) for (let v = v0 - bok; v <= v1 + bok + 0.01; v += 0.15) { const co = wolno(t, v); if (co) { stoi = `${co} ${t.toFixed(1)} m za końcem, v ${v.toFixed(1)}`; break; } }
  ok(`${n}: wyjazd ${k} wolny na ${daleko} m`, !stoi, stoi);
}
{ let trawa = 0; for (const [o, u0, u1, v] of [[D, -5, 5, D.v], [MUREK, MUREK.u0 - 5, MUREK.u1 + 5, -0.1]]) for (let u = u0; u < u1; u += 0.2) if (!(o === MUREK && u > MUREK.u0 && u < MUREK.u1) && P.at(...o.w(u, v)) === 'trawa') trawa++; ok('na wprost murka i głazu-ławy nie ma trawy', !trawa, `${trawa} punktów`); }
{ let n = 0; for (const [u, v] of LAWKI) { const [x, z] = MUREK.w(u, v); if (Object.values(city.tiles).some((t) => { for (let i = 0; i < t.props.length; i += 5) if (t.props[i] === 0 &&  Math.hypot(t.props[i + 1] / 100 - x, t.props[i + 2] / 100 - z) < 1.6) return true; return false; })) n++; } ok('ławki z oparciem stoją przy murku', n === LAWKI.length); ok('okrągła ławka obejmuje drzewo', drzewa.some(([x, z]) => Math.hypot(x - KRAG.drzewo[0], z - KRAG.drzewo[1]) < 0.1)); }
{ // rurki przy trawniku: od strony płyt da się na nie wskoczyć w obu kierunkach, a zeskok i zjazd z końca nie kończą się na trawie
  const { s: d, start, ride } = probny(W, E, null), DRAG = { trawa: 4 }, R = E.filter((e) => e.place === 'rurka przy trawniku'), dl = (e) => Math.hypot(e.bx - e.ax, e.bz - e.az), suma = R.reduce((q, e) => q + dl(e), 0), plan = MEBLE.rurki.reduce((q, r) => q + r.p.slice(1).reduce((w, b, i) => w + Math.hypot(b[0] - r.p[i][0], b[1] - r.p[i][1]), 0), 0); d.surface = (x, z) => (d.y > 0.12 ? 0 : DRAG[P.at(x, z)] ?? 0);
  ok('rurki przy trawniku: całe są na liście do ślizgu', suma > plan * 0.97 && R.every((e) => Math.abs(e.y - RURKI.h - RURKI.r) < 0.01), `${suma.toFixed(0)} z ${plan.toFixed(0)} m`);
  let trawa = 0; for (const e of R) for (let t = 0.1; t < dl(e); t += 0.2) if (P.at(e.ax + ((e.bx - e.ax) * t) / dl(e), e.az + ((e.bz - e.az) * t) / dl(e)) === 'trawa') trawa++; ok('rurki przy trawniku: stoją na płytach', !trawa, `${trawa} miejsc na trawie`);
  const zle = {}, brak = []; let n = 0, dobre = 0; for (const e of R.filter((q) => dl(q) > 3.2)) for (const sgn of [1, -1]) for (const out of [0.3, 9]) { let jest = false, czysto = false; for (const k of [1, -1]) for (const ang of [10, 16, 24]) for (const v of [4, 5]) for (const part of [0.2, 0.4]) { if (czysto) continue; const q = start(e, k, sgn, ang, v, part); if (!q || P.at(q.x, q.z) === 'trawa') continue; const r = ride(q, v, out); if (!r.grind) continue; jest = true; if (r.bail) zle[r.bail] = (zle[r.bail] ?? 0) + 1; else czysto = true; } n++; if (czysto) dobre++; else brak.push(`${jest ? 'gleba' : 'nie złapana'} ${e.ax.toFixed(0)},${e.az.toFixed(0)} ${sgn > 0 ? '→' : '←'}${out < 1 ? ' zeskok' : ' koniec'}`); }
  ok('rurki przy trawniku: ślizg i czyste zejście', dobre >= n * 0.85, `${dobre} z ${n} ${JSON.stringify(zle)} ${brak.join('; ')}`);
}
{ // rysunek: bez złych liczb, nic pod ziemią, trójkąty zwrócone tak jak normalne, wierzchy na wysokości kolizji
  const [m] = palacPlac({ propMaterial: undefined }), g = m.geometry, p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array, ix = g.index.array; let nan = 0, dol = 0, odwrotne = 0;
  for (const a of [p, n, c]) for (const v of a) if (!Number.isFinite(v)) nan++; for (let i = 1; i < p.length; i += 3) if (p[i] < 0) dol++;
  for (let i = 0; i < ix.length; i += 3) { const [a, b, d] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], e = [0, 1, 2].map((k) => p[b + k] - p[a + k]), f = [0, 1, 2].map((k) => p[d + k] - p[a + k]), q = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], L = Math.hypot(...q); if (L > 1e-7 && q.reduce((s, v, k) => s + v * (n[a + k] + n[b + k] + n[d + k]), 0) < -0.2 * L) odwrotne++; }
  ok('rysunek', !nan && !dol && odwrotne < 12 && ix.length / 3 < 40000, `${ix.length / 3} trójkątów, złe liczby ${nan}, pod ziemią ${dol}, odwrócone ${odwrotne}`);
}
{ // żywopłoty przy ul. Fangora: w każdej przerwie da się przejść i przejechać na wprost przez obie strony ulicy, pod kołami nie ma trawy
  const F = FANGORA, w = (u, v) => [F.x + F.ux * u - F.uz * v, F.z + F.uz * u + F.ux * v]; let n = 0, zajete = 0, trawa = 0, zielen = 0; for (let u = F.faza + F.zielen + 0.5; u < 122; u += F.krok) for (const v of [0, 6.4]) { n++; for (let d = -2; d <= 2; d += 0.2) { const [x, z] = w(u, v + d); if (W.hits(x, z, 0.1, 0.35, 1.7) && !(v && u > 68 && u < 79)) { zajete++; break; } if (P.at(x, z) === 'trawa') { trawa++; break; } } if (W.hits(...w(u + 2, v), 0.1, 0.2, 1.7)) zielen++; }
  ok('żywopłoty przy Fangora: 3 m zieleni, 1 m przerwy', n > 50 && !zajete && !trawa && zielen >= n - 5, `${n} przerw, zajętych ${zajete}, z trawą ${trawa}, zieleń za przerwą ${zielen}`);
}
console.log(zle ? `BŁĄD plac przed Pałacem: ${zle}` : 'OK   plac przed Pałacem'); process.exit(zle ? 1 : 0);
