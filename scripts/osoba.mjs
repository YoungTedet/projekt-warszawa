// Czyta w Node plik osoby (public/miasto/m/<ID>.dat) albo całe miasto.dat w postaci, jakiej oczekuje src/people/miasto.js.
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
export function plik(sciezka) { const b = gunzipSync(readFileSync(new URL(`../public/miasto/${sciezka}`, import.meta.url))), buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), n = b.readUInt32LE(0), info = JSON.parse(b.subarray(4, 4 + n)), P = {}; for (const [k, o, l] of info.pola) P[k] = [4 + n + o, l]; return { buf, info, P }; }
import { rozwin, opusc } from '../src/people/miasto.js'; import { OSOBY } from '../src/people/obsada.js';
// Całe miasto.dat w Node: cialo(numer osoby, poziom) → wierzchołki jako listy [kość, waga, punkt], te same wagi co w miasto.js.
export async function miasto() {
  const { buf, info, P: POLE } = plik('miasto.dat'), krok = { krok: async () => {} }, pole = async (k, T, n) => rozwin(buf, POLE[k], new T(info.v * n), n, krok), [pos, kosci, wagi] = await Promise.all([pole('pos', Int16Array, 4), pole('bone', Uint8Array, 4), pole('wag', Uint8Array, 4)]), idx = await rozwin(buf, POLE.idx, new Uint32Array(POLE.idx[1]), 1, krok), bodies = new Map();
  if (info.osoby.some((o, i) => o.id !== OSOBY[i].id)) throw new Error('miasto.dat z innej wersji niż obsada-spis.js');
  const cialo = (nr, l0 = 2) => { let l = bodies.get(nr); if (!l) { const o = info.osoby[nr], [od, ile] = o.poziomy[l0]; l = [...new Set(idx.subarray(od, od + ile))].map((i) => { const j = (i + o.v0) * 4, q = [pos[j] / 16383.5, pos[j + 1] / 16383.5, pos[j + 2] / 16383.5], r = opusc(q), k = []; for (let w = 0; w < 4; w++) if (wagi[j + w] > 1) k.push([kosci[j + w], wagi[j + w] / 255, kosci[j + w] > 3.5 && kosci[j + w] < 9.5 ? r : q]); return k; }); bodies.set(nr, l); } return l; };
  return { cialo, bodies };
}
// Na czym osoba siedzi: środkowa wysokość spodu ud i pośladków w pozie `sit` (m, przy wzroście 1), z poziomu 1. Zwisający brzeg płaszcza albo spódnicy się nie liczy.
export function spodSiedzenia(nr, cialo, baked) {
  if (OSOBY[nr].dluga) return 0.445; /* spódnica układa się na siedzisku */ const w = new Map(), R = baked.CLIPS.sit.row * baked.width * 4, D = baked.data;
  for (const v of cialo(nr, 1)) { const P = [0, 0, 0]; let kto = 0, waga = 0; for (const [b, m, p] of v) { if (m > waga) { waga = m; kto = b; } for (let r = 0; r < 3; r++) { const q = R + b * 12 + r * 4; P[r] += m * (D[q] * p[0] + D[q + 1] * p[1] + D[q + 2] * p[2] + D[q + 3]); } } if ((kto > 2 && kto < 10) || kto > 11 || Math.abs(P[0]) > 0.1 || Math.abs(P[2]) < 0.02 || Math.abs(P[2]) > 0.16) continue; const k = `${Math.floor(P[0] / 0.025)},${Math.floor(P[2] / 0.025)}`; w.set(k, Math.min(w.get(k) ?? 9, P[1])); }
  const t = [...w.values()].filter((q) => q > 0.36 && q < 0.5).sort((a, b) => a - b); return t.length > 5 ? t[t.length >> 1] : 0.445;
}
