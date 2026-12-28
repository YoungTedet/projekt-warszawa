// Napisy i grafiki partii e i f w jednej teksturze 1024 × 1024 rysowanej w kodzie. Firmy i hasła są zmyślone.
import * as THREE from 'three';
import { Druk as Podstawa } from './spoty40-a-druk.js';

const W = 1024, H = 1024, P = (i, j) => [i * 204, j * 284, 200, 280];
export const POLE = {
  fortepian: P(0, 0), dzwon: P(1, 0), karuzela: P(2, 0), rozek: P(3, 0), smaki: P(4, 0),
  sejf: P(0, 1), wanny: P(1, 1), ule: P(2, 1), antena: P(3, 1), przeskok: P(4, 1),
  polrura: P(0, 2), fotele: P(1, 2), zjezdzalnia: P(2, 2), kajaki: P(3, 2), wafel: P(4, 2),
  klawisze: [0, 852, 624, 56], lody: [0, 912, 624, 60], gora: [628, 852, 80, 80], tabliczka: [712, 852, 150, 44], miod: [712, 900, 150, 56], skrytki: [866, 852, 158, 120], kafelki: [628, 936, 80, 80], numerki: [0, 976, 480, 44], kruche: [484, 976, 140, 44], nuty: [712, 960, 150, 60], bank: [866, 976, 158, 44],
};
export const numerek = (i) => [i * 40, 976, 40, 44]; // 1…12

