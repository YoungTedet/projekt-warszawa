// Układa kolejność w radiu: piosenki bez powtórek, zapowiedź przed swoją piosenką, co trzecią piosenkę wiadomość z miasta. Bez DOM i bez dźwięku.
const CO_ILE = 3, PRZERWA = 45 * 60; // co ile piosenek wiadomość; ile sekund, zanim to samo nagranie prowadzącego wróci
export class Program {
  // stacja z piosenki.js; gra(p) mówi, czy piosenkę da się teraz odtworzyć; slyszane: { kiedy(id) → sekundy temu, dodaj(id) }.
  constructor(stacja, { gra = () => true, los = Math.random, slyszane = pamiec(), lista = () => stacja.piosenki } = {}) { Object.assign(this, { stacja, gra, los, slyszane, lista }); this.byly = []; this.ile = 0; this.odWiesci = 0; }
  swieze(id) { return this.slyszane.kiedy(id) > PRZERWA; }
  zapowiedz(p) { return p.z && this.swieze(p.z) ? p.z : null; }
  // Następna porcja: [{ mowa: 'oldonce-09' }, { mowa: 'oldonce-01' }, { p: piosenka }]. wybrana: piosenka kliknięta na liście, idzie bez wiadomości.
  dalej(wybrana = null) {
    const da = this.lista().filter((p) => this.gra(p)); if (!da.length) return [];
    let p = wybrana && this.gra(wybrana) ? wybrana : null;
    if (!p) {
      this.byly = this.byly.filter((q) => da.includes(q)); let wolne = da.filter((q) => !this.byly.includes(q));
      if (!wolne.length) { const ostatnia = this.byly.at(-1); this.byly = ostatnia && da.length > 1 ? [ostatnia] : []; wolne = da.filter((q) => !this.byly.includes(q)); }
      const zZapowiedzia = this.ile === 0 ? wolne.filter((q) => this.zapowiedz(q)) : [], z = zZapowiedzia.length ? zZapowiedzia : wolne; // na początek piosenka, o której prowadzący ma coś do powiedzenia
      p = z[Math.min(z.length - 1, Math.floor(this.los() * z.length))];
    }
    const out = []; if (!wybrana && this.odWiesci >= CO_ILE) { const w = this.stacja.wiesci.filter((id) => this.swieze(id)); if (w.length) { out.push({ mowa: w[Math.min(w.length - 1, Math.floor(this.los() * w.length))] }); this.odWiesci = 0; } }
    const z = this.zapowiedz(p); if (z) out.push({ mowa: p.o && p.inne ? p.o : z, za: p });
    out.push({ p }); this.byly.push(p); this.ile++; this.odWiesci++; for (const q of out) if (q.mowa) this.slyszane.dodaj(q.za?.z ?? q.mowa); return out;
  }
}
export function pamiec(teraz = () => Date.now() / 1000) { const m = new Map(); return { kiedy: (id) => (m.has(id) ? teraz() - m.get(id) : Infinity), dodaj: (id) => m.set(id, teraz()) }; }
