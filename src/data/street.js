// Prawdziwe wyposażenie ulic z OSM: ławki, słupki, przystanki, sygnalizatory, latarnie, płoty, perony.
import { PROP } from './props.js';
import { distToSegment } from '../geo/polygon.js';
import { FENCE, toLocal } from '../skate/zagroda.js';

const NODE = (t) => {
  if (t.amenity === 'bench') return PROP.BENCH; if (t.amenity === 'waste_basket') return PROP.BIN; if (t.amenity === 'bicycle_parking') return PROP.RACK;
  if (t.amenity === 'parcel_locker') return PROP.LOCKER; if (t.amenity === 'post_box') return PROP.POST; if (t.barrier === 'bollard') return PROP.BOLLARD;
  if (t.advertising === 'column') return PROP.COLUMN; if (t.advertising === 'billboard' || t.advertising === 'board') return PROP.BILLBOARD; if (t.shop === 'kiosk') return PROP.KIOSK;
  if (t.amenity === 'bicycle_rental') return PROP.RENTAL;
  if (t.highway === 'bus_stop') return PROP.SHELTER; return null;
};
const LEN = { [PROP.BENCH]: 2, [PROP.BIN]: 0.42, [PROP.RACK]: 0.9, [PROP.LOCKER]: 2.4, [PROP.POST]: 0.5, [PROP.BOLLARD]: 0.14, [PROP.COLUMN]: 1.3, [PROP.BILLBOARD]: 4, [PROP.KIOSK]: 2.8, [PROP.SHELTER]: 4.2, [PROP.RENTAL]: 0.7 };

