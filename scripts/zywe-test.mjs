// Tester żywych twarzy i bezwładności (src/people/zywe.js): czy źrenice nadal są w środku obrazów oczu, czy każda osoba ma obraz skóry na powieki
// i czy sprężyny włosów oraz ubrań trzymają się granic przy każdej liczbie klatek.
import { plik } from './osoba.mjs';
import { rozwin } from '../src/people/miasto.js';
import { Porcje } from '../src/world/porcje.js';
import { wepnijZycie, zywe } from '../src/people/zywe.js';
const { buf, info, P } = plik('miasto.dat'), zle = [], por = new Porcje(null), pole = (k, T, st) => rozwin(buf, P[k], new T(P[k][1]), st, por);
const pos = await pole('pos', Int16Array, 4), uv = await pole('uv', Int16Array, 2), meta = await pole('meta', Uint8Array, 4), warstwa = (i) => meta[i * 4] + 256 * (meta[i * 4 + 1] >> 1);
let glow = 0; const skor = new Set();
for (const o of info.osoby) {
  const B = { l: null, p: null }; let ile = 0;
  for (let v = o.v0; v < o.v0 + o.vn; v++) { if (warstwa(v) !== o.oko) continue; ile++; const x = (pos[v * 4] / 32767) * 2, y = (pos[v * 4 + 1] / 32767) * 2, z = (pos[v * 4 + 2] / 32767) * 2, q = (B[z > 0 ? 'l' : 'p'] ??= { x: -9 }); if (x > q.x) Object.assign(q, { x, y, z, u: (uv[v * 2] / 32767) * info.uv, w: (uv[v * 2 + 1] / 32767) * info.uv }); }
  if (!ile) { zle.push(`${o.id}: brak gałek ocznych`); continue; } glow++;
  // Najbardziej wysunięty punkt gałki to źrenica i musi leżeć w środku obrazu, a oczy mają być na wysokości twarzy.
  for (const [strona, q] of Object.entries(B)) if (!q) zle.push(`${o.id}: brak oka ${strona}`); else if (Math.abs(q.u - 0.5) > 0.12 || Math.abs(q.w - 0.5) > 0.12 || q.y < 1.4 || q.y > 1.8) zle.push(`${o.id}: źrenica ${strona} w ${q.u.toFixed(2)}, ${q.w.toFixed(2)}, wysokość ${q.y.toFixed(2)}`);
  if (!(o.skora > 0 && o.skora <= info.obrazy)) zle.push(`${o.id}: brak obrazu skóry na powieki (${o.skora})`); else skor.add(o.skora); if (!o.powieka?.every((v) => v > 0 && v < 1)) zle.push(`${o.id}: miejsce powieki poza obrazem`);
}
// Shader: wstawka musi trafić w oba miejsca i mieć tyle samo nawiasów otwartych co zamkniętych.
const vert = wepnijZycie('vec3 postac(vec3 p, vec3 n){ float s = sin(iA.w), c = cos(iA.w); pN = n; }', 7), ile = (z) => vert.split(z).length; if (ile('{') !== ile('}') || ile('(') !== ile(')')) zle.push('wstawka do shadera: nawiasy się nie zgadzają');
// Ruch: chód, bieg, nagłe zatrzymania i zwroty przy 12, 30, 60 i 144 klatkach na sekundę.
const maks = { b: 0, oko: 0, w: 0, z: 0, o: 0 }; let mrugniec = 0, czas = 0;
for (const fps of [12, 30, 60, 144]) for (let osoba = 0; osoba < 6; osoba++) {
  const a = { d: 3, speed: 0, ang: 0, turn: 0, nod: 0, f: 0, smile: osoba % 2 }, O = new Float32Array(4), W = new Float32Array(4); let bylo = 0;
  for (let i = 0; i < fps * 40; i++) {
    const t = i / fps, faza = Math.floor(t / 4) % 5; a.speed = [0, 1.3, 3.4, 0, 1.6][faza]; if (faza === 4) a.ang += 4 / fps; a.f = (a.f + a.speed / 1.4 / fps) % 1; a.patrzy = faza % 2 ? [Math.sin(t) * 1.2, 0.3 * Math.cos(t * 2)] : null; a.turn += ((a.patrzy?.[0] ?? 0) * 0.6 - a.turn) / fps * 3;
    zywe(O, W, 0, a, 1 / fps, t); if (![...O, ...W].every(Number.isFinite)) { zle.push(`${fps} kl./s: wynik nie jest liczbą`); break; }
    maks.b = Math.max(maks.b, O[0]); maks.oko = Math.max(maks.oko, Math.abs(O[1]), Math.abs(O[2])); maks.w = Math.max(maks.w, Math.abs(W[0])); maks.z = Math.max(maks.z, Math.abs(W[1])); maks.o = Math.max(maks.o, Math.abs(W[3])); if (O[0] > 0.7 && bylo <= 0.7) mrugniec++; bylo = O[0]; czas += 1 / fps;
  }
  // Po zatrzymaniu włosy mają się uspokoić.
  a.speed = 0; a.patrzy = null; for (let i = 0; i < fps * 4; i++) zywe(O, W, 0, a, 1 / fps, 40 + i / fps); if (Math.abs(W[0]) > 0.02 || Math.abs(W[1]) > 0.02 || Math.abs(W[3]) > 0.03) zle.push(`${fps} kl./s: włosy nie wracają na miejsce (${[...W].map((v) => v.toFixed(3))})`);
  a.d = 40; zywe(O, W, 0, a, 1 / fps, 50); if (O.some((v) => v) || W.some((v) => v)) zle.push('daleka osoba nie ma wyzerowanego stanu');
}
const naMinute = mrugniec / czas * 60; if (naMinute < 6 || naMinute > 45) zle.push(`mrugnięć na minutę: ${naMinute.toFixed(1)}`); if (maks.w > 0.0701 || maks.z > 0.0501 || maks.o > 0.4501 || maks.oko > 0.2) zle.push(`ruch poza granicami: ${JSON.stringify(maks)}`);
console.log(`osoby z oczami: ${glow} z ${info.osoby.length}, obrazy skóry: ${skor.size}; mrugnięć na minutę ${naMinute.toFixed(1)}; najdalej: źrenica ${maks.oko.toFixed(3)}, włosy ${(maks.w * 100).toFixed(1)} i ${(maks.z * 100).toFixed(1)} cm, obrót ${maks.o.toFixed(2)}`);
if (zle.length) { console.error(zle.slice(0, 20).join('\n')); process.exit(1); } console.log('OK');
