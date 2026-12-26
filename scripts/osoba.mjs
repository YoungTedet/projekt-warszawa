// Czyta w Node plik osoby (public/miasto/m/<ID>.dat) albo całe miasto.dat w postaci, jakiej oczekuje src/people/miasto.js.
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
export function plik(sciezka) { const b = gunzipSync(readFileSync(new URL(`../public/miasto/${sciezka}`, import.meta.url))), buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), n = b.readUInt32LE(0), info = JSON.parse(b.subarray(4, 4 + n)), P = {}; for (const [k, o, l] of info.pola) P[k] = [4 + n + o, l]; return { buf, info, P }; }
