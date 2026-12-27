// Tester bezwładnych upadków (people/ragdoll.js, upadek.js): skater po grubych glebach i przechodnie potrąceni deską, w prawdziwym mieście. Bez przeglądarki.
// Sprawdza: brak NaN, całe stawy, ciało nad ziemią i poza ścianami, wstanie w miejscu, gdzie da się stać, powrót przechodnia do swoich spraw. Argument: ile prób w każdej części.
import { readFile } from 'node:fs/promises';
import { Traffic } from '../src/traffic/traffic.js';
import { planScenes } from '../src/people/scenes.js';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { Skater } from '../src/skate/skater.js';
import { footing } from '../src/skate/parked.js';
import { ustawWstawanie } from '../src/people/upadek.js';
import { najnizej } from '../src/people/ragdoll.js';
import { J } from '../src/people/rig.js';

const ILE = +(process.argv[2] ?? 48), DT = 1 / 60, bad = []; let q0 = 991; const rnd = () => (q0 = (q0 * 16807) % 2147483647) / 2147483647;
ustawWstawanie(await readFile(new URL('../public/ruchy/wstawanie.bin', import.meta.url)));
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city);
const D = new Float32Array(192), staw = [[0, 1, J.spineY, 0], [1, 2, J.chestY, 0], [2, 3, J.neckY, 0], [2, 4, J.shoulderY, -J.shoulderZ], [2, 5, J.shoulderY, J.shoulderZ], [4, 6, J.elbowY, -J.shoulderZ], [5, 7, J.elbowY, J.shoulderZ], [0, 10, J.hipY, -J.hipZ], [0, 11, J.hipY, J.hipZ], [10, 12, J.kneeY, -J.hipZ], [11, 13, J.kneeY, J.hipZ]];
// Największa szczelina w stawach (m) dla macierzy względem postaci.
const szczelina = () => { let m = 0; for (const [a, b, y, z] of staw) { const p = (k) => [0, 1, 2].map((r) => D[k * 12 + r * 4 + 1] * y + D[k * 12 + r * 4 + 2] * z + D[k * 12 + r * 4 + 3]), u = p(a), v = p(b); m = Math.max(m, Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2])); } return m; };
const NIC = {}, S = { n: 0, rag: 0, nan: 0, staw: 0, ziemia: 0, stoi: 0, czas: 0, skok: 0, ms: 0, klatek: 0 }, najdluzej = { skater: 0, pieszy: 0 };
const MIEJSCA = [[230, 70], [330, 205], [60, -240], [-95, 262], [240, -300], [165, -350]];

// ---------- skater ----------
const powody = ['Obrót niedokręcony', 'Deska niezłapana', 'Krawężnik', 'Schody', 'Uderzenie', 'Potrącenie', 'Zderzenie z człowiekiem', 'Przez nos'], udzial = {};
for (let i = 0; i < ILE * 2; i++) {
  const [mx, mz] = MIEJSCA[i % 6], f = w.findFree(mx + (rnd() - 0.5) * 60, mz + (rnd() - 0.5) * 60), s = new Skater(w, [], () => {}); s.place(f.x, f.z, rnd() * 6.28, f.y ?? 0); const v = 2 + 8 * rnd(); s.v = v; s.bail(powody[i % powody.length], {}); const r = !!s.fall.rag, k = `${Math.floor(v / 2) * 2}–${Math.floor(v / 2) * 2 + 2} m/s`; (udzial[k] ??= [0, 0])[1]++; if (!r) continue; udzial[k][0]++; S.rag++;
  let t = 0, x = s.x, z = s.z, dol = 9; while (s.state === 'bail' && t < 15) {
    const t0 = performance.now(); s.stepBail(DT, NIC); S.ms += performance.now() - t0; S.klatek++; t += DT; const R = s.fall.rag; if (!Number.isFinite(s.x + s.y + s.z)) { S.nan++; break; } if (s.state === 'bail') { R.kosci(D); if (szczelina() > 0.03) S.staw++; if (R.etap !== 'leci' && Math.abs(w.floor(s.x, s.z, s.y, 0.1) - s.y) < 0.02 && !w.slope(s.x, s.z, s.y)) dol = Math.min(dol, najnizej(D)); }
    if (Math.hypot(s.x - x, s.z - z) > 0.35) S.skok++; x = s.x; z = s.z;
  }
  if (dol < -0.12) S.ziemia++; if (s.state !== 'off' || !footing(w, s.x, s.z, s.y)) { S.stoi++; console.log('  skater nie stanął', s.x.toFixed(1), s.z.toFixed(1), s.y.toFixed(2), s.state); } if (t > 9) S.czas++; najdluzej.skater = Math.max(najdluzej.skater, t);
}
console.log(`skater: ${ILE * 2} gleb, bezwładnych ${S.rag}; udział według prędkości: ${Object.entries(udzial).sort((a, b) => parseInt(a[0]) - parseInt(b[0])).map(([k, a]) => `${k} ${a.join('/')}`).join(', ')}`);
console.log(`  NaN ${S.nan}, rozciągnięte stawy ${S.staw}, w ziemi ${S.ziemia}, nie stanął ${S.stoi}, za długo ${S.czas}, skoki obrazu ${S.skok}; najdłużej ${najdluzej.skater.toFixed(1)} s, krok ${(S.ms / Math.max(1, S.klatek)).toFixed(2)} ms`);
for (const k of ['nan', 'staw', 'ziemia', 'stoi', 'czas', 'skok']) if (S[k]) bad.push(`skater: ${k} ${S[k]}`); if (S.rag < ILE * 0.5) bad.push('za mało bezwładnych gleb'); if ((udzial['2–4 m/s']?.[0] ?? 0) > (udzial['2–4 m/s']?.[1] ?? 0) * 0.45) bad.push('przy wolnej jeździe za dużo bezwładnych gleb');

