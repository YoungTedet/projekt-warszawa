// Druk i ekrany w hali Dworca Centralnego: tablice odjazdów, kasy, kierunkowskazy, szyldy, reklamy, zegar. Jeden atlas rysowany w kodzie.
// Godziny, numery pociągów, nazwy lokali i reklamy są zmyślone; miasta docelowe to zwykłe kierunki z Warszawy.
import * as THREE from 'three';

const W = 2048, H = 2048;
export const CELL = { board0: [0, 0, 1024, 512], board1: [1024, 0, 1024, 512], tickets: [0, 512, 2048, 96], kasa: [0, 608, 1024, 224], perony: [1024, 608, 512, 110], wyjscie: [1536, 608, 512, 110], name: [1024, 720, 1024, 110], clock: [0, 1610, 256, 256], info: [256, 1610, 512, 110], kawa: [256, 1722, 512, 110], taxi: [0, 1880, 256, 128], white: [2000, 2000, 40, 40] };
const SIGNS = [['Piekarnia Semafor', '#5a2f1c', '#f6e3bf'], ['KSIĘGARNIA PERON', '#1d3a4c', '#f1eee4'], ['ropucha', '#1f6b35', '#f4f7ea'], ['Drogeria Lilia', '#7a2a5c', '#fbeef5'], ['Kantor Złotówka', '#14264f', '#ffd766'], ['Pierogi na tor', '#8c2f25', '#fff1dc'], ['Apteka Rumianek', '#1c6a62', '#f2fbf6'], ['BAGAŻ I SPÓŁKA', '#26292d', '#f5b940'],
  ['Kwiaty Halszka', '#2c5a42', '#f3f0e2'], ['Kawa z Semafora', '#3a2419', '#f2ddb4'], ['Zupa za rogiem', '#b5651d', '#fff4e0'], ['Prasa · Bilety ZTM', '#b3342d', '#fff4e8']];
export const sign = (i) => [(i % 4) * 512, 832 + Math.floor((i % 12) / 4) * 96, 512, 96];
export const ad = (i) => [(i % 2) * 1024, 1120 + Math.floor((i % 4) / 2) * 245, 1024, 243];
export const poster = (i) => [768 + (i % 6) * 200, 1612, 196, 290];