function maluj(g) {
  const fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const pisz = (s, x, y, c, px, al = 'left', max, w = 700) => { if (max) px = Math.min(px, max / ([...s].reduce((q, z) => q + (z === ' ' ? 0.3 : /[A-ZĄĆĘŁŃÓŚŹŻ0-9]/.test(z) ? 0.74 : 0.56), 0) * (w > 700 ? 1.04 : 1))); g.font = `${w} ${px}px "Avenir Next", "Trebuchet MS", sans-serif`; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y, max); };
  const pole = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }, linia = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const kolo = (x, y, r, c, w = 0) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); if (w) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); } else { g.fillStyle = c; g.fill(); } }, ramka = (c, x, y, w, h, l) => { g.strokeStyle = c; g.lineWidth = l; g.strokeRect(x + l / 2, y + l / 2, w - l, h - l); };
  const seria = (n) => { let s = n * 7919 + 13; return () => (s = (s * 16807 + 11) % 2147483647) / 2147483647; }, brud = ([x, y, w, h], n, a = 0.05) => { const r = seria(x * 7 + y + 3); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < 0.7 ? '40,34,26' : '255,255,255'},${(a * (0.4 + r())).toFixed(3)})`; const q = 4 + r() * 26; g.fillRect(x + r() * (w - q), y + r() * (h - 4), q, 1 + r() * 3); } };
  fill('#2a2c2e', 0, 0, W, H);
  // Wafel: ukośna kratka z cieniem w zagłębieniach.
  { const [x, y, w, h] = POLE.wafel; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fill('#d99a52', x, y, w, h); const r = seria(5); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '176,104,40' : '240,190,120'},0.16)`; g.fillRect(x + r() * w, y + r() * h, 8 + r() * 24, 6 + r() * 14); } for (const s of [-1, 1]) for (let i = -8; i < 22; i++) { const a = x + i * 25; linia('rgba(112,60,18,0.62)', 5, [a, y + (s < 0 ? h : 0)], [a + h * 0.5, y + (s < 0 ? 0 : h)]); linia('rgba(255,216,150,0.75)', 2.4, [a + 4, y + (s < 0 ? h : 0)], [a + 4 + h * 0.5, y + (s < 0 ? 0 : h)]); } g.restore(); }
  // Obrazki na plakaty: środek w (x, y), kolor c, tło t; pole ok. 150 × 96.
  const OBRAZ = {
    fortepian(x, y, c, t) { for (let i = 0; i < 9; i++) { fill(c, x - 72 + i * 16, y - 30, 14, 66); } for (const i of [0, 1, 3, 4, 5, 7]) fill(t, x - 61 + i * 16, y - 30, 9, 40); },
    dzwon(x, y, c, t) { pole(c, [x - 16, y - 34], [x + 16, y - 34], [x + 24, y + 12], [x + 42, y + 32], [x - 42, y + 32], [x - 24, y + 12]); fill(c, x - 60, y - 46, 120, 9); fill(c, x - 4, y - 40, 8, 10); kolo(x, y + 38, 8, c); fill(t, x - 27, y + 8, 54, 4); },
    karuzela(x, y, c, t) { pole(c, [x, y - 46], [x + 66, y - 16], [x - 66, y - 16]); for (let i = 0; i < 6; i++) kolo(x - 55 + i * 22, y - 14, 10, c); fill(c, x - 3, y - 10, 6, 44); fill(c, x - 64, y + 34, 128, 9); for (const s of [-1, 1]) { fill(c, x + s * 40 - 2, y - 8, 4, 42); fill(c, x + s * 40 - 15, y + 8, 30, 11); } fill(t, x - 46, y - 24, 92, 3); },
    rozek(x, y, c, t) { pole(c, [x - 24, y - 4], [x + 24, y - 4], [x, y + 50]); kolo(x, y - 14, 25, c); kolo(x - 3, y - 32, 16, c); kolo(x + 2, y - 46, 8, c); linia(t, 2.5, [x - 14, y + 4], [x + 8, y + 32]); linia(t, 2.5, [x + 14, y + 4], [x - 8, y + 32]); },
    smaki(x, y, c) { ['#f2a3bd', '#f4e2a0', '#8a5a3c', '#a9d3a0'].forEach((k, i) => { const X = x - 57 + i * 38; kolo(X, y - 12, 16, k); pole(c, [X - 14, y - 2], [X + 14, y - 2], [X, y + 36]); }); },
    sejf(x, y, c, t) { kolo(x, y, 46, c); kolo(x, y, 34, t, 4); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; kolo(x + Math.cos(a) * 40, y + Math.sin(a) * 40, 3.4, t); if (i < 4) linia(t, 5, [x - Math.cos(a) * 20, y - Math.sin(a) * 20], [x + Math.cos(a) * 20, y + Math.sin(a) * 20]); } },
    wanny(x, y, c, t) { pole(c, [x - 64, y - 8], [x + 64, y - 8], [x + 48, y + 30], [x - 46, y + 30]); fill(c, x - 70, y - 14, 140, 9); for (const s of [-1, 1]) fill(c, x + s * 36 - 6, y + 28, 12, 14); for (const [a, b, r] of [[-30, -26, 9], [-12, -34, 13], [10, -27, 10], [28, -38, 6]]) kolo(x + a, y + b, r, c, 3); fill(t, x - 52, y - 2, 60, 3); },
    ule(x, y, c, t) { pole(c, [x - 40, y - 22], [x, y - 44], [x + 40, y - 22]); for (let i = 0; i < 3; i++) fill(c, x - 32, y - 18 + i * 19, 64, 17); fill(t, x - 12, y + 28, 24, 5); for (const [a, b] of [[-58, -8], [54, -30], [60, 16]]) { kolo(x + a, y + b, 6, c); kolo(x + a + 4, y + b - 6, 4, c, 2); } },
    antena(x, y, c) { g.save(); g.translate(x, y - 6); g.rotate(-0.6); pole(c, [-46, 0], [46, 0], [34, 20], [14, 30], [-14, 30], [-34, 20]); fill(c, -2, -34, 4, 34); kolo(0, -34, 5, c); g.restore(); linia(c, 6, [x + 14, y + 18], [x + 20, y + 44], [x - 4, y + 44]); for (const r of [14, 24]) { g.beginPath(); g.arc(x - 26, y - 34, r, 3.3, 4.9); g.strokeStyle = c; g.lineWidth = 4; g.stroke(); } },
    przeskok(x, y, c, t) { pole(c, [x - 74, y + 40], [x - 34, y + 40], [x - 34, y + 14]); pole(c, [x + 74, y + 40], [x + 34, y + 40], [x + 34, y + 14]); fill(c, x - 25, y + 20, 50, 14); pole(c, [x - 16, y + 20], [x - 10, y + 6], [x + 10, y + 6], [x + 16, y + 20]); kolo(x - 14, y + 36, 6, c); kolo(x + 14, y + 36, 6, c); g.beginPath(); g.setLineDash?.([7, 6]); g.arc(x, y + 26, 54, 3.5, 5.9); g.strokeStyle = c; g.lineWidth = 4; g.stroke(); g.setLineDash?.([]); fill(c, x - 14, y - 36, 28, 5); fill(t, x - 9, y + 9, 18, 7); },
    polrura(x, y, c) { g.beginPath(); g.arc(x, y - 16, 48, 0, Math.PI); g.strokeStyle = c; g.lineWidth = 11; g.stroke(); fill(c, x - 14, y + 8, 28, 5); kolo(x - 9, y + 17, 4, c); kolo(x + 9, y + 17, 4, c); },
    fotele(x, y, c, t) { for (let i = 0; i < 4; i++) { const X = x - 66 + i * 34; fill(c, X, y - 36, 28, 44); fill(c, X, y + 12, 28, 14); fill(c, X + 10, y + 26, 8, 14); kolo(X + 14, y - 22, 4, t); } },
    zjezdzalnia(x, y, c) { linia(c, 9, [x - 34, y - 34], [x + 20, y + 26], [x + 62, y + 32]); linia(c, 6, [x - 34, y - 34], [x - 52, y + 40]); linia(c, 6, [x - 30, y - 40], [x - 26, y + 40]); for (let i = 0; i < 4; i++) linia(c, 4, [x - 46, y - 16 + i * 16], [x - 28, y - 16 + i * 16]); },
    kajaki(x, y, c, t) { for (const [a, b] of [[0, -20], [8, 18]]) { pole(c, [x - 70 + a, y + b], [x - 30 + a, y + b - 12], [x + 24 + a, y + b - 12], [x + 62 + a, y + b], [x + 24 + a, y + b + 11], [x - 30 + a, y + b + 11]); fill(t, x - 16 + a, y + b - 4, 26, 7); } linia(c, 5, [x - 50, y + 44], [x + 50, y - 44]); },
  };
  // Plakaty: pole, tło, kolor główny, dodatek, tytuł (1–2 wiersze), drobne wiersze, stopka.
  const plakat = (k, t, c, a, tytul, tekst, stopka) => { const [x, y, w, h] = POLE[k], X = x + w / 2; fill(t, x, y, w, h); ramka(c, x + 6, y + 6, w - 12, h - 12, 2.5); tytul.forEach((s, i) => pisz(s, X, y + 32 + i * 32, c, 33, 'center', w - 30, 800)); const Y = y + 26 + tytul.length * 32; OBRAZ[k](X, Y + 48, a, t); tekst.forEach((s, i) => pisz(s, X, Y + 106 + i * 18.5, c, 15.5, 'center', w - 36, 600)); fill(a, x + 16, y + h - 37, w - 32, 24); pisz(stopka, X, y + h - 24.5, t, 16, 'center', w - 46, 800); brud(POLE[k], 34, 0.07); };
  plakat('fortepian', '#f3ecdc', '#1d1b1c', '#9c2b2b', ['STROIMY', 'FORTEPIANY'], ['Klawiatury na wózku', 'grają pod deską.', 'Fałsz mile widziany.'], 'PODWÓRKO, 17:00');
  plakat('dzwon', '#e9e2cf', '#2c2a26', '#8a6a2c', ['DZWON', 'CZEKA NA WIEŻĘ'], ['340 kg, ton: fis.', 'Proszę nie dzwonić', 'przed szóstą rano.'], 'MONTAŻ WKRÓTCE');
  plakat('karuzela', '#5a2d82', '#fff3d6', '#f2b632', ['KONIE', 'NA WYPASIE'], ['Karuzela w remoncie.', 'Platforma i maszt', 'do wzięcia na deskę.'], 'WRACAMY WIOSNĄ');
  plakat('rozek', '#fbe3ea', '#7a2b46', '#d9527c', ['DUŻY SPADŁ,', 'MAŁE STOJĄ'], ['Lodziarnia otwarta.', 'Wielkiego rożka', 'nie lizać z chodnika.'], 'LODY U IGNASIA');
  plakat('smaki', '#7a2b46', '#fdf1dd', '#f4c0a0', ['SMAKI DNIA'], ['truskawka · wanilia', 'kakao · pistacja', 'chodnik z posypką', 'kulka 7 zł, wafel gratis'], 'LODY U IGNASIA');
  plakat('sejf', '#1f3b34', '#efe6c8', '#d8b456', ['BANK SIĘ', 'WYPROWADZA'], ['Skrytki puste,', 'sprawdziliśmy dwa razy.', 'Drzwi 3 tony, na rolkach.'], 'BANK POD MATERACEM');
  plakat('wanny', '#dcebf0', '#1f4a5c', '#2f7f9b', ['WANNY', 'DO ODDANIA'], ['Hotel wymienia łazienki.', 'Żeliwo, lwie łapy,', 'woda we własnym zakresie.'], 'PYTAĆ W RECEPCJI');
  plakat('ule', '#f7d774', '#3b2a12', '#8a4f12', ['ULE Z DACHU'], ['Pszczoły już na działce.', 'Ule puste, można', 'siadać i się ślizgać.', 'Miód: lokal 4'], 'PASIEKA PIĘTRO 9');
  plakat('antena', '#26313c', '#eef1ee', '#e4572e', ['ANTENA', 'ZESZŁA Z DACHU'], ['Odbiera 4 kanały', 'i jednego skatera.', 'Nie przestawiać.'], 'SPÓŁDZIELNIA PION');
  plakat('przeskok', '#f2b632', '#1d1f21', '#b3261e', ['PRZESKOK', 'NA PRZESKOKU'], ['Maluch nie pojedzie.', 'Trzeba górą.', 'Lakier: ostrożnie.'], 'LAWETA PO ŚWIĘTACH');
  plakat('polrura', '#d8e6e4', '#1c4048', '#2c7a86', ['WODOCIĄG', 'BEZ WODY'], ['Rura Ø 2,3 m, rocznik 1954.', 'Przecięta wzdłuż,', 'woda poszła objazdem.'], 'POGOTOWIE KRANOWE');
  plakat('fotele', '#7d1a22', '#f6e7c8', '#e0b04a', ['RZĄD 7,', 'MIEJSCA DO JAZDY'], ['Sala w remoncie,', 'fotele oglądają ulicę.', 'Bisy na deskach.'], 'BILETER ZARAZ WRACA');
  plakat('zjezdzalnia', '#dff0d2', '#24502c', '#e07b1f', ['PLAC ZABAW', 'W REMONCIE'], ['Zjeżdżalnia odpoczywa', 'na boku. Duże dzieci', 'proszone o kask.'], 'NOWY PIASEK W MAJU');
  plakat('kajaki', '#12455c', '#f3f1e4', '#f08c2e', ['KAJAKI', 'DO GÓRY DNEM'], ['Spływ Marszałkowską', 'odwołany: sucho.', 'Wiosła na stojaku.'], 'KLUB SUCHA WISŁA');
  { const [x, y, w, h] = POLE.klawisze; fill('#f3efe2', x, y, w, h); for (let i = 0; i < 52; i++) { const X = x + (i * w) / 52, r = 0.03 + ((i * 7) % 5) * 0.012; g.fillStyle = `rgba(150,120,60,${r})`; g.fillRect(X, y, w / 52, h); fill('#3a3632', X, y, 1.3, h); fill('#ffffff', X + 1.6, y + h - 5, w / 52 - 2.4, 2); } }
  { const [x, y, w, h] = POLE.lody; for (let i = 0; i < 26; i++) fill(i % 2 ? '#f7f1e4' : '#d9527c', x + i * 24, y, 24, h); fill('#fbf3e6', x + 132, y + 6, w - 264, h - 12); ramka('#7a2b46', x + 132, y + 6, w - 264, h - 12, 3); pisz('LODY U IGNASIA', x + w / 2, y + h / 2 + 1, '#7a2b46', 38, 'center', w - 300, 800); brud(POLE.lody, 60, 0.08); }
  { const [x, y, w, h] = POLE.gora; fill('#e9d3a8', x, y, w, h); for (const s of [-1, 1]) { pole('#26221c', [x + 40 + s * 17 - 10, y + 32], [x + 40 + s * 17 + 10, y + 32], [x + 40 + s * 17, y + 14]); fill('#26221c', x + 40 + s * 17 - 3, y + 30, 6, 24); } fill('#26221c', x + 12, y + 56, 56, 3); pisz('GÓRA', x + 40, y + 68, '#26221c', 15, 'center', 60, 800); }
  { const [x, y, w, h] = POLE.tabliczka; fill('#c49a3e', x, y, w, h); ramka('#6b4c12', x + 3, y + 3, w - 6, h - 6, 2); pisz('ORYSZEK I SYN', x + w / 2, y + 16, '#38270a', 15, 'center', w - 20, 800); pisz('fortepiany · Warszawa', x + w / 2, y + 31, '#38270a', 11, 'center', w - 20, 600); }
  { const [x, y, w, h] = POLE.miod; fill('#fdf3d0', x, y, w, h); fill('#e2a11c', x, y, 44, h); for (const [a, b] of [[14, 16], [30, 25], [14, 35], [30, 44]]) kolo(x + a, y + b, 7, '#7a4a0c', 2.5); pisz('MIÓD', x + 96, y + 20, '#6b3d08', 26, 'center', 90, 800); pisz('z dziewiątego piętra', x + 96, y + 42, '#6b3d08', 11, 'center', 96, 600); }
  { const [x, y, w, h] = POLE.skrytki; fill('#8e969a', x, y, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const X = x + 2 + i * 26, Y = y + 2 + j * 29.5; fill('#b9c0c3', X, Y, 24, 27); fill('#dfe4e6', X, Y, 24, 2); fill('#5d666b', X, Y + 25, 24, 2); fill('#d8b456', X + 5, Y + 4, 14, 8); pisz(String(101 + i + j * 6), X + 12, Y + 8.5, '#2a2412', 7, 'center', 13, 800); kolo(X + 8, Y + 19, 2.4, '#3c4347'); kolo(X + 16, Y + 19, 2.4, '#3c4347'); } brud(POLE.skrytki, 30, 0.08); }
  { const [x, y, w, h] = POLE.kafelki; fill('#e8efe9', x, y, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const X = x + i * 20, Y = y + j * 20; fill((i + j) % 2 ? '#2f7f9b' : '#f4f6f1', X + 0.8, Y + 0.8, 18.4, 18.4); pole((i + j) % 2 ? '#f4f6f1' : '#2f7f9b', [X + 10, Y + 4], [X + 16, Y + 10], [X + 10, Y + 16], [X + 4, Y + 10]); } }
  for (let i = 0; i < 12; i++) { const [x, y, w, h] = numerek(i); fill(['#c9402e', '#e2a11c', '#2f7f9b', '#4d8b4a'][i % 4], x, y, w, h); kolo(x + w / 2, y + h / 2, 16, '#fbf6e8'); pisz(String(i + 1), x + w / 2, y + h / 2 + 1, '#26221c', 22, 'center', 26, 800); }
  { const [x, y, w, h] = POLE.kruche; fill('#c9281c', x, y, w, h); pisz('OSTROŻNIE', x + w / 2, y + 15, '#ffffff', 20, 'center', w - 12, 800); pisz('ciężkie jak nic', x + w / 2, y + 33, '#ffffff', 13, 'center', w - 12, 600); }
  { const [x, y, w, h] = POLE.nuty; fill('#fbf7ea', x, y, w, h); for (let j = 0; j < 3; j++) { for (let i = 0; i < 5; i++) fill('#55504a', x + 5, y + 6 + j * 19 + i * 2.6, w - 10, 0.7); for (let i = 0; i < 9; i++) { const Y = y + 8 + j * 19 + ((i * 5 + j * 3) % 7) * 1.5; kolo(x + 14 + i * 15, Y, 2, '#26221c'); fill('#26221c', x + 15.4 + i * 15, Y - 8, 0.9, 8); } } }
  { const [x, y, w, h] = POLE.bank; fill('#1f3b34', x, y, w, h); pisz('BANK POD', x + w / 2, y + 14, '#d8b456', 16, 'center', w - 16, 800); pisz('MATERACEM', x + w / 2, y + 31, '#efe6c8', 17, 'center', w - 16, 800); }
}

