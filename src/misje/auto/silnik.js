// Naprawa silnika: które rzeczy da się wskazać, co się z nimi dzieje po naciśnięciu i jak się poruszają. Kolejność kroków i czasy: zagadka.js, geometria: modele.js, teksty: kwestie.js.
// Klasa nie zna klawiszy ani ekranu: dostaje { wcisnal, trzyma } i oddaje zdarzenia, więc całą naprawę przechodzi też bot w scripts/misja-auto-test.mjs.
import * as THREE from 'three';
import { mat } from '../../world/przedmioty.js';
import { paint, turned } from '../../world/parts.js';
import { CZAS, ZIELONE, kroki } from './zagadka.js';
import { GDZIE_FILTR, klucz, rzeczy, siatka, tlo, waz, wazRyska, zlacz } from './modele.js';

const { min, max, sin, hypot, PI } = Math, gladko = (k) => k * k * (3 - 2 * k), dodaj = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), miedzy = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), V = (p) => new THREE.Vector3(...p), GORA = new THREE.Vector3(0, 1, 0);
export const TACKA = { p: [1.17, 0.872, -0.7], krok: 0.062 }, POD_FILTREM = new Set(['krociec', 'obejma', 'waz', 'wtyczka', 'wezyk', 'sruba0', 'sruba1', 'sruba2', 'swieca', 'bagnet']); // odłożone drobiazgi leżą na lewym błotniku, przy graczu; tego spod filtra nie widać, dopóki filtr leży na silniku
const butelka = () => zlacz([paint(turned([[0, 0], [0.045, 0], [0.05, 0.008], [0.05, 0.15], [0.02, 0.19], [0.016, 0.215], [0, 0.215]], 24), ...mat('plastik', '#d9d8cf')), paint(turned([[0.0505, 0.03], [0.0505, 0.12]], 24), ...mat('papier', '#2f9a57'))]);

