// Jazda dużą hulajnogą: gaz, hamulec, kładzenie się w zakręt, poślizg tyłu ładujący turbo, tunel za rywalem, chybotanie kierownicy przy pełnej prędkości, podskok, buch z e-papierosa i gleba.
// Bez three.js: tej samej fizyki używa test (scripts/misja-wyscig-test.mjs). Szukałem gotowej: silniki pojazdów (Rapier, cannon-es, Bullet) wymagają drugiej kopii miasta, a gotowe wyścigi w three.js mają auta na płaskim torze, więc jest własna i korzysta z CollisionWorld.
const { sin, cos, atan, atan2, hypot, min, max, abs, sign, exp, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), wrap = (a) => atan2(sin(a), cos(a));
export const KMH = 3.6;
// Wszystkie progi w jednym miejscu.
export const J = {
  r: 0.33, h: 1.6, V: 12.4, Vturbo: 13.95, Vtrawa: 7.2, // m/s: 44,6 km/h na gazie, 50 km/h na turbo
  gaz: 5.2, hamulec: 9.5, opor: 0.9, wstecz: 1.6, skret: 2.5, trzyma: 8.2, slizg: 13.4, // skret: najmniejszy promień na sekundę; trzyma i slizg: największe przyspieszenie boczne w m/s²
  katMax: 0.62, laduje: 0.42, progi: [0.18, 0.45, 0.8], daje: [0.14, 0.3, 0.52], minV: 5, // poślizg: kąt, tempo i ile turbo oddaje po puszczeniu
  spala: 0.3, tunel: [2, 11, 1.5], tunelDaje: 0.13, styk: 0.1, // turbo na sekundę; tunel: od i do ilu metrów za rywalem i jak szeroko; styk: za przejazd tuż obok kogoś
  chyboOd: 12.9, chybo: 0.23, chyboSpada: 0.75, // od jakiej prędkości kierownica zaczyna latać i jak szybko
  skok: 3.3, g: 9.6, gleba: 6.2, omija: 1.15, lezy: 1.75, ochrona: 1.6,
};
// Buch z e-papierosa: zmiany działania tylko tutaj. Trzeci buch włącza fazę (halucynacje).
export const BUCH = { trwa: 1.05, przerwa: 2.2, skret: 0.62, chybo: 0.2, turbo: 0.2, chmura: 2.5, zyje: 6.5, zwalnia: 0.66, naIle: 2.1, doFazy: 3, faza: 8.5, opoznia: 0.16, plywa: 0.34 };
const TARCIE = { trawa: 1, ziemia: 0.7 }, DROGA = { asfalt: 1, szyna: 1 };

