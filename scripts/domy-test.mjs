// Domy Towarowe Centrum: każda reklama na budynku należy do sklepu, który w tym samym budynku ma lokal i szyld; żadna się nie powtarza.
import fs from 'node:fs';
import { AXIS, BOK, DOMY_GRUPY, EKRANY_DC, LOKALE, NAJEMCY, PLANSZE, SZYLDY, ZNAK } from '../src/data/domy-centrum.js';
import { BRANZE, CELLS, DOMY, MARKI, shopAds } from '../src/data/grafiki.js';
const err = [], bad = (m) => err.push(m), city = JSON.parse(fs.readFileSync(new URL('../public/data/city.json', import.meta.url)));
const c = Math.cos((AXIS * Math.PI) / 180), s = Math.sin((AXIS * Math.PI) / 180), EXT = { Junior: [-99, -1], Sawa: [25, 130], Wars: [130, 233] }; // przejście należy do Warsa
const shops = []; // lokale zapisane w danych miasta
for (const t of Object.values(city.tiles)) for (const b of t.buildings) if (DOMY_GRUPY.includes(b.g)) for (let i = 0; i < (b.sh?.length ?? 0); i += 4) {
  const x = b.sh[i] / 100, z = b.sh[i + 1] / 100, u = x * c + z * s; shops.push([Object.keys(EXT).find((k) => u >= EXT[k][0] && u < EXT[k][1]), city.names[b.sh[i + 3]][0], u, x, z]);
}
for (const [dom, name] of shops) if (!LOKALE.some((l) => l[0] === dom && l[1] === name)) bad(`lokal spoza spisu: ${dom} ${name}`);
for (const [dom, name] of LOKALE) { if (!shops.some((l) => l[0] === dom && l[1] === name)) bad(`brak lokalu w city.json: ${dom} ${name}`); if (!NAJEMCY[name] || !CELLS[ZNAK[name]]) bad(`brak znaku: ${name}`); }
if (shops.length !== LOKALE.length) bad(`lokali ${shops.length}, w spisie ${LOKALE.length}`);
const ads = [...PLANSZE, ...BOK, ...EKRANY_DC], seen = new Set();
for (const [dom, name, ad] of [...ads, ...SZYLDY]) { if (!shops.some((l) => l[0] === dom && l[1] === name)) bad(`reklama bez lokalu w tym budynku: ${dom} ${name} (${ad})`); if (!CELLS[ad]) bad(`brak obrazu: ${ad}`); }
for (const [, , ad] of ads) { if (seen.has(ad)) bad(`powtórzona plansza: ${ad}`); seen.add(ad); if (DOMY.includes(ad)) bad(`dawna plansza na Domach: ${ad}`); }
for (const [dom, , ad, a, b] of PLANSZE) if (a < EXT[dom][0] || b > EXT[dom][1]) bad(`plansza poza budynkiem: ${ad}`);
for (const [, name, , x, z] of shops) for (const i of shopAds(name, x, z).slice(0, 2)) if (![].concat(MARKI[name]).includes(BRANZE[i])) bad(`w witrynie ${name} obca reklama: ${BRANZE[i]}`);
console.log(`Domy Centrum: ${shops.length} lokali, ${ads.length} reklam, ${SZYLDY.length} szyldów; błędów: ${err.length}`); if (err.length) { console.error(err.join('\n')); process.exit(1); }
