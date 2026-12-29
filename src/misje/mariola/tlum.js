// Ludzie, którzy zbierają się pod hotelem: patrzą w górę, nagrywają, klaszczą i wstrzymują oddech. Rysuje ich wspólna pula miasta.
import { People } from '../../people/crowd.js';
import { CLIPS, rowOf, SLOT } from '../../people/human.js';
import { LORNETKA, O, FINAL, RADIOWOZ, zWejscia, przodem } from './miejsce.js';
import { ziarno } from './sciana.js';
const { min, max, hypot } = Math, ILE = 26, POZY = ['idle', 'crossed', 'listen', 'talk'];
export class Tlum {
  constructor(scene, wolne) { this.pool = People.of(scene); this.wolne = wolne; this.L = []; this.ile = 0; this.gdzie = null; this.reakcja = null; this.pool.hooks.push((dt, t) => this.krok(dt, t)); }
  miejsca(gdzie) {
    const r = ziarno(gdzie === 'final' ? 7 : 3), l = [], zle = (x, z) => !this.wolne(x, z) || l.some((q) => hypot(q[0] - x, q[1] - z) < 0.72); let [ex, ez] = [O[0] - LORNETKA[0], O[1] - LORNETKA[1]]; const L = hypot(ex, ez); ex /= L; ez /= L;
    for (let i = 0; i < 900 && l.length < ILE; i++) { let x, z, cel; if (gdzie === 'final') { const kat = (r() - 0.5) * 3.9, pr = 4.3 + r() * 2.6, f = 16.6 - Math.cos(kat) * pr, b = -0.6 + Math.sin(kat) * pr * 1.12; /* półkole wokół BTN-a, otwarte od strony Oskara */ [x, z] = zWejscia(f, b); if (Math.abs(f - RADIOWOZ[0]) < 1.5 && Math.abs(b - RADIOWOZ[1]) < 3) continue; if (Object.values(FINAL).some((q) => { const [a, c] = zWejscia(...q); return hypot(a - x, c - z) < 1.1; })) continue; cel = zWejscia(16, -1.6); } else { const b = (r() - 0.5) * 17, f = -2.6 + r() * 4.4; x = LORNETKA[0] + ex * f - ez * b; z = LORNETKA[1] + ez * f + ex * b; if (hypot(x - LORNETKA[0], z - LORNETKA[1]) < 1.5) continue; cel = O; } if (!zle(x, z)) l.push([x, z, przodem([x, z], cel) + (r() - 0.5) * 0.3]); }
    return l;
  }
  // Pula postaci miasta jest prawie pełna, więc gapie noszą wygląd ludzi, którzy są teraz daleko. Najpierw ci z telefonem w dłoni.
  stroje() { const jest = new Set(), l = []; for (const a of this.pool.actors) { if (!a.who?.slots || a.row === undefined || hypot(a.x - LORNETKA[0], a.z - LORNETKA[1]) < 60) continue; const nr = this.pool.kto[a.row]; if (nr < 0 || jest.has(nr)) continue; jest.add(nr); l.push(a); } return l.sort((a, b) => +b.who.slots.has(SLOT.phone) - +a.who.slots.has(SLOT.phone)).slice(0, 60).filter((a, i) => i < 14 || !a.who.slots.has(SLOT.phone)).slice(0, ILE); }
  // gdzie: 'ulica' (przy lornetce), 'final' (przed wejściem) albo null; ile: 0–26.
  ustaw(gdzie, ile) {
    this.ile = ile; if (gdzie !== this.gdzie) { this.gdzie = gdzie; this.M = gdzie ? this.miejsca(gdzie) : []; } const n = gdzie ? min(ile, this.M.length) : 0;
    if (this.L.length < n && !this.garderoba) this.garderoba = this.stroje();
    while (this.L.length < n && this.garderoba[this.L.length]) { const i = this.L.length, w = this.garderoba[i], tel = w.who.slots.has(SLOT.phone), clip = tel ? 'phone' : POZY[i % POZY.length], a = this.pool.borrow({ live: false, x: 0, y: 0, z: 0, ang: 0, rowA: 1, rowB: 1, mix: 0, turn: 0, nod: 0, twist: 0, eye: 0, eyeY: 0, until: 0, talk: null, dodge: null, open: 0, smile: 0, brow: 0, inside: 0, shift: i * 2.7, row: w.row, who: w.who, woman: w.woman, tall: w.tall }); a.clip = a.poza = clip; this.L.push(a); }
    this.L.forEach((a, i) => { a.live = i < n; if (i < n) { [a.x, a.z, a.ang] = this.M[i]; a.px = a.x; a.pz = a.z; } });
  }
  // 'klaszcze' albo 'och' (zamierają i patrzą) na `s` sekund.
  reaguj(co, s = 2.5) { this.reakcja = { co, s }; }
  krok(dt, t) { if (!this.gdzie) return; const R = this.reakcja; if (R && (R.s -= dt) <= 0) this.reakcja = null; const gora = this.gdzie === 'ulica' ? -0.42 : 0; this.L.forEach((a, i) => { if (!a.live) return; const c = R?.co === 'klaszcze' && i % 5 ? 'clap' : R?.co === 'och' ? 'idle' : a.poza; if (a.clip !== c) { a.clip = c; a.skad = a.rowA; a.mix = 1; } a.mix = max(0, a.mix - dt * 3); a.rowA = rowOf(c, (R?.co === 'och' ? a.shift : t / (CLIPS[c].dur || 3) + a.shift)); a.rowB = a.skad ?? a.rowA; a.nod += (gora * (a.poza === 'phone' && !R ? 0.75 : 1) - a.nod) * min(1, dt * 3); a.turn = 0.12 * Math.sin(t * 0.4 + i); a.open = R?.co === 'och' ? 0.5 : 0; a.smile = R?.co === 'klaszcze' ? 1 : 0.2; }); }
}
