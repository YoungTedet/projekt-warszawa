// Zdjęcia miasta z góry do przelotu między centrum a Starym Miastem: public/przelot/<centrum|zamek>-<day|golden|night>.webp, 3200 × 1600, ujęcie KADR z config/mapa.js.
// Robi je sama gra, więc po dużych zmianach wyglądu miasta trzeba je odświeżyć: uruchom `npm run dev`, potem `node scripts/przelot-zdjecia.mjs [adres] [centrum|zamek]`. Wymaga Playwrighta.
import { mkdir, writeFile } from 'node:fs/promises';
import { KADR } from '../config/mapa.js';
export const PORY = ['day', 'golden', 'night'], KAT = 45;
// Wykonuje się w karcie z wczytaną grą (tryb deweloperski daje `__app`). Zwraca obraz WebP jako data URL.
export async function zdjecie({ K, pora, kat, szer = 1600, gestosc = 2, jakosc = 0.8 }) {
  const A = window.__app, M = A.telefon.mapa, R = A.renderer, C = A.camera, czekaj = (ms) => new Promise((r) => setTimeout(r, ms)); R.setAnimationLoop(null); let teraz = (window.__now ??= performance.now());
  const klatka = () => { teraz = window.__now += 50; A.frame(teraz); };
  A.sky.set(pora); if (!M.on) M.otworz(); for (let i = 0; i < 40 && !A.far?.ready; i++) { klatka(); await czekaj(500); }
  for (let i = 0; i < 600 && !(A.sky.maps.sign && !A.sky.maps.jobs?.length); i++) { klatka(); await czekaj(30); } // bez map światła nocą nie świecą latarnie
  M.stan = 'zdjecie'; const kl = M.klatka; M.klatka = () => { Object.assign(M.widok, K, { y: 0, az: 0, bok: 0 }); M.poziom = M.teren(K.x, K.z); M.fov = kat; M.oko.ustaw(M.widok, kat); };
  R.setPixelRatio(gestosc); R.setSize(szer, szer / 2, false); C.aspect = 2; C.updateProjectionMatrix();
  for (let i = 0; i < 3; i++) { klatka(); await czekaj(60); } klatka(); const obraz = R.domElement.toDataURL('image/webp', jakosc);
  M.klatka = kl; M.stan = 'mapa'; dispatchEvent(new Event('resize')); return obraz;
}
if (process.argv[1]?.endsWith('przelot-zdjecia.mjs')) {
  const { chromium } = await import('playwright'), adres = process.argv[2] ?? 'http://localhost:5173', b = await chromium.launch(); await mkdir('public/przelot', { recursive: true });
  for (const kraj of process.argv[3] ? [process.argv[3]] : Object.keys(KADR)) {
    const p = await b.newPage({ viewport: { width: 1600, height: 800 } }); await p.goto(`${adres}/?obszar=${kraj}&pora=day`); await p.waitForFunction(() => window.__app?.telefon && window.__app?.traffic && window.__app.stats.joined, null, { timeout: 300000, polling: 1000 }); await p.waitForTimeout(15000);
    for (const [i, pora] of PORY.entries()) { const d = await p.evaluate(zdjecie, { K: KADR[kraj], pora: i, kat: KAT }); await writeFile(`public/przelot/${kraj}-${pora}.webp`, Buffer.from(d.split(',')[1], 'base64')); console.log(kraj, pora); }
    await p.close();
  }
  await b.close();
}
