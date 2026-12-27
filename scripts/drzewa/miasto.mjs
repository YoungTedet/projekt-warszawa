// Drzewa z otwartych danych m.st. Warszawy → scripts/drzewa/drzewa-miasto.json. Wejście: strony odpowiedzi API (s0.json, s1000.json…), poza gitem.
// Użycie: node scripts/drzewa/miasto.mjs <folder ze stronami>. Opis danych i licencja: scripts/drzewa/drzewa-miasto.md
import fs from 'node:fs';
import { AREA } from '../../config/area.js';
import { createProjection } from '../../src/geo/projection.js';
const dir = process.argv[2], proj = createProjection(AREA.origin), B = AREA.bbox, R = new Map();
for (const f of fs.readdirSync(dir).filter((n) => /^s\d+\.json$/.test(n))) for (const q of JSON.parse(fs.readFileSync(`${dir}/${f}`)).result.records) R.set(q._id, q);
const num = (s) => { const v = parseFloat(String(s ?? '').replace(',', '.')); return v > 0 ? v : null; }, G = [], nr = new Map(), T = [], byl = new Set(); let powt = 0, bez = 0;
for (const q of [...R.values()].sort((a, b) => a._id - b._id)) {
  const lat = Number(q.y_wgs84), lon = Number(q.x_wgs84); if (!(lat > B.south && lat < B.north && lon > B.west && lon < B.east)) continue;
  const p = proj.toLocal ? proj.toLocal(lat, lon) : proj(lat, lon), [x, z] = (Array.isArray(p) ? p : [p.x, p.z]).map((v) => Math.round(v * 100) / 100), k = `${x},${z}`; if (byl.has(k)) { powt++; continue; } byl.add(k);
  const pl = (q.gatunek || '').trim(), la = (q.gatunek_1 || '').trim(), g = `${pl}|${la}`; if (!pl) bez++; if (!nr.has(g)) { nr.set(g, G.length); G.push([pl, la]); }
  const pnie = String(q.pnie_obwod || '').split(/[;,\s]+/).map(Number).filter((v) => v > 0 && v < 700); // większe to pomyłki przy wpisywaniu (np. 2222 cm)
  T.push([x, z, nr.get(g), num(q.wysokosc), pnie.length ? Math.max(...pnie) : null, pnie.length, num(q.srednica_k), Number(String(q.data_wyk_pom).slice(0, 4)) || null]);
}
fs.writeFileSync(new URL('./drzewa-miasto.json', import.meta.url), `{"zrodlo":"Miasto Stołeczne Warszawa, http://api.um.warszawa.pl","pola":["x","z","gatunek","wysokosc_m","obwod_pnia_cm","liczba_pni","korona_m","rok_pomiaru"],\n"gatunki":${JSON.stringify(G)},\n"drzewa":[\n${T.map((t) => JSON.stringify(t)).join(',\n')}\n]}\n`);
console.log(`w dzielnicy ${R.size}, w bboxie ${T.length}, powtórzone punkty ${powt}, gatunków ${G.length}, bez gatunku ${bez}`);
