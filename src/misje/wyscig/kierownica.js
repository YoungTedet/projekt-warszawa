// Kierownica dużej hulajnogi z bliska: gumowe uchwyty, klamki, manetka gazu, linki i świecący wyświetlacz. Skręca się razem z widelcem i przednim kołem; w wyścigu patrzymy na nią z oczu Oskara.
// Układ jak w `rama()` (scenki-hulajnoga.js): x przód, y góra, z prawo, metry. Bez logo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, hd, paint, pipe } from '../../world/parts.js';
import { mat } from '../../world/przedmioty.js';
import { siatkaR } from './material.js';

export const OS = [0.455, 0.3, 0], GORA = [0.375, 1.15, 0]; // oś skrętu: od widelca do mostka
const EKRAN = { x: 0.352, y: 1.198, w: 0.112, h: 0.078, kat: 0.86 }; // środek szybki, wymiary i pochylenie w stronę oczu
const { PI, sin } = Math;

function geometria(akcent) {
  const l = [], d = (g, m, c) => l.push(paint(g, ...mat(m, c))), czarny = '#1b1c20', guma = '#101012', stal = '#8b9097', X = GORA[0], Y = GORA[1];
  hd(() => {
    d(pipe([OS, [X, Y - 0.01, 0]], 0.026, 0.02, 20), 'lakier', czarny); d(cyl(0.033, 0.033, 0.05, 22, 0, 0, 0).rotateZ(0.095).translate(0.383, 1.065, 0), 'stal', akcent); d(box(0.07, 0.046, 0.075, X, Y, 0), 'stal', czarny);
    d(pipe([[X - 0.012, Y + 0.004, -0.34], [X, Y, -0.12], [X, Y, 0.12], [X - 0.012, Y + 0.004, 0.34]], 0.0135, 0.05, 16), 'stal', czarny);
    for (const s of [-1, 1]) {
      const z = s * 0.255; d(cyl(0.0185, 0.0185, 0.135, 20, 0, 0, 0).rotateX(PI / 2).translate(X - 0.009, Y + 0.003, z), 'guma', guma); for (let i = 0; i < 9; i++) d(new THREE.TorusGeometry(0.0188, 0.0016, 5, 20).translate(X - 0.009, Y + 0.003, z + (i - 4) * 0.013), 'guma', guma);
      for (const e of [-0.069, 0.069]) d(cyl(0.0215, 0.0215, 0.008, 20, 0, 0, 0).rotateX(PI / 2).translate(X - 0.009, Y + 0.003, z + e), 'stal', akcent);
      d(box(0.034, 0.03, 0.022, X + 0.006, Y - 0.002, s * 0.166), 'stal', czarny); d(pipe([[X + 0.018, Y - 0.006, s * 0.166], [X + 0.05, Y - 0.014, s * 0.19], [X + 0.058, Y - 0.02, s * 0.25], [X + 0.05, Y - 0.022, s * 0.315]], 0.0055, 0.03, 10), 'stal', stal); // klamka hamulca
      d(pipe([[X + 0.02, Y - 0.004, s * 0.155], [X + 0.1, Y - 0.01, s * 0.1], [X + 0.085, Y - 0.16, s * 0.035], [X + 0.05, Y - 0.34, s * 0.03]], 0.0042, 0.07, 8), 'guma', guma); // linka
      d(box(0.024, 0.026, 0.026, X - 0.012, Y + 0.022, s * 0.135), 'plastik', czarny); d(cyl(0.005, 0.005, 0.006, 12, X - 0.014, Y + 0.037, s * 0.135), 'plastik', s < 0 ? '#e23b2e' : '#3fae5a'); // przyciski: klakson i światło
    }
    d(cyl(0.017, 0.017, 0.012, 18, 0, 0, 0).rotateX(PI / 2).translate(X - 0.006, Y + 0.004, 0.176), 'plastik', czarny); d(box(0.034, 0.009, 0.014, X - 0.036, Y + 0.002, 0.176), 'plastik', akcent); // manetka gazu pod kciukiem
    d(box(EKRAN.w + 0.022, 0.016, EKRAN.h + 0.02, 0, -0.0095, 0).rotateY(PI / 2).rotateZ(EKRAN.kat).translate(EKRAN.x, EKRAN.y, 0), 'plastik', '#15161a'); d(box(0.03, 0.03, 0.05, X, Y + 0.026, 0), 'plastik', czarny);
    d(box(0.045, 0.06, 0.075, 0.475, 0.62, 0), 'plastik', '#f1efe4');
    for (const z of [-0.0675, 0.0675]) { d(pipe([[0.42, 0.33, z], [0.5, 0.125, z * 1.11]], 0.02, 0.02, 14), 'stal', akcent); } d(box(0.07, 0.04, 0.16, 0.44, 0.325, 0), 'stal', czarny); // widelec z półką
  });
  return mergeGeometries(l.map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k); return q; }));
}
const G0 = new Map();
export class Kierownica {
  // kolo: siatka przedniego koła, ustawiona w układzie hulajnogi
  constructor(kolo, barwa = '#d4471f') {
    const O = (this.root = new THREE.Group()), W = (this.w = new THREE.Group()); O.name = 'kierownica'; O.position.set(...OS); W.position.set(-OS[0], -OS[1], -OS[2]); O.add(W); if (!G0.has(barwa)) G0.set(barwa, geometria(barwa)); W.add(siatkaR(G0.get(barwa), 'kierownica')); if (kolo) W.add(kolo); this.os = new THREE.Vector3(GORA[0] - OS[0], GORA[1] - OS[1], 0).normalize();
  }
  skrec(a) { this.root.quaternion.setFromAxisAngle(this.os, -a); }
  // Wyświetlacz ma tylko hulajnoga gracza.
  zEkranem() {
    const c = document.createElement('canvas'); c.width = 448; c.height = 312; this.g = c.getContext('2d'); this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(EKRAN.w, EKRAN.h).rotateX(-PI / 2).rotateY(-PI / 2).rotateZ(EKRAN.kat), new THREE.MeshBasicMaterial({ map: this.tex })); m.position.set(EKRAN.x, EKRAN.y, 0); m.name = 'licznik'; this.w.add(m); this.byl = ''; this.licznik({ kmh: 0, turbo: 0 }); return this;
  }
  // s: { kmh, turbo 0–1, pali, stopien 0–3, chybo 0–1, faza 0–1, t }
  licznik(s) {
    const f = s.faza ?? 0, v = f > 0.4 ? Math.round(s.kmh + 60 * f * (1 + sin(s.t * 1.7))) : Math.round(s.kmh), tur = Math.round(s.turbo * 20), k = `${v}|${tur}|${s.pali ? 1 : 0}|${s.stopien ?? 0}|${(s.chybo ?? 0) > 0.5 ? 1 : 0}`; if (!this.g || k === this.byl) return; this.byl = k;
    const g = this.g, kol = ['#6cc4ff', '#6cc4ff', '#ff9f0a', '#d56bff'][s.stopien ?? 0], zle = (s.chybo ?? 0) > 0.5; g.fillStyle = zle ? '#5a0f0a' : '#07090c'; g.fillRect(0, 0, 448, 312); g.textAlign = 'center'; g.fillStyle = v > 46 ? '#ffb340' : '#f4f8ff'; g.font = '800 188px Arial, sans-serif'; g.fillText(String(v), 224, 178); g.font = '700 34px Arial, sans-serif'; g.fillStyle = '#9fb0c2'; g.fillText('km/h', 224, 222);
    for (let i = 0; i < 20; i++) { g.fillStyle = i < tur ? (s.pali ? '#ff7a1a' : kol) : '#1c232c'; g.fillRect(24 + i * 20, 246, 15, 42); } this.tex.needsUpdate = true;
  }
}
