// Tester płytek z wypustkami dla niewidomych (src/skate/plytki.js, skater.js) w prawdziwym mieście. Bez przeglądarki.
// Sprawdza: przejazd prosto zwalnia i drży, ale nie przewraca; lekki skręt też przejeżdża; mocny skręt i powerslide kończą się glebą; wolna jazda i lot nad płytkami są bezpieczne.
import { readFile } from 'node:fs/promises';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { Skater, LEVELS, SIMPLE } from '../src/skate/skater.js';
import { Plytki } from '../src/skate/plytki.js';
import { P, Y } from '../src/underground/metro-frame.js';

const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city), plytki = new Plytki(city.tiles), DT = 1 / 60, bad = [], NIC = { fwd: 0, back: 0, side: 0, crouch: 0 };
const ok = (c, t) => { if (!c) bad.push(t); };
// Pasy przy przejściach z wolnym dojazdem 6 m od strony chodnika i 3 m za pasem.
const pasy = []; for (const t of Object.values(city.tiles)) for (let i = 0; i < t.tact.length; i += 4) { const x = t.tact[i] / 100, z = t.tact[i + 1] / 100, a = t.tact[i + 2] / 1000; for (const k of [1, -1]) { const nx = -Math.sin(a) * k, nz = Math.cos(a) * k; let wolne = true; for (let d = -7; d <= 4; d += 0.4) for (const b of [-1.5, 0, 1.5]) if (w.hits(x + nx * d + nz * b, z + nz * d - nx * b, 0, 0.35, 1.8)) wolne = false; if (wolne) { pasy.push({ x, z, nx, nz }); break; } } }
ok(pasy.length > 60, `za mało pasów z wolnym dojazdem: ${pasy.length}`);
// Jedzie na wprost pasa z prędkością v; `skret(droga do pasa)` = kierownica. Zwraca przebieg.
function jazda(q, v, { side = () => 0, back = false, help = SIMPLE, z0 = 5, y = 0 } = {}) {
  const ev = [], s = new Skater(w, [], (t, d) => ev.push([t, d])); s.studs = (x, z, h) => plytki.at(x, z, h); s.help = help; s.place(q.x - q.nx * z0, q.z - q.nz * z0, Math.atan2(-q.nx, -q.nz), 0); s.v = v; if (y) { s.state = 'air'; s.y = y; s.vy = 1; }
  let na = 0, drga = 0, przed = 0, po = 0, t = 0, wjazd = null; for (; t < 6 && s.state !== 'bail' && s.state !== 'off'; t += DT) { const d = (q.x - s.x) * q.nx + (q.z - s.z) * q.nz, v0 = s.v; s.update({ ...NIC, side: side(d, s), back: back && d < 1.4 ? 1 : 0 }, DT); if (s.onStuds) { if (!na) { przed = v0; wjazd = Math.abs(s.lean); } na++; drga = Math.max(drga, s.drga); po = s.v; } if (d < -2.5) break; }
  return { ev, na, drga, przed, po, gleba: ev.find((e) => e[0] === 'bail')?.[1].reason ?? null, stuk: ev.filter((e) => e[0] === 'plytki').length, koniec: s.drga, wjazd, v: s.v };
}
const wyb = pasy.filter((_, i) => i % Math.max(1, Math.floor(pasy.length / 40)) === 0), R = {};
const seria = (nazwa, v, o, sprawdz) => { let zle = 0, n = 0, strata = 0; for (const q of wyb) { const r = jazda(q, v, o); if (!r.na && !o?.y && !r.gleba) continue; n++; strata += r.przed ? 1 - r.po / r.przed : 0; if (!sprawdz(r)) { zle++; R.przyklad ??= [nazwa, v, r.gleba, r.wjazd, r.na, r.drga]; } } console.log(`${nazwa} ${v} m/s: ${n} przejazdów, źle ${zle}, średnia strata prędkości ${Math.round((100 * strata) / n)}%`); ok(n > 20 && zle <= n * 0.05, `${nazwa} ${v} m/s: ${zle} z ${n}`); return strata / n; };
for (const v of [2, 4, 6, 9]) { const s = seria('prosto', v, {}, (r) => !r.gleba && r.stuk === 1 && r.drga > 0.3 && r.koniec < 0.15 && r.v > 0.8); ok(s > 0.04 && s < 0.35, `strata ${s.toFixed(2)} przy ${v} m/s`); }
seria('lekki skręt', 5, { side: (d) => (d < 1 ? 0.45 : 0) }, (r) => !r.gleba);
for (const [n, h] of [['proste', SIMPLE], ['łatwy', LEVELS.latwy], ['normalny', LEVELS.normalny], ['hardcore', LEVELS.hardcore]]) for (const k of [1, -1]) seria(`mocny skręt, ${n}`, 6, { help: h, z0: 3.6, side: (d) => (d < 3.4 ? k : 0) }, (r) => r.gleba === 'Płytki dla niewidomych');
seria('powerslide', 6, { side: (d) => (d < 1.4 ? 1 : 0), back: true }, (r) => r.gleba === 'Płytki dla niewidomych');
seria('wolno, mocny skręt', 2, { side: (d) => (d < 0.9 ? 1 : 0) }, (r) => !r.gleba);
{ let n = 0; for (const q of wyb) { const r = jazda(q, 7, { y: 0.7, z0: 1.2 }); if (r.stuk && r.na < 3) n++; ok(!r.ev.some((e) => e[0] === 'bail' && e[1].reason === 'Płytki dla niewidomych'), 'gleba na płytkach w locie'); } console.log('lot nad pasem: bez gleby'); }
// Perony: tramwajowe (na wysokości peronu) i metro Centrum.
let per = 0; for (const t of Object.values(city.tiles)) for (const s of t.slabs ?? []) { const r = s.r.map((v) => v / 100); for (const e of s.e ?? []) { const i = e * 2, j = (i + 2) % r.length, mx = (r[i] + r[j]) / 2, mz = (r[i + 1] + r[j + 1]) / 2, L = Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]), ux = (r[j] - r[i]) / L, uz = (r[j + 1] - r[i + 1]) / L; for (const k of [1, -1]) { const hit = (d, y) => plytki.at(mx - uz * k * d, mz + ux * k * d, y); if (hit(0.86, s.h / 100)) { per++; ok(!hit(0.3, s.h / 100) && !hit(1.4, s.h / 100) && !hit(0.86, 1), 'pas na peronie w złym miejscu'); } } } }
ok(per >= 14, `pasy na peronach: ${per}`); for (const t of [5.9, -5.9]) { const [x, z] = P(60, t); ok(plytki.at(x, z, Y.platform) && !plytki.at(x, z, 0), 'pas w metrze'); } { const [x, z] = P(60, 7.5); ok(!plytki.at(x, z, Y.platform), 'środek peronu metra'); }
console.log(`pasów przy przejściach z dojazdem ${pasy.length}, na peronach ${per}`); if (R.przyklad) console.log('pierwszy zły:', JSON.stringify(R.przyklad));
console.log(bad.length ? `BŁĄD płytki: ${bad.join('; ')}` : 'OK   płytki'); process.exit(bad.length ? 1 : 0);