export function print() {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); let seed = 77; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, font = (px, w = 600) => { g.font = `${w} ${px}px "Avenir Next", "Trebuchet MS", sans-serif`; };
  const text = (s, x, y, c, al = 'left', max) => { g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y, max); };
  fill('#22262a', 0, 0, W, H);
  // Tablice odjazdów: godziny liczone od chwili otwarcia strony, więc zawsze są „za chwilę”.
  const TO = ['Kraków Główny', 'Gdynia Główna', 'Wrocław Główny', 'Poznań Główny', 'Lublin Główny', 'Łódź Fabryczna', 'Katowice', 'Białystok', 'Szczecin Główny', 'Rzeszów Główny', 'Olsztyn Główny', 'Bydgoszcz Główna', 'Terespol', 'Zakopane', 'Radom Główny', 'Berlin Hbf', 'Suwałki', 'Kielce'];
  const VIA = ['Opoczno Płd.', 'Malbork · Gdańsk Gł.', 'Częstochowa · Opole', 'Kutno · Konin', 'Dęblin · Puławy', 'Skierniewice', 'Zawiercie', 'Małkinia · Łapy', 'Poznań · Stargard', 'Lublin · Stalowa Wola', 'Działdowo', 'Toruń Gł.', 'Siedlce', 'Kraków Gł.', 'Warka', 'Poznań · Rzepin', 'Białystok · Augustów', 'Radom · Skarżysko'];
  const now = new Date(); let t = now.getHours() * 60 + now.getMinutes() + 2;
  [CELL.board0, CELL.board1].forEach(([x, y, w, h], b) => {
    fill('#10141c', x, y, w, h); font(44); text('Odjazdy', x + 26, y + 34, '#f0b13c'); font(34, 500); text('Departures', x + 220, y + 36, '#f0b13c'); text(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, x + w - 26, y + 34, '#ffffff', 'right');
    for (let i = 0; i < 9; i++) { const k = b * 9 + i, q = y + 68 + i * 49; t += 2 + Math.floor(rnd() * 7); fill(i % 2 ? '#1246c4' : '#1a58e0', x + 12, q, w - 24, 46);
      font(36, 700); text(`${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`, x + 26, q + 24, '#ffffff'); font(20, 700); fill('#e8edf8', x + 140, q + 10, 76, 27); text(['EX', 'REG', 'POS'][k % 3] + ' ' + (11 + ((k * 37) % 88)), x + 178, q + 24, '#143a94', 'center');
      font(33); text(TO[k], x + 236, q + 24, '#ffffff', 'left', 330); font(20, 500); text(VIA[k], x + 590, q + 24, '#cfdcff', 'left', 240); font(32, 700); text(String(1 + ((k * 3) % 4)), x + 868, q + 24, '#ffffff', 'center'); if (rnd() < 0.2) { font(20, 700); text(`+${5 * (1 + Math.floor(rnd() * 5))} min`, x + w - 24, q + 24, '#ffd24a', 'right'); } }
  });
  { const [x, y, w, h] = CELL.tickets; fill('#12319a', x, y, w, h); font(52, 700); text('Kasy biletowe', x + 40, y + 50, '#ffffff'); font(40, 500); text('Tickets · Fahrkarten · Квитки', x + 430, y + 52, '#cfdcff'); for (let i = 0; i < 6; i++) { const u = x + 1180 + i * 145; fill('#ffffff', u, y + 18, 60, 60); font(44, 700); text(String(i + 1), u + 30, y + 50, '#12319a', 'center'); } }
  { const [x, y, w, h] = CELL.kasa; // cztery okienka z obsługą
    for (let i = 0; i < 4; i++) { const u = x + i * 256; fill('#2f3236', u, y, 256, h); const L = g.createLinearGradient(0, y, 0, y + 190); L.addColorStop(0, '#f7edd8'); L.addColorStop(1, '#b8a483'); g.fillStyle = L; g.fillRect(u + 10, y + 10, 236, 180); fill('#7d8a95', u + 20, y + 40, 60, 90); fill('#c9bda5', u + 180, y + 30, 50, 60);
      if (i !== 2) { g.fillStyle = ['#23345c', '#5a2632', '#23345c', '#2d4a46'][i]; g.beginPath(); g.ellipse(u + 128, y + 190, 52, 78, 0, Math.PI, 0); g.fill(); g.fillStyle = ['#d9a987', '#e8c0a0', '', '#c98f6d'][i]; g.beginPath(); g.ellipse(u + 128, y + 92, 21, 26, 0, 0, 7); g.fill(); g.fillStyle = ['#3a2a1e', '#a8743a', '', '#1c1a1a'][i]; g.beginPath(); g.ellipse(u + 128, y + 80, 24, 20, 0, Math.PI, 0); g.fill(); } else { fill('#d9d4c6', u + 30, y + 60, 196, 50); font(26, 700); text('Przerwa', u + 128, y + 86, '#8c2f25', 'center'); }
      fill('#1c1f22', u + 168, y + 128, 54, 40); fill('#6fa6d8', u + 172, y + 132, 46, 32); fill('#8b9196', u, y + 186, 256, 10); fill('#1b1d20', u + 100, y + 180, 56, 12); g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.moveTo(u + 40, y + 190); g.lineTo(u + 110, y + 10); g.lineTo(u + 150, y + 10); g.lineTo(u + 80, y + 190); g.fill(); } }
  const blue = ([x, y, w, h], a, b, arrow) => { fill('#12319a', x, y, w, h); font(44, 700); text(a, x + 96, y + 40, '#ffffff', 'left', w - 110); font(28, 500); text(b, x + 96, y + 84, '#cfdcff', 'left', w - 110); g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.lineJoin = 'miter'; g.beginPath(); const c = x + 48, d = y + h / 2; if (arrow === 'v') { g.moveTo(c, d - 30); g.lineTo(c, d + 26); g.moveTo(c - 22, d + 4); g.lineTo(c, d + 28); g.lineTo(c + 22, d + 4); } else { g.moveTo(c - 28, d); g.lineTo(c + 26, d); g.moveTo(c + 4, d - 22); g.lineTo(c + 28, d); g.lineTo(c + 4, d + 22); } g.stroke(); };
  blue(CELL.perony, 'Perony 1–4', 'Platforms', 'v'); blue(CELL.wyjscie, 'Wyjście do miasta', 'Exit · autobusy · taxi', '>'); blue(CELL.info, 'Informacja', 'Information', 'v');
  { const [x, y, w, h] = CELL.name; fill('#12319a', x, y, w, h); font(62, 700); text('Warszawa Centralna', x + w / 2, y + h / 2 + 2, '#ffffff', 'center'); }
  { const [x, y, w, h] = CELL.kawa; fill('#3a2419', x, y, w, h); font(54, 700); text('Kawa na peron', x + w / 2, y + h / 2 + 2, '#f2ddb4', 'center'); }
  { const [x, y, w, h] = CELL.taxi; fill('#1a1c20', x, y, w, h); fill('#f2c21a', x + 8, y + 8, w - 16, h - 16); font(84, 800); text('TAXI', x + w / 2, y + h / 2 + 4, '#1a1c20', 'center'); }
  SIGNS.forEach(([s, bg, fg], i) => { const [x, y, w, h] = sign(i); fill(bg, x, y, w, h); font(54, 700); text(s, x + w / 2, y + h / 2 + 3, fg, 'center', w - 40); });
  // Duże ekrany.
  [['Lato zaczyna się', 'na dworcu', ['#0c5b8f', '#39b6c8', '#f7d774']], ['Mazury', 'trzy godziny stąd', ['#174a3a', '#3f9a6b', '#dff0d2']], ['Teatr Lalka', 'Smok i Syrena · premiera', ['#4b1750', '#c23a6b', '#ffd9a0']], ['Noc Muzeów', 'całe miasto do rana', ['#0b1238', '#3a3fae', '#f3c24b']]].forEach(([a, b, c], i) => {
    const [x, y, w, h] = ad(i); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); const L = g.createLinearGradient(x, y, x + w, y + h); L.addColorStop(0, c[0]); L.addColorStop(1, c[1]); g.fillStyle = L; g.fillRect(x, y, w, h);
    g.globalAlpha = 0.55; for (let k = 0; k < 7; k++) { g.fillStyle = k % 2 ? c[1] : c[0]; g.beginPath(); g.ellipse(x + 80 + k * 170, y + h + 10, 190, 60 + 70 * rnd(), 0, 0, 7); g.fill(); } g.globalAlpha = 1; g.fillStyle = c[2]; g.beginPath(); g.arc(x + w - 170, y + 90, 58, 0, 7); g.fill(); font(92, 800); text(a, x + 50, y + 96, '#ffffff'); font(44, 500); text(b, x + 54, y + 174, c[2]); g.restore(); });
  { const [x, y, w] = CELL.clock, c = x + w / 2, d = y + w / 2, m = now.getMinutes(), hr = (now.getHours() % 12) + m / 60; fill('#f4f3ee', x, y, w, w); g.strokeStyle = '#15171a'; g.lineWidth = 12; g.beginPath(); g.arc(c, d, 121, 0, 7); g.stroke();
    for (let i = 0; i < 60; i++) { const a = (i * Math.PI) / 30, big = i % 5 === 0; g.lineWidth = big ? 9 : 3; g.beginPath(); g.moveTo(c + Math.sin(a) * (big ? 82 : 98), d - Math.cos(a) * (big ? 82 : 98)); g.lineTo(c + Math.sin(a) * 108, d - Math.cos(a) * 108); g.stroke(); }
    for (const [a, l, q] of [[(hr * Math.PI) / 6, 62, 15], [(m * Math.PI) / 30, 98, 10]]) { g.lineWidth = q; g.beginPath(); g.moveTo(c - Math.sin(a) * 18, d + Math.cos(a) * 18); g.lineTo(c + Math.sin(a) * l, d - Math.cos(a) * l); g.stroke(); } g.fillStyle = '#c21f1f'; g.beginPath(); g.arc(c, d, 9, 0, 7); g.fill(); }
  // Rozkłady i plakaty w gablotach.
  for (let i = 0; i < 6; i++) { const [x, y, w, h] = poster(i), tt = i < 3; fill(tt ? (i === 1 ? '#f4f2ea' : '#f3d75a') : ['#a83a4c', '#273a63', '#2f6b4f'][i - 3], x, y, w, h); if (tt) { font(22, 700); text(['ODJAZDY', 'PRZYJAZDY', 'ODJAZDY'][i], x + 12, y + 20, '#1b1d20'); for (let r = 0; r < 38; r++) for (let q = 0; q < 3; q++) if (rnd() < 0.93) fill('#3a3c40', x + 10 + q * 60, y + 42 + r * 6.4, 14 + rnd() * 38, 3); } else { g.fillStyle = '#f3e6cc'; g.beginPath(); g.arc(x + 98, y + 110, 56, 0, 7); g.fill(); font(30, 800); text(['Jazz', 'KINO', 'Targ'][i - 3], x + 98, y + 214, '#f3e6cc', 'center'); font(18, 500); text(['na dachu', 'pod chmurką', 'roślin'][i - 3], x + 98, y + 248, '#f3e6cc', 'center'); } }
  fill('#ffffff', 1990, 1990, 58, 58);
  const m = new THREE.CanvasTexture(cv); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return m;
}
// Współrzędne tekstury komórki: s, t w 0…1 (t od góry).
export const uvOf = ([x, y, w, h], s, t) => [(x + 2 + s * (w - 4)) / W, 1 - (y + 2 + t * (h - 4)) / H];
