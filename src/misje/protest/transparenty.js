// Rzeczy pochodu: baner niesiony przez pierwszy rząd, tabliczki na kijach, megafon Oskara i bęben Leszka. Ręczne pismo i tabliczka na kiju są wspólne z wiecem na Patelni (patelnia-widok.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Patelnia, pismo, signs } from '../../people/patelnia-widok.js';
import { rowOf, clipTexture, CLIPS } from '../../people/human.js';
import { cyl, paint, propMaterial } from '../../world/parts.js';
import { made } from '../../world/przedmioty.js';
import { haslo } from './hasla.js';
const { cos, sin, min, max, PI } = Math, clamp = (v, a, b) => max(a, min(b, v)), W = 2048, H = 1536, CW = 512, CH = 384, ILE = 44, PIERWSZY = 3.4, WYS = 0.82;
const SMIESZNE = ['NIE WIEM, ALE SIĘ WYPOWIEM', 'JESTEM TU PRZYPADKIEM', 'PRZECIW!', 'ZA, A NAWET PRZECIW', 'MAMA MYŚLI, ŻE JESTEM W PRACY', 'TO NIE JEST KOLEJKA?', 'TU MIAŁO BYĆ HASŁO', 'PROTESTUJĘ PO CICHU', 'ODDAJCIE'], KONTRY = ['PRECZ Z PROTESTAMI', 'NIE KRZYCZEĆ!', 'PRZECIW PRZECIW']; // komórki 3–11 i 12–14; 0–2 to hasła z banera, 15 zostaje biała
const PAL = [['#f4f0e4', '#c23a2e'], ['#fff6c9', '#1c2f5c'], ['#f7f7f3', '#1f5a3c'], ['#c79a66', '#1b1a18'], ['#ffd94a', '#1d1d1f'], ['#f4f0e4', '#5a2468']], TUSZ = ['#c23a2e', '#1c2f5c', '#1f5a3c'];
const col = (g, h) => paint(g, ...new THREE.Color(h).toArray());

