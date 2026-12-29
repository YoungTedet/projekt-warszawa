// Wyjście głównymi drzwiami: w holu kłębią się dziennikarze, a Oskar steruje nimi plotkami i idzie z BTN-em schowany w środku tej grupy. Bez three.js i bez tekstów. Metry, osie holu.
import { ziarno } from './sciana.js';
const { min, max, hypot, atan2, sin, cos, abs, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), wrap = (a) => atan2(sin(a), cos(a));
export const MIEJSCA = { schody: [-5.0, -5.2], windy: [-2.6, -9.0], recepcja: [2.4, -4.8], drzwi: [0, -1.2] };
export const PR = { grupa: 1.8, wrona: 1.1, namysl: 1.2, kryje: 1.5, nudza: 10, ile: 7, pusto: 2.5, widzi: 8.5, pole: 1.05, rosnie: 0.62, spada: 0.3, cisza: 2.6, razy: 2 };
export class Prasa {
  constructor({ los = ziarno(Date.now() % 1e6), widok = 1, zenon = true, latwiej = 0 } = {}) {
    this.los = los; this.t = 0; this.c = [...MIEJSCA.recepcja]; this.gdzie = 'recepcja'; this.cel = null; this.stoi = 0; this.cisza = 0; this.uzyte = {}; this.widok = widok; this.k = 1 - latwiej * 0.12; this.podejrz = 0; this.koniec = null; this.nauka = 0; this.J = Array.from({ length: PR.ile }, (_, i) => ({ a: (i / PR.ile) * 2 * PI + 0.4, x: this.c[0] + cos(i * 1.6) * 0.9, z: this.c[1] + sin(i * 1.6) * 0.9 }));
    // Kto patrzy: Wrona pilnuje drzwi i biegnie za tłumem, kierownik krąży, a Zenon patrzy tylko wtedy, gdy Oskar go nie polubił.
    this.S = [{ id: 'W', x: 0.35, z: -1.7, kat: -PI / 2, v: PR.wrona * this.k, czeka: 0 }, { id: 'D', x: 2.2, z: -5.3, kat: PI, v: 0.75, i: 0, czeka: 2, trasa: [[1.2, -4.0], [-1.4, -8.2], [-1.4, -4.2]] }]; if (zenon) this.S.push({ id: 'Z', x: -1.9, z: -3.9, kat: PI, v: 0, czeka: 0 }); for (const s of this.S) { s.widzi = false; s.kat0 = s.kat; }
  }
  get opcje() { return Object.keys(MIEJSCA).filter((k) => k !== (this.cel ?? this.gdzie)); }
  // Oskar krzyczy plotkę; zwraca 'ida', 'niewierza' (trzeci raz to samo miejsce) albo null.
  plotka(m) { if (this.cisza > 0 || this.koniec || !MIEJSCA[m] || m === (this.cel ?? this.gdzie)) return null; this.cisza = PR.cisza; const n = (this.uzyte[m] = (this.uzyte[m] ?? 0) + 1); if (n > PR.razy) return 'niewierza'; this.cel = m; this.stoi = 0; this.S[0].czeka = PR.namysl; return 'ida'; }
  get znudzeni() { return !this.cel && this.stoi > PR.nudza; }
  // Schowany: blisko środka grupy, która się jeszcze nie rozeszła.
  // Na klatce schodowej też nikt nie widzi.
  naSchodach(x, z) { return x < -5.5 && abs(z + 5.2) < 0.9; }
  schowany(x, z) { return this.naSchodach(x, z) || ( !this.znudzeni && hypot(x - this.c[0], z - this.c[1]) < PR.kryje && this.J.filter((j) => hypot(j.x - this.c[0], j.z - this.c[1]) < 1.7).length >= 4); }
  krok(dt, g, wypchnij = (x, z) => [x, z]) {
    const Z = []; if (this.koniec) return Z; if (this.nauka) this.stoi = min(this.stoi, 1); this.t += dt; this.cisza = max(0, this.cisza - dt); if (this.cel) { const [x, z] = MIEJSCA[this.cel], d = hypot(x - this.c[0], z - this.c[1]), k = min(d, PR.grupa * dt); if (d < 0.05) { this.gdzie = this.cel; this.cel = null; this.stoi = 0; Z.push({ co: 'doszli', gdzie: this.gdzie }); } else { this.c[0] += ((x - this.c[0]) / d) * k; this.c[1] += ((z - this.c[1]) / d) * k; } } else { const b = this.stoi; this.stoi += dt; if (b <= PR.nudza && this.stoi > PR.nudza) Z.push({ co: 'nudza' }); }
    const r = this.znudzeni ? 2.6 : 0.98; for (const j of this.J) { j.a += dt * (this.cel ? 0 : 0.05); const x = this.c[0] + cos(j.a) * r, z = this.c[1] + sin(j.a) * r, d = hypot(x - j.x, z - j.z), k = min(d, (this.cel ? 2.3 : 1.2) * dt); j.bx = j.x; j.bz = j.z; if (d > 0.02) { j.x += ((x - j.x) / d) * k; j.z += ((z - j.z) / d) * k; } [j.x, j.z] = wypchnij(j.x, j.z, 0.2); }
    const kryje = (this.kryty = this.schowany(g.x, g.z)); let naj = 0; for (const s of this.S) {
      s.bx = s.x; s.bz = s.z; let cel = null; if (s.id === 'W') { const m = MIEJSCA[this.cel ?? this.gdzie]; if (this.t > 1 && this.gdzie + (this.cel ?? '') !== 'recepcja' && (s.czeka -= dt) <= 0) { const dx = s.x - m[0], dz = s.z - m[1], L = hypot(dx, dz) || 1; const ile = (this.cel ?? this.gdzie) === 'drzwi' ? 0.9 : 1.9; if (L > ile + 0.1) cel = [m[0] + (dx / L) * ile, m[1] + (dz / L) * ile]; } } else if (s.trasa) { if ((s.czeka -= dt) <= 0) { cel = s.trasa[s.i]; if (hypot(cel[0] - s.x, cel[1] - s.z) < 0.15) { s.i = (s.i + 1) % s.trasa.length; s.czeka = 2.4; cel = null; } } }
      let ku = s.kat0; if (cel) { const d = hypot(cel[0] - s.x, cel[1] - s.z) || 1, k = min(d, s.v * dt); s.x += ((cel[0] - s.x) / d) * k; s.z += ((cel[1] - s.z) / d) * k; [s.x, s.z] = wypchnij(s.x, s.z, 0.24); ku = atan2(cel[1] - s.z, cel[0] - s.x); s.kat0 = ku; } else ku = s.kat0 + sin(this.t * 0.7 + s.x) * 0.75; s.kat += wrap(ku - s.kat) * (1 - Math.exp(-dt * 4));
      const dx = g.x - s.x, dz = g.z - s.z, d = hypot(dx, dz); s.widzi = d < PR.widzi * this.widok && (d < 1.1 || abs(wrap(atan2(dz, dx) - s.kat)) < PR.pole); if (s.widzi) naj = max(naj, (kryje ? 0 : 1) * (1.35 - d / PR.widzi));
    }
    const byl = this.podejrz; this.podejrz = clamp(this.podejrz + (naj > 0 ? naj * PR.rosnie * this.k : -PR.spada) * dt); if (this.nauka) this.podejrz = 0; if (byl < 0.5 && this.podejrz >= 0.5) Z.push({ co: 'hej' }); if (this.podejrz >= 1) { this.koniec = 'zlapani'; Z.push({ co: 'zlapani', kto: this.S.find((s) => s.widzi)?.id ?? 'W' }); return Z; }
    const D = MIEJSCA.drzwi; if (hypot(g.x - D[0], g.z + 0.35) < 1.0) { if (hypot(this.S[0].x - D[0], this.S[0].z - D[1]) < PR.pusto) { if (!this.stop) Z.push({ co: 'pilnuje' }); this.stop = true; } else { this.koniec = 'wyszli'; Z.push({ co: 'wyszli' }); } } else this.stop = false; return Z;
  }
}
