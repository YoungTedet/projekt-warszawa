// Tester budowy teatru na placu Centralnym (src/landmarks/budowa-tr.js): trzy wejścia dla pieszego i deski, przejazdy przez podjazdy, wskoki na krawędzie,
// wykop nie do przejścia, liczba krawędzi, ramp i podestów, piesi omijający teren i rysunek bez złych liczb.
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { Mover } from '../src/player/movement.js';
import { inPolygon, distToSegment } from '../src/geo/polygon.js';
import { cityEdges } from '../src/skate/edges.js';
import { Skater, LEVELS } from '../src/skate/skater.js';
import { SITE } from '../src/landmarks/muzeum-sztuki.js';
import { SPOTY } from '../src/landmarks/spoty.js';
import { szukaj } from '../src/player/wspinaczka.js';
import { WEJSCIA, WYKOP, GLEBIA, PRZESZKODY, PROBY, PRZEJAZDY, naBudowe, zBudowy, otwor, budowaSolids } from '../src/landmarks/budowa-tr.js';

// Atlas nadruków rysuje się na płótnie, którego Node nie ma; do sprawdzenia siatek wystarczy atrapa.
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) }) }) }; globalThis.Path2D ??= class {};
const { budowaPrzeszkody } = await import('../src/landmarks/decor/budowa-tr.js');

const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), E = cityEdges(city, W), DT = 1 / 60;
let zle = 0; const ok = (n, good, info = '') => { console.log(`${good ? 'OK  ' : 'BŁĄD'} ${n}${info ? `: ${info}` : ''}`); if (!good) zle++; };
const lista = (n, k) => Object.values(city.tiles).flatMap((t) => { const o = []; for (let i = 0; i < (t[n]?.length ?? 0); i += k) o.push([t[n][i] / 100, t[n][i + 1] / 100]); return o; }), stoi = [...lista('trees', 2), ...lista('lamps', 3), ...lista('parkLamps', 3), ...lista('props', 5)];
const katDo = (a, b) => Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));

// Przejazd z a do b bez skrętu (osie budowy); zwraca najwyższy punkt, glebę i jak daleko zostało.
function jedz(a, b, v, y = 0) { const A = naBudowe(...a), B = naBudowe(...b), ev = [], s = new Skater(W, E, (t, d) => ev.push({ t, ...d })), D = [B[0] - A[0], B[1] - A[1]], L = Math.hypot(...D); s.help = LEVELS.normalny; s.place(...A, katDo(A, B), y); s.v = v; let naj = 0, dal = 0; for (let t = 0; t < 22 && dal < L; t += DT) { s.update({ fwd: s.v < v ? 1 : 0, back: 0, side: 0, crouch: 0 }, DT); naj = Math.max(naj, s.y); dal = Math.max(dal, ((s.x - A[0]) * D[0] + (s.z - A[1]) * D[1]) / L); if (ev.some((e) => e.t === 'bail')) break; } return { naj, dal, L, gleba: ev.find((e) => e.t === 'bail')?.reason }; }
function idz(a, b) { const A = naBudowe(...a), B = naBudowe(...b), m = new Mover(W); m.teleport(...A, katDo(A, B)); for (let t = 0; t < 40; t += DT) { m.yaw = katDo([m.x, m.z], B); m.update({ fwd: 1, side: 0, up: 0, fast: false }, DT); if (Math.hypot(m.x - B[0], m.z - B[1]) < 0.6) return true; } return false; }

