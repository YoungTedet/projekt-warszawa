// Pakuje wspólną szafę (robocze/szafa/wynik: siatki części i atlas) i dwie gołe sylwetki Rocketbox (MIT) do public/postacie/szafa.dat i s*.ktx2.
// Użycie: node scripts/szafa.mjs <folder wynik> <folder dane z Sports_Male_01 i Sports_Female_01> <koder ktx2 albo -> ; `-` pomija tekstury
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';

const [WYNIK, DANE, KODER] = process.argv.slice(2), OUT = path.join(import.meta.dirname, '..', 'public', 'postacie'); await MeshoptSimplifier.ready;
const S = JSON.parse(fs.readFileSync(`${WYNIK}/spis.json`)), read = (f, T) => { const b = fs.readFileSync(f); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const chunks = []; let size = 0; const blob = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = size; chunks.push(b); size += b.length; const r = (4 - (size % 4)) % 4; if (r) { chunks.push(Buffer.alloc(r)); size += r; } return o; };
// Rodzaje w aMeta.y: 3 materiał z szafy, 4 pasma włosów, 5 skóra sylwetki. aMeta.w: kanał barwy (0–7), +8 dopasuj do czaszki, +16 dopasuj do nosa i skroni, +24 położenie względem ust, + 32 × numer splotu (1 płótno, 2 dżins, 3 dzianina, 4 zamsz).
function pack(p, idx, meta, first = []) {
  const map = new Map(), P = [], N = [], T = [], Bn = [], W = [], Mt = [], I = [], u16 = (v) => Math.round(Math.min(1, Math.max(0, v)) * 65535);
  const put = (i) => { let k = map.get(i); if (k === undefined) { map.set(i, (k = map.size)); for (let c = 0; c < 3; c++) { P.push(Math.round((p.pos[i * 3 + c] / 2) * 32767)); N.push(Math.round(p.nor[i * 3 + c] * 127)); } P.push(0); N.push(0); T.push(u16(p.uv[i * 2]), u16(p.uv[i * 2 + 1])); const w = [0, 1, 2, 3].map((c) => Math.round(p.sw[i * 4 + c] * 255)); w[0] += 255 - w.reduce((a, b) => a + b); W.push(...w); Bn.push(...p.si.subarray(i * 4, i * 4 + 4)); Mt.push(...meta); } return k; };
  for (const i of first) put(i); for (const i of idx) I.push(put(i));
  return { v: map.size, i: I.length, pos: blob(Int16Array.from(P)), nor: blob(Int8Array.from(N)), uv: blob(Uint16Array.from(T)), bone: blob(Uint8Array.from(Bn)), w: blob(Uint8Array.from(W)), meta: blob(Uint8Array.from(Mt)), idx: blob(Uint16Array.from(I)) };
}
const thin = (p, idx, tris, loose) => { if (idx.length <= tris * 3) return idx; let r = idx; for (const [e, f] of loose ? [[0.4, ['Prune']]] : [[0.02, []], [0.08, []], [0.3, ['Prune']]]) { [r] = MeshoptSimplifier.simplify(idx, p.pos, 3, tris * 3, e, f); if (r.length <= tris * 3.6) break; } return r; };
// Włosy z kart rzedną całymi pasmami: co któreś pasmo zostaje, a dalekie są szersze.
const strands = (p, idx, tris) => { const L = 60 * 3, n = Math.floor(idx.length / L), keep = Math.max(1, Math.round((tris * 3) / L)), out = []; for (let i = 0; i < keep; i++) { const s = Math.floor((i * n) / keep) * L; out.push(...idx.subarray(s, s + L)); } return Uint32Array.from(out); };

