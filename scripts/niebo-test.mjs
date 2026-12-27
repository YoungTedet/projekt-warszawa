// Tester nieba: stada ptaków omijają dachy, przelatują blisko gracza i znikają, a samolot przechodzi przed kamerą. Bez przeglądarki.
import * as THREE from 'three';
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { Stada } from '../src/people/stada.js';
import { Samolot } from '../src/world/samolot.js';
import { inPolygon } from '../src/geo/polygon.js';

const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), scene = new THREE.Scene(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
let zle = 0; const ok = (n, good, info = '') => { console.log(`${good ? 'OK  ' : 'BŁĄD'} ${n}${info ? `: ${info}` : ''}`); if (!good) zle++; };
const S = new Stada(scene, city, g, g, new THREE.MeshBasicMaterial()), MIEJSCA = [[30, 60], [200, 60], [330, -60], [60, -330], [330, 190], [-500, 0], [-120, 200], [240, 400]], DT = 1 / 20;
// Mapa dachów w stadach ma grube pola, więc o przelocie przez dom rozstrzyga dopiero dokładny obrys.
const DOMY = Object.values(city.tiles).flatMap((t) => t.buildings).filter((b) => b.y1 > 1500).map((b) => { const r = b.r.map((q) => { const o = []; for (let i = 0; i < q.length; i += 2) o.push([q[i] / 100, q[i + 1] / 100]); return o; }), X = r[0].map((p) => p[0]), Z = r[0].map((p) => p[1]); return { r, y0: b.y0 / 100, y1: b.y1 / 100, a: Math.min(...X), b: Math.max(...X), c: Math.min(...Z), d: Math.max(...Z) }; });
const wDomu = (x, y, z) => DOMY.some((d) => y < d.y1 && y > d.y0 && x > d.a && x < d.b && z > d.c && z < d.d && inPolygon(x, z, d.r));
for (const rodzaj of ['gawrony', 'golebie', 'gesi']) {
  let proby = 0, loty = 0, dach = 0, n = 0, blisko = [], czas = [], skok = 0, nan = 0;
  for (const [x, z] of MIEJSCA) for (let k = 0; k < 4; k++) {
    const C = { x, y: 1.7, z }; proby++; if (!S.lec(C, k % 2 === 0, rodzaj)) continue; loty++; let near = 1e9, t = 0;
    while (S.leci && t < 200) { const was = [S.x, S.z]; S.update(DT, C, false, true); t += DT; if (!S.leci) break; if (Math.hypot(S.x - was[0], S.z - was[1]) > S.K.v * DT * 1.05) skok++; near = Math.min(near, Math.hypot(S.x - x, S.z - z)); if (Math.round(t / DT) % 10) continue; for (let i = 0; i < S.ile; i += 3) { const [a, b, c] = S.gdzie(i); if (!Number.isFinite(a + b + c)) nan++; if (Math.hypot(a - x, c - z) > 200) continue; n++; if (S.dach(a, c, 1) > b && wDomu(a, b, c)) dach++; } }
    blisko.push(near); czas.push(t);
  }
  blisko.sort((a, b) => a - b); const m = (l) => l[l.length >> 1] ?? 0; ok(`${rodzaj}: stado ma którędy lecieć`, loty >= proby * 0.6, `${loty} z ${proby} prób`);
  ok(`${rodzaj}: przelatuje obok gracza i znika`, m(blisko) < 90 && Math.max(...czas) < 151 && !skok && !nan, `zwykle ${m(blisko).toFixed(0)} m, czas do ${Math.max(...czas).toFixed(0)} s, skoki ${skok}`); ok(`${rodzaj}: nie przelatuje przez dachy`, dach <= n * 0.012, `${dach} z ${n} położeń w środku domu`);
}
{ const P = new Samolot(scene), kamera = { position: new THREE.Vector3(30, 1.7, 60) }; let przed = 0, el = [], czas = []; for (let k = 0; k < 40; k++) { const yaw = k * 0.7; P.start(kamera.position, yaw); let t = 0, best = 0, at = 0; while (P.leci && t < 400) { P.update(0.25, kamera, '#ffcb94', yaw, 0); t += 0.25; const p = P.u.uA.value, d = P.u.uDir.value, s = P.u.uS.value, x = p.x + d.x * s - 30, z = p.z + d.z * s - 60, e = Math.atan2(p.y, Math.hypot(x, z)); if (e > best) { best = e; at = Math.atan2(-x, -z) - yaw; } } el.push((best * 180) / Math.PI); czas.push(t); if (Math.abs(Math.atan2(Math.sin(at), Math.cos(at))) < 0.8) przed++; }
  ok('samolot przechodzi przed kamerą', przed === 40 && Math.min(...el) > 20 && Math.max(...el) < 60, `${przed} z 40, najwyżej ${Math.min(...el).toFixed(0)}–${Math.max(...el).toFixed(0)}° nad horyzontem`); ok('smuga w końcu znika', Math.max(...czas) < 260, `${Math.min(...czas).toFixed(0)}–${Math.max(...czas).toFixed(0)} s`); }
process.exit(zle ? 1 : 0);