for (const q of WEJSCIA) {
  const { a, b, szer } = otwor(q), m = zBudowy((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), d = [(b[0] - a[0]) / szer, (b[1] - a[1]) / szer], n0 = zBudowy(151 - d[1], -48 + d[0]), g = inPolygon(...naBudowe(m[0] + n0[0], m[1] + n0[1]), [SITE]) ? 1 : -1, n = [n0[0] * g, n0[1] * g], P = (k) => [m[0] + n[0] * k, m[1] + n[1] * k], w = q.wolne;
  ok(`wejście „${q.id}”: szerokość`, szer >= 1.6, `${szer.toFixed(2)} m, środek ${naBudowe(...m).map((v) => v.toFixed(1)).join(', ')}`);
  if (!q.skos) /* przez skośny wyjazd prowadzi trasa wyścigu, sprawdza ją test:wyscig */ for (const [n2, x, y] of [['do środka', P(-9), P(w)], ['na zewnątrz', P(w), P(-9)]]) { ok(`wejście „${q.id}”: pieszo ${n2}`, idz(x, y)); for (const v of [3.5, 6]) { const r = jedz(x, y, v); ok(`wejście „${q.id}”: na desce ${n2}, ${v} m/s`, r.dal >= r.L && !r.gleba, r.gleba ? `gleba ${r.gleba} po ${r.dal.toFixed(1)} m` : `do ${r.naj.toFixed(2)} m`); } }
  const blisko = stoi.filter(([x, z]) => { const [u, v] = zBudowy(x, z), t = (u - m[0]) * n[0] + (v - m[1]) * n[1], w = Math.abs(-(u - m[0]) * n[1] + (v - m[1]) * n[0]); return Math.abs(t) < 8 && w < szer / 2; }); ok(`wejście „${q.id}”: nic nie stoi w przejściu`, !blisko.length, blisko.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(', '));
  ok(`wejście „${q.id}”: piesi omijają`, city.omijaj.some(([x, z, r]) => Math.hypot(x - naBudowe(...m)[0], z - naBudowe(...m)[1]) < r + 0.7));
}
for (const [n, a, b, v, h0, h1] of PRZEJAZDY) { const r = jedz(a, b, v); ok(`przejazd: ${n}`, r.dal >= r.L && !r.gleba && r.naj >= h0 - 0.06 && r.naj < h1, `${v} m/s, do ${r.naj.toFixed(2)} m${r.gleba ? `, gleba ${r.gleba} po ${r.dal.toFixed(1)} m` : ''}`); }
// Próby wskoku: [nazwa, początek, koniec, wysokość, strona najazdu ±1 (na prawo od kierunku = 1)].
for (const [n, a, b, h, k, y0 = 0] of PROBY) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), D = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], w = (t, d) => naBudowe(a[0] + D[0] * t - D[1] * d, a[1] + D[1] * t + D[0] * d), p = w(0, 0), q = w(L, 0), na = E.filter((e) => Math.abs(e.y - h) < 0.06 && [[e.ax, e.az], [e.bx, e.bz]].every((o) => distToSegment(...o, ...p, ...q) < 0.4)), len = na.reduce((s, e) => Math.max(s, Math.hypot(e.bx - e.ax, e.bz - e.az)), 0); ok(`${n}: na liście do ślizgu`, len > L * 0.85, `${len.toFixed(1)} z ${L.toFixed(1)} m na ${h} m`);
  const wyn = [1, -1].filter((kier) => { for (const part of [0.15, 0.3, 0.5]) for (const ang of [8, 14, 20, 28]) for (const pop of [0.42, 0.7, 1]) { const r = (ang * Math.PI) / 180, d = LEVELS.normalny, vy = 4.1 * d.pop, T = (vy + Math.sqrt(Math.max(0, vy * vy - 2 * 9.4 * (h - y0)))) / 9.4, V = 4.5, du = Math.cos(r) * kier, dv = -k * Math.sin(r), t0 = (kier > 0 ? L * part : L - L * part) - du * V * T, w0 = -dv * V * T, A = w(t0, w0), B = w(t0 + du, w0 + dv), ev = [], s = new Skater(W, E, (t, i) => ev.push({ t, ...i })); s.help = d; s.place(...A, katDo(A, B), y0); s.v = V; s.charging = true; s.charge = pop; s.prevCrouch = true; for (let t = 0; t < 1.3 && !ev.some((i) => i.t === 'bail'); t += DT) { s.update({ fwd: 0, back: 0, side: 0, crouch: 0 }, DT); if (s.state === 'grind' && s.grind.time > 0.15) return true; } } return false; });
  ok(`${n}: da się wskoczyć`, wyn.length > 0, `${wyn.length} z 2 kierunków`);
}
{ // wykop: dno jest tylko narysowane, więc nie może się na nie dostać ani pieszy (skok i wspinanie), ani deska z największego wyskoku z przeszkód i kładki
  const { u: [u0, u1], v: [v0, v1] } = WYKOP, K = 0.25, B0 = [u0 - 9, v0 - 9], nx = Math.ceil((u1 - u0 + 18) / K), ny = Math.ceil((v1 - v0 + 18) / K), stan = new Map(), Q = [], P = (i, j) => [B0[0] + i * K, B0[1] + j * K], dno = []; const dodaj = (i, j, y, skad) => { const k = `${i},${j},${Math.round(y * 5)}`; if (i < 0 || j < 0 || i >= nx || j >= ny || stan.has(k)) return; stan.set(k, skad); const p = P(i, j); if (y < 0.3 && inPolygon(...p, [GLEBIA])) { dno.push(`${p.map((v) => v.toFixed(1)).join(', ')} ← ${skad}`); return; } Q.push([i, j, y]); };
  for (let i = 0; i < nx; i++) for (const j of [0, ny - 1]) { const p = naBudowe(...P(i, j)); if (!W.hits(...p, 0.02, 0.2, 1.7)) dodaj(i, j, 0, 'ziemia'); }
  let wsp = 0; const blisko = (u, v) => GLEBIA.some((a, i) => distToSegment(u, v, ...a, ...GLEBIA[(i + 1) % GLEBIA.length]) < 4);
  while (Q.length && dno.length < 5) { const [i, j, y] = Q.pop(), at = P(i, j), p0 = naBudowe(...at);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = naBudowe(...P(i + a, j + b)); if (W.hits(...p, y + 0.95, 0.15, 1.5)) continue; const f = W.floor(...p, y + 0.95); dodaj(i + a, j + b, f, `skok z ${at.map((v) => v.toFixed(1))} na ${y.toFixed(2)}`); }
    if (blisko(...at) && !W.hits(...p0, y, 0.3, 1.7, -0.04)) for (let k = 0; k < 12; k++) { const q = szukaj(W, ...p0, y, (k * Math.PI) / 6); wsp++; if (q) { const [u, v] = zBudowy(q.x, q.z); dodaj(Math.round((u - B0[0]) / K), Math.round((v - B0[1]) / K), q.y, `wspinanie z ${at.map((v) => v.toFixed(1))} na ${y.toFixed(2)}`); } } }
  ok('wykop: na dno nie da się dostać skokiem ani wspinaniem', !dno.length, dno.length ? dno.join(' | ') : `${stan.size} miejsc, ${wsp} prób wspinania`);
}
{ const w = (x, z) => inPolygon(x, z, [SITE]), e = E.filter((q) => w((q.ax + q.bx) / 2, (q.az + q.bz) / 2)), m = e.reduce((s, q) => s + Math.hypot(q.bx - q.ax, q.bz - q.az), 0), moje = budowaSolids().filter((s) => s.id === 'budowa'), rampy = moje.filter((s) => s.ramp), pady = PRZESZKODY.flatMap((p) => [...p.pola, ...p.bryly.filter(([a, b, c, d, h]) => (b - a) * (d - c) > 1.4 && h <= 1.3)]);
  ok('ile jest do jazdy', e.length >= 90 && m >= 380 && rampy.length >= 10 && pady.length >= 20, `${e.length} krawędzi (${m.toFixed(0)} m), ${rampy.length} ramp, ${pady.length} podestów i banków; przed zmianą 9 krawędzi (39 m), 1 rampa, 3 podesty`);
  const zakaz = moje.filter((s) => s.rings[0].some(([x, z]) => x > 16 && x < 100 && z > -243 && z < -170)); ok('zakazany prostokąt przy Pałacu wolny', !zakaz.length, `${zakaz.length} brył`);
  for (const s of SPOTY.filter((q) => w(q.x, q.z))) if (s.skate) { const f = moje.filter((b) => b.rings[0].some(([x, z]) => Math.hypot(x - s.skate[0], z - s.skate[1]) < 2)); ok(`start spotu „${s.name}” wolny`, !f.length); } }
{ let tr = 0, nan = 0, dol = 0, odw = 0, siatek = 0; const siatki = budowaPrzeszkody(); for (const o of siatki) { siatek++; const g = o.geometry, p = g.attributes.position.array, n = g.attributes.normal.array, ix = g.index?.array ?? Uint32Array.from({ length: p.length / 3 }, (_, i) => i); for (const a of [p, n]) for (const v of a) if (!Number.isFinite(v)) nan++; for (let i = 1; i < p.length; i += 3) if (p[i] < -0.001) dol++; let k = 0;
  for (let i = 0; i < ix.length; i += 3) { const [a, b, d] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], e = [0, 1, 2].map((q) => p[b + q] - p[a + q]), f = [0, 1, 2].map((q) => p[d + q] - p[a + q]), q = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], L = Math.hypot(...q); if (L > 1e-7 && q.reduce((s, v, m) => s + v * (n[a + m] + n[b + m] + n[d + m]), 0) < -0.2 * L) k++; } tr += ix.length / 3; if (k) console.log(`     ${o.name}: ${k} odwróconych`); odw += k; }
  let naraz = 0; const ile = (g) => (g ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0); for (let u = -140; u <= -50; u += 6) for (let v = -36; v <= 50; v += 6) { const [x, z] = naBudowe(u, v); naraz = Math.max(naraz, siatki.reduce((s, o) => { const { at, near, far, gone } = o.userData.lod, q = o.boundingSphere ?? o.geometry.boundingSphere, d = Math.hypot(q.center.x - x, 1.7, q.center.z - z) - q.radius; return s + ile(d < at ? near : gone && d > gone ? null : far); }, 0)); }
  ok('rysunek', !nan && !dol && odw < 20 && naraz < 68000, `${siatek} siatek, ${tr} trójkątów, z jednego miejsca najwyżej ${Math.round(naraz)}, złe liczby ${nan}, pod ziemią ${dol}, odwrócone ${odw}`); }
console.log(zle ? `BŁĄD budowa teatru: ${zle}` : 'OK   budowa teatru'); process.exit(zle ? 1 : 0);
