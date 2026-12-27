// Tester oznakowania dróg rowerowych (src/data/rowerowe.js, rysuje src/world/markings.js): sprawdza narysowane trójkąty, nie same punkty. Bez przeglądarki.
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { rowerowe, ZNAK, ROWER, STRZALKA } from '../src/data/rowerowe.js';
import { JEDEN } from '../src/data/rowerowe-osm.js';
import { drawMarkings } from '../src/world/markings.js';
import { MeshBuilder } from '../src/world/geometry.js';

const read = async (p) => JSON.parse(await readFile(new URL(p, import.meta.url))), city = applyLandmarks(await read('../public/data/city.json')), tiles = Object.values(city.tiles), t0 = performance.now(), znaki = rowerowe(city), ms = performance.now() - t0;
let bledy = 0; const ok = (co, dobrze, wiecej = '') => { if (!dobrze) bledy++; console.log(`${dobrze ? 'OK   ' : 'BŁĄD '}${co}${wiecej !== '' ? `: ${wiecej}` : ''}`); }, gdzie = (l) => l.slice(0, 8).map((q) => `(${q.x.toFixed(1)}, ${q.z.toFixed(1)})`).join(' ');
const pts = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };

// Odcinki dróg rowerowych z odległością od początku linii, przedziały szare i czerwone jak w cycleway() z ground.js.
const S = [], jedno = new Map(JEDEN.map((q) => [q.slice(0, 4).join(), q[4]]));
for (const t of tiles) for (const w of t.paths) if (w.k === 'c') { const p = pts(w.p), l = p.slice(1).map((q, i) => ({ a: p[i], b: q, L: Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), w })); let s = 0; for (const q of l) { q.s = s; s += q.L; } for (const q of l) { q.koniec = s; q.kier = jedno.get([w.p[0], w.p[1], w.p.at(-2), w.p.at(-1)].join()) ?? 0; if (q.L > 1e-3) S.push(q); } }
const rzut = (q, x, z) => { const ux = (q.b[0] - q.a[0]) / q.L, uz = (q.b[1] - q.a[1]) / q.L, dx = x - q.a[0], dz = z - q.a[1]; return { u: dx * ux + dz * uz, v: dz * ux - dx * uz, ux, uz }; };
const w = (f, s, e = 0) => { for (let i = 0; i < (f?.length ?? 0); i += 2) if (s > f[i] / 100 - e && s < f[i + 1] / 100 + e) return true; return false; };
const obok = (x, z, r = 4) => S.filter((q) => Math.min(q.a[0], q.b[0]) - r < x && Math.max(q.a[0], q.b[0]) + r > x && Math.min(q.a[1], q.b[1]) - r < z && Math.max(q.a[1], q.b[1]) + r > z);
const szary = (x, z, l) => l.some((q) => { const { u, v } = rzut(q, x, z), t = Math.max(0, Math.min(q.L, u)), s = q.s + t, wew = q.w.x ? !w(q.w.r, s) && q.s + u > -1e-3 && q.s + u < q.koniec + 1e-3 : !q.w.e || w(q.w.e, s, 1e-3); return wew && Math.hypot(u - t, v) <= q.w.w / 200 + 1e-3; });
const czerwony = (x, z, l) => l.some((q) => { const { u, v } = rzut(q, x, z); return u > 0 && u < q.L && w(q.w.r, q.s + u) && Math.abs(v) < q.w.w / 200 + 0.27; });
const inne = []; // to, na czym znak leżeć nie może: [x1, z1, x2, z2, pół szerokości]
for (const t of tiles) {
  for (const r of t.rails) { const p = pts(r); for (let i = 1; i < p.length; i++) inne.push([...p[i - 1], ...p[i], 1.35, 'tor']); }
  for (const [l, h, n] of [[t.tact, 0.4, 'płytki'], [t.guide, 0.3, 'ścieżka prowadząca']]) for (let i = 0; i < (l?.length ?? 0); i += 4) { const x = l[i] / 100, z = l[i + 1] / 100, c = (Math.cos(l[i + 2] / 1000) * l[i + 3]) / 200, s = (Math.sin(l[i + 2] / 1000) * l[i + 3]) / 200; inne.push([x - c, z - s, x + c, z + s, h, n]); }
  for (const f of t.kerbs) { let X = 0, Z = 0; for (let i = 1; i < f.length; i += 4) { const x = X, z = Z; X += f[i]; Z += f[i + 1]; if (i > 1) inne.push([x / 100, z / 100, X / 100, Z / 100, 0.6, 'krawężnik']); } }
}
const pola = new Map(); for (const q of inne) for (let i = Math.floor((Math.min(q[0], q[2]) - 2) / 10); i <= Math.floor((Math.max(q[0], q[2]) + 2) / 10); i++) for (let j = Math.floor((Math.min(q[1], q[3]) - 2) / 10); j <= Math.floor((Math.max(q[1], q[3]) + 2) / 10); j++) { const k = `${i},${j}`; if (!pola.has(k)) pola.set(k, []); pola.get(k).push(q); }
const na = (x, z) => (pola.get(`${Math.floor(x / 10)},${Math.floor(z / 10)}`) ?? []).find(([a, b, c, d, h]) => { const L = Math.hypot(c - a, d - b); if (L < 1e-6) return false; const u = ((x - a) * (c - a) + (z - b) * (d - b)) / L; return u > 0 && u < L && Math.abs((z - b) * (c - a) - (x - a) * (d - b)) / L < h; })?.[5];

