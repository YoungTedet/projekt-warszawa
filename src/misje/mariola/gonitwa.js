// Radiowęzeł: troje ludzi goni BTN-a schodami, a Oskar z recepcji rozsyła ich komunikatami po hotelu. Każdy ma swoją słabość. Bez three.js i bez tekstów.
import { ziarno } from './sciana.js';
const { min, max, abs, floor } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v));
export const PIETRA = 40;
export const G = { od: 14, tempo: 0.29, idzie: 0.94, zjezdza: 1.25, tam: 7, blisko: 1.1, lapie: 2.6, zycia: 3, janusz: [22, 52], naprawia: 13, winda: 2.4 };
// Kto na co idzie: Zenon na jedzenie, aspirant Wrona na przestępstwa, kierownik Dariusz na ważnych gości i skargi.
export const LUDZIE = [{ id: 'Z', lubi: 'jedzenie', od: 5 }, { id: 'W', lubi: 'przestepstwo', od: 2 }, { id: 'D', lubi: 'gosc', od: 0 }];
export class Gonitwa {
  constructor({ los = ziarno(Date.now() % 1e6), latwiej = 0, dobrzeZepsuta = true } = {}) { this.los = los; this.t = 0; this.b = G.od; this.zycia = G.zycia; this.v = G.idzie * (1 - latwiej * 0.08); this.L = LUDZIE.map((q) => ({ ...q, p: q.od, cel: null, tam: 0, stan: 'goni', znudzony: 0 })); this.uzyte = {}; this.cisza = 0; this.winda = 'zepsuta'; this.jan = [...G.janusz].map((t) => t - (dobrzeZepsuta ? 0 : 8)); this.nap = 0; this.koniec = null; this.nowe(); }
  // Trzy propozycje: zawsze choć jedna na tego, kto jest najbliżej, reszta losowo; `pietro` jest daleko od BTN-a.
  nowe() {
    const l = this.L.filter((q) => q.stan === 'goni').sort((a, b) => abs(a.p - this.b) - abs(b.p - this.b)), glowny = l[0]?.lubi ?? 'jedzenie', r = ['jedzenie', 'przestepstwo', 'gosc', 'bzdura'].filter((k) => k !== glowny).sort(() => this.los() - 0.5).slice(0, 2), daleko = () => { const p = this.b > 24 ? 2 + floor(this.los() * 7) : this.los() < 0.5 && this.b < 28 ? 34 + floor(this.los() * 6) : 2 + floor(this.los() * 3); return clamp(p, 2, PIETRA); }; this.opcje = [glowny, ...r].sort(() => this.los() - 0.5).map((typ) => ({ typ, pietro: daleko(), n: this.uzyte[typ] ?? 0 }));
  }
  nadaj(i) {
    if (this.cisza > 0 || this.koniec) return null; const o = this.opcje[i]; if (!o) return null; this.uzyte[o.typ] = (this.uzyte[o.typ] ?? 0) + 1; this.cisza = 3.4; const posz = []; for (const q of this.L) { if (q.stan !== 'goni' || q.lubi !== o.typ) continue; q.stan = 'zwiedziony'; q.cel = o.pietro; q.tam = max(3, G.tam - q.znudzony * 1.4); q.znudzony++; q.blisko = 0; posz.push(q.id); } this.nowe(); return { typ: o.typ, pietro: o.pietro, posz };
  }
  bezpiecznik() { if (this.winda !== 'naprawia') return false; this.winda = 'zepsuta'; this.nap = 0; return true; }
  krok(dt) {
    const Z = []; if (this.koniec) return Z; this.t += dt; this.cisza = max(0, this.cisza - dt); this.b = min(PIETRA, this.b + G.tempo * dt * (this.zlapal > 0 ? 0 : 1)); this.zlapal = max(0, (this.zlapal ?? 0) - dt); if (this.b >= PIETRA) { this.koniec = 'dach'; Z.push({ co: 'dach' }); return Z; }
    if (this.jan.length && this.t > this.jan[0]) { this.jan.shift(); if (this.winda === 'zepsuta') { this.winda = 'naprawia'; this.nap = 0; Z.push({ co: 'janusz' }); } } if (this.winda === 'naprawia' && (this.nap += dt) > G.naprawia) { this.winda = 'dziala'; this.nap = 0; Z.push({ co: 'winda' }); } if (this.winda === 'dziala' && (this.nap += dt) > 14) { this.winda = 'zepsuta'; Z.push({ co: 'padla' }); }
    for (const q of this.L) {
      const w = this.winda === 'dziala' ? G.winda : 1; if (q.stan === 'zwiedziony') { const d = q.cel - q.p; if (abs(d) > 0.05) q.p += Math.sign(d) * min(abs(d), (d < 0 ? G.zjezdza : this.v * 1.3) * w * dt); else if ((q.tam -= dt) < 0) { q.stan = 'goni'; q.cel = null; Z.push({ co: 'wraca', id: q.id }); } continue; }
      const d = this.b - q.p; q.p += Math.sign(d) * min(abs(d), (d < 0 ? G.zjezdza : this.v) * w * dt); if (abs(this.b - q.p) < G.blisko) { q.blisko = (q.blisko ?? 0) + dt; if (q.blisko > 0.3 && !q.ost) { q.ost = true; Z.push({ co: 'blisko', id: q.id }); } if (q.blisko > G.lapie) { q.blisko = 0; q.ost = false; q.p = max(0, q.p - 6); this.zycia--; this.zlapal = 2; Z.push({ co: 'widzi', id: q.id, zycia: this.zycia }); if (this.zycia <= 0) { this.koniec = 'zlapany'; return Z; } } } else { q.blisko = 0; q.ost = false; }
    } return Z;
  }
}
