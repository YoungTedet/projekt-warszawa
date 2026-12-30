// Jonasz: kolega Oskara, który stoi przy zajętym spocie. Woła go z daleka („Oskaaar!”), a po rozmowie patrzy, jak sobie radzi. Deska leży obok niego. Teksty: kwestie.js, rozmowę prowadzi szachista.js.
import * as THREE from 'three';
import { gracz } from '../people/miasto.js';
import { STALI } from '../people/obsada.js';
import { boardModel } from '../skate/rider.js';
import { czasKwestii } from './scena.js';
import { Postac } from './postac.js';
import { NEAR } from '../ui/dymki.js';
import { KOLEGA, KAT_W, punkt } from './miejsce.js';
import * as K from './kwestie.js';

const SLYCHAC = 38, WOLA_CO = 9, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Kolega {
  constructor(misja) { this.misja = misja; [this.x, this.z] = punkt(KOLEGA.u, KOLEGA.w); this.root = new THREE.Group(); this.root.name = 'jonasz'; this.grupa = new THREE.Group(); this.root.add(this.grupa); this.wolaT = 0; this.mowiDo = 0; this.nr = 0; misja.g.walkers?.post(this.x, this.z, 0.6); const r = 0.27; this.bryla = { id: 'jonasz', y0: 0, y1: 1.8, rings: [[[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => [this.x + a, this.z + b])], zywy: true, off: true }; misja.g.collision.add(this.bryla); }
  async wczytaj(renderer) {
    if (this.kto) return; const f = await gracz(STALI.kolega, renderer); f.mesh.name = 'jonasz'; this.grupa.add(f.mesh); const d = boardModel(), [x, z] = punkt(KOLEGA.u - 0.35, KOLEGA.w + 0.75); d.position.set(x, 0, z); d.rotation.y = 0.7; this.root.add(d); this.kto = new Postac(f); this.kat = KAT_W + Math.PI / 2; this.kto.staw(this.x, 0, this.z, this.kat); this.kto.robi('idle', 0); this.kto.naScene(this.grupa); this.bryla.off = false;
  }
  // Gdzie staje Oskar, gdy rozmawiają: po tej stronie, z której podszedł.
  miejsce() { const m = this.misja.g.mover, d = Math.hypot(m.x - this.x, m.z - this.z) || 1, x = this.x + ((m.x - this.x) / d) * 1.3, z = this.z + ((m.z - this.z) / d) * 1.3; this.kto.staw(this.x, 0, this.z, Math.atan2(z - this.z, x - this.x)); this.kat = this.kto.ang; return { stoi: [x, z], deska: { x: x + (z - this.z) * 0.6, z: z - (x - this.x) * 0.6, dir: this.kat } }; }
  krok(dt) { const mowil = this.mowiDo > 0; this.mowiDo -= dt; if (mowil && this.mowiDo <= 0) { this.misja.g.captions()?.show(null, 'jonasz'); if (this.kto.nagranie) { this.kto.nagranie = null; this.misja.nagr.cicho(); } } if (this.mowiDo > 0) this.kto.mowi = 1; this.kto.krok(dt); this.kto.naScene(this.grupa); }
  // Poza sceną; zwraca odległość gracza.
  zyj(dt, me) {
    const A = this.kto, M = this.misja, d = Math.hypot(me.x - this.x, me.z - this.z); if (d > 45) { if (this.mowiDo > 0) this.krok(dt); return d; } /* gracz mógł odlecieć w pół słowa */ const wola = M.wola && d < SLYCHAC, chce = d < (wola ? SLYCHAC : 12) ? Math.atan2(me.z - this.z, me.x - this.x) : KAT_W + Math.PI / 2 - 0.9, r = wrap(chce - this.kat); // odwraca się tylko wtedy, gdy ma po co
    if (Math.abs(r) > 0.5) this.obraca = true; if (this.obraca) { this.kat += Math.sign(r) * Math.min(Math.abs(r), dt * 2.6); if (Math.abs(r) < 0.03) this.obraca = false; } A.ang = this.kat; A.wzrok = d < 22 || wola ? [me.x, me.y + 1.6, me.z] : M.on?.oczy() ?? null;
    this.wolaT -= dt; if (wola && d > 3.2 && this.wolaT < 0) { this.wolaT = WOLA_CO; this.mow(M.pomysl ? K.POMYSL : K.WOLA[this.nr++ % K.WOLA.length]); } A.robi(this.mowiDo > 0 && wola ? 'wola' : 'idle'); A.mowi = 0; this.krok(dt); return d;
  }
  // Okrzyk: dymek nad głową, a gdy gracz jest daleko albo patrzy w inną stronę, napis na dole.
  mow(q) { const gra = this.misja.glos(q, this.kto.oczy()), dur = Math.max(czasKwestii(q.tekst), gra?.dur ?? 0) + 0.6, { mover: m, controls } = this.misja.g, N = this.misja.g.captions(), dx = this.x - m.x, dz = this.z - m.z, bokiem = Math.abs(wrap(Math.atan2(-dx, -dz) - controls.yaw)) > 0.4; this.mowiDo = dur; this.kto.nagranie = gra?.usta ?? null; if (N && (bokiem || Math.hypot(dx, dz) > NEAR - 2 || !N.bubbles.on)) N.show({ kto: K.IMIE.J, tekst: q.tekst }, 'jonasz'); else { N?.show(null, 'jonasz'); N?.bubbles.say({ key: 'jonasz', group: 'jonasz', kto: K.IMIE.J, tekst: q.tekst, mood: 'krzyk', dur, src: () => { const [x, y, z] = this.kto.oczy(); return { x, y, z, top: y + 0.24 }; } }); } }
}
