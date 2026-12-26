// Tester żywych twarzy i bezwładności (src/people/zywe.js): czy źrenice nadal są w środku obrazów oczu, czy każda osoba ma obraz skóry na powieki
// i czy sprężyny włosów oraz ubrań trzymają się granic przy każdej liczbie klatek.
import { plik } from './osoba.mjs';
import { rozwin } from '../src/people/miasto.js';
import { Porcje } from '../src/world/porcje.js';
import { wepnijZycie, zywe } from '../src/people/zywe.js';
const { info: miasto } = plik('miasto.dat'), zle = [], por = new Porcje(null);
let glow = 0; const skor = new Set();
for (const q of miasto.osoby) { // z bliska oczy widać tylko w najdokładniejszej siatce, więc sprawdzamy plik osoby
  const { buf, info, P } = plik(`m/${q.id}.dat`), o = info.osoba, pole = (k, T, st) => rozwin(buf, P[k], new T(P[k][1]), st, por), [pos, uv, meta] = await Promise.all([pole('pos', Int16Array, 4), pole('uv', Int16Array, 2), pole('meta', Uint8Array, 4)]), warstwa = (i) => meta[i * 4] + 256 * (meta[i * 4 + 1] >> 1);
  // Środek obrazu oka (źrenica) ma leżeć na gałce z przodu, w jej osi, na wysokości twarzy.
  const idx = await rozwin(buf, P.idx, new Uint32Array(P.idx[1]), 1, por), B = { l: { x: -9, y: [9, -9], z: [9, -9] }, p: { x: -9, y: [9, -9], z: [9, -9] } }, W = (v) => [0, 1, 2].map((k) => (pos[v * 4 + k] / 32767) * 2), T = (v) => [0, 1].map((k) => (uv[v * 2 + k] / 32767) * info.uv - 0.5), oczy = new Set();
  for (let i = 0; i < idx.length; i += 3) { if (warstwa(idx[i]) !== o.oko) continue; const t = [idx[i], idx[i + 1], idx[i + 2]], q = t.map(W), e = B[q[0][2] > 0 ? 'l' : 'p']; for (const w of q) { e.x = Math.max(e.x, w[0]); for (const [k, n] of [['y', 1], ['z', 2]]) { e[k][0] = Math.min(e[k][0], w[n]); e[k][1] = Math.max(e[k][1], w[n]); } }
    const [a, b, c] = t.map(T), D = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (!D) continue; const u = ((b[1] - c[1]) * -c[0] + (c[0] - b[0]) * -c[1]) / D, w = ((c[1] - a[1]) * -c[0] + (a[0] - c[0]) * -c[1]) / D; if (u < -1e-3 || w < -1e-3 || u + w > 1.001) continue; const p = [0, 1, 2].map((k) => u * q[0][k] + w * q[1][k] + (1 - u - w) * q[2][k]); if (!e.zr || p[0] > e.zr[0]) e.zr = p; }
  for (const [strona, e] of Object.entries(B)) { if (!e.zr) { zle.push(`${o.id}: brak oka ${strona}`); continue; } oczy.add(strona); const dy = e.zr[1] - (e.y[0] + e.y[1]) / 2, dz = e.zr[2] - (e.z[0] + e.z[1]) / 2, dx = e.x - e.zr[0]; if (Math.hypot(dy, dz) > 0.004 || dx > 0.004 || e.zr[1] < 1.4 || e.zr[1] > 1.8) zle.push(`${o.id}: źrenica ${strona} przesunięta o ${(dy * 1000).toFixed(1)} i ${(dz * 1000).toFixed(1)} mm, cofnięta o ${(dx * 1000).toFixed(1)} mm, wysokość ${e.zr[1].toFixed(2)}`); }
  if (oczy.size === 2) glow++;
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
console.log(`osoby z oczami: ${glow} z ${miasto.osoby.length}, obrazy skóry: ${skor.size}; mrugnięć na minutę ${naMinute.toFixed(1)}; najdalej: źrenica ${maks.oko.toFixed(3)}, włosy ${(maks.w * 100).toFixed(1)} i ${(maks.z * 100).toFixed(1)} cm, obrót ${maks.o.toFixed(2)}`);
if (zle.length) { console.error(zle.slice(0, 20).join('\n')); process.exit(1); } console.log('OK');
