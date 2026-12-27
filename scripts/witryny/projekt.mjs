// Plakat na szybę dla każdego zwykłego lokalu: treść z tresci/*.txt, a układ, czcionki i barwy wynikają z nazwy.
// Sąsiedzi nie mogą wyglądać podobnie: z kilkunastu losowań wygrywa to, które najmniej przypomina plakaty obok i najrzadsze w mieście.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { KROJE, PALETY, WAGI as WAGI0 } from '../szyldy/projekt.mjs';
const TU = path.dirname(fileURLToPath(import.meta.url)), S = (t) => t.trim().split(/\s+/);
const skrot = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
const ziarno = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const los = (R, l) => l[Math.floor(R() * l.length)];
export const WAGI = { ...WAGI0, caveat: 700, 'courier-prime': 700 };
// Układy każdego rodzaju i czcionki, które do nich pasują. Litera „k” na początku nazwy: naklejka na szybę, tło przezroczyste.
const G = { gruba: 'grotesk waski slab zabawa', spokojna: 'szeryf grotesk slab', kazda: 'grotesk waski slab zabawa szeryf retro pismo', ozdobna: 'szeryf pismo dawne deco slab', wesola: 'zabawa retro grotesk pismo' };
export const UKLADY = {
  T: { stos: G.gruba, klocki: G.gruba, ukos: 'zabawa waski retro', szwajcar: 'grotesk', pionowo: 'waski grotesk slab', deko: 'deco szeryf', promien: G.wesola, litera: 'slab szeryf grotesk', luki70: 'retro zabawa pismo', tasma: G.kazda, pasy: G.kazda, siatka: 'grotesk waski' },
  P: { wybuch: G.gruba, kmetka: G.kazda, gazetka: 'waski', cyfra: G.gruba, kkupon: G.kazda, talerz: G.kazda, tablica: 'reka' },
  M: { kreda: 'reka', karta: G.ozdobna, kparagon: G.kazda, wstegi: G.gruba, kafle: G.gruba, klipsy: G.spokojna },
  N: { zeszyt: 'reka', kpak: 'reka', kkarteczka: 'reka', maszyna: 'slab', pocztowka: 'pismo', cytat: G.spokojna },
  D: { dymki: G.gruba, czat: 'grotesk', komiks: 'zabawa', pol: G.gruba, scenariusz: G.spokojna, kdymek: G.wesola },
  Z: { data: G.gruba, noc: G.wesola, kalendarz: G.kazda, bauhaus: 'grotesk waski', kbilet: G.kazda, pasek: G.gruba },
  E: { kolo: G.kazda, wzor: G.wesola, zblizenie: G.gruba, cokol: G.kazda, slonce: G.wesola, polowa: G.gruba, raster: G.gruba, knaklejki: G.wesola },
  F: { klitery: G.gruba, kpismo: 'pismo', kramka: G.ozdobna, kluk: G.spokojna, kpasek: G.gruba },
  R: { kkrag: G.gruba, kfalbanka: G.kazda, kowal: G.ozdobna, kgwiazda: G.gruba, kkwadrat: G.kazda },
  L: { ksloik: G.ozdobna, kapteczna: G.ozdobna, kbutelka: G.ozdobna, kpuszka: G.wesola, mydlo: G.ozdobna },
};
const MALE = S('poppins montserrat outfit josefin-sans oswald barlow-condensed'), REKA = S('caveat-brush kalam patrick-hand sriracha amatic-sc');
export const CZCIONKI = [...new Set([...Object.values(KROJE).flat(), ...MALE, ...REKA, 'caveat', 'courier-prime'])];
const BEZ_WERSALIKOW = new Set([...KROJE.pismo, ...KROJE.dawne, 'comfortaa', 'quicksand', 'sriracha', 'kalam', 'patrick-hand']);
const JASNE = S('#ffd21f #ff9fb2 #9fe3d4 #ffb27a #b9d8ff');

// Długie hasło w jednym wierszu dzieli się na dwa podobne; notatki i dialogi łamie dopiero rysuj.js.
function lam(h, typ) {
  if (h.length > 1 || 'NDL'.includes(typ) || h[0].length < 15) return h; const w = h[0].split(' '); let naj = [99, h];
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(a.length, b.length) + (w[i - 1].length < 3 ? 3 : 0); if (m < naj[0]) naj = [m, [a, b]]; } return naj[1];
}
export function tresci() {
  const dir = path.join(TU, 'tresci'); return fs.readdirSync(dir).sort().flatMap((f) => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter((l) => l && l[0] !== '#').map((l) => { const [n, typ, h, s, e, r] = l.split('|'); return { n, typ, h: lam(h.split('/'), typ), s, e, r, plik: f }; }));
}
const DWA = /^(Mała Czarna|Palarnia Kawy|Studio Włosów|Salon Urody|Wymiana Walut)$/;
const czlony = (n) => { const w = n.split(' '), k = DWA.test(w.slice(0, 2).join(' ')) && w.length > 2 ? 2 : 1; return [w.slice(0, k).join(' '), w.slice(k).join(' ') || n]; };

// miejsca: Map nazwa → [{x, z}]. Oddaje opisy dla rysuj.js; najpierw napisy z folii (lit), potem naklejki (kl), na końcu zwykłe plakaty.
export function projektuj(miejsca) {
  const gotowe = [], ile = {}, plus = (k) => { ile[k] = (ile[k] ?? 0) + 1; };
  for (const t of tresci().filter((q) => miejsca.has(q.n)).sort((a, b) => skrot(a.n) - skrot(b.n))) {
    const ms = miejsca.get(t.n), [c, nz] = czlony(t.n), h0 = skrot(t.n + t.typ), obok = gotowe.filter((g) => g.ms.some((a) => ms.some((b) => Math.hypot(a.x - b.x, a.z - b.z) < 45))); let naj = null;
    for (let i = 0; i < 18; i++) {
      const R = ziarno(h0 + i * 7919), uk = los(R, Object.keys(UKLADY[t.typ])), f = los(R, KROJE[los(R, S(UKLADY[t.typ][uk]))]), pal = los(R, PALETY), m = los(R, MALE);
      const kara = obok.reduce((q, g) => q + (g.uk === uk && g.typ === t.typ ? 6 : 0) + (g.pal === pal ? 6 : g.pal.b === pal.b && g.pal.m === pal.m ? 2 : 0) + (g.f[0] === f ? 4 : 0), 0) + (ile[t.typ + uk] ?? 0) * 0.35 + (ile[f] ?? 0) * 0.22 + (ile[pal.k.t + pal.k.i] ?? 0) * 0.16;
      if (!naj || kara < naj.kara) naj = { kara, uk, f: [f, m], pal, los: h0 + i * 7919, R };
    }
    const { uk, f, pal, R } = naj; plus(t.typ + uk); plus(f[0]); plus(pal.k.t + pal.k.i);
    gotowe.push({ ...t, ms, c, nz, uk, f, pal, k: pal.k, los: naj.los & 0x7fffffff, v: !BEZ_WERSALIKOW.has(f[0]) && R() < (KROJE.waski.includes(f[0]) ? 0.75 : 0.38), r0: R() < 0.5, jasny: los(R, JASNE), lit: t.typ === 'F' && uk !== 'kpasek', kl: uk[0] === 'k' && !S('klocki kolo kreda karta kafle klipsy kalendarz komiks').includes(uk) });
  }
  const rz = (p) => (p.lit ? 0 : p.kl ? 1 : 2); return gotowe.sort((a, b) => rz(a) - rz(b) || (a.n < b.n ? -1 : 1));
}
