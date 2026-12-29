// Jazda dużą hulajnogą, model jednośladu: przednie i tylne koło mają osobny nacisk i przyczepność, w zakręt trzeba się położyć, przy hamowaniu ciężar idzie na przód, a tył traci chwyt stopniowo.
// Bez three.js: tej samej fizyki używa test (scripts/misja-wyscig-test.mjs). Siłę opony daje „magic formula” Pacejki, znana m.in. z TreadJS (BSD); całej biblioteki nie bierzemy, bo wymaga pomiarów opon samochodowych. Rapier, cannon-es i Bullet potrzebują drugiej kopii miasta, więc zderzenia liczy CollisionWorld.
const { sin, cos, tan, atan, atan2, hypot, min, max, abs, sign, exp, sqrt, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), wrap = (a) => atan2(sin(a), cos(a));
export const KMH = 3.6;
// Wszystkie progi w jednym miejscu.
export const J = {
  r: 0.33, h: 1.6, V: 12.4, Vturbo: 13.95, // m/s: 44,6 km/h na gazie, 50 km/h na turbo
  ciag: 5.4, moc: 32, turboMoc: 1.37, powietrze: 0.0135, zryw: 0.09, // silnik: największe przyspieszenie, moc na kilogram, ile razy więcej na turbo, opór powietrza, po ilu sekundach silnik reaguje na gaz
  hamulec: 7.6, wstecz: 1.6, skret: 2.5, trzyma: 8.2, // skret: najmniejszy promień na sekundę; trzyma: największe przyspieszenie boczne w normalnym zakręcie (m/s²)
  kladzie: 13, tlumi: 0.82, // jak szybko hulajnoga kładzie się w zakręt i jak mocno gaśnie to wahnięcie
  opona: 9, ksztalt: 1.45, masa: 0.2, przenosi: 0.42, // opona: sztywność i kształt krzywej; masa: opór przed obrotem; przenosi: ile nacisku przechodzi między kołami przy hamowaniu i gazie
  zrywa: 0.84, wraca: 0.24, katMax: 0.66, wSlizgu: 0.14, // poślizg: ile chwytu zostaje tylnemu kołu, po ilu sekundach wraca, największy kąt i kąt, od którego jazda bokiem się liczy
  laduje: 0.42, progi: [0.18, 0.45, 0.8], daje: [0.14, 0.3, 0.52], minV: 5, // tempo ładowania i ile turbo oddaje po wyprostowaniu
  sprezyna: 15, amortyzator: 0.38, // zawieszenie: częstość (rad/s) i tłumienie
  spala: 0.3, tunel: [2, 11, 1.5], tunelDaje: 0.13, styk: 0.1, // turbo na sekundę; tunel: od i do ilu metrów za rywalem i jak szeroko; styk: za przejazd tuż obok kogoś
  chyboOd: 12.9, chybo: 0.23, chyboSpada: 0.75, // od jakiej prędkości kierownica zaczyna latać i jak szybko
  skok: 3.3, g: 9.6, gleba: 6.2, omija: 1.15, lezy: 1.75, ochrona: 1.6,
};
// Nawierzchnie: mu = przyczepność, opor = toczenie w m/s² (w trawie i ziemi rośnie z prędkością), drga = wysokość nierówności w metrach, co = ich rozstaw w metrach.
export const PODLOZE = {
  asfalt: { mu: 1.08, opor: 0.22, drga: 0.0012, co: 1.1 }, plyty: { mu: 1.02, opor: 0.28, drga: 0.0035, co: 1.0 }, beton: { mu: 1.05, opor: 0.24, drga: 0.0015, co: 1.6 }, chodnik: { mu: 1.0, opor: 0.28, drga: 0.004, co: 0.9 },
  kostka: { mu: 0.9, opor: 0.42, drga: 0.007, co: 0.7 }, drewno: { mu: 0.92, opor: 0.3, drga: 0.005, co: 0.8 }, szyna: { mu: 0.7, opor: 0.25, drga: 0.009, co: 0.75 }, trawa: { mu: 0.78, opor: 2.0, drga: 0.016, co: 1.5 }, ziemia: { mu: 0.8, opor: 1.5, drga: 0.013, co: 1.2 },
};
// Buch z e-papierosa: zmiany działania tylko tutaj. Trzeci buch włącza fazę (halucynacje).
export const BUCH = { trwa: 1.05, przerwa: 2.2, skret: 0.62, chybo: 0.2, turbo: 0.2, chmura: 2.5, zyje: 6.5, zwalnia: 0.66, naIle: 2.1, doFazy: 3, faza: 8.5, opoznia: 0.16, plywa: 0.34 };
const opona = (kat) => sin(J.ksztalt * atan(J.opona * kat)); // siła boczna opony: rośnie z kątem znoszenia, ma szczyt przy ok. 10° i potem łagodnie spada
const DROGA = { asfalt: 1, szyna: 1 };

