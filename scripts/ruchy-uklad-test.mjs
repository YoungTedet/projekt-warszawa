// Układ tekstury ruchów (src/people/uklad.js): każda klatka każdego ruchu trafia na swoje miejsce, a shader czyta z niego te same kości. Bez przeglądarki: node scripts/ruchy-uklad-test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { bakeClips } from '../src/people/clips.js';
import { ROW } from '../src/people/rig.js';
import { CLIPS, rowOf, clipTexture, nagrania, boneTexture } from '../src/people/human.js';
import { KOLUMNA, KOLUMN_MAX, kolumn, wolny, wDanych, lewy, gorny, UKLAD, uklad } from '../src/people/uklad.js';
let bledy = 0; const ok = (w, t) => { console.log(w ? 'ok  ' : 'ZLE ', t); if (!w) bledy++; };
const K = new URL('../', import.meta.url), T = clipTexture(), I = T.image, W = ROW * 4, G = nagrania(), half = THREE.DataUtils.toHalfFloat, z = THREE.DataUtils.fromHalfFloat;

// 1. Nagrania dosyłane tak jak w grze; „karta” to kopia do tablicy tekstury. Każde dosłanie musi zmieścić się w jednej kolumnie. `wzor` pamięta, co policzono dla każdego wiersza.
const wzor = new Map(), baked = bakeClips(), jeden = new Uint16Array(W); let zle = 0, nakladka = 0, wyslano = 0;
for (const [id, c] of Object.entries(baked.CLIPS)) { if (CLIPS[id].row !== c.row) zle++; for (let r = c.row; r < c.row + (c.n + 1) * (c.low ? 2 : 1); r++) { if (wzor.has(r)) nakladka++; wzor.set(r, Uint16Array.from(baked.data.subarray(r * W, r * W + W), half)); } }
const plik = (n) => { const b = readFileSync(new URL(`public/ruchy/${n}.bin`, K)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, licz = G.licz;
G.src = new Int16Array(plik('klipy')); if (G.skaterzy) G.skaterzy(plik('skaterzy')); G.state = 'liczy';
G.licz = function (src, o, n) { licz.call(this, src, o, n); const r = this.row + n; if (wzor.has(r)) nakladka++; wzor.set(r, this.blok.image.data.slice(n * W, n * W + W)); };
const karta = { copyTextureToTexture(a, b, box, to) { const n = box.max.y; wyslano++; if (to.y + n > I.height || to.x + ROW > I.width || to.x % ROW) zle++; for (let i = 0; i < n; i++) I.data.set(a.image.data.subarray(i * W, i * W + W), ((to.y + i) * I.width + to.x) * 4); } };
for (let i = 0; i < 4e5 && G.state === 'liczy'; i++) { G.lazy = true; G.tick(karta); }
ok(G.state === 'gotowe' && !zle && !nakladka, `nagrania dosłane w ${wyslano} częściach, poza kolumną ${zle}, wierszy zapisanych dwa razy ${nakladka}`);

// 2. Każdy ruch w całości w jednej kolumnie, każdy wiersz policzony.
let granica = 0, brak = 0, wierszy = 0; for (const c of Object.values(CLIPS)) { const n = c.low ? Math.max(c.low + c.n + 1, c.n + 1) : c.n + 1; wierszy += n; if (lewy(c.row) !== lewy(c.row + n - 1)) granica++; for (let r = c.row; r < c.row + n; r++) if (!wzor.has(r)) brak++; }
ok(!granica && !brak, `ruchów ${Object.keys(CLIPS).length}, wierszy ${wierszy}; przez granicę kolumny ${granica}, bez danych ${brak}`);

// 3. To samo liczenie co w shaderze (32 bity, mieszanie sąsiednich tekseli) daje policzone kości: na klatkach dokładnie, między klatkami średnią dwóch sąsiednich.
const f = Math.fround, U = Object.fromEntries(Object.entries(uklad(T)).map(([k, v]) => [k, v.value]));
const kosc = (row, x) => { row = f(row); const y = f(row / U.uRows), q = Math.floor(y), u = f(f(f(q * ROW + 0.5) + x) / f(ROW * U.uCols)), v = f(y - q), px = u * I.width - 0.5, py = v * I.height - 0.5, i = Math.round(px), j = Math.floor(py + 1e-4), k = Math.max(0, py - j); return { i, krzywo: Math.abs(px - i), j, k }; };
let dalej = 0, krzywo = 0, probek = 0;
for (const c of Object.values(CLIPS)) for (const od of c.low ? [c.row, c.row + c.low] : [c.row]) for (let n = 0; n <= c.n; n++) for (const u of n < c.n ? [0, 0.5] : [0]) for (const x of [0, 23, ROW - 1]) {
  const s = kosc(od + n + 0.5 + u, x), A = wzor.get(od + n), B = wzor.get(od + n + (u ? 1 : 0)); krzywo = Math.max(krzywo, s.krzywo); probek++;
  for (let p = 0; p < 4; p++) { const a = z(I.data[(s.j * I.width + s.i) * 4 + p]), b = s.k > 1e-3 ? z(I.data[((s.j + 1) * I.width + s.i) * 4 + p]) : a; dalej = Math.max(dalej, Math.abs(a + (b - a) * s.k - (z(A[x * 4 + p]) + z(B[x * 4 + p])) / 2)); }
}
ok(dalej < 2e-3 && krzywo < 1 / 512, `próbek ${probek}, największa różnica ${dalej.toExponential(1)}, odchyłka od środka teksela ${krzywo.toExponential(1)}`);
let cpu = 0; for (const [r, A] of wzor) { const o = wDanych(I, r); for (let i = 0; i < W; i++) if (I.data[o + i] !== A[i]) cpu++; } ok(!cpu, `odczyt poza shaderem (wDanych): ${wzor.size} wierszy, różnic ${cpu}`);
ok(Object.keys(CLIPS).every((k) => { const c = CLIPS[k], r = rowOf(k, 0.999999); return r >= c.row + 0.5 && r <= c.row + c.n + 0.5; }), 'rowOf nie wychodzi poza ruch');

// 4. Rozmiar bezpieczny dla każdej przeglądarki i zapas na nowe ruchy. Jedna postać ma jeden wiersz.
const uzyte = Math.max(...wzor.keys()) + 1; ok(I.height === KOLUMNA && I.width <= 4096 && I.height <= 4096 && I.width === ROW * kolumn(uzyte) && KOLUMN_MAX * KOLUMNA > 3 * uzyte, `tekstura ${I.width} × ${I.height}, ${(I.data.byteLength / 1048576).toFixed(1)} MB; zajęte ${uzyte} wierszy, mieści się ${KOLUMN_MAX * KOLUMNA}`);
{ const s = boneTexture(new Float32Array(W), 1).image; ok(s.width === ROW && s.height === 1, 'tekstura jednej postaci: jeden wiersz'); }
ok(wolny(KOLUMNA - 5, 6) === KOLUMNA && wolny(KOLUMNA - 5, 5) === KOLUMNA - 5 && gorny(KOLUMNA) === 0, 'ruch na styku kolumn przechodzi w całości do następnej'); { let rzuca = 0; for (const g of [() => wolny(0, KOLUMNA + 1), () => kolumn(KOLUMN_MAX * KOLUMNA + 1)]) try { g(); } catch { rzuca++; } ok(rzuca === 2, 'za duży ruch lub za dużo ruchów zgłasza błąd'); }

// 5. Nikt nie liczy miejsca wiersza po swojemu. Wyjątek: src/skate/wyglad.js czyta własną teksturę z jednym wierszem.
const swoje = []; for (const d of ['src/people', 'src/skate', 'src/audio', 'src/underground', 'src/traffic']) for (const n of readdirSync(new URL(d, K))) if (n.endsWith('.js') && `${d}/${n}` !== 'src/people/uklad.js') { const s = readFileSync(new URL(`${d}/${n}`, K), 'utf8'); if (/texture\w*\(\s*tBones/i.test(s) || (/texelFetch\(\s*tBones/.test(s) && n !== 'wyglad.js') || /\/\s*uRows/.test(s)) swoje.push(n); }
ok(!swoje.length && UKLAD.includes('textureLod(tBones'), `własne przeliczanie wierszy: ${swoje.join(', ') || 'brak'}`);
console.log(bledy ? `BŁĘDY: ${bledy}` : 'Układ ruchów w porządku'); process.exit(bledy ? 1 : 0);
