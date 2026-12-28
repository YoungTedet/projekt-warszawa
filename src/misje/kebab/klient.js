// Klienci budy: przychodzą zza ściany, stoją w kolejce, chwieją się coraz mocniej, biorą kebaba i odchodzą. Miejsca: miejsce.js.
import * as THREE from 'three';
import { gracz } from '../../people/miasto.js';
import { DEFS, palm } from '../../people/clips.js';
import { compile } from '../../world/shaders.js';
import { Postac } from '../postac.js';
import { DO_OKNA, KOLEJKA, ODEJSCIE, WEJSCIE, zBudy } from './miejsce.js';

const { sin, hypot, min, max, atan2, PI } = Math, wrap = (a) => atan2(sin(a), Math.cos(a)), SZYBKO = { walkM: 1.3, walkW: 1.25, old: 0.8, heels: 1.1, rush: 1.9, wide: 1.3, walkCall: 1.15, loose: 1.1, tired: 0.9, stroll: 0.95, stiff: 0.75 };
export class Klient {
  constructor(g, k, root) { this.g = g; this.k = k; this.w = new THREE.Group(); root.add(this.w); this.w.visible = false; this.stan = 'czeka'; this.faza = Math.random(); this.v = 0; this.t = Math.random() * 9; this.praca = this.wczytaj().catch((e) => { console.warn(`Klient ${k.id}:`, e.message); this.blad = true; }); }
  async wczytaj() { const g = this.g, P = new Postac(await gracz(this.k.osoba, g.renderer)); if (this.koniec) return P.f.dispose?.(); P.f.mesh.name = `klient ${this.k.id}`; this.w.add(P.f.mesh); P.robi('idle', 0); P.krok(0.1); await compile(g.renderer, [P.f.mesh], g.camera, g.scene, g.target()); this.P = P; }
  get gotowy() { return !!this.P; }
  wejdz(nr) { this.stan = 'idzie'; const [x, z] = zBudy(...WEJSCIE[0]); this.P.staw(x, 0, z, 0); this.w.visible = true; this.droga = WEJSCIE.slice(1).map((q) => zBudy(...q)); this.miejsce(nr); }
  miejsce(nr) { if (nr === this.nr) return; this.nr = nr; this.cel = zBudy(...KOLEJKA[nr]); }
  odejdz() { this.stan = 'odchodzi'; this.nr = -1; this.droga = ODEJSCIE.map((q) => zBudy(...q)); this.cel = this.droga.pop(); this.P.wzrok = null; }
  get stoi() { return this.stan === 'stoi'; }
  spoczynek() { return this.k.stoi ?? (this.k.szept ? 'crossed' : this.k.kiwa > 0.25 ? 'idle' : 'wait'); }
  // Wyciąga rękę po kebaba na półce.
  siegnij(p) { const P = this.P; this.bierze = p; P.robi((t) => { const c = P.lokal(p), D = DEFS.idle.pose((t / 9) % 1); return { ...D, hip: [D.hip[0] + 0.05, D.hip[1], D.hip[2]], spine: [0.05, 0.12, 0], chest: [0.08, 0.1, 0], armR: { to: [c[0] - 0.09, c[1] + 0.09, c[2]], pole: [-0.4, -0.8, 0.7], handM: palm(1, [0.85, -0.45, -0.1], [0.1, -1, 0]) } }; }, 0.3); }
  wez(m) { this.kebab = m; }
  mow(on) { const P = this.P; P.mowi = on ? 1 : 0; if (this.stoi && !this.bierze) P.robi(on && !this.k.stoi ? 'talk' : this.spoczynek()); }
  krok(dt, oczy) {
    const P = this.P; if (!P || this.stan === 'czeka') return; this.t += dt; const k = this.k;
    if (this.stan !== 'stoi' || hypot(this.cel[0] - P.x, this.cel[1] - P.z) > 0.08) {
      const q = this.droga?.[0] ?? this.cel, dx = q[0] - P.x, dz = q[1] - P.z, d = hypot(dx, dz), ost = !this.droga?.length, vmax = (SZYBKO[k.chod] ?? 1.2) * (this.stan === 'odchodzi' ? 1 : 1.15), chce = ost && this.stan !== 'odchodzi' ? min(vmax, 0.25 + d * 1.6) : vmax; this.v += max(-3 * dt, min(2.5 * dt, chce - this.v));
      if (d < (ost ? 0.05 : 0.35)) { if (!ost) this.droga.shift(); else if (this.stan === 'odchodzi') { this.koniec = true; return; } else { this.stan = 'stoi'; this.v = 0; P.robi(this.spoczynek(), 0.35); } }
      else { if (this.stan === 'stoi') this.stan = 'idzie'; const myl = this.stan === 'odchodzi' ? 0.35 * k.kiwa * sin(this.t * 1.7) : 0, a = atan2(dz, dx) + myl, ile = min(d, this.v * dt); P.x += Math.cos(a) * ile; P.z += sin(a) * ile; P.ang += wrap(a - P.ang) * (1 - Math.exp(-dt * 7)); const D = DEFS[k.chod] ?? DEFS.walkM; this.faza += ile / D.stride; P.robi((this.chod ??= () => D.pose(((this.faza % 1) + 1) % 1)), 0.25); }
    } else P.ang += wrap(DO_OKNA - P.ang) * (1 - Math.exp(-dt * 6));
    if (this.stan !== 'odchodzi') P.wzrok = this.nr === 0 && !k.stoi ? oczy : null; P.krok(dt); P.naScene(this.w); const b = k.kiwa * 0.05; this.w.rotation.order = 'YXZ'; this.w.rotation.x = b * sin(this.t * 1.15) + b * 0.4 * sin(this.t * 2.3); this.w.rotation.z = b * 0.7 * sin(this.t * 0.83 + 1);
    if (this.kebab) { const D = P.f.data, o = 9 * 12, q = [0.02, 0.79, 0.172], h = [0, 4, 8].map((r) => D[o + r] * q[0] + D[o + r + 1] * q[1] + D[o + r + 2] * q[2] + D[o + r + 3]), s = P.swiat(h); this.kebab.position.set(s[0], s[1] - 0.05, s[2]); this.kebab.rotation.set(0, -P.ang + PI / 2, 0); }
  }
  zwolnij() { this.koniec = true; this.w.removeFromParent(); this.P?.f.dispose?.(); }
}