// ---------- narysowane trójkąty ----------
const poza = [], kolizje = new Map(), ile = [0, 0, 0]; let wDol = 0, najwiecej = 0, wszystkie = 0;
for (const t of tiles) for (let i = 0; i < t.rowerowe.length; i += 6) {
  const mb = new MeshBuilder(true), q = { x: t.rowerowe[i + 1] / 100, z: t.rowerowe[i + 2] / 100 }; drawMarkings(mb, { rowerowe: t.rowerowe.slice(i, i + 6) }, { r: 1, g: 1, b: 1 }, () => {}); const n = mb.i.length / 3, P = mb.p; ile[t.rowerowe[i]]++; wszystkie += n; if (t.rowerowe[i] === ZNAK.ROWER) najwiecej = Math.max(najwiecej, n);
  for (let k = 0; k < mb.i.length; k += 3) { const [a, b, c] = [mb.i[k] * 3, mb.i[k + 1] * 3, mb.i[k + 2] * 3]; if ((P[b] - P[a]) * (P[c + 2] - P[a + 2]) - (P[c] - P[a]) * (P[b + 2] - P[a + 2]) > 1e-9) wDol++; }
  const l = obok(q.x, q.z, 8); let zly = false; for (let k = 0; k < P.length; k += 3) { const x = P[k], z = P[k + 2]; if (!szary(x, z, l)) zly = true; const co = czerwony(x, z, l) ? 'czerwony przejazd' : na(x, z); if (co) kolizje.set(q, co); } if (zly) poza.push(q);
}
ok('rowery, strzałki i pasy w kaflach', ile[0] >= 150 && ile[1] >= 40 && ile[2] >= 60 && ile[0] + ile[1] + ile[2] === znaki.length, `${ile.join(', ')} (${wszystkie} trójkątów)`);
ok('trójkąty patrzą w górę', wDol === 0, wDol); ok('rower najwyżej 150 trójkątów', najwiecej > 0 && najwiecej <= 150, najwiecej);
ok('znaki w całości na szarym asfalcie drogi rowerowej', !poza.length, `poza ${poza.length} ${gdzie(poza)}`);
ok('nic na krawężniku, torze, płytkach ani czerwonym przejeździe', !kolizje.size, `${kolizje.size} ${[...kolizje].slice(0, 6).map(([q, c]) => `${c} (${q.x.toFixed(1)}, ${q.z.toFixed(1)})`).join(' ')}`);