export class Jazda {
  // swiat: CollisionWorld; places: Places; slupki: [[x, z, r], …]; rampy: [{ x, z, ang, L, w, h }]; zdarza(co, dane)
  constructor(swiat, places, slupki = [], zdarza = () => {}) { this.W = swiat; this.P = places; this.zdarza = zdarza; this.rampy = []; this.siatka = new Map(); for (const s of slupki) { const k = this.pole(s[0], s[1]); if (!this.siatka.has(k)) this.siatka.set(k, []); this.siatka.get(k).push(s); } this.staw(0, 0, 0); }
  pole(x, z) { return Math.floor(x / 4) * 4099 + Math.floor(z / 4); }
  staw(x, z, ang) { Object.assign(this, { x, z, ang, tor: ang, v: 0, y: 0, vy: 0, omega: 0, kier: 0, pochyl: 0, turbo: 0.25, pali: false, slizg: null, chybo: 0, faza: 0, buchT: 0, buchPo: 0, buchy: 0, lezyT: 0, ochrona: 0, tunel: 0, grunt: 'plyty', podskok: 0, t: 0, hist: [], wPowietrzu: 0, gazT: 0, droga: 0, uderzyl: 0 }); return this; }
  get lezy() { return this.lezyT > 0; }
  get poslizg() { return wrap(this.ang - this.tor); }
  dodajTurbo(n) { this.turbo = clamp(this.turbo + n); }
  poziom(x, z) { let y = max(0, this.W.floor(x, z, this.y, 0.3)); for (const r of this.rampy) { const c = cos(r.ang), s = sin(r.ang), u = (x - r.x) * c + (z - r.z) * s, w = -(x - r.x) * s + (z - r.z) * c; if (u > 0 && u < r.L && abs(w) < r.w / 2) y = max(y, r.h * (u / r.L)); } return y; }
  // we: { gaz 0–1, ham 0–1, sk −1…1 (w prawo), slizg, turbo, skok, buch }; rywal: { x, z, ang } albo null.
  krok(dt, we, rywal = null) {
    const n = max(1, Math.ceil(dt / 0.0085)); for (let i = 0; i < n; i++) this.podkrok(dt / n, i ? { ...we, skok: false, buch: false } : we, rywal);
  }
  podkrok(dt, we, rywal) {
    this.t += dt; this.ochrona = max(0, this.ochrona - dt); this.uderzyl = max(0, this.uderzyl - dt); if (this.lezyT > 0) { this.v *= exp(-dt * 2.6); this.przesun(cos(this.tor) * this.v * dt, sin(this.tor) * this.v * dt, false); this.y = max(0, this.y - 3 * dt); this.lezyT -= dt; if (this.lezyT <= 0) { this.lezyT = 0; this.v = 0; this.zdarza('wstaje'); } return; }
    // Buch i faza
    this.buchPo = max(0, this.buchPo - dt); if (we.buch && this.buchT <= 0 && this.buchPo <= 0) { this.buchT = BUCH.trwa; this.buchPo = BUCH.trwa + BUCH.przerwa; this.zdarza('zaciaga'); }
    if (this.buchT > 0) { this.buchT -= dt; this.chybo += (BUCH.chybo / BUCH.trwa) * dt; if (this.buchT <= 0) { this.buchT = 0; this.buchy++; this.dodajTurbo(BUCH.turbo); this.zdarza('buch', { nr: this.buchy }); if (this.buchy >= BUCH.doFazy) { this.buchy = 0; this.faza = BUCH.faza; this.zdarza('faza'); } } }
    if (this.faza > 0 && (this.faza = max(0, this.faza - dt)) === 0) this.zdarza('trzezwy');
    const F = clamp(this.faza / 1.2) * clamp((BUCH.faza - this.faza) / 0.8); let chce = clamp(we.sk, -1, 1); if (F > 0) { this.pam = (this.pam ?? 0) + (chce - (this.pam ?? 0)) * (1 - exp(-dt / BUCH.opoznia)); chce = clamp(chce + (this.pam - chce) * F + F * BUCH.plywa * sin(this.t * 1.9) * (0.6 + 0.4 * sin(this.t * 0.83)), -1, 1); } else this.pam = chce; if (this.buchT > 0) chce *= BUCH.skret;
    this.kier += (chce - this.kier) * (1 - exp(-dt * (abs(chce) < abs(this.kier) ? 13 : 8.5)));
    const nizej = this.poziom(this.x, this.z), leci = this.y > nizej + 0.03 || this.vy > 0; this.grunt = this.y > 0.12 ? 'plyty' : this.P.at(this.x, this.z); const tr = TARCIE[this.grunt] ?? 0, v = this.v;
    // Tunel za rywalem
    if (rywal) { const c = cos(rywal.ang), s = sin(rywal.ang), u = -((this.x - rywal.x) * c + (this.z - rywal.z) * s), w = abs(-(this.x - rywal.x) * s + (this.z - rywal.z) * c), jest = u > J.tunel[0] && u < J.tunel[1] && w < J.tunel[2] && v > 7; this.tunel = clamp(this.tunel + (jest ? 2.2 : -2.5) * dt); if (this.tunel > 0.5) this.dodajTurbo(J.tunelDaje * dt); } else this.tunel = 0;
    // Turbo, dopóki trzymasz przycisk
    const palil = this.pali; this.pali = !!we.turbo && this.turbo > (palil ? 0 : 0.06) && !this.slizg; if (this.pali) { this.turbo = max(0, this.turbo - J.spala * dt); if (!palil) this.zdarza('turbo'); }
    const top = (this.pali ? J.Vturbo : J.V + 0.55 * this.tunel) * (1 - tr) + J.Vtrawa * tr;
    if (!leci) {
      const g = this.pali ? max(1, we.gaz) : we.gaz; if (g > 0.03) { if (v < top * g + 0.02) this.v += J.gaz * (this.pali ? 1.75 : 1) * g * max(0.06, 1 - (v / (top * 1.02)) ** 3) * dt; else this.v -= min(v - top * g, (1.2 + 5 * tr) * dt); } else this.v -= sign(v) * min(abs(v), J.opor * dt);
      if (we.ham > 0.05 && !this.slizg) { if (v > 0.15) this.v = max(0, v - J.hamulec * we.ham * dt); else if (g < 0.05) this.v = max(-J.wstecz, v - 2.5 * we.ham * dt); }
      if (we.skok) { this.vy = J.skok; this.y += 0.035; this.zdarza('hop'); }
    }
    // Skręt i poślizg: dopóki tył jedzie bokiem, hulajnoga skręca mocniej, niż pozwala przyczepność, a turbo się ładuje.
    const V = abs(this.v); if (we.slizg && !this.slizg && !leci && V > J.minV && abs(this.kier) > 0.3 && this.buchT <= 0) { this.slizg = { kier: sign(this.kier), lad: 0, stopien: 0, t: 0 }; this.zdarza('slizg'); }
    const D = this.slizg; if (D) {
      D.t += dt; const b = this.poslizg * D.kier, zgodnie = this.kier * D.kier; D.lad = clamp(D.lad + J.laduje * dt * clamp(V / 9) * clamp(b / 0.3, 0.2, 1)); const st = J.progi.filter((p) => D.lad >= p).length; if (st > D.stopien) { D.stopien = st; this.zdarza('stopien', { st }); }
      const chceB = J.katMax * (0.55 + 0.45 * zgodnie); this.omega = D.kier * clamp((chceB - b) * 5.5 + J.slizg / max(V, 5) * (0.72 + 0.34 * zgodnie), 0, 3.4); this.v -= sign(this.v) * (0.5 + 1.1 * max(0, b)) * dt; if (we.gaz < 0.2) this.v -= 1.5 * dt;
      if (!we.slizg || V < 3.6 || leci && D.t > 0.2) this.koniecSlizgu(!!(D.stopien && V > 3.6));
    } else this.omega = this.kier * (leci ? 0.35 : 1) * min(V / J.skret + (V < 1.5 ? 0.25 * V : 0), (J.trzyma * (1 - 0.35 * tr)) / max(V, 0.1)) * (this.v < 0 ? -1 : 1);
    if (!leci && this.v > 5) this.omega += this.odSlupka(); // słupek tuż obok toru: hulajnoga sama lekko go omija, prosto w niego i tak się wjedzie
    // Chybotanie: trzymane za długo turbo, buch i nierówna nawierzchnia; puszczenie turbo szybko je uspokaja.
    if (V > J.chyboOd) this.chybo += J.chybo * (V - J.chyboOd) * (1 + 0.5 * abs(this.kier)) * dt * (this.pali ? 1 : 0.4); else if (this.buchT <= 0) this.chybo -= J.chyboSpada * dt; this.chybo = max(0, this.chybo); if (this.chybo >= 1) return this.wywroc('chybot');
    this.drga = sin(this.t * 31) * this.chybo * 0.5; this.ang = wrap(this.ang + (this.omega + this.drga * 0.9) * dt);
    const luka = wrap(this.ang - this.tor), tempo = D ? J.slizg / max(V, 4) : leci ? 0 : 40; this.tor = wrap(this.tor + clamp(luka, -tempo * dt, tempo * dt)); if (!D && !leci && V > 0.5 && abs(luka) > 0.02) this.v *= 1 - min(0.5, abs(luka)) * dt;
    this.pochyl += (clamp(atan((V * this.omega) / 9.81) * 0.8, -0.62, 0.62) + this.drga * 0.28 - this.pochyl) * (1 - exp(-dt * 9));
    // Ruch i ściany
    const dx = cos(this.tor) * this.v * dt, dz = sin(this.tor) * this.v * dt; this.przesun(dx, dz, true); if (this.lezyT > 0) return; this.droga += V * dt;
    const g = this.poziom(this.x, this.z); if (leci || this.y > g + 0.05) { this.wPowietrzu += dt; this.vy -= J.g * dt; this.y += this.vy * dt; if (this.y <= g) { const moc = -this.vy; this.y = g; this.vy = 0; if (this.wPowietrzu > 0.25) this.zdarza('laduje', { moc, t: this.wPowietrzu }); this.wPowietrzu = 0; } }
    else { if (g > this.y + 0.004 && V > 5) this.wspina = ((g - this.y) / (V * dt)) * V; else if (g < this.y - 0.004 && this.wspina > 0.8) { this.vy = min(5.2, this.wspina * 1.15); this.y += 0.04; this.wspina = 0; this.zdarza('wyskok'); return; } else this.wspina = 0; this.y = g; this.wPowietrzu = 0; }
    // Krawężnik: krótkie szarpnięcie przy zmianie jezdni na chodnik
    const dr = !!DROGA[this.grunt] || tr > 0; if (this.naDrodze !== undefined && dr !== this.naDrodze && !leci && V > 3) { this.podskok = 1; this.chybo += 0.025; this.zdarza('kraweznik', { v: V }); } this.naDrodze = dr; this.podskok = max(0, this.podskok - dt * 5);
  }
  odSlupka() {
    const c = cos(this.tor), s = sin(this.tor), i = Math.floor(this.x / 4), j = Math.floor(this.z / 4), dal = this.v * 0.6; let best = dal, w = 0;
    for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) for (const q of this.siatka.get((i + a) * 4099 + j + b) ?? []) { const dx = q[0] - this.x, dz = q[1] - this.z, u = dx * c + dz * s, bok = -dx * s + dz * c, R = q[2] + J.r + 0.28; if (u > 0 && u < best && abs(bok) < R) { best = u; w = -sign(bok || 1) * J.omija * (1 - abs(bok) / R * 0.6) * (1 - 0.4 * u / dal); } } return w;
  }
  koniecSlizgu(daj) { const D = this.slizg; this.slizg = null; if (D && daj) { this.dodajTurbo(J.daje[D.stopien - 1]); this.v = min(this.v + 0.6 * D.stopien, J.Vturbo); this.zdarza('oddaje', { st: D.stopien }); } else this.zdarza('koniecSlizgu'); this.omega *= 0.4; }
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
