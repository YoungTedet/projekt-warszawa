// Karciarze na placu Centralnym: miejsca, kolizje, wolne ścieżki, przebieg rozdania i ustąpienie miejsca Oskarowi. Bez przeglądarki.
import { readFile } from 'node:fs/promises';
import { Traffic } from '../src/traffic/traffic.js';
import { planScenes } from '../src/people/scenes.js';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { readProps } from '../src/data/props.js';
import { SPOTS } from '../src/skate/spots.js';
import { TALIE, KARTY } from '../src/karty/dane.js';
import { STOLY, LUDZIE, RYWALE, USTAP, REKA, Rozdanie, karciarzeMiejsca, karciarzeBryly, naStole, stolObok, SRODEK } from '../src/people/karciarze-scena.js';
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city), bad = [], say = (...a) => bad.push(a.join(' '));
for (const b of karciarzeBryly()) for (const [x, z] of b.rings[0]) if (w.hits(x, z, 0, 0.1, 1.7)) say('mebel w czymś:', b.id, x.toFixed(1), z.toFixed(1));
for (const t of Object.values(city.tiles)) { for (const p of readProps(t.props)) if (STOLY.some((T) => Math.hypot(T.x - p.x, T.z - p.z) < 2.4)) say('rzecz przy stole: typ', p.type, p.x, p.z); for (let i = 0; i < t.trees.length; i += 2) if (Math.hypot(t.trees[i] / 100 - SRODEK[0], t.trees[i + 1] / 100 - SRODEK[1]) < 5) say('drzewo przy stole', t.trees[i] / 100, t.trees[i + 1] / 100); }
const T = new Traffic(city, { blocked: (x, z, y = 0) => w.hits(x, z, y, 0.18, 1.7), wall: (x, z, r, y = 0) => w.hits(x, z, y + 0.4, r, 1) }), plan = planScenes(city, w, T.walkers.board.stops), S = plan.spots.filter((s) => s.rola === 'karty');
for (const o of karciarzeMiejsca()) if (!S.some((s) => s.id === o.id)) say('zniknęła osoba', o.id);
const osie = []; for (const t of Object.values(city.tiles)) for (const p of t.paths) for (let i = 2; i < p.p.length; i += 2) osie.push([p.p[i - 2] / 100, p.p[i - 1] / 100, p.p[i] / 100, p.p[i + 1] / 100, p.w / 200]);
const pas = (x, z) => Math.min(...osie.map(([a, b, c, d, h]) => { const q = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return Math.hypot(x - a - q * (c - a), z - b - q * (d - b)) - h; }));
let blisko = 9, sciezka = 9; for (const s of S) { sciezka = Math.min(sciezka, pas(s.x, s.z)); if (s.widz && w.hits(s.x, s.z, 0, 0.2, 1.7)) say('widz w bryle', s.id); for (const o of plan.spots) if (o !== s && Math.abs(o.y - s.y) < 1) { const d = Math.hypot(o.x - s.x, o.z - s.z); if (d < 0.6) say('za blisko siebie', s.id, o.id ?? o.clip, d.toFixed(2)); blisko = Math.min(blisko, d); } if (s.opt.age < 0.28) say('dziecko', s.id); }
if (sciezka < 0.8) say('na ścieżce', sciezka.toFixed(2));
for (const l of Object.values(SPOTS ?? {}).flat()) if (l?.start && Math.hypot(l.start[0] - SRODEK[0], l.start[1] - SRODEK[1]) < 9) say('start wyzwania na deskę obok', l.id);
for (const g of LUDZIE.filter((q) => q.gracz !== undefined)) { const p = naStole(g.stol, 0.5, Math.sign(g.uv[1]) * USTAP); if (w.hits(...p, 0, 0.2, 1.7)) say('nie ma gdzie wstać', g.id); for (const s of S) if (Math.hypot(s.x - p[0], s.z - p[1]) < 0.55) say('wstający wchodzi na', s.id, g.id); if (!RYWALE[g.id] || !TALIE[RYWALE[g.id].talia]) say('rywal bez talii', g.id); }
for (const s of S) if (!s.uv) say('brak miejsca przy stole', s.id);
if (S.filter((s) => /^sit/.test(s.clip)).length !== 10) say('siedzących powinno być 10'); if (stolObok(...SRODEK) < 0) say('między stołami nie da się rzucić wyzwania');
{ let z = 7; const R = new Rozdanie([TALIE.palac.k, TALIE.drobne.k], () => (z = (z * 16807) % 2147483647) / 2147483647); let kart = 0, konce = 0, byl = 0; for (let i = 0; i < 36000; i++) { R.krok(1 / 60); kart = Math.max(kart, R.lezy[0].length, R.lezy[1].length); if (R.koniec && !byl) konce++; byl = R.koniec; if (R.lezy.flat().some((k) => !KARTY[k.karta])) say('nieznana karta'); } if (kart > REKA || konce < 5) say('rozdanie:', kart, 'kart,', konce, 'końców w 10 min'); R.siada(0); R.krok(30); if (R.lezy.flat().length) say('stół gra sam, gdy siedzi Oskar'); R.poloz(1, 'palac', true); if (R.faza(1) !== 0) say('rywal nie rusza ręką'); console.log(`rozdania: ${konce} w 10 minut`); }
console.log(`osób ${S.length}, najbliżej siebie ${blisko.toFixed(2)} m, do ścieżki ${sciezka.toFixed(1)} m`); if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log('karciarze: w porządku');
