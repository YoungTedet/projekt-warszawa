// Modele LoD2 GUGiK (CityGML) → układ gry, pierwszy krok do prawdziwych dachów. Opis, warunki i wyniki: docs/geoportal-wysokosci.md.
// `node scripts/budynki/dachy.mjs <folder z plikami .gml>` zapisuje w nim lod2.json (połacie) i bryly.json (obrysy z public/data/city.json). Dalej: `python3 scripts/budynki/dachy.py <folder>`. Folder trzymaj poza gitem.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { AREA } from '../../config/area.js';
import { naUklad } from './uklad.mjs';
import { applyLandmarks } from '../../src/landmarks/registry.js';
import { inPolygon } from '../../src/geo/polygon.js';
import { znanaWysokosc } from '../../src/data/facades.js';

const F = process.argv[2]?.replace(/\/?$/, '/'); if (!F) { console.log('użycie: node scripts/budynki/dachy.mjs <folder z plikami .gml>'); process.exit(1); }
const { doGry } = naUklad(AREA.origin), czytaj = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));

// ---------- połacie ----------
const lod = [], city = czytaj('../../public/data/city.json'), DANE = (() => { try { return czytaj('dachy-gugik.json').dachy; } catch { return {}; } })();
const bryly = Object.values(city.tiles).flatMap((t) => t.buildings), xs = bryly.flatMap((b) => [b.r[0][0] / 100]), zs = bryly.flatMap((b) => [b.r[0][1] / 100]), box = [Math.min(...xs) - 60, Math.min(...zs) - 60, Math.max(...xs) + 60, Math.max(...zs) + 60];
for (const f of readdirSync(F).filter((n) => n.endsWith('.gml'))) for (const b of readFileSync(F + f, 'utf8').split('<bldg:Building ').slice(1)) {
  const ring = (t) => [...t.matchAll(/<gml:pos[^>]*>([^<]+)</g)].map((m) => { const [e, n, h] = m[1].trim().split(/\s+/).map(Number), [x, z] = doGry(e, n); return [+x.toFixed(2), +z.toFixed(2), h]; }).slice(0, -1);
  const pow = (co) => b.split(`<bldg:${co} `).slice(1).map((s) => s.split(`</bldg:${co}>`)[0].split('<gml:interior>').map(ring)), roof = pow('RoofSurface'), dol = pow('GroundSurface').flatMap((r) => r[0].map((p) => p[2]));
  if (!roof.length || !dol.length) continue; const [x, z] = roof[0][0][0]; if (x > box[0] && x < box[2] && z > box[1] && z < box[3]) lod.push({ id: b.match(/gml:id="ID-1465-([^"]+)"/)[1], y0: Math.min(...dol), roof });
}
writeFileSync(F + 'lod2.json', JSON.stringify(lod));

// ---------- obrysy budynków: zwykła zabudowa, bez landmarków, skórek i ozdób na stałej wysokości ----------
const pomin = { ...czytaj('wysokosci-gugik.json').pomin }, slad = (b) => JSON.stringify([b.y0, b.y1, b.r, b.w ?? 0]);
for (const b of bryly) if (b.da) { delete b.da; b.y1 = DANE[b.id].z; } // dachy już wstawione: wracamy do wysokości ścian sprzed zmiany
const przed = new Map(bryly.map((b) => [b.id, slad(b)])); applyLandmarks(city);
const B = Object.values(city.tiles).flatMap((t) => t.buildings).filter((b) => przed.has(b.id) && !b.k && !b.loft && b.y0 <= 50 && (b.s === 1 || b.s === 2) && b.f);
const punkty = (r) => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i] / 100, r[i + 1] / 100]); return o; };
// Bryła, na której stoi inna część tego samego budynku, zostaje: po zmianie wysokości ta część zawisłaby w powietrzu.
const srodek = (b) => { const p = punkty(b.r[0]); return [p.reduce((q, v) => q + v[0], 0) / p.length, p.reduce((q, v) => q + v[1], 0) / p.length]; }, nosi = (b) => bryly.some((o) => o !== b && o.g === b.g && o.y0 > 50 && (inPolygon(...srodek(o), b.r.map(punkty)) || punkty(o.r[0]).some(([x, z]) => inPolygon(x, z, b.r.map(punkty)))));
writeFileSync(F + 'bryly.json', JSON.stringify(B.map((b) => ({ id: b.id, g: b.g, y1: b.y1, r: b.r.map(punkty), f: b.f, stala: znanaWysokosc(b.g), pomin: pomin[b.g] && !/^w skanie/.test(pomin[b.g]) ? pomin[b.g] : nosi(b) ? 'stoi na niej inna część' : przed.get(b.id) !== slad(b) ? 'zmieniony przez landmark' : undefined }))));
console.log(`budynki LoD2 ${lod.length}, bryły ${B.length}`);
{ const { bboxToLocal, createProjection } = await import('../../src/geo/projection.js'), r = bboxToLocal(AREA.rdzen, createProjection(AREA.origin)); writeFileSync(F + 'rdzen.json', JSON.stringify(bryly.filter((b) => punkty(b.r[0]).every(([x, z]) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ)).map((b) => b.id))); } // budynki w głębi mapy: dachy.py --nowe ich nie rusza