// ---------- nakładanie, strona i kierunek ----------
const rozmiar = (q) => (q.typ === ZNAK.PASY ? [q.p / 200, q.q / 200] : (q.typ === ZNAK.ROWER ? ROWER : STRZALKA).map((v) => (v * q.p) / 2000)), rogi = (q) => { const [l, h] = rozmiar(q), c = Math.cos(q.a), s = Math.sin(q.a); return [[l, h], [l, -h], [-l, -h], [-l, h]].map(([u, v]) => [q.x + u * c - v * s, q.z + u * s + v * c]); };
const rozne = (p, q) => [p.a, p.a + Math.PI / 2, q.a, q.a + Math.PI / 2].some((a) => { const [A, B] = [p, q].map((r) => rogi(r).map(([x, z]) => x * Math.cos(a) + z * Math.sin(a))); return Math.min(...A) > Math.max(...B) || Math.min(...B) > Math.max(...A); });
const na2 = []; for (let i = 0; i < znaki.length; i++) for (let j = i + 1; j < znaki.length; j++) if (Math.hypot(znaki[i].x - znaki[j].x, znaki[i].z - znaki[j].z) < 9 && !rozne(znaki[i], znaki[j])) na2.push(znaki[i]);
ok('nic się nie nakłada', !na2.length, `${na2.length} ${gdzie(na2)}`);
const strona = [], skos = []; let dwa = 0, jeden = 0;
for (const q of znaki) {
  const m = obok(q.x, q.z).map((o) => ({ o, ...rzut(o, q.x, q.z) })).filter((r) => r.u > -0.3 && r.u < r.o.L + 0.3).sort((a, b) => Math.abs(a.v) - Math.abs(b.v))[0]; if (!m) { strona.push(q); continue; }
  const cos = Math.cos(q.a) * m.ux + Math.sin(q.a) * m.uz; if (Math.abs(cos) < 0.94) skos.push(q); if (q.typ === ZNAK.PASY) continue;
  if (m.o.kier) { jeden++; if (Math.sign(cos) !== m.o.kier || Math.abs(m.v) > 0.12) strona.push(q); } else { dwa++; if (m.v * Math.sign(cos) < 0.1) strona.push(q); } // v > 0: po prawej, patrząc zgodnie z linią
}
ok('rower i strzałka po prawej stronie, zgodnie z kierunkiem jazdy', !strona.length, `dwukierunkowe ${dwa}, jednokierunkowe ${jeden}, źle ${strona.length} ${gdzie(strona)}`); ok('znaki i pasy wzdłuż osi drogi, bez skosu', !skos.length, `${skos.length} ${gdzie(skos)}`);

// ---------- pasy tam, gdzie trzeba, i nie za gęsto ----------
const P = znaki.filter((q) => q.typ === ZNAK.PASY), ZEBRY = { Marszałkowska: [[213, -210], [251, -222], [257, -80], [160, -350], [148, -360], [200, -364]], Świętokrzyska: [[142, -397], [138, -388], [200, -405], [179, -409], [308, -436], [340, -447]], 'plac przy metrze Centrum': [[322, 98], [304, 112], [382, 117]] };
for (const [n, l] of Object.entries(ZEBRY)) { const brak = l.filter(([x, z]) => !P.some((q) => Math.hypot(q.x - x, q.z - z) < 4)); ok(`przejścia przy zebrach: ${n}`, !brak.length, `${l.length - brak.length} z ${l.length} ${brak.join(' ')}`); }
const gesto = P.filter((q, i) => P.some((r, j) => j > i && r.S === q.S && Math.abs(r.s - q.s) < 6)); ok('przejścia co najmniej 6 m od siebie', !gesto.length, `${gesto.length} ${gdzie(gesto)}`);
const daleko = S.filter((q) => q.L > 1 && q.w.w >= 185 && q.koniec > 90 && !q.w.x).filter((q) => { const x = (q.a[0] + q.b[0]) / 2, z = (q.a[1] + q.b[1]) / 2; return !znaki.some((r) => r.typ === ZNAK.ROWER && Math.hypot(r.x - x, r.z - z) < 75); }); ok('na długich odcinkach rower co kilkadziesiąt metrów', !daleko.length, `bez znaku ${daleko.length} ${gdzie(daleko.map((q) => ({ x: q.a[0], z: q.a[1] })))}`);
const pierwszy = JSON.stringify(tiles.map((t) => t.rowerowe)); rowerowe(city); ok('zawsze w tych samych miejscach', JSON.stringify(tiles.map((t) => t.rowerowe)) === pierwszy);
const zamek = await read('../public/data/zamek.json'); ok('okolice Zamku też się liczą', Array.isArray(rowerowe(zamek, { jeden: [], pasy: [] })) && Object.values(zamek.tiles).every((t) => t.rowerowe.length % 6 === 0), Object.values(zamek.tiles).reduce((n, t) => n + t.rowerowe.length / 6, 0));
ok('czas przy wczytaniu', ms < 150, `${ms.toFixed(0)} ms`);
process.exit(bledy ? 1 : 0);
