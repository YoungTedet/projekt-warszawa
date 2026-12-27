// Tester par: nikt nie sunie po ziemi tyłem ani bokiem, gdy druga osoba się odwraca. Bez przeglądarki.
// node scripts/pary-test.mjs; `--sztywno` pokazuje dla porównania dawny sposób (obie osoby przyklejone do środka pary).
import { readFile } from 'node:fs/promises';
import { Traffic } from '../src/traffic/traffic.js';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { miejsce, dojdz, szyk, wrap } from '../src/people/para.js';
const SZTYWNO = process.argv.includes('--sztywno'), DT = 1 / 30, ok = (n, v, i) => { console.log(`${v ? 'OK  ' : 'BŁĄD'} ${n}: ${i}`); if (!v) process.exitCode = 1; };

// 1. Zawracanie na sucho: para idzie, w miejscu obraca się o 180° i wraca. Nikt nie może się cofnąć.
const wlasny = (dt, v0, obrot) => {
  const p = { x: 0, z: 0, ang: 0, szyk: 0, v: v0, wide: 0.66, gap: 0.66, prawa: true, tyl: 1, razem: false }, L = [{ k: 1 }, { k: -1 }], O = [0, 0]; let wstecz = 0, bok = 0, daleko = 0;
  for (let t = 0; t < 7; t += dt) { p.v = t < 1.5 ? v0 : t < 2.6 ? 0.15 : v0; if (t > 1.5 && p.ang < obrot) p.ang = Math.min(obrot, p.ang + 2.8 * dt); p.x += Math.cos(p.ang) * p.v * dt; p.z += Math.sin(p.ang) * p.v * dt; szyk(p, dt); for (const b of L) { const x = b.qx, z = b.qz; miejsce(p, b.k, 0.33, 0, p.x, p.z, O); dojdz(b, O[0], O[1], p.v, p.ang, p.ang, dt); if (x === undefined) continue; const c = Math.cos(b.kat), s = Math.sin(b.kat), dx = (b.qx - x) / dt, dz = (b.qz - z) / dt; wstecz = Math.max(wstecz, -(dx * c + dz * s)); bok = Math.max(bok, Math.abs(dz * c - dx * s)); if (t > 6) daleko = Math.max(daleko, Math.hypot(b.qx - O[0], b.qz - O[1])); } }
  return { wstecz, bok, daleko };
};
for (const [n, o] of [['zawracanie', Math.PI], ['skręt o 90°', Math.PI / 2], ['skręt o 45°', Math.PI / 4]]) { const q = wlasny(1 / 60, 1.2, o); ok(n, q.wstecz < 0.12 && q.bok < 0.6 && q.daleko < 0.15, `tyłem najwyżej ${q.wstecz.toFixed(2)} m/s, bokiem ${q.bok.toFixed(2)} m/s, na końcu ${(100 * q.daleko).toFixed(0)} cm od swojego miejsca`); }

