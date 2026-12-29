// Telefon, który nagrywa Tentaciona X: leży obok niego, oparty o termos (życzenie Tadeusza z 29.12.2026). Na ekranie leci jego stream: znaczek „na żywo”, liczba widzów, podgląd partii i czat (czat.js).
// Telefon to gotowy model (Ole Gunnar Isager, CC BY 4.0, ten sam, który noszą ludzie w mieście: docs/modele.md). Termos to dwa obrócone przekroje.
import * as THREE from 'three';
import { TELEFON } from '../people/drobne-dane.js';
import { ilu } from './czat.js';

const W = 256, H = 512, GLIF = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' }, KOLOR = { dark: '#17181b' }, POCHYL = 0.3; // rad: jak bardzo telefon leży na termosie

export class Stream {
  constructor() {
    this.root = new THREE.Group(); this.root.name = 'stream'; const czern = new THREE.MeshPhongMaterial({ color: '#1b1c1f', shininess: 30, specular: new THREE.Color(0.14, 0.14, 0.14) }), guma = new THREE.MeshPhongMaterial({ color: '#0d0d0e', shininess: 5 });
    const daj = (g, m, do_ = this.root) => { const s = new THREE.Mesh(g, m); s.castShadow = s.receiveShadow = true; do_.add(s); return s; }, stal = new THREE.MeshPhongMaterial({ color: '#2f5d50', shininess: 40, specular: new THREE.Color(0.2, 0.2, 0.2) }), walec = (profil, m) => daj(new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r, y)), 28), m);
    const termos = walec([[0, 0], [0.034, 0], [0.036, 0.004], [0.036, 0.158], [0.031, 0.17], [0.031, 0.174]], stal), kubek = walec([[0.0325, 0.172], [0.0325, 0.222], [0.03, 0.228], [0, 0.228]], czern), pasek = walec([[0.0364, 0.012], [0.0364, 0.02]], guma); for (const m of [termos, kubek, pasek]) m.position.z = -0.083;
    const tel = (this.tel = new THREE.Group()); tel.rotation.x = -POCHYL; tel.position.set(0, 0.075 * Math.cos(POCHYL) + 0.002, -0.075 * Math.sin(POCHYL)); this.root.add(tel); // dolny brzeg stoi na kamieniu, plecy opierają się o termos
    for (const [mat, p] of TELEFON) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.map((v) => v / 10000), 3)); g.computeVertexNormals(); daj(g, new THREE.MeshPhongMaterial({ color: KOLOR[mat] ?? '#2a2b2f', shininess: 60, specular: new THREE.Color(0.25, 0.25, 0.25) }), tel); }
    const c = document.createElement('canvas'); c.width = W; c.height = H; this.p = c.getContext('2d'); this.obraz = new THREE.CanvasTexture(c); this.obraz.colorSpace = THREE.SRGBColorSpace; this.obraz.anisotropy = 8; const e = new THREE.Mesh(new THREE.PlaneGeometry(0.067, 0.134), new THREE.MeshBasicMaterial({ map: this.obraz, toneMapped: false })); e.name = 'ekran streama'; e.position.z = 0.0047; tel.add(e);
  }
  // Kładzie telefon w punkcie [x, y, z], ekranem w stronę `ku` ([x, z]).
  staw([x, y, z], ku) { this.root.position.set(x, y, z); this.root.rotation.y = Math.atan2(ku[0] - x, ku[1] - z); }
  get punkt() { const p = this.root.position; return [p.x, p.y + 0.08, p.z]; }
  // figury: [{ pole, typ, kolor }], jak z Partia.figury()
  rysuj(czat, figury) {
    const g = this.p; g.fillStyle = '#0e0e12'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#ff3b30'; g.beginPath(); g.roundRect(12, 16, 88, 28, 8); g.fill(); g.fillStyle = '#fff'; g.font = '700 16px system-ui, sans-serif'; g.fillText('NA ŻYWO', 20, 31, 72); g.textAlign = 'right'; g.font = '600 17px system-ui, sans-serif'; g.fillText(`${ilu(czat.widzow)} widzów`, W - 12, 31);
    const k = 29, x0 = 12, y0 = 56; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { g.fillStyle = (r + c) % 2 ? '#7a5a42' : '#e6d3b3'; g.fillRect(x0 + c * k, y0 + r * k, k, k); } g.textAlign = 'center'; g.font = '25px "Apple Symbols", "Segoe UI Symbol", "DejaVu Sans", sans-serif';
    for (const f of figury ?? []) { const c = f.pole.charCodeAt(0) - 97, r = 8 - Number(f.pole[1]); g.fillStyle = f.kolor === 'w' ? '#fff' : '#111'; g.strokeStyle = f.kolor === 'w' ? '#333' : '#ddd'; g.lineWidth = 1.5; const t = `${GLIF[f.typ]}\uFE0E`; g.strokeText(t, x0 + (c + 0.5) * k, y0 + (r + 0.54) * k); g.fillText(t, x0 + (c + 0.5) * k, y0 + (r + 0.54) * k); }
    g.textAlign = 'left'; czat.l.slice(-7).forEach((q, i) => { const y = 312 + i * 28; g.font = '700 14px system-ui, sans-serif'; g.fillStyle = q.barwa; const s = `${q.kto}: `; g.fillText(s, 12, y); const w = g.measureText(s).width; g.font = '500 14px system-ui, sans-serif'; g.fillStyle = '#fff'; g.fillText(q.tekst, 12 + w, y, W - 24 - w); }); this.obraz.needsUpdate = true;
  }
}
