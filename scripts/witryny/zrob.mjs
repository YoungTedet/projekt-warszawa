// Rysuje plakaty witryn w Chromium (Playwright), układa je w atlas i zapisuje spis dla gry.
// Użycie: WITRYNY=<katalog z node_modules> node scripts/witryny/zrob.mjs [podglad plik.png [wzorzec]]   (podgląd: KOL = liczba kolumn, ILE = liczba plakatów, OD = od którego)
// W katalogu leżą node_modules z paczkami @fontsource/* i @iconify-json/fluent-emoji-flat. Opis: docs/witryny.md.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process';
import { projektuj, CZCIONKI, WAGI } from './projekt.mjs';
const TU = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(TU, '../..'), KAT = process.env.WITRYNY ?? path.join(REPO, 'robocze/witryny'), NM = path.join(KAT, 'node_modules');
const { chromium } = createRequire(import.meta.url)('playwright'), [, , tryb, plik, wzor] = process.argv;

// Miejsca lokali prosto z danych miasta, już po wstawieniu landmarków. Sieci ze znakiem mają własne plakaty.
const { applyLandmarks } = await import('../../src/landmarks/registry.js'), { ZNAK } = await import('../../src/data/domy-centrum.js'), { MARKI } = await import('../grafiki/grafiki-dane.js');
const miasto = JSON.parse(fs.readFileSync(path.join(REPO, 'public/data/city.json'))); applyLandmarks(miasto); const miejsca = new Map();
for (const t of Object.values(miasto.tiles)) for (const b of t.buildings) for (let i = 0; b.sh && i < b.sh.length; i += 4) { const v = miasto.names[b.sh[i + 3]], n = Array.isArray(v) ? v[0] : v; if (!ZNAK[n] && !MARKI[n]) (miejsca.get(n) ?? miejsca.set(n, []).get(n)).push({ x: b.sh[i] / 100, z: b.sh[i + 1] / 100 }); }
const WSZYSTKIE = projektuj(miejsca); let P = WSZYSTKIE; const bez = [...miejsca.keys()].filter((n) => !P.some((p) => p.n === n)); if (bez.length) console.log('bez treści:', bez.join('; '));
if (tryb === 'podglad') { if (wzor) { const re = new RegExp(wzor); P = P.filter((p) => re.test(p.typ + '.' + p.uk) || re.test(p.n)); } const od = +(process.env.OD ?? 0); P = P.slice(od, od + +(process.env.ILE ?? 60)); }

const E = JSON.parse(fs.readFileSync(path.join(NM, '@iconify-json/fluent-emoji-flat/icons.json'))), svg = (n) => { const i = E.icons[n]; if (!i) throw new Error('brak rysunku ' + n); return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 ${i.width ?? E.width ?? 32} ${i.height ?? E.height ?? 32}">${i.body}</svg>`; };
const typ = { js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2' };
const serwer = http.createServer((q, r) => { const u = decodeURIComponent(q.url), wyslij = (b, e) => { r.writeHead(200, { 'content-type': typ[e] ?? 'text/html; charset=utf-8' }); r.end(b); }; try {
  if (u === '/') return wyslij('<!doctype html><meta charset="utf-8"><body></body>'); if (u === '/rysuj.js') return wyslij(fs.readFileSync(path.join(TU, 'rysuj.js')), 'js'); let m;
  if ((m = u.match(/^\/css\/([\w-]+)\/(\d+)$/))) return wyslij(fs.readFileSync(path.join(NM, '@fontsource', m[1], `${m[2]}.css`), 'utf8').replace(/font-family:\s*[^;]+;/g, `font-family: "${m[1]}";`).replaceAll('url(./files/', `url(/plik/${m[1]}/`), 'css');
  if ((m = u.match(/^\/plik\/([\w-]+)\/([\w.-]+)$/))) return wyslij(fs.readFileSync(path.join(NM, '@fontsource', m[1], 'files', m[2])), 'woff2'); if ((m = u.match(/^\/emo\/([\w-]+)\.svg$/))) return wyslij(svg(m[1]), 'svg');
} catch (e) { console.error(u, e.message); } r.writeHead(404); r.end(); }).listen(0);
const br = await chromium.launch(), s = await br.newPage(); s.on('console', (m) => console.log('[strona]', m.text())); s.on('pageerror', (e) => console.log('[błąd]', e.message));
await s.goto(`http://localhost:${serwer.address().port}/`);
await s.evaluate(async ({ WAGI, CZ, EMO }) => {
  window.WAGI = WAGI; window.OBRAZY = {}; await Promise.all(CZ.map((f) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `/css/${f}/${WAGI[f] ?? 400}`; document.head.append(l); return new Promise((r) => { l.onload = l.onerror = r; }); }));
  await Promise.all(CZ.map(async (f) => { const w = await document.fonts.load(`${WAGI[f] ?? 400} 40px "${f}"`, 'Aaąćęłńóśźż0'); if (!w.length) console.log('czcionka nie weszła', f); }));
  await Promise.all(EMO.map(async (n) => { const i = new Image(); i.src = `/emo/${n}.svg`; await i.decode().catch(() => console.log('rysunek nie wszedł', n)); const c = document.createElement('canvas'); c.width = c.height = 400; c.getContext('2d').drawImage(i, 0, 0, 400, 400); window.OBRAZY[n] = c; }));
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), D = g.createImageData(256, 256); let h = 7; for (let i = 0; i < D.data.length; i += 4) { h = (h * 1103515245 + 12345) & 0x7fffffff; D.data[i] = D.data[i + 1] = D.data[i + 2] = 90 + (h >> 16) % 76; D.data[i + 3] = 255; } g.putImageData(D, 0, 0); window.OBRAZY.szum = c;
  window.R = await import('/rysuj.js');
}, { WAGI, CZ: CZCIONKI, EMO: [...new Set(P.map((p) => p.r).filter(Boolean))] });
const czyste = P.map(({ ms, pal, plik, ...p }) => p);

