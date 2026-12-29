import './misja.css';
import './misja-mariola.css';
// Wskaźniki misji „Człowiek-Ściana”: maska lornetki, znaki na ścianie (płótno), sylwetka z czterema kończynami, notatki z piętra, droga BTN-a za plecami Zenona, pościg za wózkiem i karta wyniku. Nie zna three.js ani zasad; prowadzi je src/misje/mariola/mariola.js.
const CIALO = { LR: 'M100 66 L64 60 L46 28', PR: 'M100 66 L136 60 L154 28', LN: 'M96 112 L70 134 L64 172', PN: 'M104 112 L130 134 L136 172' }, NAPIS = { LR: [30, 22], PR: [170, 22], LN: [36, 176], PN: [164, 176] };
const czerwien = (k) => { const a = [233, 233, 238], b = [255, 69, 58]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join()})`; };
export class EkranMariola {
  constructor(root) {
    this.root = root; const e = (this.el = document.createElement('div')); e.className = 'misja mariola'; e.hidden = true;
    e.innerHTML = `<div class="zmeczenie"></div><canvas hidden></canvas><div class="lornetka" hidden></div><div class="cialo" hidden><svg viewBox="0 0 200 190" aria-hidden="true"><circle cx="100" cy="34" r="17" fill="#e9e9ee"/><path d="M100 62 L100 110" style="stroke-width:30"/>${Object.entries(CIALO).map(([k, d]) => `<path data-k="${k}" d="${d}"/>`).join('')}${Object.entries(NAPIS).map(([k, [x, y]]) => `<text data-t="${k}" x="${x}" y="${y}"></text>`).join('')}${[['LR', 4], ['PR', 188]].map(([k, x]) => `<rect x="${x}" y="46" width="9" height="92" rx="4.5" fill="#ffffff2e"/><rect data-s="${k}" x="${x}" y="46" width="9" height="92" rx="4.5"/>`).join('')}</svg><p></p></div><div class="zegar" hidden></div><div class="rada" hidden></div><div class="notatki" hidden></div><div class="szpara" hidden></div><canvas class="czujnosc" hidden></canvas><div class="celownik" hidden></div><div class="tu-co" hidden></div><div class="oko" role="status" hidden></div><div class="tor" hidden></div><div class="zenon" role="status" hidden></div><div class="poscig" hidden><i class="on"></i><i></i><b></b></div><div class="wychyl" hidden><i></i></div><div class="krzyk" hidden></div><div class="wynik" role="status" hidden></div>`;
    root.prepend(e); const $ = (s) => e.querySelector(s); Object.assign(this, { plotno: $('canvas'), maska: $('.lornetka'), cialoEl: $('.cialo'), radaEl: $('.rada'), notatkiEl: $('.notatki'), celownikEl: $('.celownik'), tuEl: $('.tu-co'), okoEl: $('.oko'), zegarEl: $('.zegar'), torEl: $('.tor'), zenonEl: $('.zenon'), poscigEl: $('.poscig'), wychylEl: $('.wychyl'), krzykEl: $('.krzyk'), wynikEl: $('.wynik'), szparaEl: $('.szpara'), czujnoscEl: $('.czujnosc'), czerwone: $('.zmeczenie') }); this.g = this.plotno.getContext('2d');
  }
  pokaz(on) { this.el.hidden = !on; if (!on) { for (const x of this.el.children) if (x !== this.czerwone) x.hidden = true; this.czerwone.style.opacity = 0; } }
  tekst(el, t, klasa) { el.hidden = !t; if (!t) return; if (el.textContent !== t) el.textContent = t; const c = `${el.className.split(' ')[0]} ${klasa ?? ''}`.trim(); if (el.className !== c) el.className = c; }
  zegar(t, k) { this.tekst(this.zegarEl, t, k); }
  // ---------- lornetka ----------
  lornetka(on) { this.maska.hidden = this.plotno.hidden = this.cialoEl.hidden = !on; if (!on) { this.radaEl.hidden = true; this.czerwone.style.opacity = 0; } }
  rada(t, k) { this.tekst(this.radaEl, t, k); }
  // Sylwetka: która kończyna jest wybrana, jak bardzo zmęczone są ręce, jakie są przyciski.
  cialo({ akt, zm, klaw, opis }) { for (const p of this.cialoEl.querySelectorAll('path[data-k]')) { const k = p.dataset.k, z = zm[k] ?? 0; p.classList.toggle('tu', k === akt); p.style.stroke = k === akt && z < 0.6 ? '' : czerwien(Math.min(1, Math.max(0, z - 0.25) / 0.65)); } for (const r of this.cialoEl.querySelectorAll('rect[data-s]')) { const s = Math.max(0.04, 1 - (zm[r.dataset.s] ?? 0)); r.setAttribute('y', (46 + 92 * (1 - s)).toFixed(1)); r.setAttribute('height', (92 * s).toFixed(1)); r.style.fill = s > 0.55 ? '#30d158' : s > 0.28 ? '#ff9f0a' : '#ff453a'; } /* ile siły zostało w ręce */ for (const t of this.cialoEl.querySelectorAll('text')) { const k = t.dataset.t; if (t.textContent !== klaw[k]) t.textContent = klaw[k]; t.classList.toggle('tuT', k === akt); } const p = this.cialoEl.querySelector('p'); if (p.textContent !== opis) p.textContent = opis; }
  zmeczenie(k) { this.czerwone.style.opacity = k.toFixed(3); }
  // znaki: krawędzie w zasięgu [{ x0, y0, x1, y1, k: jak mocno, jak }], koniec: { x, y, trafia, reka }, wskazany: { x, y } od Oskara. Piksele CSS.
  sciana(t, znaki, koniec, wskazany) {
    const d = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, c = this.plotno, g = this.g; if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); const kol = { ok: '#ffffff', mokry: '#5ec8ff', luzny: '#ff9f0a', golab: '#c9b6ff', okno: '#ff453a' }; for (const z of znaki) { g.globalAlpha = 0.85 * z.k; g.lineCap = 'round'; for (const [s, w] of [['#0007', 5], [kol[z.jak], 2.4]]) { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.moveTo(z.x0, z.y0); g.lineTo(z.x1, z.y1); g.stroke(); } } g.globalAlpha = 1;
    if (wskazany) { const r = 17 + 3 * Math.sin(t * 5); g.setLineDash([7, 7]); g.lineDashOffset = -t * 20; for (const [s, w] of [['#0009', 6], ['#30d158', 3.5]]) { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.arc(wskazany.x, wskazany.y, r, 0, 7); g.stroke(); } g.setLineDash([]); }
    if (koniec) { const r = koniec.trafia ? 15 : 11; for (const [s, w] of [['#000b', 7], [koniec.trafia ? '#ffd60a' : '#fff', 4]]) { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.arc(koniec.x, koniec.y, r, 0, 7); g.stroke(); } if (koniec.trafia) { g.fillStyle = '#ffd60a55'; g.fill(); } }
  }
  // ---------- piętro ----------
  notatki(tytul, l = []) { this.notatkiEl.hidden = !tytul; if (!tytul) return; const k = tytul + l.join('|'); if (k === this.byly) return; this.byly = k; const b = document.createElement('b'); b.textContent = tytul; this.notatkiEl.replaceChildren(b, ...l.map((t) => { const p = document.createElement('p'); p.textContent = t; return p; })); }
  celownik(on, t = null) { this.celownikEl.hidden = !on; this.tekst(this.tuEl, on ? t : null); }
  oko(t, k) { this.tekst(this.okoEl, t, k); }
  // ---------- zaplecze ----------
  szpara(on) { this.szparaEl.hidden = !on; }
  // Łuki wokół środka ekranu: z której strony jest strażnik i jak bardzo jest czujny. l = [{ kat (w lewo dodatni), p 0–1, widzi }] albo null.
  czujnosc(l) { const c = this.czujnoscEl; c.hidden = !l; if (!l) return; const d = Math.min(2, devicePixelRatio || 1), S = 300; if (c.width !== S * d) c.width = c.height = S * d; const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, S, S); g.lineCap = 'round'; for (const q of l) { if (q.p < 0.04 && !q.widzi) continue; const a = -Math.PI / 2 - q.kat, r = 118; for (const [s, w, k] of [['#0009', 13, 1], ['#fff5', 7, 1], [q.p > 0.6 ? '#ff453a' : q.p > 0.3 ? '#ff9f0a' : '#ffffff', 7, Math.max(0.04, q.p)]]) { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.arc(S / 2, S / 2, r, a - 0.34 * k, a + 0.34 * k); g.stroke(); } } }
  // ---------- Zenon ----------
  // kryj: miejsca w metrach od lewej, r: gdzie jest BTN, stan: 'slucha' | 'zaraz' | 'patrzy'
  tor(kryj, r, odkryty) { this.torEl.hidden = !kryj; if (!kryj) return; const a = kryj[0], b = kryj.at(-1), x = (v) => `${6 + ((a - v) / (a - b)) * 88}%`; if (!this.torEl.children.length) { for (const [i, v] of kryj.entries()) { const e = document.createElement('i'); e.style.left = x(v); if (i === kryj.length - 1) e.className = 'meta'; this.torEl.append(e); } const e = document.createElement('div'); e.className = 'btn'; this.torEl.append(e); } const e = this.torEl.lastChild; e.style.left = x(r); e.classList.toggle('widac', odkryty); }
  zenon(t, k) { this.tekst(this.zenonEl, t, k); }
  // ---------- wózek ----------
  poscig(on, my = 0, on2 = 0, p = 0) { this.poscigEl.hidden = this.wychylEl.hidden = !on; if (!on) return; this.poscigEl.children[1].style.left = `${my * 96}%`; this.poscigEl.children[0].style.left = `${Math.max(0, on2) * 96}%`; this.wychylEl.firstChild.style.left = `${50 + Math.max(-1, Math.min(1, p)) * 48}%`; }
  krzyk(t) { this.tekst(this.krzykEl, t); }
  // l = [[opis, wartość], …]
  wynik(o) { this.wynikEl.hidden = !o; if (!o) return; const el = (t, x) => { const e = document.createElement(t); e.textContent = x; return e; }, u = document.createElement('ul'); u.append(...o.l.map(([a, b]) => { const li = document.createElement('li'); li.append(el('span', a), el('b', b)); return li; })); this.wynikEl.replaceChildren(el('h2', o.tytul), el('p', o.opis), u, el('strong', o.nagroda)); }
}
