// Znaki zadań w świecie gry (src/misje/znaki-3d-uklad.js): wielkość z odległością i piętra przy wspólnym starcie. node scripts/znaki-3d-test.mjs
import { ZN, jestZadaniem, pietra, wielkosc } from '../src/misje/znaki-3d-uklad.js';
let zle = 0; const ok = (w, co) => { console.log(`${w ? 'OK  ' : 'BŁĄD'} ${co}`); if (!w) zle++; };
const px = (d, t) => (ZN.d * wielkosc(d, t) * 450) / (d * Math.tan((35 * Math.PI) / 180)); // średnica w pikselach przy 900 px wysokości i kącie 70°
for (const t in ZN.zasieg) { const Z = ZN.zasieg[t]; let skok = 0, min = 1e9; for (let d = 0; d < Z + 5; d += 0.1) { skok = Math.max(skok, Math.abs(wielkosc(d + 0.1, t) - wielkosc(d, t))); if (d > ZN.blisko[1] && d < Z * (1 - ZN.znika)) min = Math.min(min, px(d, t)); } ok(skok < 0.08, `${t}: wielkość zmienia się płynnie (${skok.toFixed(3)})`); ok(min > 20, `${t}: w zasięgu ma co najmniej ${min.toFixed(0)} px`); ok(wielkosc(Z, t) === 0 && wielkosc(1, t) === 0, `${t}: znika na końcu zasięgu i tuż przy graczu`); }
const l = [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 50, z: 0 }, { x: 0, z: 1 }], p = pietra(l); ok(p.join() === '0,1,0,2', `wspólny start: piętra ${p}`);
ok(jestZadaniem({ typ: 'q' }) && !jestZadaniem({ typ: 'd' }) && !jestZadaniem({ typ: 'q', obszar: 'zamek' }), 'tylko zadania z wczytanego kawałka mapy');
process.exit(zle ? 1 : 0);
