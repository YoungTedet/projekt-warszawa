// Jeden zegar na całą misję „Człowiek-Ściana”: od chwili, gdy ktoś z ulicy zadzwoni po policję, do jej przyjazdu. Im lepiej poszły pierwsze części, tym później przyjadą. Bez three.js.
// zapis.policja = ile sekund zostało (null: jeszcze nikt nie zadzwonił). Zegar stoi podczas rozmów, a tyka na ścianie, na piętrze i w radiowęźle.
const { max, min, floor } = Math;
export const PODSTAWA = 330;
export const ILE = (z) => PODSTAWA + (z.alarmy ? -min(3, z.alarmy) * 25 : 60) - min(3, z.zlapani ?? 0) * 15 + min(5, z.lubi ?? 0) * 12 - min(4, z.wpadki ?? 0) * 15 + (z.recepcja === 'serwis' ? 20 : 0) - (z.recepcja === 'kontrola' ? 20 : 0);
export class Policja {
  constructor(zapis) { this.t = zapis.policja ?? null; this.jest = this.t !== null && this.t <= 0; }
  dzwonia(zapis) { if (this.t !== null) return false; this.t = max(90, ILE(zapis)); return true; }
  kara(s) { if (this.t > 0) this.t = max(0.01, this.t - s); }
  // Zdarzenia: 'polowa', 'minuta', 'jest'.
  krok(dt) { if (this.t === null || this.jest) return null; const b = this.t; this.t = max(0, b - dt); if (this.t <= 0) { this.jest = true; return 'jest'; } return b > 150 && this.t <= 150 ? 'polowa' : b > 60 && this.t <= 60 ? 'minuta' : null; }
  // Przewaga nad pościgiem w dalszych częściach: −1 (policja już na miejscu) do 3.
  get przewaga() { return this.t === null ? 0 : this.jest ? -1 : min(3, floor(this.t / 60)); }
  get napis() { if (this.t === null) return null; if (this.jest) return 'Policja jest pod hotelem'; const s = Math.ceil(this.t); return `Policja za ${floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
}