export class Transparenty {
  constructor(scene) {
    this.root = new THREE.Group(); this.root.name = 'protest: rzeczy'; this.root.userData.place = 'both'; scene.add(this.root); this.v = [0, 0, 0]; this.o = new THREE.Object3D(); this.klatki = clipTexture().image;
    this.cv = document.createElement('canvas'); this.cv.width = W; this.cv.height = H; this.g = this.cv.getContext('2d'); this.mapa = new THREE.CanvasTexture(this.cv); this.mapa.colorSpace = THREE.SRGBColorSpace; this.mapa.anisotropy = 8; this.g.fillStyle = '#fff'; this.g.fillRect(0, 0, W, H); SMIESZNE.forEach((t, i) => this.komorka(3 + i, t)); KONTRY.forEach((t, i) => this.komorka(12 + i, t, ['#1d1d1f', '#f4f0e4']));
    this.kije = signs(this.mapa, ILE, true, { W, H, CW, CH, bialy: [3.5 * CW, 3.5 * CH] }); this.kije.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.bc = document.createElement('canvas'); this.bc.width = 2048; this.bc.height = 512; this.bt = new THREE.CanvasTexture(this.bc); this.bt.colorSpace = THREE.SRGBColorSpace; this.bt.anisotropy = 8;
    { const przod = new THREE.PlaneGeometry(1, 1, 24, 2).rotateY(PI / 2), tyl = new THREE.PlaneGeometry(1, 1, 24, 2).rotateY(-PI / 2).translate(-0.01, 0, 0); this.baner = new THREE.Mesh(mergeGeometries([przod, tyl]), new THREE.MeshLambertMaterial({ map: this.bt })); this.kij = [0, 1].map(() => new THREE.Mesh(made('drewno', col(cyl(0.016, 0.016, 1.5, 8, 0, 0, 0), '#b08a5c')), propMaterial)); this.baza = Float32Array.from(this.baner.geometry.attributes.position.array); }
    this.megafon = new THREE.Mesh(mergeGeometries([made('plastik', col(new THREE.CylinderGeometry(0.095, 0.03, 0.2, 20, 1, true).rotateZ(-PI / 2).translate(0.13, 0, 0), '#e9e6dc')), made('plastik', col(new THREE.CylinderGeometry(0.03, 0.035, 0.09, 16).rotateZ(-PI / 2), '#c23a2e')), made('plastik', col(new THREE.CylinderGeometry(0.088, 0.028, 0.19, 20, 1, false).rotateZ(-PI / 2).translate(0.124, 0, 0), '#2a2b2e')), made('plastik', col(new THREE.BoxGeometry(0.028, 0.11, 0.024).translate(0, -0.07, 0), '#2a2b2e'))].map((g) => (g.index ? g.toNonIndexed() : g))), propMaterial);
    this.beben = new THREE.Mesh(mergeGeometries([made('lakier', col(cyl(0.19, 0.19, 0.22, 24, 0, 0, 0), '#c23a2e')), made('plotno', col(cyl(0.186, 0.186, 0.006, 24, 0, 0.113, 0), '#f1eee5')), made('stal', col(cyl(0.196, 0.196, 0.018, 24, 0, 0.1, 0), '#c9ccce')), made('stal', col(cyl(0.196, 0.196, 0.018, 24, 0, -0.1, 0), '#c9ccce'))].map((g) => (g.index ? g.toNonIndexed() : g))), propMaterial);
    ['kije', 'baner', 'megafon', 'beben'].forEach((k) => { const m = this[k]; m.name = `protest ${k}`; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.root.add(m); }); for (const m of this.kij) { m.frustumCulled = false; m.castShadow = true; this.root.add(m); } this.baner.visible = this.megafon.visible = this.beben.visible = false; this.kije.count = 0; this.szer = 0;
  }
  komorka(i, t, barwy = PAL[i % PAL.length]) {
    const g = this.g, x = (i % 4) * CW, y = Math.floor(i / 4) * CH, { hand, lines, rnd } = pismo(g), L = lines(t, t.length > 24 ? 12 : 10), step = min(118, 340 / L.length); g.save(); g.beginPath(); g.rect(x, y, CW, CH); g.clip(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = barwy[0]; g.fillRect(x, y, CW, CH); for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(90,70,40,${0.02 + 0.03 * rnd(i * 50 + k)})`; g.fillRect(x + rnd(k + i) * CW, y + rnd(k * 3 + i) * CH, 60 * rnd(k), 3); } g.fillStyle = barwy[1]; L.forEach((l, k) => hand(l, x + CW / 2, y + CH / 2 + (k - (L.length - 1) / 2) * step, step * 0.98, CW - 46, i * 31 + k * 7)); g.restore();
  }
  // Nowe hasła: baner i trzy pierwsze tabliczki.
  hasla(l) { this.l = l.map(haslo); this.l.forEach((t, i) => this.komorka(i, t)); this.mapa.needsUpdate = true; this.rysujBaner(); }
  rysujBaner() {
    const c = this.bc, g = c.getContext('2d'), n = this.l?.length ?? 0, sz = max(2, this.szer), h = Math.round(clamp((2048 * WYS) / sz, 200, 900)); if (!n) return; if (c.height !== h) { c.height = h; this.bt.dispose(); } const { hand, lines } = pismo(g); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f7f5ee'; g.fillRect(0, 0, 2048, h); g.fillStyle = '#c23a2e'; g.fillRect(0, 0, 2048, h * 0.03); g.fillRect(0, h * 0.97, 2048, h * 0.03);
    const pole = 2048 / n; this.l.forEach((t, i) => { const w = pole / h, L = lines(t, w > 2.4 ? 26 : w > 1.4 ? 14 : 11), step = min(h * 0.5, (h * 0.84) / L.length); g.fillStyle = TUSZ[i % 3]; L.forEach((r, k) => hand(r, pole * (i + 0.5), h / 2 + (k - (L.length - 1) / 2) * step, step * 0.9, pole - 60, i * 13 + k)); if (i) { g.globalAlpha = 0.35; g.fillRect(pole * i - 3, h * 0.12, 6, h * 0.76); g.globalAlpha = 1; } }); this.bt.needsUpdate = true;
  }
  // Raz na klatkę: K = Pochod, aktor(p) = osoba z obrazu, kontra = lista osób kontrprotestu.
  krok(dt, t, K, aktor, kontra = []) {
    let n = 0; const M = this.kije, cell = M.geometry.attributes.aCell, tabl = (p, nr) => {
      const a = aktor(p); if (!a?.live || n >= ILE || !((a.gest?.maska & 6) === 6) || a.gest.w < 0.6) return; const hej = p.marsz.hej, clip = hej ? 'plakatHej' : 'plakat', row = rowOf(clip, t / CLIPS[clip].dur + p.seed), h = Patelnia.prototype.grip.call(this, { rowA: row, rowB: row, mix: 0, tall: a.tall, ang: a.ang, x: a.x, y: a.y, z: a.z, twist: a.twist }, 1), y = h[1], sway = (hej ? 0.13 : 0.05) * sin(t * (hej ? 7.8 : 1.3) + p.seed * 9), brak = clamp(1.87 * a.tall + 0.32 - (y + 0.8 - a.y), 0, 0.8), u = clamp((brak - 0.08) / 0.34, 0, 1), lean = 0.55 * u * u * (3 - 2 * u), kij = 0.8 + min(brak, 0.36);
      cell.setXY(n, ((nr % 4) * CW) / W, 1 - ((Math.floor(nr / 4) + 1) * CH) / H); Patelnia.prototype.put.call(this, M, n++, h[0] + cos(a.ang) * kij * sin(lean), y + kij * cos(lean), h[2] + sin(a.ang) * kij * sin(lean), a.ang, sway * 0.5 - lean, sway);
    };
    const nH = this.l?.length ?? 0; if (K) for (const p of K.ludzie) if (p.marsz.plakat) { const q = (p.seed * 971) % 1; tabl(p, q < 0.6 && nH ? Math.floor(q * 97) % nH : 3 + (Math.floor(q * 997) % 9)); } for (const p of kontra) if (p.marsz?.plakat) tabl(p, 12 + (p.id % 3)); M.count = n; M.instanceMatrix.needsUpdate = cell.needsUpdate = true;
    // Baner: niesie go pierwszy rząd, więc pojawia się od dwóch osób i rośnie razem z rzędem.
    const pierwsi = K ? K.ludzie.filter((p) => p.marsz.rzad === 0) : [], ma = pierwsi.length > 0 && K.osob >= 2 && nH, sz = ma ? clamp((pierwsi[0].marsz.w - 1) * 0.95 + 0.9, 2, 6.6) : 0; this.baner.visible = !!ma; for (const m of this.kij) m.visible = !!ma; if (!ma) { this.poz = null; return; } if (sz !== this.szer) { this.szer = sz; this.rysujBaner(); }
    const q = K.na(K.S - PIERWSZY + 0.42, (this.q ??= {})), P = (this.poz ??= { x: q.x, z: q.z, ang: q.ang }), k = 1 - Math.exp(-dt * 5), d = Math.atan2(sin(q.ang - P.ang), cos(q.ang - P.ang)); P.x += (q.x - P.x) * k; P.z += (q.z - P.z) * k; P.ang += d * k; let y = 0; for (const p of pierwsi) y += (p.y || 0) / pierwsi.length; const B = this.baner, ruch = K.v > 0.2 ? 1 : 0.35; B.position.set(P.x, y + 1.18, P.z); B.rotation.set(0, -P.ang, 0); B.scale.set(1, WYS, sz); const A = B.geometry.attributes.position, b = this.baza; for (let i = 0; i < A.count; i++) { const z = b[i * 3 + 2], w = 1 - (2 * z) ** 2; A.setX(i, b[i * 3] + w * (0.05 + 0.05 * ruch * sin(t * 3.1 + z * 9) + 0.025 * ruch * sin(t * 5.3 - z * 17 + b[i * 3 + 1] * 3))); } A.needsUpdate = true; B.geometry.computeVertexNormals();
    this.kij.forEach((m, i) => { const s = (i ? 1 : -1) * (sz / 2); m.position.set(P.x - sin(P.ang) * s, y + 0.98, P.z + cos(P.ang) * s); });
  }
  // Megafon przy ustach albo przy piersi; punkt i kierunek podaje misja.
  mow(p, ang, pochyl, on) { const m = this.megafon; m.visible = on; if (on) { m.position.set(...p); m.rotation.set(0, -ang, pochyl, 'YXZ'); } }
  bij(p, ang, on) { const m = this.beben; m.visible = on; if (on) { m.position.set(...p); m.rotation.set(0, -ang, -0.3, 'YXZ'); } }
  chowaj() { this.kije.count = 0; for (const m of [this.baner, this.megafon, this.beben, ...this.kij]) m.visible = false; this.poz = null; }
}