// 2. Miasto: 70 s w trzech miejscach, wszystkie pary w pobliżu gracza.
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city), T = new Traffic(city, { blocked: (x, z, y = 0) => w.hits(x, z, y, 0.18, 1.7), wall: (x, z, r, y = 0) => w.hits(x, z, y + 0.4, r, 1) }), W = T.walkers;
while (T.prepare?.(1000)); const S = new Map(), n = { czas: 0, tyl: 0, bok: 0, blisko: 0, skok: 0, zamiany: 0 }, O = [0, 0];
for (const [X, Z] of [[330, 205], [165, -350], [330, -20]]) {
  S.clear(); for (let i = 0; i < 2100; i++) {
    const a = i * DT * 0.12; T.update(DT, { x: X + Math.cos(a) * 6, z: Z + Math.sin(a) * 6, y: 0, v: 0 }); if (i < 200) continue;
    for (const p of W.people) {
      if (!p.gap || !p.live || p.leap || p.trip?.state === 'inside' || Math.abs(p.x - X) > 45 || Math.abs(p.z - Z) > 45) { S.delete(p); continue; } let s = S.get(p); if (!s) S.set(p, (s = { l: [{}, {}], prawa: p.prawa })); if (s.prawa !== p.prawa) { s.prawa = p.prawa; n.zamiany++; }
      const back = 0.85 * (1 - (p.wide - 0.2) / Math.max(0.05, p.gap - 0.2)); let od = 0; for (const k of [0, 1]) {
        const b = s.l[k], x = b.qx, z = b.qz, q = SZTYWNO ? { ...p, szyk: p.ang } : p; miejsce(q, k ? -1 : 1, p.wide / 2, back, p.x, p.z, O); if (SZTYWNO) { b.qx = O[0]; b.qz = O[1]; b.kat = p.ang; } else dojdz(b, O[0], O[1], p.v, p.ang, p.ang, DT); if (x === undefined) continue;
        const dx = (b.qx - x) / DT, dz = (b.qz - z) / DT, c = Math.cos(b.kat), g = Math.sin(b.kat), v = Math.hypot(dx, dz); if (v > 8) { n.skok++; continue; } n.czas += DT; if (dx * c + dz * g < -0.25) { n.tyl += DT; if (process.env.DBG) console.log(p.role, p.mode, p.v.toFixed(2), p.turn.toFixed(2), p.wide.toFixed(2), !!p.trip, p.free, p.arrived); } if (Math.abs(dz * c - dx * g) > 0.62) n.bok += DT;
      }
      if (Math.hypot(s.l[0].qx - s.l[1].qx, s.l[0].qz - s.l[1].qz) < 0.3) n.blisko += DT;
    }
  }
}
const pr = (k) => (100 * n[k]) / n.czas; console.log(`${(n.czas / 60).toFixed(0)} osobominut; tyłem ${pr('tyl').toFixed(2)}%, szybko bokiem ${pr('bok').toFixed(2)}%, za blisko siebie ${pr('blisko').toFixed(2)}% czasu; skoki ${n.skok}, zamiany stron ${n.zamiany}`);
if (!SZTYWNO) ok('miasto', pr('tyl') < 0.25 && pr('bok') < 0.6 && pr('blisko') < 3, 'pary idą własnym krokiem');

// 3. Zdjęcia przed Pałacem: ktoś przystaje, robi zdjęcie i idzie dalej; nikt nie pozuje dłużej niż kilkanaście sekund.
if (!SZTYWNO) {
  const od = new Map(), czasy = [], F = { selfie: 0, widok: 0, naraz: 0 }; let poszli = 0; for (let i = 0; i < 5400; i++) {
    const a = i * DT * 0.05; T.update(DT, { x: 215 + Math.cos(a) * 25, z: 40 + Math.sin(a) * 25, y: 0, v: 0 }); let teraz = 0;
    for (const p of W.people) { const f = p.live && p.mode === 'go' && p.goal?.what === 'foto'; if (f) { teraz++; if (!od.has(p)) { od.set(p, { i, x: p.x, z: p.z }); F[p.goal.selfie ? 'selfie' : 'widok']++; } } else if (od.has(p) && !od.get(p).koniec) { const o = od.get(p); o.koniec = i; czasy.push((i - o.i) * DT); o.x = p.x; o.z = p.z; } const o = od.get(p); if (o?.koniec && i === o.koniec + 180 && p.live && Math.hypot(p.x - o.x, p.z - o.z) > 2) poszli++; }
    F.naraz = Math.max(F.naraz, teraz);
  }
  ok('zdjęcia', czasy.length >= 5 && Math.max(...czasy) < 22 && poszli >= czasy.length * 0.5, `w 3 minuty ${F.widok} zdjęć widoku i ${F.selfie} selfie, najwyżej ${F.naraz} naraz, najdłużej ${Math.max(...czasy).toFixed(0)} s razem z dojściem; ${poszli} z ${czasy.length} po 6 s jest już dalej`);
}
