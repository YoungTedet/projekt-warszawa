// Tester chłopaka na hulajnodze krążącego po mieście (src/people/scenki-krazy.js): nikogo nie potrąca, nie utyka, straszy rzadko i nie straszy gracza. Bez przeglądarki.
import { readFile } from 'node:fs/promises';
import { Traffic } from '../src/traffic/traffic.js';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { Krazenie } from '../src/people/scenki-krazy.js';
const MIN = +(process.argv[2] ?? 20), DT = 1 / 30, city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city), T = new Traffic(city, { blocked: (x, z, y = 0) => w.hits(x, z, y, 0.18, 1.7), wall: (x, z, r, y = 0) => w.hits(x, z, y + 0.4, r, 1) }), W = T.walkers;
const b = T.bikes.find((q) => q.scooter), K = new Krazenie(T, b); K.wlacz(); T.seen = (x, z) => Math.hypot(x - T.player.x, z - T.player.z) < 90;
let bad = 0; const ok = (n, v, info) => { if (!v) bad++; console.log(`${v ? 'ok ' : 'ZLE'} ${n}: ${info}`); };
const n = { near: 9, at: '', hit: 0, blisko: 0, stoi: 0, naj: 0, droga: 0, sciana: 0, skok: 0, last: -1e9, odstep: 1e9, gracz: 9 }, wobec = new Map(); let t = 0; const miejsca = [];
for (let i = 0; i < MIN * 60 / DT; i++) {
  // Gracz idzie 25 m obok, żeby wokół byli ludzie; co drugą minutę staje mu na drodze.
  const m = Math.floor(t / 60) % 4 === 3, c = Math.cos(b.ang ?? 0), s = Math.sin(b.ang ?? 0); if (i % 90 === 0 || !T.player) { if (m && !n.stoiGracz) { n.stoiGracz = true; T.player = { x: b.x + c * 14, z: b.z + s * 14, y: 0, v: 0 }; } else if (!m) { n.stoiGracz = false; T.player = { x: b.x - s * 25, z: b.z + c * 25, y: 0, v: 0 }; } }
  const me = T.player, x = b.x, z = b.z; if (K.krok(DT, W.people, me)) { n.odstep = Math.min(n.odstep, t - n.last); n.last = t; miejsca.push([x, z]); n.gracz = Math.min(n.gracz, Math.hypot(me.x - x, me.z - z)); }
  T.update(DT, me); t += DT; const d = Math.hypot(b.x - x, b.z - z); if (d < 1) n.droga += d; else n.skok++; if (b.v < 0.2) { n.stoi += DT; n.naj = Math.max(n.naj, n.stoi); } else n.stoi = 0; if (T.blocked(b.x, b.z, 0)) n.sciana++;
  for (const p of W.people) { if (!p.live || p.trip?.state === 'inside' || Math.abs(p.x - b.x) > 3 || Math.abs(p.z - b.z) > 3 || (p.y || 0) < -1) continue; const D = Math.hypot(p.x - b.x, p.z - b.z) - (p.gap || 0) / 2; if (D < 1.2) n.blisko++; if (D < n.near) { n.near = D; n.at = `${b.x.toFixed(0)},${b.z.toFixed(0)} v ${b.v.toFixed(1)} pieszy ${p.v?.toFixed(1)} ${p.leap?.stage ?? ''} ${K.stan}`; } if (D < 0.42 && !wobec.get(p)) { wobec.set(p, 1); n.hit++; if (n.hit < 12) console.log('  ', n.at, D.toFixed(2)); } else if (D > 1) wobec.delete(p); }
}
ok('nikogo nie potrąca', !n.hit, `${MIN} min, ${(n.droga / 1000).toFixed(1)} km, najbliżej ${(n.near * 100).toFixed(0)} cm (${n.at}), poniżej 42 cm ${n.hit}`); ok('nie utyka', n.naj < 60, `najdłuższy postój ${n.naj.toFixed(0)} s, przestawiony poza kadrem ${n.skok} razy`); ok('straszy, ale rzadko', K.ile >= MIN / 10 && n.odstep >= 40, `${K.ile} okrzyków, najmniejszy odstęp ${n.odstep.toFixed(0)} s; odskoków ${W.fright.stat.leaps}`); ok('nie woła tuż przy graczu', n.gracz > 5.9, `${n.gracz.toFixed(1)} m`); ok('nie wjeżdża w ściany', !n.sciana, `${n.sciana} klatek`);
console.log('miejsca okrzyków: ' + miejsca.map((q) => q.map(Math.round).join(',')).join('  ')); console.log(bad ? `BŁĘDY: ${bad}` : 'Krążenie w porządku'); process.exitCode = bad ? 1 : 0;
