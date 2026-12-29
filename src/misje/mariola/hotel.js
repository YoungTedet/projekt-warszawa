// Wnętrza hotelu Mariola: składa plany z katalogu wnetrze/ (hol, zaplecze z maszynownią, dwunaste piętro, pokój, radiowęzeł, piwnica) i daje misji to, co się w nich rusza. Osobna scena three.js, w danej chwili widać jeden plan.
// Światło jest wypieczone (public/modele/mariola-swiatlo.bin). Po zmianie geometrii: node scripts/mariola/wypiek.mjs --url <adres vite> --plany <nazwy>.
import * as THREE from 'three';
import { Rdzen, DALEKO } from './wnetrze/rdzen.js';
import { hol } from './wnetrze/hol.js';
import { zaplecze, SZAFA } from './wnetrze/zaplecze.js';
import { pietro, cechy } from './wnetrze/pietro.js';
import { pokoj } from './wnetrze/pokoj.js';
import { ekran } from './wnetrze/ekran.js';
import { pralnia, ustawTrase, lampyPralni, swiatlo } from './wnetrze/pralnia.js';
import { Przewody } from './wnetrze/przewody.js';
import { FONT } from './wnetrze/klocki.js';
const { PI, sin, cos, min, max, floor } = Math, clamp = (v, a, b) => min(b, max(a, v));
export { DALEKO, SZAFA };
export const PLAN = { hol: 0, zaplecze: 60, pietro: 120, pokoj: 180, ekran: 240, pralnia: 400 };
export class Hotel extends Rdzen {
  constructor(renderer) { super(renderer, PLAN); this.t = 0; }
  async wczytaj() { await this.wczytajPliki(); for (const [n, f] of Object.entries({ hol, zaplecze, pietro, pokoj, ekran, pralnia })) { this.B[n] = f(this); await new Promise((r) => setTimeout(r)); } this.przewody = new Przewody(this); this.naswietl(); this.pora('golden'); for (const k in this.plany) this.plany[k].visible = false; return this; }
  sonda(n, x, z) { return n === 'pralnia' ? swiatlo(0, 1.2, this.sPralni ?? 6)[0] : super.sonda(n, x, z); }
  // Drzwi zepsutej windy w kółko otwierają się i zamykają; w działającej tylko od czasu do czasu.
  drzwiWindy(t, zepsuta) { this.dzwi?.forEach((p, i) => { const k = zepsuta && i ? 0.5 - 0.5 * cos(t * 2.1 + i * 1.3) : 0, o = k * k * (3 - 2 * k) * 0.58; for (const m of p) m.position.x = m.userData.x + m.userData.s * (0.3 + o); }); }
  rysujSzafe(S, t, kr = null) { this.przewody.rysuj(S, t, kr); }
  ustawPietro(P) { cechy(this, P); }
  ustawTrase(T) { ustawTrase(this, T); }
  lampyPralni(s) { lampyPralni(this, s); }
  // Przekrój hotelu: po lewej budynek z piętrami, schody, ludzie i BTN, po prawej trzy możliwe komunikaty.
  rysujEkran(S, t, kart, klaw, wsk) {
    const g = this.ekranC.getContext('2d'), y = (p) => 838 - (p / 40) * 752, K = { Z: '#ffb340', W: '#4aa3ff', D: '#c58bff' }, L = { Z: 'Zenon', W: 'Wrona', D: 'Dariusz' }; g.fillStyle = '#0d1512'; g.fillRect(0, 0, 1440, 900); g.fillStyle = 'rgba(80,255,160,.035)'; for (let i = 0; i < 900; i += 4) g.fillRect(0, i, 1440, 1); g.textBaseline = 'middle'; g.fillStyle = '#16241d'; g.fillRect(250, 70, 330, 784); for (let p = 0; p <= 40; p++) { g.fillStyle = p % 5 ? 'rgba(130,220,170,.14)' : 'rgba(130,220,170,.5)'; g.fillRect(250, y(p), 330, p % 5 ? 1 : 2); if (p % 5 === 0) { g.textAlign = 'right'; g.font = `700 24px ${FONT}`; g.fillText(p === 0 ? 'parter' : p === 40 ? 'dach' : String(p), 234, y(p)); } for (let k = 0; k < 6; k++) { g.fillStyle = (p * 7 + k * 5) % 9 < 2 ? 'rgba(255,220,140,.5)' : 'rgba(130,220,170,.12)'; if (p < 40) g.fillRect(372 + k * 34, y(p) - 14, 20, 9); } }
    g.strokeStyle = 'rgba(130,220,170,.4)'; g.lineWidth = 2; g.beginPath(); for (let p = 0; p < 40; p++) { g.moveTo(p % 2 ? 262 : 312, y(p)); g.lineTo(p % 2 ? 312 : 262, y(p + 1)); } g.stroke(); const zep = S.winda === 'zepsuta', nap = S.winda === 'naprawia'; g.fillStyle = zep ? '#6b2a26' : nap ? (floor(t * 4) % 2 ? '#a07a1c' : '#5a4614') : '#1f7a45'; g.fillRect(328, 74, 26, 776); g.save(); g.translate(341, 460); g.rotate(-PI / 2); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = `800 19px ${FONT}`; g.fillText(zep ? 'WINDA: NIECZYNNA' : nap ? 'WINDA: JANUSZ NAPRAWIA!' : 'WINDA: JEDZIE!', 0, 1); g.restore();
    for (const q of S.L) { const x = { Z: 285, W: 285, D: 285 }[q.id] + { Z: -14, W: 0, D: 14 }[q.id], Y = y(q.p) - 9, zly = q.stan === 'goni'; if (q.stan === 'zwiedziony') { g.strokeStyle = K[q.id]; g.setLineDash([6, 8]); g.lineWidth = 3; g.beginPath(); g.moveTo(x, Y); g.lineTo(x, y(q.cel) - 9); g.stroke(); g.setLineDash([]); } g.fillStyle = K[q.id]; g.beginPath(); g.arc(x, Y, 14, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = `900 18px ${FONT}`; g.textAlign = 'center'; g.fillText(q.id, x, Y + 1); g.textAlign = 'left'; if (zly && q.ost) { g.fillStyle = '#ff5a4d'; g.font = `900 34px ${FONT}`; g.fillText('!', x + 16, Y - 12); } }
    const by = y(S.b) - 8, m = sin(t * 7) * 3; g.fillStyle = '#ff5fa8'; g.shadowColor = '#ff5fa8'; g.shadowBlur = 16; g.beginPath(); g.arc(598, by - 12, 8, 0, 7); g.fill(); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = '#ff5fa8'; g.beginPath(); g.moveTo(598, by - 4); g.lineTo(600, by + 14); g.moveTo(598, by); g.lineTo(584, by - 12 + m); g.moveTo(598, by + 2); g.lineTo(584, by - 2 - m); g.moveTo(600, by + 14); g.lineTo(585, by + 20 + m); g.moveTo(600, by + 14); g.lineTo(587, by + 30 - m); g.stroke(); g.shadowBlur = 0; g.textAlign = 'left'; g.font = `800 24px ${FONT}`; g.fillText(`BTN, ${floor(S.b)}. piętro`, 622, clamp(by, 90, 850)); for (let i = 0; i < 3; i++) { g.globalAlpha = i < S.zycia ? 1 : 0.18; g.fillText('♥', 622 + i * 28, clamp(by, 90, 850) + 30); } g.globalAlpha = 1;
    g.fillStyle = '#9fe8c0'; g.font = `800 32px ${FONT}`; g.fillText('RADIOWĘZEŁ', 850, 100); g.font = `600 21px ${FONT}`; for (const [i, id] of ['Z', 'W', 'D'].entries()) { const q = S.L.find((o) => o.id === id); g.fillStyle = K[id]; g.fillText(`${L[id]}: ${q.stan === 'goni' ? (q.p < S.b - 1.2 ? 'biegnie w górę' : 'jest tuż obok!') : `sprawdza piętro ${q.cel}`}`, 850, 150 + i * 32); }
    kart.forEach((k, i) => { const Y = 280 + i * 172, on = S.cisza <= 0; g.globalAlpha = on ? 1 : 0.35; g.fillStyle = wsk === i ? '#2f6b50' : '#1c3529'; g.beginPath(); g.roundRect(850, Y, 548, 152, 20); g.fill(); g.strokeStyle = wsk === i ? '#d8ffe9' : '#3f7a5e'; g.lineWidth = wsk === i ? 5 : 2; g.stroke(); g.fillStyle = '#d8ffe9'; g.beginPath(); g.roundRect(872, Y + 20, 74, 44, 22); g.fill(); g.fillStyle = '#0d1512'; g.textAlign = 'center'; g.font = `900 25px ${FONT}`; g.fillText(klaw[i], 909, Y + 43); g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `650 25px ${FONT}`; const sl = k.split(' '); let l = '', n = 0; for (const s of [...sl, null]) { if (s === null || g.measureText(`${l} ${s}`).width > 416) { g.fillText(l.trim(), 964, Y + 42 + n++ * 34); l = s ?? ''; } else l += ` ${s}`; } g.globalAlpha = 1; });
    if (S.cisza > 0) { g.fillStyle = '#ff5a4d'; g.font = `800 24px ${FONT}`; g.fillText('● NADAJE', 1260, 100); } this.lampkaM.visible = S.cisza > 0 || floor(t * 1.5) % 2 === 0; this.ekranT.needsUpdate = true;
  }
  // Potrącone rzeczy odlatują na bok.
  krokPralni(W, dt) { for (const g of this.przeszkody ?? []) { const r = g.userData.r; if (!r.trafiony) { g.position.set(g.userData.x, 0, g.userData.z); g.rotation.set(0, -g.userData.a, 0); continue; } const t = min(1.1, W.t - r.trafiony), d = t * (2.4 - t), s = r.vx ?? 1, a = g.userData.a; g.position.set(g.userData.x + cos(a) * s * d * 0.6 + sin(a) * d * 2.4, max(0, 1.9 * t - 2.6 * t * t), g.userData.z + sin(a) * s * d * 0.6 - cos(a) * d * 2.4); g.rotation.set(t * 3.2, -a + t * 2 * s, t * 1.4 * s); } void dt; }
}
