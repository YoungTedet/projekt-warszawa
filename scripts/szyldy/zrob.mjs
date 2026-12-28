// Rysuje wszystkie szyldy w Chromium (Playwright), układa je w atlas i zapisuje spis dla gry.
// Użycie: SZYLDY=<katalog> node scripts/szyldy/zrob.mjs [podglad nazwa-pliku.png [wzorzec]]   (podgląd: KOL = liczba kolumn, GOLY=1 bez podpisów i semaforów)
// W katalogu leżą: lokale.json (zrzut window.__lokale z gry w trybie dev), node_modules (czcionki @fontsource i ikony @iconify-json), obrazy/01.jpg–40.jpg. Opis: docs/szyldy.md.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process';
import { projektuj, CZCIONKI, WAGI } from './projekt.mjs';
const TU = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(TU, '../..'), KAT = process.env.SZYLDY ?? path.join(REPO, 'robocze/szyldy'), NM = path.join(KAT, 'node_modules'), A = { w: 4096, h: 8192, pad: 6 };
const { chromium } = createRequire(import.meta.url)('playwright'), [, , tryb, plik, wzor] = process.argv;
let miejsca = JSON.parse(fs.readFileSync(path.join(KAT, 'lokale.json'))); if (typeof miejsca === 'string') miejsca = JSON.parse(miejsca);
let P = projektuj(miejsca); if (tryb === 'podglad' && wzor) { const re = new RegExp(wzor); P = P.filter((p) => re.test(p.u) || re.test(p.n)); }