export class Silnik {
  constructor(cel, lakier) {
    this.cel = cel; this.root = new THREE.Group(); this.root.name = 'silnik Łaty'; this.R = rzeczy(cel); this.kroki = kroki(cel); this.nr = 0; this.zrobione = new Set(); this.stan = {}; this.M = {}; this.ruchy = []; this.pasek = null; this.odlozone = 0;
    this.root.add(siatka(tlo(lakier), 'komora silnika'), (this.wazR = siatka(wazRyska(), 'wąż Ryśka')));
    for (const [id, q] of Object.entries(this.R)) { this.stan[id] = { na: true, p: [...q.p], k: 0 }; if (!q.g) continue; const m = siatka(q.g, id); m.position.set(...q.p); this.root.add(m); this.M[id] = m; }
    this.M.waz = siatka(waz(this.R.waz.trasa, this.R.waz.zdjety, 0), 'waz'); this.root.add(this.M.waz); this.nowy = siatka(this.R.krociec.nowa, 'nowy króciec'); this.nowy.visible = false; this.klucz = siatka(klucz(), 'klucz'); this.klucz.visible = false; this.but = siatka(butelka(), 'płyn'); this.but.visible = false; this.root.add(this.nowy, this.klucz, this.but);
  }
  get krokT() { return this.kroki[this.nr] ?? null; }
  get koniec() { return this.nr >= this.kroki.length; }
  get filtrZdjety() { return !this.stan.filtr.na; }
  // Rzeczy do wskazania w tej chwili: [id, punkt w osiach auta].
  lista() {
    const K = this.krokT, l = []; if (!K) return l;
    for (const [id, q] of Object.entries(this.R)) {
      const s = this.stan[id]; if (!this.filtrZdjety && POD_FILTREM.has(id)) continue; if (id === 'motylek' && !s.na && K.id !== 'motylek2') continue; if (id.startsWith('sruba') && !s.na && K.id !== 'sruby2') continue; if (id === 'krociec' && !s.na && K.id !== 'nowy') continue;
      l.push([id, id === 'waz' || id === 'obejma' ? this.koniecWeza(id) : id === 'filtr' || id === 'wtyczka' || id === 'wezyk' ? s.p : q.p]);
    }
    return l;
  }
  koniecWeza(id) { const k = this.stan.waz.k, w = this.R.waz; return id === 'waz' ? miedzy(w.trasa[1], w.zdjety[1], k) : k > 0 ? miedzy(w.trasa[0], w.zdjety[0], k) : this.R.obejma.p; }
  moznaTeraz(id) { const K = this.krokT; return !!K && K.co.includes(id) && !this.zrobione.has(`${K.id}:${id}`); }
  // Naciśnięcie na rzeczy `id`. Zwraca zdarzenie: { co: 'mylka', klucz } albo null, gdy to właściwa rzecz i praca się zaczyna.
  zacznij(id) {
    if (this.zajety || !id) return null; const K = this.krokT; if (!this.moznaTeraz(id)) return { co: 'mylka', klucz: this.R[id].mylka ? id : this.zrobione.has(`${K?.id}:${id}`) || (!K?.id.endsWith('2') && !this.stan[id].na) || (K?.id.endsWith('2') && this.stan[id].na && this.kroki.some((q, i) => i < this.nr && i > 7 && q.co.includes(id))) ? 'juz' : 'inne' };
    this.praca = { id, jak: K.jak, k: 0 }; if (K.jak === 'ruch') this.animuj(K.id, id); return null;
  }
  get zajety() { return this.ruchy.length > 0 || !!this.praca; }
  // Co klatkę; trzyma: przycisk nadal wciśnięty. Zwraca zdarzenia: 'dobrze' | 'luzno' | 'mocno' | 'krok' | 'puscil' | 'ruszyl'.
  krok(dt, trzyma) {
    const out = [], P = this.praca; this.t = (this.t ?? 0) + dt; this.pasek = null;
    for (const r of this.ruchy) { r.t = min(1, r.t + dt / r.czas); r.f(gladko(r.t)); } const byly = this.ruchy.length; this.ruchy = this.ruchy.filter((r) => r.t < 1); if (byly && !this.ruchy.length && P?.jak === 'ruch') { this.zrob(P.id, out); return out; }
    if (!P || P.jak === 'ruch') return out;
    if (P.jak === 'odkrec' || P.jak === 'lej') {
      if (!trzyma) P.puszczone = (P.puszczone ?? 0) + dt; else P.puszczone = 0; if (trzyma) P.k = min(1, P.k + dt / CZAS[P.jak]); this.pasek = { k: P.k, jak: P.jak }; this.krec(P); if (P.k >= 1) { if (P.jak === 'odkrec') this.odloz(P.id); else this.but.visible = false; this.zrob(P.id, out); } else if (P.puszczone > 0.25) { out.push({ co: 'puscil' }); this.cofnij(P); }
    } else { // dokręcanie: im dalej, tym szybciej, więc na zielone trzeba uważać
      if (trzyma) { P.k += (dt / CZAS.dokrec) * (0.7 + 0.75 * P.k); this.pasek = { k: min(1, P.k), jak: 'dokrec', zielone: ZIELONE }; this.krec(P); if (P.k >= 1) { out.push({ co: 'mocno' }); this.cofnij(P); } }
      else if (P.k < ZIELONE[0]) { out.push({ co: 'luzno' }); this.cofnij(P); } else if (P.k > ZIELONE[1]) { out.push({ co: 'mocno' }); this.cofnij(P); } else { out.push({ co: 'dobrze' }); this.poloz(P.id); this.zrob(P.id, out); }
    }
    return out;
  }
  zrob(id, out) { const K = this.krokT; this.zrobione.add(`${K.id}:${id}`); this.praca = null; this.klucz.visible = false; if (K.co.every((q) => this.zrobione.has(`${K.id}:${q}`))) { this.nr++; out.push({ co: 'krok', bylo: K.id }); } else out.push({ co: 'sztuka', id }); }
  cofnij(P) { this.praca = null; this.klucz.visible = this.but.visible = false; if (P.id === 'zbiornik') return; if (P.jak === 'odkrec') this.poloz(P.id); else if (P.id !== 'obejma') this.naTacke(P.id); }
  // ---------- ruch części ----------
  ruch(czas, f) { this.ruchy.push({ t: 0, czas, f }); f(0); }
  miejsceNaTacce(id) { const n = id === 'krociec' ? 5 : id === 'motylek' ? 0 : 1 + Number(id.at(-1)); return [TACKA.p[0] + n * TACKA.krok, TACKA.p[1], TACKA.p[2]]; }
  naTacke(id) { const m = this.M[id]; if (!m) return; m.position.set(...this.miejsceNaTacce(id)); m.rotation.set(id.startsWith('sruba') ? PI / 2 : 0, id.length, 0); }
  poloz(id) { const m = this.M[id]; if (!m) return; this.stan[id].na = true; m.quaternion.identity(); m.position.set(...(id === 'obejma' ? this.koniecWeza('obejma') : this.R[id].p)); }
  odloz(id) { if (id === 'obejma') return this.poloz(id); this.stan[id].na = false; this.naTacke(id); }
  // Obrót i wysuwanie wzdłuż osi, z kluczem na śrubie i obejmie.
  krec(P) {
    const m = this.M[P.id], q = this.R[P.id], b = this.but; if (P.jak === 'lej') { b.visible = true; const [x, y, z] = q.p, k = min(1, P.k * 6); b.position.set(x - 0.02, y + 0.22 - 0.02 * k, z - 0.22 + 0.02 * k); b.rotation.set(0.5 + 1.55 * k + 0.05 * sin(this.t * 5), 0, 0); return; }
    const wkreca = P.jak === 'dokrec', k = wkreca ? 1 - min(1, P.k / ZIELONE[0]) : P.k, os = V(q.os).normalize(), dom = P.id === 'obejma' ? this.koniecWeza('obejma') : q.p, h = P.id === 'obejma' ? 0 : 0.026 * k, kat = P.id === 'obejma' ? 0 : k * PI * 7; m.quaternion.setFromAxisAngle(os, kat); m.position.set(...dodaj(dom, os.toArray(), h));
    if (P.id !== 'motylek') { const K = this.klucz; K.visible = true; const zab = (this.t * 1.7) % 1, buja = (wkreca ? 1 : -1) * 0.55 * (zab < 0.6 ? zab / 0.6 : (1 - zab) / 0.4); K.quaternion.setFromUnitVectors(GORA, P.id === 'obejma' ? V([0, 1, 0]) : os).multiply(new THREE.Quaternion().setFromAxisAngle(GORA, 2.5 + buja)); const g = P.id === 'obejma' ? dodaj(dom, [0.0, 0.012, -0.04]) : dodaj(dom, os.toArray(), h + 0.006); K.position.set(...g); }
  }
  // Łuk z miejsca na miejsce.
  lec(id, z, na, czas = CZAS.ruch, luk = 0.12, m = this.M[id]) { this.ruch(czas, (k) => { const p = miedzy(z, na, k); p[1] += luk * sin(PI * k); m.position.set(...p); if (this.stan[id] && m === this.M[id]) this.stan[id].p = p; }); }
  animuj(krok, id) {
    const q = this.R[id], s = this.stan[id];
    if (id === 'waz') { const zdejmuje = krok === 'waz', m = this.M.waz; this.ruch(CZAS.ruch, (k) => { s.k = zdejmuje ? k : 1 - k; m.geometry.dispose(); m.geometry = waz(q.trasa, q.zdjety, s.k); this.M.obejma.position.set(...this.koniecWeza('obejma')); }); s.na = !zdejmuje; return; }
    if (id === 'filtr') { const z = [...s.p]; s.na = krok === 'filtr2'; return this.lec(id, z, s.na ? q.p : GDZIE_FILTR, 0.8, 0.16); }
    if (id === 'krociec') { if (krok === 'stary') { s.na = false; return this.lec(id, q.p, dodaj(this.miejsceNaTacce(id), [0.02, 0, 0]), 0.7, 0.2); } const m = this.nowy; m.visible = true; s.na = true; return this.lec(id, [1.35, 1.25, -0.75], q.p, 0.8, 0.02, m); }
    const wraca = krok.endsWith('2'), na = id === 'wtyczka' ? dodaj(q.p, [-0.09, 0.09, 0.02]) : dodaj(q.p, [-0.1, 0.05, -0.06]), z = [...s.p]; s.na = wraca; this.lec(id, z, wraca ? q.p : na, CZAS.ruch, 0.03);
  }
  // ---------- wskazywanie ----------
  // Punkty na ekranie (−1…1) dla kamery; macierz grupy musi być aktualna.
  naEkranie(kamera) { return this.lista().map(([id, p]) => { const v = V(p).applyMatrix4(this.root.matrixWorld).project(kamera); return { id, x: v.x * kamera.aspect, y: v.y }; }); }
  // Najbliższa rzecz w kierunku (dx, dy) od obecnie wskazanej albo pod kursorem.
  obok(id, dx, dy, kamera) { const l = this.naEkranie(kamera), a = l.find((q) => q.id === id); if (!a) return l.sort((p, q) => hypot(p.x, p.y) - hypot(q.x, q.y))[0]?.id ?? null; const L = hypot(dx, dy) || 1, w = l.filter((q) => q !== a).map((q) => { const x = q.x - a.x, y = q.y - a.y, wzdl = (x * dx + y * dy) / L, bok = Math.abs(x * dy - y * dx) / L; return { id: q.id, wzdl, k: wzdl + bok * 2.2 }; }).filter((q) => q.wzdl > 0.012).sort((p, q) => p.k - q.k); return w[0]?.id ?? id; }
  podKursorem(x, y, kamera, r = 0.16) { const X = x * kamera.aspect; let best = null, d = r; for (const q of this.naEkranie(kamera)) { const k = hypot(q.x - X, q.y - y); if (k < d) { d = k; best = q.id; } } return best; }
  usun() { this.root.removeFromParent(); this.root.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }
}