let mat = null;
function drukMaterial() {
  if (mat) return mat; mat = new THREE.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); if (typeof document === 'undefined') return mat;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; maluj(cv.getContext('2d')); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; mat.map = t; return mat;
}
// Zbieracz prostokątów jak w partiach a i d, z atlasem tej partii. `na`: środek (a, b) w ramie, wymiary w × h, o = kierunek „w prawo” obrazka w radianach od osi a do b.
export class Druk extends Podstawa {
  na(q, F, a, b, w, h, o, pole, wys = 0.0015, kawalek) { const C = Math.cos(o), S = Math.sin(o), p = (x, y) => F(a + x * C + y * S, b + x * S - y * C, wys); this.daj(q, [p(-w / 2, h / 2), p(w / 2, h / 2), p(w / 2, -h / 2), p(-w / 2, -h / 2)], F.n, pole, kawalek); }
  // Tabliczka na ścianie pionowej: środek u, y, na płaszczyźnie v, przodem w stronę s·v.
  bok(q, u, y, v, s, w, h, pole, kawalek) { this.daj(q, [[u - s * w / 2, y + h / 2, v], [u + s * w / 2, y + h / 2, v], [u + s * w / 2, y - h / 2, v], [u - s * w / 2, y - h / 2, v]], [0, 0, s], pole, kawalek); }
  siatka(nazwa, at = 110) { const m = super.siatka(nazwa, at); m.material = drukMaterial(); return m; }
}