export class Jazda {
  // swiat: CollisionWorld; places: Places; slupki: [[x, z, r], …]; rampy: [{ x, z, ang, L, w, h }]; zdarza(co, dane)
  constructor(swiat, places, slupki = [], zdarza = () => {}) { this.W = swiat; this.P = places; this.zdarza = zdarza; this.rampy = []; this.dno = 0; /* najniższy poziom; −Infinity wpuszcza też do przejść podziemnych */ this.siatka = new Map(); for (const s of slupki) { const k = this.pole(s[0], s[1]); if (!this.siatka.has(k)) this.siatka.set(k, []); this.siatka.get(k).push(s); } this.staw(0, 0, 0); }
  pole(x, z) { return Math.floor(x / 4) * 4099 + Math.floor(z / 4); }
  staw(x, z, ang) { Object.assign(this, { x, z, ang, tor: ang, lez: 0, v: 0, y: 0, vy: 0, omega: 0, kier: 0, pochyl: 0, turbo: 0.25, pali: false, slizg: null, chybo: 0, faza: 0, buchT: 0, buchPo: 0, buchy: 0, lezyT: 0, ochrona: 0, tunel: 0, grunt: 'plyty', podskok: 0, t: 0, hist: [], wPowietrzu: 0, gazT: 0, droga: 0, uderzyl: 0, pochylV: 0, torV: 0, naped: 0, zerw: 0, przec: 0, bok: 0, ster: 0, przod: [0, 0], tyl: [0, 0], fala: 0, trzesie: 0, drga: 0, wspina: 0 }); return this; }
  // Ugięcie zawieszenia i pochylenie do przodu, dla obrazu.
  get ugiecie() { return (this.przod[0] + this.tyl[0]) / 2; }
  get nurt() { return this.przod[0] - this.tyl[0]; }
  get lezy() { return this.lezyT > 0; }
  get poslizg() { return wrap(this.ang - this.tor); }
  dodajTurbo(n) { this.turbo = clamp(this.turbo + n); }
  poziom(x, z) { let y = max(this.dno, this.W.floor(x, z, this.y, 0.3)); for (const r of this.rampy) { const c = cos(r.ang), s = sin(r.ang), u = (x - r.x) * c + (z - r.z) * s, w = -(x - r.x) * s + (z - r.z) * c; if (u > 0 && u < r.L && abs(w) < r.w / 2) y = max(y, r.h * (u / r.L)); } return y; }
  // we: { gaz 0–1, ham 0–1, sk −1…1 (w prawo), slizg, turbo, skok, buch }; rywal: { x, z, ang } albo null.
  krok(dt, we, rywal = null) {
    const n = max(1, Math.ceil(dt / 0.0085)); for (let i = 0; i < n; i++) this.podkrok(dt / n, i ? { ...we, skok: false, buch: false } : we, rywal);
  }
  podkrok(dt, we, rywal) {
    this.t += dt; this.ochrona = max(0, this.ochrona - dt); this.uderzyl = max(0, this.uderzyl - dt); if (this.lezyT > 0) { this.v *= exp(-dt * 2.6); this.przesun(cos(this.tor) * this.v * dt, sin(this.tor) * this.v * dt, false); this.y = max(this.dno ? this.poziom(this.x, this.z) : 0, this.y - 3 * dt); this.lezyT -= dt; if (this.lezyT <= 0) { this.lezyT = 0; this.v = 0; this.zdarza('wstaje'); } return; }
    // Buch i faza
    this.buchPo = max(0, this.buchPo - dt); if (we.buch && this.buchT <= 0 && this.buchPo <= 0) { this.buchT = BUCH.trwa; this.buchPo = BUCH.trwa + BUCH.przerwa; this.zdarza('zaciaga'); }
    if (this.buchT > 0) { this.buchT -= dt; this.chybo += (BUCH.chybo / BUCH.trwa) * dt; if (this.buchT <= 0) { this.buchT = 0; this.buchy++; this.dodajTurbo(BUCH.turbo); this.zdarza('buch', { nr: this.buchy }); if (this.buchy >= BUCH.doFazy) { this.buchy = 0; this.faza = BUCH.faza; this.zdarza('faza'); } } }
    if (this.faza > 0 && (this.faza = max(0, this.faza - dt)) === 0) this.zdarza('trzezwy');
    const F = clamp(this.faza / 1.2) * clamp((BUCH.faza - this.faza) / 0.8); let chce = clamp(we.sk, -1, 1); if (F > 0) { this.pam = (this.pam ?? 0) + (chce - (this.pam ?? 0)) * (1 - exp(-dt / BUCH.opoznia)); chce = clamp(chce + (this.pam - chce) * F + F * BUCH.plywa * sin(this.t * 1.9) * (0.6 + 0.4 * sin(this.t * 0.83)), -1, 1); } else this.pam = chce; if (this.buchT > 0) chce *= BUCH.skret;
    this.kier += (chce - this.kier) * (1 - exp(-dt * (abs(chce) < abs(this.kier) ? 14 : 10)));
    const nizej = this.poziom(this.x, this.z), leci = this.y > nizej + 0.03 || this.vy > 0; this.grunt = this.y > 0.12 ? 'plyty' : this.P.at(this.x, this.z); const po = PODLOZE[this.grunt] ?? PODLOZE.plyty, v = this.v, tr = this.grunt === 'trawa' ? 1 : this.grunt === 'ziemia' ? 0.7 : 0;
    // Tunel za rywalem
    if (rywal) { const c = cos(rywal.ang), s = sin(rywal.ang), u = -((this.x - rywal.x) * c + (this.z - rywal.z) * s), w = abs(-(this.x - rywal.x) * s + (this.z - rywal.z) * c), jest = u > J.tunel[0] && u < J.tunel[1] && w < J.tunel[2] && v > 7; this.tunel = clamp(this.tunel + (jest ? 2.2 : -2.5) * dt); if (this.tunel > 0.5) this.dodajTurbo(J.tunelDaje * dt); } else this.tunel = 0;
    // Turbo, dopóki trzymasz przycisk
    const palil = this.pali; this.pali = !!we.turbo && this.turbo > (palil ? 0 : 0.06) && !we.slizg; if (this.pali) { this.turbo = max(0, this.turbo - J.spala * dt); if (!palil) this.zdarza('turbo'); }
    this.zawieszenie(dt, po, leci); const V = abs(v), pod = leci ? 0 : 1, gz = this.pali ? max(1, we.gaz) : we.gaz, ham = we.ham > 0.05 ? we.ham : 0;
    // Silnik: pełny ciąg od zera, dalej ogranicza go moc, więc im szybciej, tym słabiej ciągnie.
    this.naped += ((gz > 0.03 && !ham ? gz : 0) - this.naped) * (1 - exp(-dt / J.zryw)); let Fx = min(J.ciag * (this.pali ? 1.25 : 1), (J.moc * (this.pali ? J.turboMoc : 1)) / max(V, 0.5)) * this.naped * pod;
    // Nacisk na koła: hamowanie dociąża przód i odciąża tył, gaz odwrotnie; na wybojach koło na chwilę traci docisk.
    const Np = 9.81 * clamp(0.5 - (J.przenosi * this.przec) / 9.81 + this.przod[1] * 0.12, 0.08, 0.95) * pod, Nt = 9.81 * clamp(0.5 + (J.przenosi * this.przec) / 9.81 + this.tyl[1] * 0.12, 0.08, 0.95) * pod;
    let Fh = 0; if (ham && v > 0.15) Fh = min(J.hamulec * ham, po.mu * (Np + 0.6 * Nt)); else if (ham && gz < 0.05 && !leci) this.v = max(-J.wstecz, v - 2.5 * ham * dt);
    if (we.skok && !leci) { this.vy = J.skok + min(0.5, abs(this.ugiecie) * 8); this.y += 0.035; this.zdarza('hop'); }
    // Kładzenie się: gałka to wychylenie ciała, hulajnoga dochodzi do niego z bezwładnością i dopiero wtedy skręca.
    const chwyt = 0.4 + 0.6 * min(1, po.mu), aMax = min((V * V) / J.skret + 0.25 * V, J.trzyma * chwyt), chcePochyl = atan((this.kier * aMax) / 9.81); this.pochylV += (J.kladzie * J.kladzie * (chcePochyl - this.lez) - 2 * J.tlumi * J.kladzie * this.pochylV) * dt; if (leci) this.pochylV *= exp(-dt * 6); this.lez = clamp(this.lez + this.pochylV * dt, -0.8, 0.8);
    let om = (9.81 * tan(this.lez)) / max(V, 0.45) * (v < 0 ? -1 : 1); if (!leci && v > 5) om += this.odSlupka(); // słupek tuż obok toru: hulajnoga sama lekko go omija, prosto w niego i tak się wjedzie
    // Tylne koło: przycisk poślizgu blokuje je i odbiera chwyt, po puszczeniu chwyt wraca stopniowo.
    const zrywa = we.slizg && V > 3 && !leci && this.buchT <= 0; this.zerw += ((zrywa ? 1 : 0) - this.zerw) * (1 - exp(-dt / (zrywa ? 0.07 : J.wraca)));
    let b = this.poslizg; const D = this.slizg;
    if (V < 2.6 || v < 0) { this.omega = om * pod; this.ang = wrap(this.ang + this.omega * dt); this.tor = wrap(this.tor + wrap(this.ang - this.tor) * min(1, 14 * dt)); this.v += (Fx - Fh - sign(v) * min(abs(v) / dt, (po.opor + (gz < 0.03 ? 0.5 : 0)) * pod)) * dt; if (v > 0 && Fh) this.v = max(0, this.v); this.ster = clamp(om * 0.5, -0.5, 0.5); this.bok = V * om; }
    else {
      const vx = V * cos(b), vy = -V * sin(b), zwrot = sign(this.kier) || sign(b), chceB = zrywa && abs(this.kier) > 0.12 ? J.katMax * this.kier * (0.45 + 0.55 * abs(this.kier)) : 0;
      const bokiem = clamp(this.zerw + (abs(b) - 0.1) * 4); om += (this.torV - om) * bokiem + (chceB - b) * (zrywa ? 6 : 4.5) * bokiem; // jeździec prowadzi kąt gałką: w stronę zakrętu pogłębia, w przeciwną wyprowadza
      const kt = atan2(vy - 0.5 * this.omega, max(1, vx)), maxT = po.mu * Nt * (1 - (1 - J.zrywa) * this.zerw), wzd = clamp((Fx - 0.32 * Fh - (zrywa ? 1.2 : 0)) / max(0.3, po.mu * Nt), -0.92, 0.92), Ft = -maxT * opona(kt) * sqrt(1 - wzd * wzd);
      const kp = clamp(Fh * 0.68 / max(0.3, po.mu * Np), 0, 0.9), maxP = po.mu * Np * sqrt(1 - kp * kp), Fp = clamp(0.5 * V * om + ((om - this.omega) * J.masa * 9) / 0.5 + (Ft - 0.5 * V * om) * 0.6 * (abs(b) < 0.3 ? 1 : 0.4), -maxP, maxP);
      this.omega = clamp(this.omega + ((0.5 * (Fp - Ft)) / J.masa) * dt, -5, 5); if (leci) this.omega += (this.kier * 0.8 - this.omega) * min(1, dt * 3);
      const boczna = Fp + Ft, X = clamp(Fx, 0, po.mu * Nt) - Fh, cb = cos(b), sb = sin(b), opory = (po.opor * (tr ? 0.5 + V / 7 : 1) + (gz < 0.03 ? 0.45 : 0)) * pod + J.powietrze * V * V * (1 - 0.35 * this.tunel);
      this.v = max(0, v + (X * cb - boczna * sb - opory) * dt); this.torV = (X * sb + boczna * cb) / V; this.tor = wrap(this.tor + this.torV * dt); this.bok = boczna; this.ster = clamp(atan2(vy + 0.5 * this.omega, max(1, vx)) + 0.13 * (maxP > 0.3 ? Fp / maxP : 0) - this.pochylV * 0.035, -0.75, 0.75); // przed zakrętem kierownica na moment ucieka w drugą stronę (przeciwskręt)
      this.przecU = X - opory; if (zwrot && abs(b) > 1.2 && V > 4) this.chybo += 1.6 * dt; // za duży kąt: zaraz się obróci
    }
    this.przec += (((V < 2.6 ? Fx - Fh : this.przecU) || 0) - this.przec) * (1 - exp(-dt * 14));
    // Jazda bokiem ładuje turbo, bez względu na to, czy poślizg zaczął przycisk, gaz na kostce, czy mocne hamowanie w zakręcie.
    b = this.poslizg; if (!D && !leci && V > J.minV && abs(b) > J.wSlizgu && this.buchT <= 0) { this.slizg = { kier: sign(b), lad: 0, stopien: 0, t: 0, naj: 0 }; this.zdarza('slizg'); }
    else if (D) { D.t += dt; const q = abs(b); D.naj = max(D.naj, q); D.lad = clamp(D.lad + J.laduje * dt * clamp(V / 9) * clamp(q / 0.3, 0.2, 1.25)); const st = J.progi.filter((p) => D.lad >= p).length; if (st > D.stopien) { D.stopien = st; this.zdarza('stopien', { st }); } if (q < J.wSlizgu * 0.55 && !zrywa || V < 3.2 || sign(b) !== D.kier && q > 0.1) this.koniecSlizgu(!!(D.stopien && V > 3.2)); }
    if (D && !zrywa && this.zerwal && abs(b) > 0.5) { this.chybo += (abs(b) - 0.4) * 0.6; this.pochylV -= D.kier * 2.2 * abs(b); this.zdarza('szarpie', { b }); } this.zerwal = zrywa; // puszczony przy dużym kącie tył łapie chwyt gwałtownie i szarpie
    // Chybotanie: trzymane za długo turbo, buch i nierówna nawierzchnia; puszczenie turbo szybko je uspokaja.
    if (V > J.chyboOd) this.chybo += J.chybo * (V - J.chyboOd) * (1 + 0.5 * abs(this.kier) + 25 * po.drga) * dt * (this.pali ? 1 : 0.4); else if (this.buchT <= 0) this.chybo -= J.chyboSpada * dt; if (ham > 0.95 && abs(this.lez) > 0.45 && V > 7) this.chybo += 0.9 * dt; /* pełny hamulec w głębokim położeniu */ this.chybo = max(0, this.chybo); if (this.chybo >= 1) return this.wywroc('chybot');
    this.drga = sin(this.t * 31) * this.chybo * 0.5; this.ang = wrap(this.ang + (V < 2.6 || v < 0 ? 0 : this.omega) * dt + this.drga * 0.5 * dt); this.pochyl = this.lez + this.drga * 0.28;
    // Ruch i ściany
    const dx = cos(this.tor) * this.v * dt, dz = sin(this.tor) * this.v * dt; this.przesun(dx, dz, true); if (this.lezyT > 0) return; this.droga += V * dt;
    const g = this.poziom(this.x, this.z); if (leci || this.y > g + 0.05) { this.wPowietrzu += dt; this.vy -= J.g * dt; this.y += this.vy * dt; if (this.y <= g) { const moc = -this.vy; this.y = g; this.vy = 0; this.przod[1] -= moc * 0.32; this.tyl[1] -= moc * 0.36; if (this.wPowietrzu > 0.25) this.zdarza('laduje', { moc, t: this.wPowietrzu }); this.wPowietrzu = 0; } }
    else { if (g > this.y + 0.004 && V > 5) this.wspina = ((g - this.y) / (V * dt)) * V; else if (g < this.y - 0.004 && this.wspina > 0.8) { this.vy = min(5.2, this.wspina * 1.15); this.y += 0.04; this.wspina = 0; this.zdarza('wyskok'); return; } else this.wspina = 0; this.y = g; this.wPowietrzu = 0; }
    // Krawężnik: krótkie szarpnięcie przy zmianie jezdni na chodnik
    const dr = !!DROGA[this.grunt] || tr > 0; if (this.naDrodze !== undefined && dr !== this.naDrodze && !leci && V > 3) { this.podskok = 1; this.chybo += 0.025; this.przod[1] += 0.45; this.kopT = 0.55 / V; this.zdarza('kraweznik', { v: V }); } this.naDrodze = dr; this.podskok = max(0, this.podskok - dt * 5);
  }
  // Dwie sprężyny z amortyzatorami: [wychylenie w m (minus = ugięte), prędkość]. Nierówności przychodzą z drogi, a dociążenie z hamowania, gazu i zakrętu.
  zawieszenie(dt, po, leci) {
    const V = abs(this.v), w = min(V / po.co, 9); this.fala += w * dt; const f = this.fala, szum = (q) => sin(q * 6.283) * 0.6 + sin(q * 10.7 + 1.3) * 0.4, A = leci ? 0 : po.drga * clamp(V / 5), cel = this.przec * 0.0045, wgniata = -abs(this.bok) * 0.0016;
    if (this.kopT > 0 && (this.kopT -= dt) <= 0) this.tyl[1] += 0.5; // krawężnik: najpierw przednie koło, chwilę później tylne
    for (const [k, na] of [[this.przod, cel + wgniata + A * szum(f)], [this.tyl, -cel + wgniata + A * szum(f - 1.02 / po.co)]]) { k[1] += (J.sprezyna * J.sprezyna * ((leci ? 0.03 : na) - k[0]) - 2 * J.amortyzator * J.sprezyna * k[1]) * dt; k[0] = clamp(k[0] + k[1] * dt, -0.09, 0.05); }
    this.trzesie += (clamp(A * w * 14) - this.trzesie) * (1 - exp(-dt * 8));
  }
  odSlupka() {
    const c = cos(this.tor), s = sin(this.tor), i = Math.floor(this.x / 4), j = Math.floor(this.z / 4), dal = this.v * 0.6; let best = dal, w = 0;
    for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) for (const q of this.siatka.get((i + a) * 4099 + j + b) ?? []) { const dx = q[0] - this.x, dz = q[1] - this.z, u = dx * c + dz * s, bok = -dx * s + dz * c, R = q[2] + J.r + 0.28; if (u > 0 && u < best && abs(bok) < R) { best = u; w = -sign(bok || 1) * J.omija * (1 - abs(bok) / R * 0.6) * (1 - 0.4 * u / dal); } } return w;
  }
  koniecSlizgu(daj) { const D = this.slizg; this.slizg = null; if (D && daj) { this.dodajTurbo(J.daje[D.stopien - 1]); this.v = min(this.v + 0.6 * D.stopien, max(this.v, J.Vturbo)); this.zdarza('oddaje', { st: D.stopien }); } else this.zdarza('koniecSlizgu'); }
  // Przesuwa i sprawdza, czy uderzenie było na tyle mocne, żeby się przewrócić; lekkie tylko ociera.
  przesun(dx, dz, mocne) {
    const X = this.x + dx, Z = this.z + dz, p = { x: this.x, z: this.z }, d = hypot(dx, dz); this.W.move(p, dx, dz, this.y, J.r, J.h, 0.24); let nx = p.x - X, nz = p.z - Z; const i = Math.floor(p.x / 4), j = Math.floor(p.z / 4);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const s of this.siatka.get((i + a) * 4099 + j + b) ?? []) { const ex = p.x - s[0], ez = p.z - s[1], e = hypot(ex, ez), R = s[2] + J.r * 0.72; if (e < R && e > 1e-4) { const k = (R - e) / e; p.x += ex * k; p.z += ez * k; nx += ex * k; nz += ez * k; } }
    this.x = p.x; this.z = p.z; const n = hypot(nx, nz); if (!mocne || n < 1e-5 || d < 1e-6) return; const ux = nx / n, uz = nz / n, sila = max(0, -(dx * ux + dz * uz) / d) * abs(this.v); if (sila < 0.25) return;
    if (sila > J.gleba && this.ochrona <= 0) return this.wywroc('sciana'); if (this.uderzyl <= 0 && sila > 1) { this.zdarza('ociera', { sila }); this.uderzyl = 0.3; } this.v *= max(0, 1 - (sila / max(1, abs(this.v))) * 0.55); this.chybo += min(0.12, sila * 0.02); if (this.slizg) this.koniecSlizgu(false);
    const tx = cos(this.tor) - ux * (cos(this.tor) * ux + sin(this.tor) * uz), tz = sin(this.tor) - uz * (cos(this.tor) * ux + sin(this.tor) * uz); if (this.v > 0 && hypot(tx, tz) > 0.15) { const na = atan2(tz, tx), q = wrap(na - this.ang); this.ang = wrap(this.ang + clamp(q, -0.09, 0.09)); this.tor = wrap(this.tor + clamp(wrap(na - this.tor), -0.4, 0.4)); }
  }
  // Popchnięcie przez rywala albo rzecz: przesuwa w bok bez gleby.
  tracony(nx, nz, sila) { this.W.move(this, nx * sila * 0.05, nz * sila * 0.05, this.y, J.r, J.h, 0.24); this.chybo += 0.05 * sila; this.tor = wrap(this.tor + clamp((-sin(this.tor) * nx + cos(this.tor) * nz) * 0.05 * sila, -0.2, 0.2)); }
  wywroc(powod) { if (this.lezyT > 0 || this.ochrona > 0) return false; this.lezyT = J.lezy; this.slizg = null; this.pali = false; this.chybo = 0; this.buchT = 0; this.vy = 0; this.glebaKier = this.pochyl >= 0 ? 1 : -1; this.zdarza('gleba', { powod, v: this.v }); this.v = min(abs(this.v), 9) * (powod === 'sciana' ? 0.25 : 0.7); return true; }
  podnies(q) { const { t, turbo, buchy, droga } = this; this.staw(q.x, q.z, q.ang); Object.assign(this, { t, turbo, buchy, droga, ochrona: J.ochrona }); }
}
