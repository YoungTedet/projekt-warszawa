// Ściana kart: ogromna, wygięta do środka ściana równych kafelków na czarnym tle. Sama geometria, kamera i kafelki; ekrany aplikacji są w apka.js.
// Zasada jak w przykładzie „css3d_periodictable” z three.js (MIT): elementy HTML stoją na walcu, a rusza się tylko jeden wspólny element. Dzięki temu karty są zwykłym HTML-em z rysuj.js, ostrym w każdym powiększeniu.
// Kafelek ma miejsce [kolumna, rząd]. `blok` to karty, wśród których chodzi wybór; stoją razem pośrodku. Pozostałe karty leżą dookoła, przygaszone, a całą resztę ściany zajmują puste kafelki.
import { KARTY } from './dane.js';
const ODSTEP = 1.12, WALEC = 0.66, OKO = 0.95, BAZA = 0.8, NAJ = [0.55, 1.75], KAT = 1.2, BLASK = ['#dfe6f2', '#4aa8ff', '#c07bff', '#ffc926'];
// Pusty kafelek jest obrazkiem z płótna, nie SVG: przeglądarka maluje go wtedy raz, a nie przy każdym nowym kawałku ściany.
const PUSTY = (w, h, p) => {
  const c = document.createElement('canvas'), g = c.getContext('2d'), r = w * 0.07, y = (p - h) / 2; c.width = w; c.height = p; const t = g.createLinearGradient(0, y, 0, y + h); t.addColorStop(0, '#2c2c31'); t.addColorStop(1, '#161619');
  g.beginPath(); g.moveTo(r, y + 0.5); g.arcTo(w - 0.5, y + 0.5, w - 0.5, y + h - 0.5, r); g.arcTo(w - 0.5, y + h - 0.5, 0.5, y + h - 0.5, r); g.arcTo(0.5, y + h - 0.5, 0.5, y + 0.5, r); g.arcTo(0.5, y + 0.5, w - 0.5, y + 0.5, r); g.closePath(); g.fillStyle = t; g.fill(); g.strokeStyle = '#ffffff12'; g.stroke();
  g.translate(w / 2, p / 2); g.strokeStyle = '#ffffff0f'; g.lineWidth = w * 0.02; for (const q of [0.24, 0.07]) { g.beginPath(); g.arc(0, 0, w * q, 0, 7); g.stroke(); } for (const a of [-Math.PI / 2, Math.PI / 6, (Math.PI * 5) / 6]) { g.beginPath(); g.moveTo(Math.cos(a) * w * 0.07, Math.sin(a) * w * 0.07); g.lineTo(Math.cos(a) * w * 0.24, Math.sin(a) * w * 0.24); g.stroke(); } return `url(${c.toDataURL()})`;
};

