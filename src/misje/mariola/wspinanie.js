// Część 3 misji: gracz patrzy przez lornetkę i prowadzi BTN-a po ścianie, kończyna po kończynie. Zasady: wspinaczka.js, tutaj wejście, kamera, znaki na ścianie i głosy.
import * as THREE from 'three';
import { B, nameOf } from '../../player/gamepad.js';
import { clamp, ease } from '../scena.js';
import { Wspinaczka, KONCZYNY, NAZWA, REKA } from './wspinaczka.js';
import { POLKI } from './sciana.js';
import { naScianie as poza, odScianyDo, odpoczywa, BIODRA } from './pozy.js';
import { naScianie, DO_SCIANY, LORNETKA, Y0, O, N, PRAWO } from './miejsce.js';
import * as K from './kwestie.js';
const { hypot, sin, max, min, abs, exp, PI } = Math, los = (l) => l[Math.floor(Math.random() * l.length)], v3 = new THREE.Vector3(), ODL = 19.5;
const SKALA = 0.95;

export class Wspinanie {
  constructor(M, { polka = 0, latwiej = 0 } = {}) { this.M = M; this.S = new Wspinaczka({ lista: M.chwyty, polka, latwiej }); this.m = {}; this.t = 0; this.F = null; this.bez = 0; this.gada = 2; this.nauka = polka ? 9 : 0; this.fov = 13; this.klucze = new Set(); this.uklad(); }
  uklad() { const b = this.M.osoby.B; this.siedzi = null; b.robi((t) => poza(this.S, SKALA, t, this.m, this.M.dt || 0.016), 0); }
  // BTN na ścianie: biodra z zasad, reszta z kinematyki odwrotnej (pozy.js).
  postaw() {
    const S = this.S, b = this.M.osoby.B; if (this.siedzi) { const P = POLKI[this.siedzi.i], p = naScianie(this.siedzi.u, P.v, 0.12); Object.assign(b, { x: p[0], y: p[1], z: p[2], ang: DO_SCIANY + PI }); b.wzrok = [LORNETKA[0], 1.6, LORNETKA[1]]; return; }
    let [u, v] = S.hip, d = odScianyDo(S); if (this.spada) { const k = this.spada.t, q = clamp((k - 0.25) / 0.6); v += (this.spada.v + 0.7 - v) * q * q; d += 0.35 * sin(q * PI); } const p = naScianie(u, v, d); Object.assign(b, { x: p[0], y: p[1] - BIODRA * SKALA, z: p[2], ang: DO_SCIANY }); const a = S.k[S.akt]; b.wzrok = naScianie(a.u, a.v + 0.1, 0);
  }
  // Lornetka: linia wzroku biegnie z chodnika po drugiej stronie Alej, a obraz jest przybliżony.
  oko(dt) {
    const S = this.S, a = S.k[S.akt], c = this.siedzi ? [this.siedzi.u, POLKI[this.siedzi.i].v + 0.35] : this.spada ? [S.hip[0], S.hip[1] - 0.8 * clamp(this.spada.t)] : [S.hip[0] * 0.75 + a.u * 0.25, S.hip[1] * 0.8 + a.v * 0.2 + 0.32]; this.F ??= [...c]; const k = 1 - exp(-dt * 3.2); this.F[0] += (c[0] - this.F[0]) * k; this.F[1] += (c[1] - this.F[1]) * k; const t = this.t, dr = 0.016 + (S.wiatr?.wieje ? 0.03 : 0), f = naScianie(this.F[0] + dr * (sin(t * 0.9) + 0.4 * sin(t * 2.3)), this.F[1] + dr * (sin(t * 0.7 + 1) + 0.4 * sin(t * 1.9)), 0.2), o = [LORNETKA[0], 1.65, LORNETKA[1]], e = o.map((q, i) => (q - f[i]) * (i === 1 ? 0.12 : 1)), L = hypot(...e);
    return { p: f.map((q, i) => q + (e[i] / L) * ODL), c: f, fov: this.fov, obrot: [0, 0], bliska: 0.3 };
  }
  // Mysz albo punkt świata ↔ ściana.
  ekran(u, v, d = 0.05) { const c = this.M.g.camera, p = v3.set(...naScianie(u, v, d)).project(c); return { x: ((p.x + 1) / 2) * innerWidth, y: ((1 - p.y) / 2) * innerHeight }; }
  zMyszy() { const c = this.M.g.camera, d = v3.set(this.M.mysz.x, this.M.mysz.y, 0.5).unproject(c).sub(c.position), o = c.position, w = naScianie(0, 0, 0.05), mian = d.x * N[0] + d.z * N[1], k = ((w[0] - o.x) * N[0] + (w[2] - o.z) * N[1]) / mian, x = o.x + d.x * k - w[0], z = o.z + d.z * k - w[2]; return [x * PRAWO[0] + z * PRAWO[1], o.y + d.y * k - Y0]; }
  klaw() { const M = this.M, n = (i) => nameOf(M.g.controls.pad.kind, i); return M.urzadzenie === 'pad' ? { LR: n(B.LB), PR: n(B.RB), LN: n(B.LT), PN: n(B.RT) } : { LR: '1', PR: '2', LN: '3', PN: '4' }; }
  klawisze() {
    const M = this.M, n = (i) => nameOf(M.g.controls.pad.kind, i), S = this.S, p = S.porcje; M.ekran.klawisze(M.urzadzenie === 'pad' ? [['lewa gałka', 'ruch kończyny'], [n(B.A), 'złap'], [`${n(B.LB)} ${n(B.RB)}`, 'ręce'], [`${n(B.LT)} ${n(B.RT)}`, 'nogi'], ['prawa gałka', 'ciężar ciała'], [n(B.Y), 'trzymaj: strzep rękę'], [n(B.X), `magnezja: ${p}`], [n(B.B), 'przerwa']] : [['WASD', 'ruch kończyny'], ['Spacja', 'złap'], ['1 2 3 4', 'ręce, nogi'], ['strzałki', 'ciężar ciała'], ['C', 'trzymaj: strzep rękę'], ['Z', `magnezja: ${p}`], ['mysz', 'przeciągnij na chwyt'], ['Esc', 'przerwa']]);
  }
  wejscie(dt) {
    const M = this.M, S = this.S, w = M.we, T = (k) => +M.trzymane.has(k), pad = M.urzadzenie === 'pad', o = { x: 0, y: 0, px: 0, py: 0, chwyc: false, trzep: false, biel: w.x }; if (pad) { o.x = w.lx; o.y = w.ly; o.px = w.rx; o.py = w.ry; o.trzep = M.na(B.Y); for (const [b, k] of [[B.LB, 'LR'], [B.RB, 'PR'], [B.LT, 'LN'], [B.RT, 'PN']]) if (M.hit(b)) S.wybierz(k); } else { o.x = T('KeyD') - T('KeyA'); o.y = T('KeyW') - T('KeyS'); o.px = T('ArrowRight') - T('ArrowLeft'); o.py = T('ArrowUp') - T('ArrowDown'); o.trzep = !!T('KeyC'); if (w.nr >= 1 && w.nr <= 4) S.wybierz(KONCZYNY[w.nr - 1]); }
    const m = hypot(o.x, o.y); if (m > 1) { o.x /= m; o.y /= m; } o.chwyc = w.a;
    if (M.urzadzenie === 'mysz') { const [u, v] = this.zMyszy(); if (M.mysz.klik) { let best = null, d = 0.24; for (const k of KONCZYNY) { const q = S.k[k], e = hypot(q.u - u, q.v - v); if (e < d) { d = e; best = k; } } if (best) S.wybierz(best); this.ciagnie = true; } if (this.ciagnie) { if (M.mysz.dol || M.mysz.klik) o.cel = [u, v]; else { this.ciagnie = false; o.chwyc = true; } } } else this.ciagnie = false; void dt; return o;
  }
  powiedz(l, kto = 'O', pilne = false) { if (this.gada > 0 && !pilne) return; const t = los(l); if (t === this.byla) return; this.byla = t; this.gada = 3.4; this.M.wtrac(kto, t); }
  // Lekcja na początku: każda wskazówka znika, gdy gracz zrobi to, o czym mówi.
  ucz(we, Z) {
    const S = this.S, pad = this.M.urzadzenie === 'pad', mysz = this.M.urzadzenie === 'mysz', n = (i) => nameOf(this.M.g.controls.pad.kind, i), krok = [[() => S.rusza, mysz ? 'Chwyć kursorem żółtą kończynę i przeciągnij ją na chwyt.' : `${pad ? 'Lewa gałka' : 'WASD'}: prowadź żółtą kończynę. Zielone kółko to rada Oskara.`], [() => Z.some((z) => z.co === 'lapie'), mysz ? 'Puść przycisk nad chwytem.' : `${pad ? n(B.A) : 'Spacja'}: złap, gdy kółko zrobi się żółte.`], [() => S.ruchow >= 4, 'Gra sama podpowiada następną kończynę. Inną wybierzesz przyciskami przy sylwetce.'], [() => S.ruchow >= 8 || hypot(we.px, we.py) > 0.5, `${pad ? 'Prawa gałka' : 'Strzałki'}: przesuwaj ciężar. Biodra nad stopami, wtedy ręce odpoczywają.`], [() => S.trzep || S.ruchow >= 13, `Czerwona ręka jest zmęczona. Przytrzymaj ${pad ? n(B.Y) : 'C'}, żeby ją strzepać.`]][this.nauka];
    if (!krok) return null; if (krok[0]()) { this.nauka++; return null; } return krok[1];
  }
  glosy(dt, Z, we) {
    const S = this.S, G = K.S, P = K.SB; this.gada -= dt; this.bez = hypot(we.x, we.y) > 0.2 || we.cel ? 0 : this.bez + dt; const zm = max(S.zm.LR, S.zm.PR);
    for (const z of Z) { const D = this.M; if (z.co === 'lapie') { D.stuk(REKA(z.k) ? 900 : 420, 0.05, 0.3, 3); D.drga(0.25, 50); if (z.h.golab) z.h.golab = false; } else if (z.co === 'pudlo') { D.stuk(240, 0.08, 0.25, 1); } else if (z.co === 'poryw') { this.powiedz(G.poryw, 'O', true); D.wiatr(2); } else if (z.co === 'wieje') { D.wiatr(2.4, 0.9); D.drga(0.5, 900); } else if (z.co === 'szarpie') this.powiedz(P.szarpie, 'B', true); else if (z.co === 'okno') this.powiedz(G.okno, 'O', true); else if (z.co === 'poszedl') this.powiedz(G.poszedl, 'O', true); else if (z.co === 'zauwazony') { this.powiedz(G.widzi, 'O', true); D.zapisz({ widziany: (D.zapis.widziany ?? 0) + 1 }); } else if (z.co === 'golab') { this.powiedz(Math.random() < 0.5 ? P.golab : G.golab, Math.random() < 0.5 ? 'B' : 'O', true); D.stuk(700, 0.3, 0.2, 0.6); } else if (z.co === 'trzeszczy') { this.powiedz(G.luzne, 'O', true); D.stuk(1500, 0.12, 0.3, 6); } else if (z.co === 'urwany') { this.powiedz(P.urwany, 'B', true); D.stuk(1900, 0.3, 0.4, 7); D.drga(0.8, 200); } else if (z.co === 'slisko') this.powiedz(G.slisko, 'O', true); else if (z.co === 'slizg') { this.powiedz(P.slizg, 'B', true); D.drga(0.8, 200); } else if (z.co === 'puscila') { this.powiedz(P.puscila, 'B', true); D.drga(1, 260); } else if (z.co === 'odpada') this.powiedz(G.odpada, 'O', true); else if (z.co === 'biel') { this.powiedz(P.biel, 'B', true); D.stuk(3000, 0.12, 0.2, 0.7); } }
    if (this.gada > 0 || S.stan !== 'wisi') return; const a = S.k[S.akt], bl = a.wolna ? S.H.find((h) => !h.polka && hypot(h.u - a.u, h.v - a.v) < 0.3 && (h.mokry || h.luzny)) : null; if (bl && bl !== this.ostrzegl) { this.ostrzegl = bl; return this.powiedz(bl.mokry ? G.mokro : G.luzne); }
    if (zm > 0.72) return this.powiedz(Math.random() < 0.6 ? G.zmeczony : P.zmeczony, Math.random() < 0.6 ? 'O' : 'B'); if (S.nogi < 0.42 && S.naPolce() < 0) return this.powiedz(G.nogi); if (S.hip[1] > 13.6 && !this.prawie) { this.prawie = true; return this.powiedz(G.prawie); } if (this.bez > 3 || (S.akt !== this.mowionaK && Math.random() < 0.25)) { this.mowionaK = S.akt; this.bez = 0; this.powiedz(G[S.akt]); } this.gada = max(this.gada, 0.6);
  }
  rysuj(dt) {
    const M = this.M, S = this.S, em = M.em; if (this.siedzi || this.spada) { em.sciana(this.t, [], null, null); return; } M.g.camera.updateMatrixWorld(); const s = S.staw0(S.akt), z = S.zasieg(S.akt) * 1.04, znaki = []; for (const h of S.H) { if (h.urwany || (h.polka && REKA(S.akt) && h.v < s[1])) continue; const u = clamp(s[0], h.u - h.w, h.u + h.w); if (hypot(u - s[0], h.v - s[1]) > z || (!REKA(S.akt) && h.v > S.hip[1] + 0.1)) continue; const a = this.ekran(h.u - min(h.w, 0.5), h.v), b = this.ekran(h.u + min(h.w, 0.5), h.v); if (h.polka) continue; znaki.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: max(4, (b.x - a.x) / 2), jak: h.mokry ? 'mokry' : h.luzny ? 'luzny' : h.golab ? 'golab' : 'ok' }); }
    const a = S.k[S.akt], k = this.ekran(a.u, a.v, a.wolna ? 0.12 : 0.08), r = this.nauka < 3 || this.bez > 1.8 || S.latwiej > 1 ? S.rada() : null; em.sciana(this.t, znaki, { ...k, trafia: !!S.pod && a.wolna }, r && this.ekran(r.u, r.v)); const zm = max(S.zm.LR, S.zm.PR); em.zmeczenie(clamp((zm - 0.55) / 0.45) * (0.45 + 0.35 * sin(this.t * (3 + zm * 5)))); if (zm > 0.7 && (this.drz = (this.drz ?? 0) - dt) < 0) { this.drz = 0.5; M.drga(0.12 + zm * 0.2, 160); }
    const n = S.nogi; em.cialo({ akt: S.akt, zm: S.zm, klaw: this.klaw(), opis: `${NAZWA[S.akt]}${S.trzep ? ', odpoczywa druga' : ''}. ${S.naPolce() >= 0 ? 'Stoi na półce, odpoczywa.' : n > 0.68 ? 'Ciężar na nogach.' : n > 0.45 ? 'Trochę wisi na rękach.' : 'Wisi na rękach!'}` });
  }
  // Odpoczynek na półce: siada i pije yerbę.
  *odsapka(i) { const M = this.M, b = M.osoby.B, S = this.S; this.siedzi = { i, u: S.hip[0] }; let pije = 0; M.sprzet.yerba.visible = true; b.robi((t) => odpoczywa(t, pije), 0.5); this.powiedz(K.S.polka, 'O', true); M.em.rada('Odcinek zapisany. BTN odpoczywa.'); M.em.cialoEl.hidden = true; M.ekran.klawisze([[M.przycisk(B.A, 'Spacja'), 'wspinaj się dalej']]); for (let t = 0; t < 20; ) { const dt = yield; t += dt; this.t += dt; pije = ease(clamp(sin((t - 1) * 1.5) * 1.6)); if (t > 2.4 && !this.odp) { this.odp = true; this.powiedz(K.SB.polka, 'B', true); } if (t > 0.8 && (M.we.a || M.mysz.klik)) break; } this.odp = false; M.em.cialoEl.hidden = false; M.sprzet.yerba.visible = false; this.siedzi = null; this.m = {}; this.uklad(); S.staw(i); this.gada = 1; }
  // Cała wspinaczka; zwraca 'szczyt' albo 'przerwa'.
  *graj() {
    const M = this.M, S = this.S, em = M.em; for (;;) {
      const dt = min(0.05, yield); this.t += dt; const we = this.wejscie(dt); let Z = []; if (S.stan !== 'spada') { for (let r = dt; r > 1e-4; r -= 1 / 60) { Z.push(...S.krok(min(r, 1 / 60), we)); we.chwyc = we.biel = false; } }
      this.klawisze(); this.glosy(dt, Z, we); const lekcja = this.ucz(we, Z); em.rada(S.wiatr ? (S.wiatr.wieje ? 'Wieje! Trzymaj się wszystkim.' : 'Idzie wiatr. Złap się wszystkimi kończynami!') : S.okno ? (S.okno.patrzy ? 'Ktoś patrzy przez okno. Nie ruszaj się!' : 'Ktoś podchodzi do okna!') : lekcja, S.wiatr?.wieje || S.okno?.patrzy ? 'zle' : S.wiatr || S.okno ? 'uwaga' : '');
      if (S.stan === 'szczyt') { this.klawiszeZ(); return 'szczyt'; } const p = Z.find((z) => z.co === 'polka'); if (p && p.i < POLKI.length - 1) { M.zapisz({ polka: p.i }); yield* this.odsapka(p.i); continue; }
      if (S.stan === 'spada') { M.zapisz({ upadki: (M.zapis.upadki ?? 0) + 1 }); this.spada = { t: 0, v: POLKI[S.polka].v }; em.rada(null); M.drga(1, 400); M.wiatr(0.8, 0.6); while (this.spada.t < 0.95) this.spada.t += yield; M.stuk(110, 0.25, 0.7, 1); yield* M.mrok(1, 0.25); this.spada = null; S.poOdpadnieciu(); this.m = {}; this.uklad(); this.F = null; M.cicho(); yield* M.mrok(0, 0.4); this.gada = 0; const q = K.SPADL[(M.zapis.upadki - 1) % 3]; M.wtrac('B', q.tekst); this.gada = 3; this.nauka = max(this.nauka, 3); continue; }
      if (M.we.b) { em.lornetka(false); em.rada(null); M.ekran.klawisze(null); M.cicho(); const k = yield* M.wybor(['Wspinamy się dalej', 'Przerwa, odkładam lornetkę'], 0); if (k === 1) return 'przerwa'; em.lornetka(true); }
    }
  }
  klawiszeZ() { this.M.ekran.klawisze(null); this.M.em.rada(null); this.M.em.sciana(0, [], null, null); }
}
void abs; void O;