// ---------- przechodnie ----------
const T = new Traffic(city, { blocked: (x, z, y = 0) => w.hits(x, z, y, 0.18, 1.7), wall: (x, z, r, y = 0) => w.hits(x, z, y + 0.4, r, 1) }), W = T.walkers, F = W.fright; F.swiat = w; const plan = planScenes(city, w, W.board.stops); W.pack.settle(plan.spots);
const stali = plan.spots.map((s) => ({ x: s.x, y: s.y, z: s.z, ang: s.ang, v: 0, tall: 1, live: true, shift: s.seed * 7, clip: s.clip, rest: s.clip, dodge: null, home: [s.x, s.z, s.ang] })), P = { prob: 0, padlo: 0, nan: 0, staw: 0, ziemia: 0, sciana: 0, jezdnia: 0, czas: 0, skok: 0, dom: 0, zly: 0, ms: 0, klatek: 0 }, role = {};
for (const [x, z] of MIEJSCA) {
  for (let i = 0; i < 150; i++) T.update(1 / 20, { x, z, y: 0, v: 0 });
  for (let i = 0; i < Math.ceil(ILE / 6); i++) {
    const still = i % 3 === 2, near = (still ? stali : W.people).filter((p) => p.live && !p.dodge && !p.leap && !p.free && !p.trip && Math.hypot(p.x - x, p.z - z) < 45 && (p.y || 0) > -1), p = near[Math.floor(rnd() * near.length)]; if (!p) continue; const a = rnd() * 6.28, v = 1.6 + 8 * rnd(), c = Math.cos(a), s = Math.sin(a), me = { x: p.x - c * 0.3, z: p.z - s * 0.3, y: 0, v: 0 }, key = still ? 'dodge' : 'leap';
    F.still = still ? [p] : []; F.at = me; const L = F.knock(p, { v, ux: c, uz: s, x: me.x, z: me.z, rag: null }); P.prob++; if (!L) { if (!still && !(p.arrived && p.goal?.what === 'sit')) bad.push(`nie przewrócił się ${p.role}`); continue; } if (!L.pad) { role[`${p.role} stoi`] = (role[`${p.role} stoi`] ?? 0) + 1; } else { P.padlo++; role[p.role ?? 'stoi w miejscu'] = (role[p.role ?? 'stoi w miejscu'] ?? 0) + 1; }
    const sucho = !W.wet(p.x, p.z, 0.05), X0 = p.x, Z0 = p.z; let t = 0, lx = L.c.x, lz = L.c.z, dol = 9, zly = false, gdzie = null;
    while (p[key] === L && t < 40) {
      const t0 = performance.now(); if (still) { F.begin(DT, me); F.step(p, key, DT, 0.27, { home: true }); } else T.update(DT, me); if (t < 1) { me.x -= c * DT; me.z -= s * DT; } P.ms += performance.now() - t0; P.klatek++; t += DT; if (!Number.isFinite(L.c.x + L.c.z + L.c.ang + L.c.y)) { P.nan++; break; }
      if (L.pad && L.stage === 'pad') { L.pad.kosci(D); if (szczelina() > 0.03) P.staw++; if (L.pad.etap !== 'leci' && [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].every(([q, r]) => Math.abs(w.floor(L.pad.x + q, L.pad.z + r, L.pad.y, 0.1) - L.pad.y) < 0.03)) dol = Math.min(dol, najnizej(D)); } if (L.stage === 'zly') { zly = true; gdzie ??= { ...L.c }; } if (Math.hypot(L.c.x - lx, L.c.z - lz) > 0.3) P.skok++; lx = L.c.x; lz = L.c.z;
    }
    if (!zly) P.zly++; if (dol < -0.12) { P.ziemia++; console.log("  w ziemi", dol.toFixed(2), p.role, L.pad?.x.toFixed(1), L.pad?.z.toFixed(1), L.pad?.y.toFixed(2)); } if (gdzie && L.pad && w.hits(gdzie.x, gdzie.z, gdzie.y, 0.2, 1.7)) P.sciana++; /* kto został na nogach (wózek, walizka), nie wstawał */ if (gdzie && sucho && !still && W.wet(gdzie.x, gdzie.z, 0.02)) P.jezdnia++; if (t > 25) P.czas++; najdluzej.pieszy = Math.max(najdluzej.pieszy, t); if ((still || L.kto) && Math.hypot(p.x - X0, p.z - Z0) > 0.1) P.dom++;
  }
}
console.log(`przechodnie: ${P.prob} potrąceń, przewróciło się ${P.padlo} (${Object.entries(role).map((e) => e.join(' ')).join(', ')})`);
console.log(`  NaN ${P.nan}, rozciągnięte stawy ${P.staw}, w ziemi ${P.ziemia}, wstał w ścianie ${P.sciana}, na jezdni ${P.jezdnia}, bez złości ${P.zly}, za długo ${P.czas}, skoki obrazu ${P.skok}, nie wrócił ${P.dom}; najdłużej ${najdluzej.pieszy.toFixed(1)} s`);
for (const k of ['nan', 'staw', 'ziemia', 'sciana', 'zly', 'czas', 'skok', 'dom']) if (P[k]) bad.push(`przechodnie: ${k} ${P[k]}`); if (P.jezdnia > P.padlo * 0.15) bad.push(`na jezdni wstało ${P.jezdnia}`); if (P.padlo < P.prob * 0.5) bad.push('za mało przewróconych');
console.log(bad.length ? `BŁĄD ragdoll: ${bad.join('; ')}` : 'OK   ragdoll'); process.exit(bad.length ? 1 : 0);