export class Sciana {
  // html(id): treść kafelka, klasa(id): klasy, jasnosc(id, d, wBloku): krycie kafelka w odległości d od wybranego (d = 0 to on sam).
  constructor(okno, ids, { ruszaj = true, html, klasa, jasnosc }) {
    Object.assign(this, { okno, ruszaj, html, klasa, jasnosc, ids, blok: [], ramka: [0, 0, 0, 0], gdzie: new Map(), kafle: new Map(), wybrany: null, ukryte: new Set() });
    this.cel = { x: 0, y: 0, s: 1, w: 0, dx: 0, dy: 0 }; this.poz = { ...this.cel }; this.v = { x: 0, y: 0, s: 0, w: 0, dx: 0, dy: 0 }; this.patrz = [0, 0]; this.prz = [0, 0]; this.wolna = false; this.zegar = 0;
    const s = (this.el = document.createElement('div')); s.className = 'al-sciana'; okno.append(s); this.pasy = []; this.blask = s.appendChild(document.createElement('i')); this.blask.className = 'al-blask'; this.ramkaW = document.createElement('i'); this.ramkaW.className = 'al-ramka';
    for (const id of ids) { const k = document.createElement('div'); k.className = 'al-k'; k.dataset.id = id; const h = html(id), tr = document.createElement('div'); tr.className = 'al-tr'; tr.innerHTML = h; k.append(tr); s.append(k); this.kafle.set(id, { el: k, tr, html: h, k: '', o: -1, wid: true }); }
  }
  // Wymiary z okna: domyślnie mieści się ok. pięciu rzędów.
  rozmiar() {
    const W = (this.W = this.okno.clientWidth || innerWidth), H = (this.H = this.okno.clientHeight || innerHeight), py = H / 4.75 / BAZA; this.py = py; this.h = py / 1.095; this.w = (this.h * 63) / 88; this.px = this.w * ODSTEP; this.R = Math.max(W, H * 1.2) * WALEC / BAZA; this.oko = Math.max(W, H * 1.2) * OKO; this.dt = this.px / this.R;
    this.okno.style.perspective = `${this.oko.toFixed(0)}px`; const S = this.el.style; S.setProperty('--w', `${this.w.toFixed(2)}px`); S.setProperty('--h', `${this.h.toFixed(2)}px`);
    const ile = Math.min(Math.floor((2 * Math.PI) / this.dt), 2 * Math.ceil(KAT / this.dt) + 1), m = (this.odcinek = Math.ceil(H / 2 / (py * BAZA * NAJ[0])) + 2); this.rzedy = 2 * m; while (this.pasy.length > ile * 2) this.pasy.pop().remove(); while (this.pasy.length < ile * 2) { const p = document.createElement('i'); p.className = 'al-pas'; this.el.prepend(p); this.pasy.push(p); }
    const tlo = PUSTY(Math.round(this.w * 2), Math.round(this.h * 2), Math.round(py * 2)); for (const p of this.pasy) p.style.cssText = `width:${this.w.toFixed(2)}px;height:${(m * py).toFixed(2)}px;background-image:${tlo};background-size:100% ${py.toFixed(3)}px`; this.ci = this.ri = null; for (const p of this.pasy) p.kod = ''; this.rozstaw(false);
  }
  miejsce(c, r, przod = 0) { return `rotateY(${(-c * this.dt).toFixed(4)}rad) translate3d(0,${(r * this.py).toFixed(1)}px,${(przod - this.R).toFixed(1)}px)`; }
  // ---------- układ ----------
  // Ustawia karty na nowo; `rzedow` ogranicza wysokość bloku. Karty jadą po ścianie na nowe miejsca falą od środka.
  uklad(blok, { rzedow = 5, plynnie = true } = {}) {
    this.blok = blok; const n = blok.length, r = n < 4 ? 1 : Math.min(rzedow, Math.max(2, Math.round(Math.sqrt(n / 2.2)))), k = Math.max(1, Math.ceil(n / r)), c0 = -Math.floor((k - 1) / 2), r0 = -Math.floor((r - 1) / 2), zajete = new Set(); this.gdzie.clear(); this.ramka = [c0, r0, c0 + k - 1, r0 + r - 1];
    // Ostatni rząd może być krótszy, więc stoi pośrodku.
    blok.forEach((id, i) => { const rr = Math.floor(i / k), wRz = Math.min(k, n - rr * k), c = c0 + Math.floor((k - wRz) / 2) + (i % k); this.gdzie.set(id, [c, r0 + rr]); });
    for (let c = c0 - 1; c <= c0 + k; c++) for (let q = r0 - 1; q <= r0 + r; q++) zajete.add(`${c},${q}`);
    const reszta = this.ids.filter((id) => !this.gdzie.has(id)); if (reszta.length) { const M = []; for (let c = c0 - 9; c <= c0 + k + 8; c++) for (let q = r0 - 4; q <= r0 + r + 3; q++) if (!zajete.has(`${c},${q}`)) M.push([c, q, Math.hypot((c - c0 - (k - 1) / 2) * 0.62, q - r0 - (r - 1) / 2)]); M.sort((a, b) => a[2] - b[2]); reszta.forEach((id, i) => this.gdzie.set(id, [M[i][0], M[i][1]])); }
    if (!blok.includes(this.wybrany)) this.wybrany = null; this.rozstaw(plynnie); return this;
  }
  rozstaw(plynnie) {
    if (!this.py) return; const ruch = plynnie && this.ruszaj; if (ruch) { this.el.classList.add('uklada'); clearTimeout(this.ukT); this.ukT = setTimeout(() => this.el.classList.remove('uklada'), 1300); } this.ruszone = true;
    for (const [id, K] of this.kafle) { const [c, r] = this.gdzie.get(id) ?? [0, 0], d = Math.hypot(c - this.poz.x, r - this.poz.y); if (ruch) K.el.style.setProperty('--zw', `${Math.min(420, d * 38).toFixed(0)}ms`); K.c = c; K.r = r; K.el.style.transform = this.miejsce(c, r, id === this.wybrany ? this.w * 0.22 : 0); } this.widocznosc(true); this.swiec();
  }
  // Kafelki po zmianie kolekcji albo talii; podmienia tylko to, co się zmieniło.
  odswiez() { for (const [id, K] of this.kafle) { const h = this.html(id); if (h !== K.html) K.tr.innerHTML = K.html = h; } this.swiec(); }
  // Jasność kafelków i światło za wybranym.
  swiec() {
    const w = this.wybrany && this.gdzie.get(this.wybrany), B = (this.wBloku = new Set(this.blok));
    for (const [id, K] of this.kafle) { const d = w ? Math.hypot(K.c - w[0], K.r - w[1]) : Infinity, o = this.ukryte.has(id) ? 0 : this.jasnosc(id, id === this.wybrany ? 0 : d, B.has(id)), k = `al-k ${this.klasa(id)}${id === this.wybrany ? ' tu' : ''}${B.has(id) ? '' : ' al-poza'}`; if (K.o !== o && (Math.abs(K.o - o) > 0.03 || id === this.wybrany || !o)) K.tr.style.opacity = K.o = o; if (K.k !== k) K.el.className = K.k = k; }
    const b = this.blask.style; if (w) { b.transform = this.miejsce(w[0], w[1], -this.w * 0.3); b.setProperty('--blask', BLASK[KARTY[this.wybrany].r]); } const jest = !!w && !this.ukryte.has(this.wybrany); b.opacity = jest ? 1 : 0; const R = this.ramkaW, K = jest ? this.kafle.get(this.wybrany) : null; if (!K) R.remove(); else if (R.parentNode !== K.el) { R.style.setProperty('--sw', BLASK[KARTY[this.wybrany].r]); K.el.append(R); }
  }
  // ---------- wybór ----------
  wybierz(id, { kamera = true } = {}) {
    const byl = this.wybrany; if (id !== byl) { this.wybrany = id; for (const x of [byl, id]) { const K = this.kafle.get(x); if (K) K.el.style.transform = this.miejsce(K.c, K.r, x === id ? this.w * 0.22 : 0); } this.swiec(); }
    if (kamera && id) { const [c, r] = this.gdzie.get(id); this.cel.x = c; this.cel.y = r; this.wolna = false; } return id !== byl;
  }
  // Środek bloku, gdy nic nie jest wybrane.
  naSrodek() { const [a, b, c, d] = this.ramka; this.cel.x = (a + c) / 2; this.cel.y = (b + d) / 2; this.wolna = false; }
  // Najbliższa karta bloku w danym kierunku; na brzegu ściana tylko lekko się ugina.
  krok(dx, dy) {
    if (!this.wybrany) return this.najblizsza(this.cel.x, this.cel.y); const [c, r] = this.gdzie.get(this.wybrany); let naj = null, ile = Infinity;
    for (const id of this.blok) { if (id === this.wybrany) continue; const [x, y] = this.gdzie.get(id), g = dx ? (x - c) * dx : (y - r) * dy, b = Math.abs(dx ? y - r : x - c); if (g <= 0) continue; const k = g + b * (dx ? 6 : 2.5); if (k < ile) { ile = k; naj = id; } } if (!naj) { this.v.x += dx * 2.4; this.v.y += dy * 2.4; } return naj;
  }
  najblizsza(x, y) { let naj = null, ile = Infinity; for (const id of this.blok) { const [c, r] = this.gdzie.get(id), d = (c - x) ** 2 + ((r - y) * 1.3) ** 2; if (d < ile) { ile = d; naj = id; } } return naj; }
  // Płynny ruch gałką albo myszą: kamera jedzie swobodnie, wybór idzie za nią. Zwraca kartę najbliżej środka.
  plyn(dx, dy) { const [a, b, c, d] = this.ramka; this.wolna = true; this.cel.x = Math.min(c + 0.4, Math.max(a - 0.4, this.cel.x + dx)); this.cel.y = Math.min(d + 0.4, Math.max(b - 0.4, this.cel.y + dy)); return this.najblizsza(this.cel.x, this.cel.y); }
  ciagnij(px, py) { const s = this.poz.s * BAZA; return this.plyn(-px / (this.px * s), -py / (this.py * s)); }
  // Puszczenie: wybrana karta wraca na sam środek.
  pusc() { if (this.wolna && this.wybrany) this.wybierz(this.wybrany); }
  zoom(k) { this.cel.s = Math.min(NAJ[1], Math.max(NAJ[0], this.cel.s * k)); }
  // Odsunięcie całej ściany w tył (0–1) i na bok, w pikselach: miejsce na dużą kartę, paczki albo talie.
  cofnij(w, dx = 0, dy = 0) { Object.assign(this.cel, { w, dx, dy }); }
  // ---------- klatka ----------
  klatka(dt) {
    this.zegar += dt; const P = this.poz, C = this.cel, V = this.v; dt = Math.min(dt, 0.034); let rusza = this.ruszone; this.ruszone = false;
    for (const k in P) { const s = k === 's' || k === 'w' ? 70 : 95, e = k === 'dx' || k === 'dy' ? 0.05 : 0.0004; if (Math.abs(C[k] - P[k]) < e && Math.abs(V[k]) < e) { if (P[k] !== C[k]) { P[k] = C[k]; rusza = true; } V[k] = 0; continue; } if (!this.ruszaj) { P[k] = C[k]; rusza = true; continue; } for (let i = 0; i < 2; i++) { V[k] += ((C[k] - P[k]) * s - V[k] * 2 * Math.sqrt(s) * 0.92) * (dt / 2); P[k] += V[k] * (dt / 2); } rusza = true; }
    const t = this.zegar, q = this.ruszaj ? [this.patrz[0] * 5 + 1.1 * Math.sin(t * 0.31) - V.x * 0.55, this.patrz[1] * 3.4 + 0.8 * Math.cos(t * 0.23) + V.y * 0.5] : [0, 0]; for (const i of [0, 1]) { const d = (Math.max(-9, Math.min(9, q[i])) - this.prz[i]) * Math.min(1, dt * 5); if (Math.abs(d) > 0.0008) { this.prz[i] += d; rusza = true; } } if (!rusza) return;
    const s = BAZA * P.s, z = this.oko * (1 - 1 / s) - P.w * this.oko * 0.42; this.el.style.transform = `translate3d(${P.dx.toFixed(1)}px,${P.dy.toFixed(1)}px,${z.toFixed(1)}px) rotateX(${(-this.prz[1]).toFixed(3)}deg) rotateY(${this.prz[0].toFixed(3)}deg) translateZ(${this.R.toFixed(1)}px) rotateY(${(P.x * this.dt).toFixed(5)}rad) translateY(${(-P.y * this.py).toFixed(2)}px)`; this.widocznosc();
  }
  // Pusta ściana to pasy (dwa odcinki na kolumnę, żeby żaden nie przekroczył 2048 px, bo większe Safari maluje po kawałku w trakcie ruchu). Pas, który wyjechał za ekran, wraca z drugiej strony, a reszta stoi. Karty za plecami i daleko poza ekranem nie są rysowane.
  widocznosc(zawsze = false) {
    const c = Math.round(this.poz.x), r = Math.round(this.poz.y); if (!zawsze && c === this.ci && r === this.ri) return; const n = this.pasy.length / 2, pol = Math.floor((n - 1) / 2), m = this.odcinek;
    if (c !== this.ci || r !== this.ri) this.pasy.forEach((p, i) => { const k = Math.floor(i / 2), kol = c - pol + ((((k - c + pol) % n) + n) % n), rz = r + (i % 2 ? (m + 1) / 2 : (1 - m) / 2), kod = `${kol},${rz}`; if (p.kod !== kod) { p.kod = kod; p.style.transform = this.miejsce(kol, rz, -5); } }); this.ci = c; this.ri = r; const mr = this.rzedy / 2 + 1;
    for (const K of this.kafle.values()) { const w = Math.abs(K.c - c) * this.dt < KAT + 0.1 && Math.abs(K.r - r) < mr; if (w !== K.wid) { K.wid = w; K.el.style.visibility = w ? '' : 'hidden'; } }
  }
  kafel(id) { return this.kafle.get(id)?.el ?? null; }
  ukryj(id, on = true) { if (on) this.ukryte.add(id); else this.ukryte.delete(id); this.swiec(); }
  // Fala od wybranego miejsca: wejście („wejscie”) albo błysk po ładnej karcie.
  fala(id = null, { wejscie = false } = {}) {
    if (!this.ruszaj) return; const [c0, r0] = id ? this.gdzie.get(id) : [this.cel.x, this.cel.y];
    for (const K of this.kafle.values()) { if (!K.wid || !K.o) continue; const d = Math.hypot(K.c - c0, K.r - r0), T = this.miejsce(K.c, K.r, 0); if (wejscie) K.el.animate([{ opacity: 0, transform: this.miejsce(c0 + (K.c - c0) * 1.35, r0 + (K.r - r0) * 1.35, this.w * 2.4) }, { opacity: 1, transform: K.el.style.transform }], { duration: 760, delay: 60 + d * 55, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' }); else if (d > 0.1) { const czas = { duration: 620, delay: d * 60, easing: 'ease-in-out' }; K.el.animate([{ transform: T }, { transform: this.miejsce(K.c, K.r, this.w * 0.42 / (1 + d * 0.3)), offset: 0.35 }, { transform: T }], czas); K.tr.animate([{ opacity: K.o }, { opacity: Math.min(1, K.o + 0.45), offset: 0.35 }, { opacity: K.o }], czas); } }
  }
}
