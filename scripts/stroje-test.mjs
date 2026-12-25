// Stroje przechodniów: node scripts/stroje-test.mjs. Dobór zestawów i barw z szafy (src/people/szafa.js) na losowym tłumie z prawdziwego pliku części:
// w grupie nikt nie ma tej samej góry ani podobnego koloru góry, a w promieniu 15 m (osoby stojące i siedzące) tego samego zestawu ani tej samej góry w podobnym kolorze.
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { MODELE } from '../src/people/postacie-spis.js'; import { zestawy, dobierz, komplet, podobne, OBOK } from '../src/people/szafa.js';
const b = gunzipSync(readFileSync(new URL('../public/postacie/szafa.dat', import.meta.url))), ids = new Set(JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()).czesci.map((c) => c.id)), zest = zestawy((id) => ids.has(id));
let zle = 0; const ok = (w, t) => { console.log(`${w ? 'ok  ' : 'BŁĄD'} ${t}`); if (!w) zle++; };
let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, os = (woman) => ({ seed: r(), age: 0.25 + r() * 0.35, woman, shade: 0 });
ok(ids.size > 20 && zest.length > 20, `części w pliku: ${ids.size}, zestawy: ${zest.length}`);
ok(zest.every((z) => z.glowa >= 0 && z.glowa < MODELE.length), 'każdy zestaw ma głowę ze spisu');
const typy = { 0: [1, 3, 6, 11], 1: [8, 11] }, typ = (w) => { const T = typy[+w]; return r() < 0.6 ? 11 : T[Math.floor(r() * T.length)]; };
const taSama = (a, b) => a.z.czesci[0] === b.z.czesci[0], barwa = (a, b) => podobne(komplet(a.z, a.nr)[0], komplet(b.z, b.nr)[0]);
{ // pary i trójki idące razem
  const u = zest.map(() => 0); let gora = 0, kolor = 0, par = 0; for (let k = 0; k < 400; k++) { const G = []; for (let j = 0; j < (k % 4 ? 2 : 3); j++) { const P = os(r() < 0.5), w = dobierz(zest, u, P, typ(P.woman), undefined, G.map((o) => ({ ...o, d: 0 }))); if (!w) continue; u[w[0]]++; const o = { z: zest[w[0]], nr: w[1] }; for (const q of G) { par++; gora += taSama(o, q); kolor += barwa(o, q); } G.push(o); } }
  ok(par > 300, `sprawdzone pary w grupach: ${par}`); ok(!gora, `ta sama góra w grupie: ${gora}`); ok(!kolor, `podobny kolor góry w grupie: ${kolor}`);
}
{ // osoby w stałych miejscach: 60 osób na 100 × 40 m, w szafie około połowy, czyli gęstość ogródków
  let zestaw = 0, gora = 0, par = 0; for (let n = 0; n < 30; n++) { const u = zest.map(() => 0), L = []; for (let k = 0; k < 30; k++) { const P = os(r() < 0.5), x = r() * 100, y = r() * 40, obok = L.map((o) => ({ ...o, d: Math.hypot(o.x - x, o.y - y) })), w = dobierz(zest, u, P, typ(P.woman), undefined, obok); if (!w) continue; u[w[0]]++; const o = { z: zest[w[0]], nr: w[1], x, y }; for (const q of obok) if (q.d <= OBOK) { par++; zestaw += o.z === q.z; gora += taSama(o, q) && barwa(o, q); } L.push(o); } }
  ok(par > 500, `sprawdzone pary do ${OBOK} m: ${par}`); ok(!zestaw, `ten sam zestaw: ${zestaw}`); ok(!gora, `ta sama góra w podobnym kolorze: ${gora}`);
}
console.log(zle ? `BŁĘDY: ${zle}` : 'Wszystko w porządku.'); process.exit(zle ? 1 : 0);
