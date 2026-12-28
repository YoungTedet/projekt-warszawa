// Filmowany skater na żywo: ta sama fizyka deski i te same animacje co u gracza, a prowadzi go pilot (pilot.js). Piesi się przed nim odsuwają, a deskę słychać z miejsca, w którym jedzie.
import * as THREE from 'three';
import { Skater, LEVELS } from '../../skate/skater.js';
import { Rider } from '../../skate/rider.js';
import { DRAG } from '../../skate/opor.js';
import { Board } from '../../audio/board.js';
import { FLIPS } from '../../skate/tricks.js';
import { Pilot } from './pilot.js';

const cap = (t) => t[0].toUpperCase() + t.slice(1), SLYCHAC = 30;
// Nazwa triku w wizjerze.
export const nazwaTriku = (q) => q.nazwa ?? (q.co === 'slizg' ? [q.flip && FLIPS[q.flip].name, q.poprzek ? 'boardslide' : '50-50', q.flip2 && FLIPS[q.flip2].name].filter(Boolean).map((t, i) => (i ? t : cap(t))).join(', ') : cap(FLIPS[q.co]?.name ?? q.co));

export class Aktor {
  // g: świat misji (docs/misje.md), figura: Osoba z miasto.js, kolor: spód deski.
  constructor(g, figura, kolor = '#2d6cdf') {
    this.g = g; const moj = g.skate.skater, P = g.sound.places, s = (this.s = new Skater(g.collision, [], (t, d) => this.zdarzenie(t, d ?? {}))); s.kerbs = moj.kerbs; s.help = LEVELS.latwy; s.surface = (x, z) => (s.y > 0.12 || s.y < -0.05 ? 0 : DRAG[P.at(x, z)] ?? 0); s.studs = moj.studs; s.grid = moj.grid; s.ends = moj.ends; // krawędzie wspólne z graczem
    const r = (this.rider = new Rider(g.scene)); r.wear(figura); r.style = 'uliczny'; s.cialo = () => r.cialo(s); r.board.traverse((o) => { if (o.material?.userData?.rodzaj === 'olejne') o.material.color.set(kolor); }); r.root.visible = false; this.gosc = { r: 0.3, spot: true, host: this, id: -1, gap: 0, wide: 0, live: false }; this.pilot = null; this.gleba = null;
  }
  get cel() { return this.s; } // to, co ma być w kadrze: { x, y, z, v }
  get droga() { return this.pilot.droga; }
  get metr() { return this.pilot.m; }
  get koniec() { return this.pilot.koniec; }
  // Trik, który właśnie trwa, i następny z odległością w metrach (do zapowiedzi).
  get trwa() { const p = this.pilot, q = p.trik; return q && (p.faza && p.faza !== 'dol' || (q.co === 'manual' && p.m > q.s)) ? q : null; }
  get zaraz() { const p = this.pilot, q = p.trasa.triki[p.nr]; return q ? { q, za: (q.s - p.m) / Math.max(1, this.s.v) } : null; }
  ustaw(trasa) { const s = this.s; this.pilot = new Pilot(s, trasa); this.gleba = null; this.pilot.staw(); this.rider.mount(s, null); this.rider.root.visible = true; const F = this.g.walkers?.fright; if (F && !F.goscie.includes(this.gosc)) F.goscie.push(this.gosc); this.krok(1 / 60); }
  jedz() { this.pilot.jedzie = true; }
  krok(dt) {
    const s = this.s; if (!(s.state === 'off')) s.update(this.pilot.wejscie(dt), dt); this.rider.update(s, dt); Object.assign(this.gosc, { x: s.x, y: s.y, z: s.z, ang: -s.dir - Math.PI / 2, v: s.v, live: true, straszy: s.v > 1.2 ? 'filmowany' : null }); this.dzwiek();
  }
  schowaj() { this.rider.root.visible = false; const F = this.g.walkers?.fright; if (F) F.goscie = F.goscie.filter((q) => q !== this.gosc); this.gosc.live = false; this.deska?.frame(null); }
  // Druga deska w dźwięku: cichnie z odległością i jest po właściwej stronie.
  dzwiek() {
    const S = this.g.sound; if (!S.ctx || !S.bank) return; if (!this.deska) { const x = S.ctx; this.gain = x.createGain(); this.pan = x.createStereoPanner(); this.gain.connect(this.pan).connect(S.bus.deska); this.deska = new Board(S.bank, this.gain); this.deska.wind = { use() {}, set() {} }; }
    const s = this.s, c = this.g.camera, dx = s.x - c.position.x, dz = s.z - c.position.z, d = Math.hypot(dx, dz), yaw = this.g.controls.yaw, t = S.ctx.currentTime; this.gain.gain.setTargetAtTime(d < SLYCHAC ? (0.95 * (1 - d / SLYCHAC)) / (1 + (d / 5) ** 1.35) : 0, t, 0.05); this.pan.pan.setTargetAtTime(THREE.MathUtils.clamp(((Math.cos(yaw) * dx - Math.sin(yaw) * dz) / (d + 1.5)) * 0.8, -0.8, 0.8), t, 0.05); this.deska.ground = S.places?.at(s.x, s.z) ?? 'plyty'; this.deska.frame(s);
  }
  zdarzenie(t, d) { if (t === 'bail') this.gleba = d.reason ?? 'gleba'; if (t === 'knock') { this.g.walkers?.fright?.knock(d.person, { v: d.v, ux: -Math.sin(d.dir), uz: -Math.cos(d.dir), x: this.s.x, z: this.s.z, rag: null }); return; } this.deska?.event(t, d); }
}