// Ikony: tylko użyte. Zestawy opisują kształt atrybutami fill i fill-rule, a płótno potrzebuje samej ścieżki.
const zestaw = {}, ikony = (z) => (zestaw[z] ??= JSON.parse(fs.readFileSync(path.join(NM, '@iconify-json', z, 'icons.json'))));
const ikona = (n) => { const [z, k] = n.includes(':') ? n.split(':') : ['game-icons', n], J = ikony(z), i = J.icons[k] ?? J.icons[J.aliases?.[k]?.parent]; if (!i) throw new Error('brak ikony ' + n); return { d: [...i.body.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join(' '), w: i.width ?? J.width ?? 24, h: i.height ?? J.height ?? 24, eo: /evenodd/.test(i.body), body: i.body }; };
const GODLA = Object.fromEntries([...new Set(['flat-star', ...P.map((p) => p.god)])].map((n) => { const { d, w, h, eo } = ikona(n); return [n, { d, w, h, eo }]; }));
const emo = [...new Set(P.flatMap((p) => p.emo))], svg = (n) => { const J = ikony('fluent-emoji-flat'), i = J.icons[n]; if (!i) throw new Error('brak rysunku ' + n); return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 ${i.width ?? J.width ?? 32} ${i.height ?? J.height ?? 32}">${i.body}</svg>`; };
const OBR = { ...Object.fromEntries(emo.map((n) => [n, `/emo/${n}.svg`])), ...Object.fromEntries([...new Set(P.map((p) => p.obraz).filter(Boolean))].map((n) => [n, `/obrazy/${n}.jpg`])), drewno: '/tex/drewno.webp', 'drewno-malowane': '/tex/drewno-malowane.webp' };

const typ = { js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', woff: 'font/woff' };
const serwer = http.createServer((q, r) => { const u = decodeURIComponent(q.url), wyslij = (b, e) => { r.writeHead(200, { 'content-type': typ[e] ?? 'text/html; charset=utf-8' }); r.end(b); }; try {
  if (u === '/') return wyslij('<!doctype html><meta charset="utf-8"><body></body>'); if (u === '/rysuj.js') return wyslij(fs.readFileSync(path.join(TU, 'rysuj.js')), 'js');
  let m; if ((m = u.match(/^\/css\/([\w-]+)\/(\d+)$/))) return wyslij(fs.readFileSync(path.join(NM, '@fontsource', m[1], `${m[2]}.css`), 'utf8').replace(/font-family:\s*[^;]+;/g, `font-family: "${m[1]}";`).replaceAll('url(./files/', `url(/plik/${m[1]}/`), 'css');
  if ((m = u.match(/^\/plik\/([\w-]+)\/([\w.-]+)$/))) return wyslij(fs.readFileSync(path.join(NM, '@fontsource', m[1], 'files', m[2])), 'woff2');
  if ((m = u.match(/^\/emo\/([\w-]+)\.svg$/))) return wyslij(svg(m[1]), 'svg'); if ((m = u.match(/^\/obrazy\/(\d+\.jpg)$/))) return wyslij(fs.readFileSync(path.join(KAT, 'obrazy', m[1])), 'jpg'); if ((m = u.match(/^\/tex\/([\w-]+\.webp)$/))) return wyslij(fs.readFileSync(path.join(REPO, 'public/tex/male', m[1])), 'webp');
} catch (e) { console.error(u, e.message); } r.writeHead(404); r.end(); }).listen(0);
const br = await chromium.launch(), s = await br.newPage(); s.on('console', (m) => console.log('[strona]', m.text())); s.on('pageerror', (e) => console.log('[błąd]', e.message));
await s.goto(`http://localhost:${serwer.address().port}/`);
await s.evaluate(async ({ WAGI, GODLA, OBR, CZ }) => {
  window.WAGI = WAGI; window.GODLA = GODLA; window.OBRAZY = {}; for (const f of CZ) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `/css/${f}/${WAGI[f] ?? 400}`; const ok = new Promise((r) => { l.onload = l.onerror = r; }); document.head.append(l); window.ost = ok; await ok; }
  for (const f of CZ) { const w = await document.fonts.load(`${WAGI[f] ?? 400} 40px "${f}"`, 'Aaąćęłńóśźż0'); if (!w.length) console.log('czcionka nie weszła', f); }
  for (const n in OBR) { const i = new Image(); i.src = OBR[n]; await i.decode().catch(() => console.log('obraz nie wszedł', n)); const c = document.createElement('canvas'), k = Math.min(1, 1100 / i.naturalWidth); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); const x = c.getContext('2d'); if (/^drewno/.test(n)) { x.drawImage(i, 0, 0); } else x.drawImage(i, 0, 0, c.width, c.height); window.OBRAZY[n] = c; }
  // Faktury drewna w odcieniach szarości o średniej 0,5, bo nakłada się je trybem „overlay”.
  for (const n of ['drewno', 'drewno-malowane']) { const c = window.OBRAZY[n], h = Math.min(c.height, c.width), q = document.createElement('canvas'); q.width = q.height = h; const x = q.getContext('2d'); x.drawImage(c, 0, 0, h, h, 0, 0, h, h); const D = x.getImageData(0, 0, h, h), d = D.data; let sr = 0; for (let i = 0; i < d.length; i += 4) sr += d[i]; sr /= d.length / 4; for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 128 + (d[i] - sr) * 1.6; x.putImageData(D, 0, 0); window.OBRAZY[n] = q; }
  window.R = await import('/rysuj.js');
}, { WAGI, GODLA, OBR, CZ: CZCIONKI });

const bezTla = (p) => p.t === 'L' || p.t === 'M';
// Układ: półki o wysokości najwyższego elementu; największa skala, przy której wszystko mieści się w atlasie.
const uloz = (el, k) => { let x = 0, y = 0, hp = 0; const out = []; for (const e of [...el].sort((a, b) => b.h - a.h || b.w - a.w)) { const w = Math.round((e.w * k) / 2) * 2, h = Math.round((e.h * k) / 2) * 2, W = w + A.pad * 2, H = h + A.pad * 2; if (x + W > A.w) { x = 0; y += hp; hp = 0; } hp = Math.max(hp, H); out.push({ ...e, X: x + A.pad, Y: y + A.pad, W: w, H: h }); x += W; } return y + hp <= A.h ? out : null; };

if (tryb === 'podglad') {
  const kol = +(process.env.KOL ?? 4), b64 = await s.evaluate(async ({ P, kol, goly }) => { const w = 480, ry = []; let y = 0; const c = document.createElement('canvas'); c.width = kol * w; const kl = P.map((p) => { try { return [R.rysuj(p, false, 2.2), p.sem ? R.rysuj(p, true, 2.2) : null]; } catch (e) { console.log(p.n, p.u, e.message); return null; } }); const wys = Array(kol).fill(0), poz = kl.map((q, i) => { const j = wys.indexOf(Math.min(...wys)), p = P[i], h = q ? q[0][0].height * Math.min(1, (w - 8) / q[0][0].width) : 0, y = wys[j]; wys[j] += h + (goly ? 10 : 26); return [j * w, y, h]; }); c.height = Math.max(...wys); const x = c.getContext('2d'); x.fillStyle = '#6d6a64'; x.fillRect(0, 0, c.width, c.height); x.font = '12px sans-serif'; kl.forEach((q, i) => { if (!q) return; const [X, Y, h] = poz[i], k = h / q[0][0].height; x.drawImage(q[0][0], X, Y, q[0][0].width * k, h); if (q[1] && !goly) { x.globalAlpha = 1; x.drawImage(q[1][0], X + w - 74, Y + h - 60, 62, 62); } if (goly) return; x.fillStyle = '#fff'; x.fillText(`${P[i].n} · ${P[i].u} ${P[i].t} · ${P[i].f[0]}`, X + 2, Y + h + 15); }); return c.toDataURL('image/png').split(',')[1]; }, { P, kol, goly: !!process.env.GOLY });
  fs.writeFileSync(plik, Buffer.from(b64, 'base64')); console.log(P.length, 'szyldów'); await br.close(); serwer.close(); process.exit();
}

// Napisy bez tła zajmują tyle, ile litery: najpierw rysunek próbny i przycięcie do obrysu.
const obrys = await s.evaluate((L) => L.map((p) => { const [c] = R.rysuj(p, false, 2), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let a = c.width, b = c.height, e = 0, f = 0; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 20) { a = Math.min(a, x); e = Math.max(e, x); b = Math.min(b, y); f = Math.max(f, y); } return [a / 2, b / 2, (e + 1) / 2, (f + 1) / 2]; }), P.filter(bezTla));
P.filter(bezTla).forEach((p, i) => { const [a, b, c, d] = obrys[i]; p.ciecie = [Math.max(0, a - 0.5), Math.max(0, b - 0.5)]; p.cw = Math.min(p.w, c + 0.5) - p.ciecie[0]; p.ch = Math.min(p.h, d + 0.5) - p.ciecie[1]; });
const el = P.flatMap((p, i) => [{ i, w: p.cw ?? p.w, h: p.ch ?? p.h }, ...(p.sem ? [{ i, sem: 1, w: 56, h: 56 }] : [])]); let k = 2.4, U; while (!(U = uloz(el, k))) k -= 0.005;
console.log(P.length, 'szyldów,', U.length - P.length, 'semaforów, skala', k.toFixed(3), 'px/cm');
const t0 = Date.now(), wynik = await s.evaluate(async ({ P, U, k, A }) => {
  const mk = (w, h, c) => { const q = document.createElement('canvas'); q.width = w; q.height = h; const x = q.getContext('2d', { willReadFrequently: true }); x.fillStyle = c; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; return [q, x]; }, [C, cx] = mk(A.w, A.h, '#6e6e6e'), [M, mx] = mk(A.w / 2, A.h, '#000'), p2 = A.pad, brzeg = {};
  for (const u of U) { const p = P[u.i], [a, b] = R.rysuj(p, !!u.sem, k * 2), sx = u.sem || !p.ciecie ? 0 : p.ciecie[0] * k * 2, sy = u.sem || !p.ciecie ? 0 : p.ciecie[1] * k * 2, sw = u.w * k * 2, sh = u.h * k * 2, luz = !u.sem && p.ciecie;
    const kl = (x, src, X, Y, W, H, q) => { x.drawImage(src, sx, sy, sw, sh, X, Y, W, H); if (q) { const e = document.createElement('canvas'); e.width = W; e.height = H; e.getContext('2d').drawImage(x.canvas, X, Y, W, H, 0, 0, W, H); x.drawImage(e, 0, 0, 1, H, X - q, Y, q, H); x.drawImage(e, W - 1, 0, 1, H, X + W, Y, q, H); x.drawImage(e, 0, 0, W, 1, X, Y - q, W, q); x.drawImage(e, 0, H - 1, W, 1, X, Y + H, W, q); } };
    if (luz) { cx.fillStyle = p.k.i; cx.fillRect(u.X - p2, u.Y - p2, u.W + 2 * p2, u.H + 2 * p2); } kl(cx, a, u.X, u.Y, u.W, u.H, luz ? 0 : p2);
    // Maska w połowie rozdzielczości: krycie na górze, blask na dole.
    if (luz) { const e = document.createElement('canvas'); e.width = a.width; e.height = a.height; const x = e.getContext('2d'); x.drawImage(a, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, e.width, e.height); kl(mx, e, u.X / 2, u.Y / 2, u.W / 2, u.H / 2, 0); } else { mx.fillStyle = '#fff'; mx.fillRect((u.X - p2) / 2, (u.Y - p2) / 2, u.W / 2 + p2, u.H / 2 + p2); }
    kl(mx, b, u.X / 2, A.h / 2 + u.Y / 2, u.W / 2, u.H / 2, luz ? 0 : p2 / 2);
    if (!u.sem && !luz) { const d = (X) => { const v = cx.getImageData(X, u.Y + 3, 2, u.H - 6).data, l = []; for (let i = 0; i < v.length; i += 4) l.push([v[i], v[i + 1], v[i + 2]]); return [0, 1, 2].map((j) => l.map((q) => q[j]).sort((a, b) => a - b)[l.length >> 1]); }; const l = d(u.X), r = d(u.X + u.W - 3); brzeg[u.i] = [l, r].map((q) => '#' + q.map((v) => v.toString(16).padStart(2, '0')).join('')); }
  }
  const b64 = (c) => new Promise((r) => c.toBlob((b) => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(b); }, 'image/png')); return [await b64(C), await b64(M), brzeg];
}, { P, U, k, A });
await br.close(); serwer.close(); console.log('rysowanie', Math.round((Date.now() - t0) / 1000), 's');
const G = path.join(KAT, 'gotowe'); fs.mkdirSync(G, { recursive: true }); fs.writeFileSync(path.join(G, 'kolor.png'), Buffer.from(wynik[0], 'base64')); fs.writeFileSync(path.join(G, 'maska.png'), Buffer.from(wynik[1], 'base64'));
execFileSync('python3', [path.join(TU, 'atlas.py'), G, path.join(REPO, 'public/img')], { stdio: 'inherit' });
// Spis dla gry: [typ, x, y, szer, wys (px), szer, wys (cm), na całą witrynę, x, y semafora (−1 = brak), okrągły, tło z lewej, tło z prawej, napis, dodatek]
const poz = {}; for (const u of U) (poz[u.i] ??= {})[u.sem ? 's' : 'g'] = u; const h = (c) => parseInt(c.slice(1), 16), r1 = (v) => Math.round(v * 10) / 10;
const wiersze = P.map((p, i) => { const { g, s: q } = poz[i], [l, r] = wynik[2][i] ?? [p.k.t, p.k.t]; return `  ${JSON.stringify(p.n)}: ['${p.t}', ${g.X}, ${g.Y}, ${g.W}, ${g.H}, ${r1(g.w)}, ${r1(g.h)}, ${p.pelna}, ${q ? `${q.X}, ${q.Y}` : '-1, -1'}, ${p.okr ? 1 : 0}, ${h(l)}, ${h(r)}, ${h(p.k.i)}, ${h(p.k.a)}],`; });
fs.writeFileSync(path.join(REPO, 'src/data/szyldy.js'), `// Plik generowany: scripts/szyldy/zrob.mjs (opis w docs/szyldy.md). Nazwa lokalu → szyld w atlasie public/img/szyldy-*.webp.\n// [typ: P płyta, K kaseton, L litery na murze, R portal, M markiza; x, y, szerokość, wysokość w px; szerokość, wysokość w cm; 1 = na całą witrynę; x, y semafora (−1 = brak); 1 = okrągły; barwy: tło z lewej, tło z prawej, napis, dodatek]\nexport const SZYLD_ATLAS = { w: ${A.w}, h: ${A.h}, semafor: ${Math.round((56 * k) / 2) * 2} };\nexport const SZYLDY = {\n${wiersze.join('\n')}\n};\n`);
execFileSync('python3', [path.join(TU, 'brzegi.py')], { stdio: 'inherit' });