if (tryb === 'podglad') {
  const kol = +(process.env.KOL ?? 12), b64 = await s.evaluate(({ P, kol, w }) => { const h = w * 1.5, k = document.createElement('canvas'); k.width = kol * (w + 10) + 10; k.height = Math.ceil(P.length / kol) * (h + 10) + 10; const g = k.getContext('2d'); g.fillStyle = '#4a5256'; g.fillRect(0, 0, k.width, k.height); P.forEach((p, i) => { try { g.drawImage(R.rysuj(p, w), 10 + (i % kol) * (w + 10), 10 + Math.floor(i / kol) * (h + 10)); } catch (e) { console.log(p.n, p.typ, p.uk, e.message); } }); return k.toDataURL('image/jpeg', 0.9).split(',')[1]; }, { P: czyste, kol, w: +(process.env.SZER ?? 150) });
  fs.writeFileSync(plik, Buffer.from(b64, 'base64')); console.log(P.map((p, i) => `${i}:${p.typ}.${p.uk}`).join(' '));
} else {
  // Atlas: równe pola 2:3 pod zdjęciami towaru (y od 2048). Naklejki idą pierwsze, więc gra poznaje je po numerze.
  const A = { w: 4096, h: 6144, pad: 4 }; let naj = null; for (let kol = 20; kol < 40; kol++) { const w = Math.floor(A.w / kol) - A.pad, rz = Math.ceil(P.length / kol), h = Math.min(Math.floor(w * 1.5), Math.floor(A.h / rz) - A.pad), w2 = Math.min(w, Math.floor(h / 1.5)); if (!naj || w2 > naj.w) naj = { kol, w: w2, h: Math.floor(w2 * 1.5) }; }
  const { kol, w, h } = naj, SS = 3, tmp = fs.mkdtempSync('/tmp/witryny-'); console.log('pole', w, 'x', h, 'kolumn', kol, 'plakatów', P.length, 'naklejek', P.filter((p) => p.kl).length);
  for (let i = 0; i < P.length; i += kol) { const b = await s.evaluate(({ P, w, SS }) => { const k = document.createElement('canvas'); k.width = P.length * w * SS; k.height = Math.round(w * SS * 1.5); const g = k.getContext('2d'); P.forEach((p, j) => g.drawImage(R.rysuj(p, w * SS), j * w * SS, 0)); return k.toDataURL('image/png').split(',')[1]; }, { P: czyste.slice(i, i + kol), w, SS }); fs.writeFileSync(path.join(tmp, `${String(i / kol).padStart(3, '0')}.png`), Buffer.from(b, 'base64')); }
  fs.writeFileSync(path.join(tmp, 'opis.json'), JSON.stringify({ A, kol, w, h, SS, n: P.length, lit: P.filter((p) => p.lit).length, kl: P.filter((p) => p.kl).length }));
  execFileSync('python3', [path.join(TU, 'atlas.py'), tmp, path.join(REPO, 'public/img')], { stdio: 'inherit' }); fs.rmSync(tmp, { recursive: true });
  fs.writeFileSync(path.join(REPO, 'src/data/witryny.js'), `// Plik generowany przez scripts/witryny/zrob.mjs, nie edytuj ręcznie. Opis: docs/witryny.md.\n// Plakaty na szyby zwykłych lokali: pola 2:3 w drugim atlasie, pod zdjęciami towaru. NAPISOW pierwszych to jednobarwne litery z folii, do NAKLEJEK sięgają naklejki z przezroczystym tłem.\nexport const PLAKATY_ATLAS = { w: ${A.w}, h: ${A.h}, y: 2048 }, POLE = { w: ${w}, h: ${h}, dx: ${w + A.pad}, dy: ${h + A.pad}, x: ${A.pad / 2}, y: ${A.pad / 2}, cols: ${kol} }, NAPISOW = ${P.filter((p) => p.lit).length}, NAKLEJEK = ${P.filter((p) => p.kl).length};\nexport const PLAKAT = Object.fromEntries(${JSON.stringify(P.map((p) => p.n).join('|'))}.split('|').map((n, i) => [n, i]));\n`);
}
await br.close(); serwer.close();
