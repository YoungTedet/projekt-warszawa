// „Trzymaj się”: gdy Oskar nie zdąży z oknem, gracz na chwilę staje się BTN-em, który wisi na parapecie. Trzeba strzepywać raz jedną, raz drugą rękę, a przy podmuchu trzymać się obiema. Bez three.js.
const { min, max } = Math, clamp = (v) => min(1, max(0, v));
export const TR = { czas: 13, zapowiedz: 1.0, wieje: 1.5, meczy: 0.1, sam: 0.26, wraca: 0.4, poryw: 1.1 };
export class Trzymanie {
  constructor({ los = Math.random, zm = 0.55, trudniej = 0 } = {}) { this.los = los; this.zm = { LR: zm, PR: zm - 0.12 }; this.t = 0; this.wiatr = null; this.dalej = 2.2; this.k = 1 + trudniej * 0.12; this.koniec = null; this.wolna = null; }
  // wolna: 'LR' | 'PR' | null = którą rękę gracz właśnie strzepuje.
  krok(dt, wolna = null) {
    const Z = []; if (this.koniec) return Z; this.t += dt; const wieje = !!this.wiatr?.wieje; if (this.wiatr) { this.wiatr.t += dt; if (!wieje && this.wiatr.t > TR.zapowiedz) { this.wiatr.wieje = true; Z.push('wieje'); } if (this.wiatr.t > TR.zapowiedz + TR.wieje) { this.wiatr = null; this.dalej = 1.8 + this.los() * 1.4; } } else if ((this.dalej -= dt) < 0) { this.wiatr = { t: 0, wieje: false }; Z.push('poryw'); }
    this.wolna = wolna; for (const k of ['LR', 'PR']) { const v = k === wolna ? -TR.wraca : wolna ? (wieje ? TR.poryw : TR.sam) * this.k : TR.meczy * this.k; this.zm[k] = clamp(this.zm[k] + v * dt); if (this.zm[k] >= 1) { this.koniec = 'spadl'; Z.push('spadl'); return Z; } } if (this.t >= TR.czas) { this.koniec = 'trzyma'; Z.push('trzyma'); } return Z;
  }
}