export function streetEquipment({ elements, nodes, polygons, roads, footways, rails, blocked, canopyNear, box, clip, crossings = [] }) {
  const props = [], lamps = [], parkLamps = [], signals = [], fences = [], slabs = [];
  const inBox = ([x, z]) => x > box.minX + 1 && x < box.maxX - 1 && z > box.minZ + 1 && z < box.maxZ - 1;
  const near = (segs, x, z) => { let best = null, bd = Infinity; for (const s of segs) { if (Math.abs(s[0] - x) > 300) continue; const d = distToSegment(x, z, s[0], s[1], s[2], s[3]) - s[4]; if (d < bd) { bd = d; best = s; } } return best && { d: bd, s: best, a: Math.atan2(best[3] - best[1], best[2] - best[0]) }; };
  // Kąt, przy którym lokalna oś +z obiektu patrzy w stronę odcinka.
  const facing = (n, x, z) => { const side = (x - n.s[0]) * -Math.sin(n.a) + (z - n.s[1]) * Math.cos(n.a); return side > 0 ? n.a + Math.PI : n.a; };
  const walk = footways.flatMap(({ line, width }) => line.slice(1).map((q, i) => [...line[i], ...q, width / 2]));
  // Kierunek patrzenia z OSM: stopnie od północy albo skrót strony świata. Przód mebla to lokalna oś +z, stąd obrót o 180° przy ławce.
  const compass = (d) => { if (!d) return null; const i = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'].indexOf(String(d).toUpperCase()), n = i < 0 ? Number(d) : i * 22.5; return Number.isFinite(n) ? n : null; };
  const push = (type, x, z, a, len = LEN[type]) => props.push([type, x, z, a, len]);
  const railSegs = rails.flatMap((l) => l.slice(1).map((q, i) => [...l[i], ...q, 1.4]));
  // Węzeł z OSM bywa tuż przy torze albo na nim. Rzecz szersza niż prześwit odsuwamy prostopadle do toru, a gdy nie ma dokąd, pomijamy.
  const offRails = (x, z, m) => {
    const n = near(railSegs, x, z); if (!n || n.d >= m) return [x, z]; const u = [-Math.sin(n.a), Math.cos(n.a)], side = (x - n.s[0]) * u[0] + (z - n.s[1]) * u[1] < 0 ? -1 : 1;
    for (const k of [side, -side]) for (let d = 0.1; d < 5; d += 0.2) { const q = [x + u[0] * k * d, z + u[1] * k * d]; if (near(railSegs, ...q).d >= m && !(near(roads, ...q)?.d < Math.max(0.3, m - 0.4)) && !blocked(...q, Math.max(0.3, m - 0.4))) return q; } return null;
  };

  // Węzeł świateł bywa na samym przejściu albo za nim. Auto staje przed węzłem, więc cofamy go wzdłuż jezdni przed pasy i przejazd rowerowy.
  const cross = crossings.flatMap(({ line, half }) => line.slice(1).map((q, i) => [...line[i], ...q, half])), major = roads.lines.filter((l) => !l.minor);
  const before = (l, i, ang) => {
    let at = l.line[i], line = l.line, k = i, u = [Math.cos(ang), Math.sin(ang)], sign = 1, moved = 0; const near = cross.filter((c) => distToSegment(at[0], at[1], c[0], c[1], c[2], c[3]) < 26);
    { const j = i ? i - 1 : 1, v = i ? [at[0] - line[j][0], at[1] - line[j][1]] : [line[j][0] - at[0], line[j][1] - at[1]]; sign = v[0] * u[0] + v[1] * u[1] >= 0 ? 1 : -1; }
    const back = (d) => { // d metrów pod prąd, także przez granicę odcinków OSM
      for (let guard = 0; d > 0.01 && guard < 40; guard++) {
        const j = k - sign; if (j < 0 || j >= line.length) { const w = major.find((m) => m.line !== line && m.line.length > 1 && [0, m.line.length - 1].some((e) => { const q = m.line[e], r = m.line[e ? e - 1 : 1], L = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1; return Math.hypot(q[0] - line[k][0], q[1] - line[k][1]) < 0.05 && ((q[0] - r[0]) * u[0] + (q[1] - r[1]) * u[1]) / L > 0.85; })); if (!w) return false; const e = Math.hypot(w.line[0][0] - line[k][0], w.line[0][1] - line[k][1]) < 0.05 ? 0 : w.line.length - 1; line = w.line; k = e; sign = e ? 1 : -1; continue; }
        const q = line[j], L = Math.hypot(at[0] - q[0], at[1] - q[1]); if (L > 0.01) u = [(at[0] - q[0]) / L, (at[1] - q[1]) / L]; if (L <= d) { d -= L; at = q; k = j; } else { at = [at[0] - u[0] * d, at[1] - u[1] * d]; d = 0; }
      } return d <= 0.01; };
    for (let n = 0; n < 5; n++) {
      let need = 0; for (const c of near) { const vx = c[2] - c[0], vz = c[3] - c[1], det = u[0] * vz - u[1] * vx, sin = Math.abs(det) / (Math.hypot(vx, vz) || 1); if (sin < 0.35) continue; const t = ((c[0] - at[0]) * vz - (c[1] - at[1]) * vx) / det, w = ((c[0] - at[0]) * u[1] - (c[1] - at[1]) * u[0]) / det; if (w < -0.05 || w > 1.05 || t < -9 || t > 5) continue; need = Math.max(need, c[4] / sin + 1.2 - t); }
      if (need < 0.05 || moved > 16) break; moved += need; if (!back(need)) break;
    }
    return [at[0], at[1], Math.atan2(u[1], u[0])];
  };
  for (const e of elements) {
    const t = e.tags; if (!t || e.type !== 'node') continue;
    const p = nodes.get(e.id); if (!p || !inBox(p)) continue;
    let [x, z] = p;
    if (t.highway === 'street_lamp') {
      if (near(railSegs, x, z)?.d < 0.1) continue; // maszt w skrajni tramwaju
      if (blocked(x, z, 0)) continue;
      const n = near(roads, x, z);
      if (n && n.d < 0) continue;
      if (n && n.d < 5) { const a = facing(n, x, z); lamps.push([x, z, a + Math.PI / 2]); } else parkLamps.push([x, z]);
      continue;
    }
    if (t.highway === 'traffic_signals') {
      const lines = roads.lines.filter((l) => !l.minor && l.line.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.5)); // węzeł leży na jezdni
      for (const l of lines) {
        const i = l.line.findIndex((q) => Math.hypot(q[0] - x, q[1] - z) < 0.5), a = l.line[Math.max(0, i - 1)], b = l.line[Math.max(1, i)] ?? l.line[i];
        let ang = Math.atan2(b[1] - a[1], b[0] - a[0]); if (t['traffic_signals:direction'] === 'backward') ang += Math.PI;
        if (signals.some((s) => s[3] === e.id)) continue;
        const [sx, sz, sa] = before(l, i, ang); ang = sa; if (signals.some((s) => { const dx = s[0] - sx, dz = s[1] - sz, c = Math.cos(ang), q = Math.sin(ang); return Math.cos(s[2] - ang) > 0.7 && Math.abs(dx * c + dz * q) < 7 && Math.abs(dz * c - dx * q) < 1; })) continue; signals.push([sx, sz, ang, e.id]);
        const px = sx - Math.sin(ang) * (l.width / 2 + 0.7), pz = sz + Math.cos(ang) * (l.width / 2 + 0.7); // prawa strona jezdni
        if (!blocked(px, pz, 0.2) && !(near(roads, px, pz)?.d < 0.2)) push(PROP.SIGNAL, px, pz, ang, l.width > 8 ? Math.min(6, l.width * 0.5) : 0.2); // szeroka jezdnia: drugi sygnalizator na wysięgniku
      }
      continue;
    }
    const type = NODE(t); if (type === null) continue; { const q = offRails(x, z, { [PROP.KIOSK]: 1.9, [PROP.BENCH]: 0.6, [PROP.LOCKER]: 1.2 }[type] ?? 0.4); if (!q) continue; [x, z] = q; }
    if (type === PROP.BIN && Math.hypot(x + 459.19, z - 79.05) < 0.3) [x, z] = [-459.66, 78.26]; // w OSM stoi w obrysie ławki, a settle() odsuwał go pod nogi siedzących: tu przy jej końcu
    if (type === null || blocked(x, z, type === PROP.BOLLARD ? 0.05 : 0.3)) continue;
    const n = near(roads, x, z), w = near(walk, x, z);
    if (n && n.d < (type === PROP.BOLLARD ? 0 : 0.2)) continue;
    if (type === PROP.BENCH) { const dir = compass(t.direction), talk = Math.hypot(x - 63.2, z - 112.6) < 1, still = Math.hypot(x + 71.1, z + 192.4) < 1; /* obie ławki należą do nagranych rozmów, */ /* na tej siedzi rozmowa „palac-lawka” (rozmowy.json): zostaje przodem do rozmówców */ push(type, x, z, talk ? 2.784 : dir !== null ? (dir * Math.PI) / 180 + Math.PI : w && w.d < 6 ? facing(w, x, z) : n && !still ? facing(n, x, z) : 0, Number(t.length) > 0.5 ? Math.min(6, Number(t.length)) : 2); }
    else if (type === PROP.RACK || type === PROP.RENTAL) { const k = type === PROP.RENTAL ? 12 : Math.min(12, Math.max(2, Math.round((Number(t.capacity) || 8) / 2))), a = n && n.d < 15 ? n.a : w?.a ?? 0; for (let i = 0; i < k; i++) { const u = (i - (k - 1) / 2) * 0.9, rx = x + Math.cos(a) * u, rz = z + Math.sin(a) * u; if (!blocked(rx, rz, 0.6) && !(near(roads, rx, rz)?.d < 0.6)) push(type, rx, rz, a + Math.PI / 2); } if (type === PROP.RENTAL) for (const q of [-1, 1]) { const u = q * (k / 2 + 0.9) * 0.9, rx = x + Math.cos(a) * u, rz = z + Math.sin(a) * u; if (!blocked(rx, rz, 0.8) && !(near(roads, rx, rz)?.d < 0.6)) { push(PROP.TOTEM, rx, rz, a, 0.6); break; } } }
    else if (type === PROP.SHELTER) { if (n && !canopyNear(x, z, 7) && !props.some((q) => q[0] === PROP.SHELTER && Math.hypot(q[1] - x, q[2] - z) < 9)) { const a = facing(n, x, z), k = Math.max(0, 2.4 - n.d), sx = x + Math.sin(a) * k, sz = z - Math.cos(a) * k; if (!blocked(sx, sz, 1)) push(type, sx, sz, a); } }
    else { const q = n && n.d < 20 ? n : type === PROP.KIOSK && w && w.d < 25 ? w : null; push(type, x, z, q ? facing(q, x, z) : 0); } // kiosk w głębi placu patrzy na alejkę
  }
  // Wiaty na peronach tramwajowych oraz same perony (podniesione o 22 cm).
  // Peron z numerami krawędzi przy torze (`e`, najwyżej po jednej z każdej strony), bo tam idzie pas dla niewidomych.
  const slab = (r) => {
    const e = r.map((p, i) => { const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = near(railSegs, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2), a = Math.atan2(q[1] - p[1], q[0] - p[0]); return { i, L, a, ok: L > 6 && n && n.d < 1.9 && Math.abs(Math.sin(a - n.a)) < 0.15 }; }).filter((q) => q.ok).sort((a, b) => b.L - a.L);
    const two = e[0] && e.find((q) => Math.cos(q.a - e[0].a) < -0.8); return { r, h: 0.22, e: [e[0], two].filter(Boolean).map((q) => q.i) };
  };
  // Wyposażenie peronu: tablica z odjazdami przy czole i barierka od strony jezdni, z przerwami na przejścia.
  const platform = ({ r, e }) => {
    const [i] = e; if (i === undefined) return; const A = r[i], B = r[(i + 1) % r.length], m = near(railSegs, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2).a, u = [Math.cos(m), Math.sin(m)], along = (p) => p[0] * u[0] + p[1] * u[1], front = along(A) > along(B) ? A : B, back = front === A ? B : A, L = Math.hypot(A[0] - B[0], A[1] - B[1]);
    const cx = r.reduce((s, p) => s + p[0], 0) / r.length, cz = r.reduce((s, p) => s + p[1], 0) / r.length, side = Math.sign((cx - front[0]) * -u[1] + (cz - front[1]) * u[0]) || 1, n = [-u[1] * side, u[0] * side], k = Math.min(9, L * 0.2) / L;
    const x = front[0] + (back[0] - front[0]) * k + n[0] * 1.75, z = front[1] + (back[1] - front[1]) * k + n[1] * 1.75; if (inside(x, z, r) && !blocked(x, z, 0.6) && !canopyNear(x, z, 0.5)) push(PROP.BOARD, x, z, m, 0.2);
    const ring = r.map((p, j) => [p, r[(j + 1) % r.length]]).filter(([p, q]) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return l > 0.6 && Math.abs((q[0] - p[0]) * u[1] - (q[1] - p[1]) * u[0]) / l < 0.35; });
    for (const [p, q] of ring) {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]), v = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; let w = [-v[1], v[0]]; if (!inside((p[0] + q[0]) / 2 + w[0] * 0.3, (p[1] + q[1]) / 2 + w[1] * 0.3, r)) w = [-w[0], -w[1]];
      const N = Math.max(1, Math.round(l)); let run = []; const flush = () => { if (run.length > 2) fences.push({ k: 'f', h: 1.3, p: [run[0], run.at(-1)] }); run = []; };
      for (let j = 0; j <= N; j++) { const s = (l * j) / N, a = p[0] + v[0] * s + w[0] * 0.12, b = p[1] + v[1] * s + w[1] * 0.12, road = near(roads, a, b)?.d ?? 99; if (near(railSegs, a, b).d > 1.2 && road < 4.5 && road > 0.15 && !blocked(a, b, 0.2) && !cross.some((c) => distToSegment(a, b, c[0], c[1], c[2], c[3]) < c[4] + 0.7)) run.push([a, b]); else flush(); }
      flush();
    }
  };
  const inside = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  // Przystanek z tagiem tram_stop, przy którym OSM nie ma peronu, a obok toru jest miejsce (rondo ONZ w ciągu al. Jana Pawła II): peron 40 × 3,2 m.
  const drawn = [...elements].filter((e) => e.type !== 'node' && e.tags?.railway === 'platform').flatMap((e) => (e.nodes ?? e.members?.flatMap((m) => elements.find((q) => q.type === 'way' && q.id === m.ref)?.nodes ?? []) ?? []).map((q) => nodes.get(q)).filter(Boolean)), extra = [];
  for (const e of elements) {
    if (e.type !== 'node' || e.tags?.railway !== 'tram_stop') continue; const p = nodes.get(e.id); if (!p || !inBox(p) || drawn.some((q, i) => i && distToSegment(p[0], p[1], ...drawn[i - 1], ...q) < 9 && Math.hypot(q[0] - drawn[i - 1][0], q[1] - drawn[i - 1][1]) < 110)) continue;
    const at = (d) => { const a = near(railSegs, ...p).a, q = [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d], s = near(railSegs, ...q).s, L = Math.hypot(s[2] - s[0], s[3] - s[1]), t = ((q[0] - s[0]) * (s[2] - s[0]) + (q[1] - s[1]) * (s[3] - s[1])) / (L * L), v = [(s[2] - s[0]) / L, (s[3] - s[1]) / L]; return (o) => [s[0] + (s[2] - s[0]) * t - v[1] * o, s[1] + (s[3] - s[1]) * t + v[0] * o]; };
    const cuts = [6, -14, -34].map(at), r = [...cuts.map((f) => f(1.32)), ...cuts.map((f) => f(4.5)).reverse()]; if (r.some((q) => !inBox(q) || near(roads, ...q).d < 0.25 || blocked(...q, 0.2)) || cuts.some((f) => near(railSegs, ...f(3)).d < 0.1)) continue; extra.push({ type: 'way', tags: { railway: 'platform' }, ring: r });
  }
  for (const e of [...elements, ...extra]) {
    const t = e.tags; if (!t || e.type === 'node') continue;
    if ((t.railway === 'platform' || (t.public_transport === 'platform' && t.tram === 'yes')) && !(Number(t.layer) < 0) && t.tunnel !== 'yes' && t.location !== 'underground' && !(Number(t.level) < 0)) {
      const pts = e.nodes?.map((id) => nodes.get(id)).filter(Boolean) ?? [], closed = e.nodes && e.nodes[0] === e.nodes.at(-1);
      let rings = e.ring ? [e.ring] : null;
      if (rings) { /* peron dorobiony wyżej */ } else if (closed || e.type === 'relation') rings = polygons(e).map((p) => p.rings[0]);
      else if (pts.length > 1) { const l = [], r = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; l.push([p[0] + nx * 1.3, p[1] + nz * 1.3]); r.unshift([p[0] - nx * 1.3, p[1] - nz * 1.3]); }); rings = [[...l, ...r]]; }
      for (const r of rings ?? []) {
        if (!r.every(inBox) || !near(railSegs, ...r[0]) || near(railSegs, ...r[0]).d > 6) continue;
        slabs.push(slab(r));
        // Dwie wiaty wzdłuż najdłuższego boku.
        let bl = 0, bi = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > bl) { bl = d; bi = i; } });
        if (bl < 18) continue;
        platform(slabs.at(-1));
        const cx = r.reduce((s, p) => s + p[0], 0) / r.length, cz = r.reduce((s, p) => s + p[1], 0) / r.length, a = Math.atan2(r[(bi + 1) % r.length][1] - r[bi][1], r[(bi + 1) % r.length][0] - r[bi][0]);
        for (const u of [-bl / 5, bl / 5]) { const x = cx + Math.cos(a) * u, z = cz + Math.sin(a) * u, n = near(railSegs, x, z); if (!canopyNear(x, z, 6) && !blocked(x, z, 0.8)) { const f = facing(n, x, z); push(PROP.SHELTER, x + Math.sin(f) * 0.7, z - Math.cos(f) * 0.7, f); } }
      }
    }
    if (/^(fence|hedge|wall|retaining_wall)$/.test(t.barrier) && e.type === 'way' && !(Number(t.layer) < 0)) {
      // Bez podanej wysokości: obrzeża rabat i trawników oraz murki oporowe są niskie (teren jest płaski), zwykły mur ma wysokość siedziska. Poniżej 0,45 m gracz by na nie wchodził (STEP_UP).
      const low = t.landuse === 'grass' || t.leisure === 'garden' || t.natural, usual = t.barrier === 'fence' ? 1.2 : t.barrier === 'hedge' ? 1.0 : low ? 0.45 : t.barrier === 'retaining_wall' ? 0.5 : t.wall === 'gabion' ? 0.9 : 0.55;
      const h = Math.min(3, Math.max(0.45, parseFloat(t.height) || usual)), k = t.barrier === 'fence' ? 'f' : t.barrier === 'hedge' ? 'h' : 'w';
      const taken = (x, z) => { const [u, v] = toLocal(x, z); return Math.abs(v - FENCE.v) < 0.6 && FENCE.spans.some(([p, q]) => u > p - 0.5 && u < q + 0.5); }; // tu stoi już ogrodzenie skateparku
      for (const line of clip(e.nodes.map((id) => nodes.get(id)).filter(Boolean))) {
        let run = [];
        const flush = () => { if (run.length > 1) fences.push({ k, h, p: run }); run = []; };
        for (let i = 1; i < line.length; i++) { // odcinek przecinający jezdnię albo budynek pomijamy
          const a = line[i - 1], b = line[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let ok = L > 0.2;
          for (let s = 0; ok && s <= L; s += 1) { const x = a[0] + ((b[0] - a[0]) * s) / L, z = a[1] + ((b[1] - a[1]) * s) / L; if (blocked(x, z, 0) || taken(x, z) || near(roads, x, z)?.d < 0.1 || (footways.length && walk.some((q) => Math.abs(q[0] - x) < 200 && distToSegment(x, z, q[0], q[1], q[2], q[3]) < 0.9))) ok = false; }
          if (ok) { if (!run.length) run.push(a); run.push(b); } else flush();
        }
        flush();
      }
    }
  }
  return { props, lamps, parkLamps, signals, fences, slabs };
}