const czesci = S.czesci.map((c) => {
  const d = `${WYNIK}/${c.id}`, p = { pos: read(`${d}/pos.bin`, Float32Array), nor: read(`${d}/nor.bin`, Float32Array), uv: read(`${d}/uv.bin`, Float32Array), si: read(`${d}/si.bin`, Uint8Array), sw: read(`${d}/sw.bin`, Float32Array) }, idx = read(`${d}/idx.bin`, Uint32Array), meta = [c.warstwa, c.alfa ? 4 : 3, 2, (c.tkanina || 0) * 32 + c.kanal + (c.dopas === 'usta' ? 24 : c.dopas === 'okulary' ? 16 : c.dopas ? 8 : 0)];
  const lods = [idx, ...c.tris.slice(1).map((t) => (t ? (c.alfa && c.zrodlo !== 'mh' ? strands(p, idx, t) : thin(p, idx, t)) : new Uint32Array(0)))]; const o = { id: c.id, miejsce: c.miejsce, plec: c.plec, kryje: c.kryje, dopas: c.dopas, lod: lods.map((i) => pack(p, i, meta)) }; console.log(c.id, o.lod.map((l) => `${l.i / 3} tr.`).join(' | ')); return o;
});
// Sylwetka: trójkąty z opisem miejsca, żeby gra wyjęła to, co zakrywa ubranie. Miejsca: 0 dłoń, 1 ręka, 2 tułów, 3 noga, 4 stopa.
const lin = (v) => (v / 255) ** 2.2, ciala = ['Sports_Male_01', 'Sports_Female_01'].map((name, no) => {
  const d = `${DANE}/${name}`, r = (k, T) => read(`${d}/1-${k}.bin`, T), p = { pos: r('pos', Float32Array), nor: r('nor', Float32Array), uv: r('uv', Float32Array), si: r('si', Uint8Array), sw: r('sw', Float32Array) }, idx = r('idx', Uint32Array), n = p.pos.length / 3, dom = (i) => { let b = 0; for (let k = 1; k < 4; k++) if (p.sw[i * 4 + k] > p.sw[i * 4 + b]) b = k; return p.si[i * 4 + b]; }, gdzie = (b) => (b === 8 || b === 9 ? 0 : b >= 4 && b < 8 ? 1 : b < 4 ? 2 : b < 14 ? 3 : 4);
  const group = (I) => { const G = [[], [], [], [], []]; for (let t = 0; t < I.length; t += 3) { if (no && [0, 1, 2].every((k) => { const u = p.uv[I[t + k] * 2], v = p.uv[I[t + k] * 2 + 1]; return v > 0.766 && v < 0.876 && u > 0.28 && u < 0.72; })) continue; /* ramiączka stroju */ const g = [I[t], I[t + 1], I[t + 2]].map((i) => gdzie(dom(i))).sort(); G[g[1]].push(I[t], I[t + 1], I[t + 2]); } return G; };
  const D = ['half', 'fist', 'point'].map((k) => (fs.existsSync(`${d}/1-${k}.bin`) ? r(k, Float32Array) : null)), first = []; for (let i = 0; i < n; i++) if (D.some((q) => q && Math.hypot(q[i * 3] - p.pos[i * 3], q[i * 3 + 1] - p.pos[i * 3 + 1], q[i * 3 + 2] - p.pos[i * 3 + 2]) > 5e-4)) first.push(i);
  const meta = [S.warstwy + no, 5, no, 0], lod = [idx, thin(p, idx, 1500), thin(p, idx, 420)].map((I, l) => { const G = group(I), o = pack(p, G.flat(), meta, l ? [] : first); o.g = G.map((g) => g.length); return o; });
  const px = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', `${d}/body_color.png`, '-vf', 'scale=512:512', '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1'], { maxBuffer: 1 << 26 }), kol = []; for (let i = 0; i < n; i++) if (gdzie(dom(i)) === 0) { const k = (Math.min(511, Math.floor(p.uv[i * 2 + 1] * 512)) * 512 + Math.min(511, Math.floor(p.uv[i * 2] * 512))) * 4; kol.push([lin(px[k]), lin(px[k + 1]), lin(px[k + 2])]); }
  kol.sort((a, b) => a[1] - b[1]); const skora = kol[kol.length >> 1].map((v) => +v.toFixed(4)), dlon = D.map((q) => { if (!q) return null; const l = first.flatMap((i) => [0, 1, 2].map((c) => q[i * 3 + c] - p.pos[i * 3 + c])), s = Math.max(1e-6, ...l.map(Math.abs)); return [blob(Int8Array.from(l, (x) => Math.round((x / s) * 127))), +s.toFixed(6)]; });
  console.log(name, lod.map((l) => l.g.map((x) => x / 3).join('+')).join(' | '), 'skóra', skora.join(' '), 'dłonie', first.length); return { lod, skora, dlon, dv: first.length };
});
let h = Buffer.from(JSON.stringify({ warstwy: S.warstwy, tat: S.tat, czesci, ciala })); h = Buffer.concat([h, Buffer.alloc((4 - (h.length % 4)) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(h.length); const z = gzipSync(Buffer.concat([l, h, ...chunks]), { level: 9 }); fs.writeFileSync(`${OUT}/szafa.dat`, z); console.log('szafa.dat', (z.length / 1e6).toFixed(2), 'MB');
if (KODER !== '-') {
  const { encodeToKTX2 } = await import(pathToFileURL(path.resolve(KODER))), raw = (f, s) => new Uint8Array(execFileSync('ffmpeg', ['-loglevel', 'error', '-i', f, '-vf', `scale=${s}:${s}:flags=lanczos`, '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1'], { maxBuffer: 1 << 26 })); let sum = 0;
  const bezStroju = (q) => { for (let i = 0; i < q.length; i += 4) if (q[i + 2] > q[i + 1] * 1.02 && q[i + 1] < q[i] * 0.66) { q[i] = 212; q[i + 1] = 161; q[i + 2] = 137; } return q; }; // różowy strój z tekstury sylwetki zamienia na skórę, bo ramiączko wystawało pod dekoltem
  const jobs = []; for (let i = 0; i < S.warstwy; i++) jobs.push([`s${i}`, `${WYNIK}/warstwa-${i}.png`, 1024, 0], [`s${i}-n`, `${WYNIK}/warstwa-${i}-n.png`, 512, 1]); for (let k = 1; k < 5; k++) jobs.push([`t${k}-n`, `${WYNIK}/../splot/t${k}.png`, 512, 0]); ['m', 'k'].forEach((k, i) => jobs.push([`c${k}`, `${DANE}/${['Sports_Male_01/body_color', 'Sports_Female_01/body_color_skora'][i]}.png`, 1024, 0], [`c${k}-n`, `${DANE}/${['Sports_Male_01/body_normal', 'Sports_Female_01/body_normal_skora'][i]}.png`, 512, 1]));
  // Skróty obrazów z poprzedniego razu: bez zmian nie koduje się drugi raz.
  const PAM = `${WYNIK}/kody.json`, pam = fs.existsSync(PAM) ? JSON.parse(fs.readFileSync(PAM)) : {};
  for (const [name, f, px, normal] of jobs) { const skrot = createHash('md5').update(fs.readFileSync(f)).digest('hex') + bezStroju; if (pam[name] === skrot && fs.existsSync(`${OUT}/${name}.ktx2`)) { sum += fs.statSync(`${OUT}/${name}.ktx2`).size; continue; } const out = await encodeToKTX2(fs.readFileSync(f), { isUASTC: false, qualityLevel: normal ? 200 : 190, compressionLevel: 2, generateMipmap: true, isKTX2File: true, isYFlip: false, isNormalMap: !!normal, isPerceptual: !normal && name[0] !== 't', isSetKTX2SRGBTransferFunc: !normal && name[0] !== 't', imageDecoder: async () => ({ data: name === 'ck' ? bezStroju(raw(f, px)) : raw(f, px), width: px, height: px }) }); fs.writeFileSync(`${OUT}/${name}.ktx2`, out); pam[name] = skrot; fs.writeFileSync(PAM, JSON.stringify(pam)); sum += out.length; } console.log('tekstury', jobs.length, (sum / 1e6).toFixed(2), 'MB');
}
