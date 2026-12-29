// Zasady wspinania BTN-a: cztery kończyny, każdą prowadzi się osobno, a ciało układa się samo tak, żeby dosięgnąć. Bez three.js i bez losowości poza podanym `los`.
// Chwyty to krawędzie z długością (sciana.js): kończyna łapie dokładnie tam, gdzie jest, a nie w środku. Ciało ma też odległość od ściany (`odl`), bo musi obejść parapety i gzymsy.
// O zmęczeniu decyduje ustawienie: gdy ciężar stoi na nogach, a ręce są proste, prawie nic się nie dzieje. Gdy biodra uciekają poza stopy, wszystko wisi na dłoniach. Sam pomysł (kończyna po kończynie, ciężar na nogach) znamy z „Cairn”; kod, liczby i wygląd są własne.
import { chwyty, POLKI, SZER, OKNA, srodek } from './sciana.js';
const { min, max, abs, hypot, exp, floor } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
export const KONCZYNY = ['LR', 'PR', 'LN', 'PN'], REKA = (k) => k[1] === 'R', STRONA = (k) => (k[0] === 'L' ? -1 : 1);
export const NAZWA = { LR: 'lewa ręka', PR: 'prawa ręka', LN: 'lewa noga', PN: 'prawa noga' };
export const W = {
  bark: 0.495, barkU: 0.172, biodroU: 0.088, reka: 0.57, noga: 0.8, nogaMin: 0.15, rekaMin: 0.12, // m: zasięg w płaszczyźnie ściany (ciało jest od niej odsunięte)
  tempo: 1.35, lapie: 0.15, // m/s ruchu kończyny, m: z jak daleka dłoń trafia w chwyt
  meczy: 0.034, wraca: 0.03, trzepie: 0.2, magnezja: 24, porcje: 4, // na sekundę; s; ile razy starczy magnezji
  luzny: 3.4, slizg: 5.5, spada: 0.75, // s do puszczenia luźnego chwytu, s mokrego stopnia pod pełnym ciężarem, s od utraty podparcia do odpadnięcia
  gosc: [1.6, 6], umyl: 14, schodzi: 1.5, /* s zapowiedzi i otwartego okna; s, jak długo mokro po myciu; m/s zjazdu na linach */
  przewis: 0.85, // ile ciężaru zdejmuje z nóg każdy metr, o który dłonie są dalej od ściany niż stopy
  poryw: 2.2, zapowiedz: 1.7, patrzy: 4.6, // s
};
export class Wspinaczka {
  constructor({ lista = chwyty(), los = Math.random, polka = 0, latwiej = 0, droga = 'srodek' } = {}) { this.droga = droga; this.tlok = 0; this.H = lista; this.los = los; this.latwiej = latwiej; this.odpadl = 0; this.zauwazony = 0; this.ruchow = 0; this.porcje = W.porcje; this.czas = 0; this.najwyzej = 0; this.odl = 0.37; this.relief = lista.relief ?? (() => 0); this.staw(polka); }
  // Na półce: stoi na obu nogach, ręce na ścianie.
  staw(i) {
    const P = POLKI[i], U = i === 1 ? srodek(P.v, this.droga) : i ? P.u : srodek(0, this.droga), dol = this.H.find((h) => h.polka && !h.gzymsik && h.v === P.v); this.polka = i; this.hip = [U, P.v + 0.7]; this.zm = { LR: 0, PR: 0 }; this.biel = { LR: 0, PR: 0 }; this.pod = {}; this.k = { LN: this.na(dol, U - 0.16), PN: this.na(dol, U + 0.16), LR: null, PR: null };
    for (const k of ['LR', 'PR']) { const s = [this.hip[0] + STRONA(k) * 0.2, this.hip[1] + W.bark], h = this.najblizszy(s[0], s[1] + 0.25, 0.42, k, k === 'PR' ? this.k.LR?.h : null); this.k[k] = h ? this.na(h, s[0], s[1] + 0.25) : { u: s[0], v: s[1] + 0.2, h: null, wolna: true }; }
    this.akt = 'PR'; this.rusza = false; this.trzep = 0; this.wisi = 0; this.wiatr = this.okno = this.gosc = this.myje = null; for (const h of this.H) { h.zajety = false; if (h.umyty) { h.umyty = 0; h.mokry = false; } } this.nogi = 1; this.stan = 'wisi'; this.przech = 0; this.vel = [0, 0]; this.dalej = 6; for (let n = 0; n < 40; n++) this.cialo(0.05); this.wskaz(); 
  }
  na(h, u, v = h.v) { return { u: clamp(u, h.u - h.w, h.u + h.w), v: clamp(v, h.v - (h.h ?? 0), h.v + (h.h ?? 0)), h, wolna: false }; }
  daleko(h, u, v) { return hypot(max(0, abs(u - h.u) - h.w), max(0, abs(v - h.v) - (h.h ?? 0))); }
  najblizszy(u, v, r, k, bez = null) { let best = null, d = r; for (const h of this.H) { if (h === bez || h.golab || h.urwany || h.zajety || (h.polka && REKA(k) && v < h.v - 0.3)) continue; const q = this.daleko(h, u, v) + (h.pion ? 0.03 : 0); if (q < d) { d = q; best = h; } } return best; }
  // Zasięg: skąd wychodzi kończyna i jak daleko sięga.
  staw0(k, H = this.hip) { return REKA(k) ? [H[0] + STRONA(k) * W.barkU, H[1] + W.bark] : [H[0] + STRONA(k) * W.biodroU, H[1]]; }
  zasieg(k) { return REKA(k) ? W.reka : W.noga; }
  // Ciało: biodra szukają miejsca między stopami, na prostych rękach, a więzy zasięgu nie pozwalają oderwać się od chwytów. `pcha` to prawa gałka.
  cialo(dt, pcha = [0, 0]) {
    const K = this.k, H = this.hip, st = ['LN', 'PN'].filter((k) => !K[k].wolna), re = ['LR', 'PR'].filter((k) => !K[k].wolna), a = K[this.akt]; let u = H[0], v = H[1];
    const cu = st.length ? st.reduce((s, k) => s + K[k].u, 0) / st.length : re.length ? re.reduce((s, k) => s + K[k].u, 0) / re.length : u, dol = st.length ? max(...st.map((k) => K[k].v)) : (re.length ? min(...re.map((k) => K[k].v)) - 1.35 : v - 0.6), gora = re.length ? min(...re.map((k) => K[k].v + (K[k].h?.polka && st.length ? 0.5 : 0))) /* na półce można się podeprzeć i wcisnąć ciało wyżej */ : dol + 1.5;
    let tu = cu + pcha[0] * 0.34, tv = min(dol + 0.64, gora - W.bark + 0.06) + pcha[1] * 0.3; if (st.length < 2 && re.length) tu = lerp(tu, re.reduce((s, k) => s + K[k].u, 0) / re.length, 0.3);
    if (this.rusza && a.wolna) { const s = this.staw0(this.akt), dx = a.cu - s[0], dy = a.cv - s[1], d = hypot(dx, dy), z = this.zasieg(this.akt) * 0.92; if (d > z) { tu += (dx / d) * (d - z) * 1.3; tv += (dy / d) * (d - z) * 1.3; } if (!REKA(this.akt) && a.cv > H[1] - 0.3) tv = max(tv, a.cv + 0.3); } if (this.wiatr?.wieje) tu += this.wiatr.s * 0.2;
    for (const [i, t] of [[0, tu], [1, tv]]) { this.vel[i] += ((t - H[i]) * 42 - this.vel[i] * 11) * dt; H[i] += this.vel[i] * dt; } 
    for (let n = 0; n < 4; n++) for (const k of KONCZYNY) { const q = K[k]; if (q.wolna) continue; const s = this.staw0(k), dx = q.u - s[0], dy = q.v - s[1], d = hypot(dx, dy) || 1e-6, m = this.zasieg(k), o = REKA(k) ? W.rekaMin : W.nogaMin, e = d > m ? d - m : d < o ? d - o : 0; if (e) { H[0] += (dx / d) * e; H[1] += (dy / d) * e; } }
    H[0] = clamp(H[0], -SZER - 0.2, SZER + 0.2);
    // Odległość bioder od ściany: przed tym, co wystaje na wysokości bioder i klatki, i nie dalej, niż pozwalają ręce.
    const dl = KONCZYNY.filter((k) => !K[k].wolna && K[k].h).map((k) => this.gleb(k)), sr = dl.length ? dl.reduce((x, y) => x + y, 0) / dl.length : 0.06, cel = clamp(max(this.relief(H[0], H[1] - 0.12, H[1] + 0.52) + 0.22, sr + 0.27), 0.33, 0.72); this.odl += (cel - this.odl) * (1 - exp(-dt * 5));
  }
  // Jak daleko od lica jest punkt, na którym leży dłoń (palce zachodzą za krawędź) albo stoi stopa.
  gleb(k) { const h = this.k[k].h; if (!h) return this.odl - 0.2; return h.polka ? (REKA(k) ? h.d - 0.03 : min(h.d - 0.06, 0.3)) : h.d - (h.pion ? 0 : 0.02); }
  // O ile metrów dłonie są dalej od ściany niż stopy: przewieszenie.
  przewis() { const K = this.k, sr = (l) => { const q = l.filter((k) => !K[k].wolna && K[k].h); return q.length ? q.reduce((x, k) => x + this.gleb(k), 0) / q.length : null; }, r = sr(['LR', 'PR']), n = sr(['LN', 'PN']); return r === null || n === null ? 0 : clamp(r - n, -0.1, 0.4); }
  // Ile ciężaru biorą nogi (0–1): jakość stopni i to, czy biodra są nad stopami.
  naNogach() {
    const K = this.k, l = ['LN', 'PN'].filter((k) => !K[k].wolna); if (!l.length) return 0; const u = l.map((k) => K[k].u), q = l.reduce((s, k) => s + this.stopien(k), 0) / l.length, poza = max(0, min(...u) - 0.07 - this.hip[0], this.hip[0] - max(...u) - 0.07); const wys = this.hip[1] - max(...l.map((k) => K[k].v)), niskie = clamp((0.34 - wys) / 0.3) * 0.15;
    return clamp((l.length === 2 ? 0.92 : 0.74) * (0.35 + 0.65 * q) - poza * 2.1 - niskie - max(0, this.przewis() - 0.05) * W.przewis, 0, 0.95);
  }
  stopien(k) { const h = this.k[k].h; return h ? h.s * (h.mokry ? 0.5 : 1) : 0; }
  chwyt(k) { const h = this.k[k].h; if (!h) return 0; const s = this.staw0(k), q = this.k[k], b = this.biel[k] > 0 ? 1 : 0, nisko = clamp((s[1] - q.v) / 0.4); if (h.pion) { /* pionową krawędź trzyma się odciągiem: tym pewniej, im bardziej ciało jest z boku */ const o = h.bok ? clamp(((this.hip[0] - q.u) * h.bok + 0.05) / 0.35) : 0.75; return clamp(h.r * (0.55 + 0.45 * o) * (h.mokry ? (b ? 0.72 : 0.5) : b ? 1.12 : 1) - nisko * 0.2, 0.12, 1.1); } const bok = clamp(abs(q.u - s[0]) - 0.22, 0, 0.4); return clamp(h.r * (h.mokry ? (b ? 0.72 : 0.5) : b ? 1.12 : 1) - bok * 0.45 - nisko * 0.25, 0.12, 1.1); }
  naPolce() { const K = this.k, a = K.LN.h, b = K.PN.h; return !!(a?.polka && b?.polka && !a.gzymsik && !K.LN.wolna && !K.PN.wolna && a === b) ? POLKI.findIndex((p) => p.v === a.v) : -1; }
  // Mały gzyms na prawej drodze: odpoczynek jak na półce, ale bez zapisu.
  naGzymsiku() { const { LN, PN } = this.k; return !!(LN.h?.gzymsik && LN.h === PN.h && !LN.wolna && !PN.wolna); }
  wskazuje() { return this.k[this.akt]; }
  // Gra sama proponuje następną kończynę: tę, która najbardziej zostaje w tyle. Tej samej dwa razy z rzędu nie, chyba że wisi luzem.
  wskaz(bez = null) {
    const luz = KONCZYNY.find((k) => this.k[k].wolna); if (luz) { this.akt = luz; this.rusza = false; return; } let best = this.akt, w = -9; for (const k of KONCZYNY) { if (k === bez) continue; const q = this.k[k], s = this.staw0(k), c = this.rada(k), e = (REKA(k) ? (s[1] + 0.34 - q.v) / 0.55 : (s[1] - 0.42 - q.v) / 0.5) * 0.7 + (c ? clamp(c.e, -1, 1.2) * 0.8 : -2); if (e > w) { w = e; best = k; } } this.akt = best; this.rusza = false;
  }
  wybierz(k) { if (k === this.akt && !this.rusza) return; const q = this.k[this.akt]; if (this.rusza && q.wolna && q.z) { this.k[this.akt] = q.z; } /* zmiana zdania: kończyna wraca, skąd ruszyła */ this.akt = k; this.rusza = false; this.trzep = 0; }
  // Klatka. we: { x, y kierunek kończyny, px, py ciężar ciała, chwyc (naciśnięcie), trzep (przytrzymanie), biel (naciśnięcie), cel: [u, v] z myszy }. Zwraca zdarzenia.
  krok(dt, we = {}) {
    const Z = [], K = this.k; if (this.stan === 'spada') { this.wisi += dt; return Z; } if (this.stan === 'szczyt') return Z; this.czas += dt; for (const k of ['LR', 'PR']) this.biel[k] = max(0, this.biel[k] - dt);
    const q = K[this.akt], reka = REKA(this.akt), moc = we.cel ? 1 : hypot(we.x ?? 0, we.y ?? 0);
    // ruch wskazanej kończyny
    if (moc > 0.2 && !we.trzep) {
      if (!this.rusza) { this.rusza = true; if (!q.wolna) { K[this.akt] = { ...q, wolna: true, h: null, z: { ...q }, cu: q.u, cv: q.v }; Z.push({ co: 'puszcza', k: this.akt }); } else { q.cu = q.u; q.cv = q.v; } }
      const a = K[this.akt]; if (we.cel) { a.cu = we.cel[0]; a.cv = we.cel[1]; } else { a.cu += we.x * W.tempo * dt; a.cv += we.y * W.tempo * dt; }
    }
    const a = K[this.akt]; if (a.wolna && this.rusza) { const s = this.staw0(this.akt), z = this.zasieg(this.akt), d = hypot(a.cu - s[0], a.cv - s[1]); if (d > z + 0.24) { a.cu = s[0] + ((a.cu - s[0]) / d) * (z + 0.24); a.cv = s[1] + ((a.cv - s[1]) / d) * (z + 0.24); } if (reka) a.cv = max(a.cv, s[1] - 0.45); else a.cv = min(a.cv, this.hip[1] + 0.2); }
    this.cialo(dt, [we.px ?? 0, we.py ?? 0]);
    for (const k of KONCZYNY) { const l = K[k]; if (!l.wolna) continue; const s = this.staw0(k), z = this.zasieg(k); let tu = l.cu ?? s[0] + STRONA(k) * 0.1, tv = l.cv ?? s[1] + (REKA(k) ? -0.35 : -0.6); if (k !== this.akt || !this.rusza) { if (k !== this.akt) { tu = s[0] + STRONA(k) * 0.12; tv = s[1] + (REKA(k) ? -0.35 : -0.62); } } const d = hypot(tu - s[0], tv - s[1]); if (d > z) { tu = s[0] + ((tu - s[0]) / d) * z; tv = s[1] + ((tv - s[1]) / d) * z; } const e = 1 - exp(-dt * 16); l.u += (tu - l.u) * e; l.v += (tv - l.v) * e; }
    this.pod = a.wolna ? this.najblizszy(a.u, a.v, W.lapie, this.akt) : null; if (a.wolna) for (const h of this.H) if (h.golab && this.daleko(h, a.u, a.v) < 0.35) { h.golab = false; Z.push({ co: 'golab', h }); if (reka) this.zm[this.akt] = min(1, this.zm[this.akt] + 0.1); }
    if (we.chwyc && a.wolna) { const h = this.pod; if (h) { K[this.akt] = this.na(h, a.u, a.v); K[this.akt].t = 0; this.ruchow++; Z.push({ co: 'lapie', k: this.akt, h }); const k = this.akt; this.rusza = false; this.najwyzej = max(this.najwyzej, this.hip[1]); this.wskaz(k); } else Z.push({ co: 'pudlo', k: this.akt }); }
    // ciężar i zmęczenie
    const nogi = this.naNogach(); this.nogi += (nogi - this.nogi) * min(1, dt * 7); const re = ['LR', 'PR'].filter((k) => !K[k].wolna), polka = this.naPolce(), gz = this.naGzymsiku(), sila = re.map((k) => this.chwyt(k)), suma = sila.reduce((s, v) => s + v, 0) || 1; this.obc = { LR: 0, PR: 0 }; const wiatr = this.wiatr?.wieje ? 1.7 : 1;
    this.trzep = we.trzep && polka < 0 && nogi > 0.45 && re.length === 2 ? this.trzep || (this.zm.LR > this.zm.PR ? 'LR' : 'PR') : we.trzep && this.trzep ? this.trzep : 0;
    const wreka = re.filter((k) => k !== this.trzep); wreka.forEach((k) => { const i = re.indexOf(k), cz = wreka.length === 1 ? 1 : sila[i] / suma, L = (1 - this.nogi) * cz * 1.25 + 0.06, s = this.staw0(k), zgiete = clamp(1 - hypot(K[k].u - s[0], K[k].v - s[1]) / W.reka) * 0.7; this.obc[k] = L; const t = (W.meczy * (L * (1 + zgiete)) * wiatr * (1 - this.latwiej * 0.18)) / sila[i], odp = L < 0.2 ? W.wraca * (0.2 - L) * 5 : 0; if (polka < 0) this.zm[k] = clamp(this.zm[k] + (t - odp - (gz ? 0.16 : 0)) * dt); });
    if (gz !== this.gz) { this.gz = gz; if (gz) Z.push({ co: 'gzymsik' }); }
    if (this.trzep) this.zm[this.trzep] = max(0, this.zm[this.trzep] - W.trzepie * dt); for (const k of ['LR', 'PR']) if (K[k].wolna) this.zm[k] = max(0, this.zm[k] - W.wraca * 1.6 * dt);
    if (polka >= 0) { for (const k of ['LR', 'PR']) this.zm[k] = max(0, this.zm[k] - 0.34 * dt); if (polka > this.polka) { this.polka = polka; Z.push({ co: 'polka', i: polka }); } if (polka === POLKI.length - 1 && !K.LR.wolna && !K.PR.wolna) { this.stan = 'szczyt'; Z.push({ co: 'szczyt' }); return Z; } }
    if (we.biel && this.porcje > 0 && (nogi > 0.4 || polka >= 0)) { this.porcje--; this.biel.LR = this.biel.PR = W.magnezja; Z.push({ co: 'biel' }); }
    // luźne chwyty, mokre stopnie, ręce, które mają dość
    for (const k of KONCZYNY) { const l = K[k]; if (l.wolna || !l.h) continue; l.t = (l.t ?? 0) + dt; if (l.h.luzny) { l.gr = (l.gr ?? 0) + dt; if (l.gr > W.luzny * 0.35 && !l.h.trzeszczy) { l.h.trzeszczy = true; Z.push({ co: 'trzeszczy', k, h: l.h }); } if (l.gr > W.luzny) { l.h.urwany = true; Z.push({ co: 'urwany', k, h: l.h }); this.pusc(k); continue; } } if (!REKA(k) && l.h.mokry && !l.h.polka) { l.sl = (l.sl ?? 0) + dt * (this.nogi + 0.2); if (l.sl > W.slizg * 0.5 && !l.ost) { l.ost = true; Z.push({ co: 'slisko', k }); } if (l.sl > W.slizg) { Z.push({ co: 'slizg', k }); this.pusc(k); } } if (REKA(k) && this.zm[k] >= 1) { Z.push({ co: 'puscila', k }); this.zm[k] = 0.82; this.pusc(k); } }
    this.zdarzenia(dt, Z);
    // podparcie: bez rąk stoi się tylko na półce, a na samych rękach krótko
    const rr = ['LR', 'PR'].filter((k) => !K[k].wolna && k !== this.trzep), nn = ['LN', 'PN'].filter((k) => !K[k].wolna).length, trzyma = polka >= 0 || (rr.length && (nn > 0 || rr.length === 2 || (this.zm[rr[0]] < 0.75))); if (trzyma) this.wisi = max(0, this.wisi - dt * 2); else { if (!this.wisi) Z.push({ co: 'odpada' }); this.wisi += dt; if (this.wisi > W.spada) { this.stan = 'spada'; this.odpadl++; this.wisi = 0; Z.push({ co: 'spada' }); } } return Z;
  }
  pusc(k) { const q = this.k[k]; this.k[k] = { u: q.u, v: q.v, wolna: true, h: null }; if (k !== this.akt || !this.rusza) { if (this.rusza && this.k[this.akt].wolna && this.k[this.akt].z) this.k[this.akt] = this.k[this.akt].z; this.akt = k; this.rusza = false; } }
  // Co się dzieje na ścianie: wiatr, ktoś w oknie, gość otwiera okno, gołąb siada na chwycie, pan od mycia okien zjeżdża na linach. Każde najpierw zapowiada Oskar.
  zdarzenia(dt, Z) {
    const v = this.hip[1], u = this.hip[0], K = this.k; this.dalej -= dt; const potem = (a, b) => { this.dalej = (a + this.los() * b) * (this.tlok ? 0.75 : 1); };
    if (this.wiatr) { const w = this.wiatr; w.t += dt; if (!w.wieje && w.t > W.zapowiedz) { w.wieje = true; Z.push({ co: 'wieje' }); } if (w.wieje) { const wolne = KONCZYNY.filter((k) => K[k].wolna).length; if (wolne && !w.dostal) { w.dostal = true; Z.push({ co: 'szarpie' }); for (const k of ['LR', 'PR']) this.zm[k] = min(0.96, this.zm[k] + 0.2); } if (w.t > W.zapowiedz + W.poryw) { this.wiatr = null; potem(6, 6); } } }
    if (this.okno) { const o = this.okno; o.t += dt; const ruch = this.rusza && K[this.akt].wolna; if (o.t > 1.5 && o.t < 1.5 + W.patrzy) { o.patrzy = true; if (ruch) { o.widzi = (o.widzi ?? 0) + dt; if (o.widzi > 0.7 && !o.krzyk) { o.krzyk = true; this.zauwazony++; Z.push({ co: 'zauwazony' }); } } } else if (o.t > 1.5 + W.patrzy) { this.okno = null; potem(7, 6); Z.push({ co: 'poszedl' }); } }
    if (this.gosc) { const g = this.gosc, [za, ile] = W.gosc; g.t += dt; if (g.t > za && !g.otwarte) { g.otwarte = true; for (const h of g.l) h.zajety = true; let trafil = false; for (const k of KONCZYNY) if (!K[k].wolna && K[k].h && g.l.includes(K[k].h)) { trafil = true; if (REKA(k)) this.zm[k] = min(0.96, this.zm[k] + 0.15); this.pusc(k); } Z.push({ co: 'otwarte', trafil, o: g.o }); } if (g.t > za + ile) { for (const h of g.l) h.zajety = false; this.gosc = null; Z.push({ co: 'zamyka' }); potem(6, 6); } }
    if (this.myje) { const m = this.myje, w = m.v; m.t += dt; if (m.t > 1.4) m.v -= W.schodzi * (abs(m.v - v - 0.6) < 0.5 && !m.trafil ? 0.45 : 1) * dt; if (!m.trafil && m.v < v + 1.1 && m.v > v - 0.4 && abs(m.u - u) < 0.42) { m.trafil = true; for (const k of ['LR', 'PR']) this.zm[k] = min(0.96, this.zm[k] + 0.28); Z.push({ co: 'potraca' }); } if (!m.minal && m.v < v - 0.5) { m.minal = true; Z.push({ co: 'minal', trafil: !!m.trafil }); for (const h of this.H) if (!h.polka && !h.mokry && !h.luzny && abs(h.u - m.u) < 0.22 && h.v > v - 1 && h.v < v + 1.8) { h.mokry = true; h.umyty = W.umyl; } } if (m.v < this.dno - 1) { this.myje = null; potem(6, 5); } void w; }
    for (const h of this.H) { if (h.umyty > 0 && (h.umyty -= dt) <= 0) { h.umyty = 0; h.mokry = false; } if (h.siedzi > 0 && (h.siedzi -= dt) <= 0) { h.siedzi = 0; h.golab = false; } }
    if (this.dalej > 0 || this.wiatr || this.okno || this.gosc || this.myje || this.naPolce() >= 0) return;
    // Losuje coś innego niż ostatnio; każda droga ma swoje kłopoty.
    const D = this.droga, nizej = v < 10.2, blisko = OKNA.filter((o) => abs(o.u - u) < 1.3 && o.v > v - 0.7 && o.v < v + 1.3), l = [[v > 10.2 ? 3 : D === 'srodek' && v > 1.5 ? 2.4 : 0.3, 'wiatr'], [blisko.length && nizej ? (D === 'srodek' ? 2 : 0.8) : 0, 'okno'], [blisko.length && nizej && v > 1 ? 1.4 : 0, 'gosc'], [nizej && v > 1.2 && v < 9.4 ? 1.3 : 0, 'myje'], [v > 2 ? 1 : 0, 'golab']].filter(([w, c]) => w > 0 && c !== this.ostatnie && !this.nie?.includes(c)), suma = l.reduce((a, q) => a + q[0], 0); let x = this.los() * suma, co = null; for (const [w, c] of l) if ((x -= w) <= 0) { co = c; break; } if (!co) { this.dalej = 2; return; } this.ostatnie = co;
    if (co === 'wiatr') { this.wiatr = { t: 0, s: this.los() < 0.5 ? -1 : 1, wieje: false }; Z.push({ co: 'poryw' }); } else if (co === 'okno') { this.okno = { o: blisko[floor(this.los() * blisko.length)], t: 0 }; Z.push({ co: 'okno', o: this.okno.o }); }
    else if (co === 'gosc') { const o = blisko.sort((a, b) => abs(a.u - u) + abs(a.v + 0.7 - v - 0.4) - abs(b.u - u) - abs(b.v + 0.7 - v - 0.4))[0], s = o.u > u ? -1 : 1 /* skrzydło otwiera się w stronę wspinacza */, x0 = o.u + s * o.w / 2, l2 = this.H.filter((h) => !h.polka && abs(h.u - (x0 + s * 0.14)) < 0.17 + h.w * 0.5 && h.v > o.v - 0.05 && h.v < o.v + o.h * 0.72); this.gosc = { o, s, t: 0, l: l2 }; Z.push({ co: 'gosc', o }); }
    else if (co === 'myje') { this.dno = POLKI[this.polka].v; this.myje = { u: u + (this.los() < 0.5 ? -1 : 1) * this.los() * 0.2, v: min(v + 6.5, 13), t: 0 }; Z.push({ co: 'myje', s: this.myje.u > u ? 1 : -1 }); }
    else { const c = this.rada(), h = c?.h && !c.h.polka && !c.h.golab ? c.h : null; if (!h) { this.dalej = 2; this.ostatnie = null; return; } h.golab = true; h.siedzi = 9; Z.push({ co: 'siada', h }); potem(7, 5); }
  }
  poOdpadnieciu() { const p = this.polka; for (const h of this.H) { if (h.siedzi) h.golab = false; h.siedzi = 0; h.urwany = false; h.trzeszczy = false; } this.porcje = max(this.porcje, 2); this.latwiej = min(3, this.latwiej + 1); this.staw(p); }
  drzy(k) { return clamp((this.zm[k] - 0.5) / 0.5); }
  // Najlepszy chwyt dla kończyny: Oskar podpowiada z dołu, a bot w teście tak wchodzi.
  rada(k = this.akt) {
    const reka = REKA(k), z = this.zasieg(k), K = this.k, inne = KONCZYNY.filter((q) => q !== k && !K[q].wolna), nn = inne.filter((q) => !REKA(q)).map((q) => K[q].v), rr = inne.filter(REKA).map((q) => K[q].v + (K[q].h?.polka ? 0.5 : 0)), hv = nn.length && rr.length ? max(this.hip[1], min(min(...nn) + 0.7, max(...nn) + 0.64, min(...rr) - W.bark + 0.06)) : this.hip[1], s = this.staw0(k, [this.hip[0], hv]) /* bez tej kończyny ciało może się jeszcze podnieść */, inna = K[{ LR: 'PR', PR: 'LR', LN: 'PN', PN: 'LN' }[k]]; let best = null, w = -9; const wyzej = reka ? 0.12 : 0.06, meta = POLKI[min(POLKI.length - 1, this.polka + 1)], tor = this.hip[1] > meta.v - 1.6 && meta === POLKI[3] ? meta.u : srodek(this.hip[1] + 0.8, this.droga), teraz = K[k].z ?? K[k];
    for (const h of this.H) { if (h.urwany || h.zajety) continue; for (const u0 of h.w > 0.1 ? [s[0] + STRONA(k) * 0.06, tor + STRONA(k) * 0.16, inna.u + STRONA(k) * 0.2] : [h.u]) { const u = clamp(u0, h.u - h.w, h.u + h.w), v = h.pion ? clamp(s[1] + (reka ? 0.3 : -0.4), h.v - h.h, h.v + h.h) : h.v; const dx = u - s[0], dy = v - (s[1] + wyzej), d = hypot(dx, dy); if (d > z * 0.98) continue; if (reka ? v < s[1] - 0.02 : v > hv - (h.polka ? -0.14 : 0.17)) continue; if (h.polka && reka && v < s[1]) continue; if (abs(u - inna.u) < 0.12 && abs(v - inna.v) < 0.1) continue; const krzyz = max(0, 0.04 - (u - inna.u) * STRONA(k)); if (krzyz > 0.42) continue; 
      const q = (reka ? h.r * (h.pion ? 0.8 : 1) : h.s) * (h.mokry ? 0.55 : 1) * (h.luzny ? 0.55 : 1) * (h.golab ? 0.6 : 1), zysk = v - teraz.v, e = zysk * 1.5 + q * 0.75 - abs(u - tor - STRONA(k) * 0.16) * 0.6 - max(0, abs(dx) - 0.3) * 0.9 - krzyz * 1.6 - (zysk < 0.03 && (!K[k].wolna || K[k].z) ? 0.6 : 0) + (h.polka && !reka && h.v > POLKI[this.polka].v + 0.1 ? 1.2 : 0); if (e > w) { w = e; best = { h, u, v, e }; } } } return best;
  }
}
