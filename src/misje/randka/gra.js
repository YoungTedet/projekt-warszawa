// Zasady randki, bez three.js i DOM: sympatia Pauli (iskra), trema Gracjana, ile razy przyłapany na telefonie, kolejność tematów i zakończenie. Teksty: kwestie.js, przebieg i obraz: randka.js, test: scripts/randka-test.mjs.
import { TEMATY, TLUMACZ, KONCE } from './kwestie.js';
const clamp = (v, a = 0, b = 100) => Math.min(b, Math.max(a, v));
export const ILE_TEMATOW = 4, CZAS = 11, NA_TELEFON = 2.8, PANIKA = 62, PROG = { dwie: 92, razem: 78, kolega: 48 }; // s na podpowiedź, s na „schowaj telefon”, od jakiej tremy przekręca, ile iskry na które zakończenie
export const MINY = ['ciekawa', 'rozbawiona', 'znudzona', 'speszona', 'zla'];

export class Gra {
  constructor({ los = Math.random, spokoj = 0, telefon = false } = {}) {
    this.los = los; this.iskra = 34; this.trema = clamp(38 - spokoj); this.gemini = 0; this.sam = false; this.oddechy = 3; const w = TEMATY.filter((t) => !t.pierwszy); for (let i = w.length - 1; i > 0; i--) { const j = Math.floor(los() * (i + 1)); [w[i], w[j]] = [w[j], w[i]]; }
    // Dwie takie same miny pod rząd niczego nie uczą, więc każda następna jest inna, jeśli temat na to pozwala.
    let byla = null; this.tematy = [...TEMATY.filter((t) => t.pierwszy), ...w].slice(0, ILE_TEMATOW).map((t) => { const l = t.miny.filter((m) => m !== byla), mina = l[Math.floor(los() * l.length)]; byla = mina; return { ...t, mina, opcje: this.tasuj(t.opcje) }; });
    this.siegnie = new Set(telefon ? [2] : [1, 3]); // przy których tematach sam sięga po telefon, mimo że mu podpowiadamy
  }
  tasuj(l) { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(this.los() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
  get panika() { return this.trema >= PANIKA; }
  get przerwana() { return this.trema >= 100; } // nie wytrzymał i ucieka
  // Ile daje opcja przy tej minie. W temacie `ile` to para dla dwóch min, we wpadce spis min.
  ile(t, o, mina) { return Array.isArray(o.ile) ? o.ile[t.miny.indexOf(mina)] : o.ile[mina]; }
  // Podpowiedź wykonana: { krzywo, dobrze, zmiana }.
  powiedz(t, o, mina) {
    const krzywo = this.panika && !o.sam && this.los() < 0.35 + (this.trema - PANIKA) / 60, v = this.ile(t, o, mina), zmiana = krzywo ? (mina === 'rozbawiona' ? 4 : Math.min(-3, Math.round(v * 0.5) - 6)) : v, dobrze = zmiana > 0;
    this.iskra = clamp(this.iskra + zmiana); this.trema = clamp(this.trema + (dobrze ? -7 : 11) + 4); if (o.sam) this.sam = true; return { krzywo, dobrze, zmiana };
  }
  milczy() { this.trema = clamp(this.trema + 13); this.iskra = clamp(this.iskra - 5); }
  oddech() { if (!this.oddechy) return false; this.oddechy--; this.trema = clamp(this.trema - 17); return true; }
  schowal() { this.trema = clamp(this.trema + 5); }
  czyta() { this.gemini++; this.iskra = clamp(this.iskra - 7); this.trema = clamp(this.trema + 5); }
  // Im gorzej szło i im więcej zerkał w telefon, tym gorzej Paula przyjmuje Geminiego.
  wpadka() { const s = this.iskra - this.gemini * 7 + (this.los() - 0.5) * 24; this.trema = clamp(Math.min(this.trema, 82) + 8); return (this.minaW = s > 58 ? 'rozbawiona' : s > 36 ? 'speszona' : 'zla'); }
  poWpadce(dobrze) { return (this.minaW = dobrze ? (this.iskra > 55 ? 'rozbawiona' : 'speszona') : this.iskra > 45 ? 'speszona' : 'zla'); }
  kroki() { return TLUMACZ.map((k) => ({ ...k, opcje: this.tasuj(k.opcje) })); }
  koniec() {
    if (this.przerwana) return 'ucieczka'; const i = this.iskra + (this.sam ? (this.panika ? -4 : 4) : 0); // sam na sam wychodzi lepiej, jeśli jest spokojny
    if (this.sam && i >= PROG.dwie) return 'dwie'; if (i >= PROG.razem) return 'razem'; if (i >= PROG.kolega) return 'kolega'; return this.gemini >= 2 ? 'gemini' : 'kosz';
  }
}
export { KONCE };
