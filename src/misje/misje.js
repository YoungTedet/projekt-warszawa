// Lista misji: main.js rozmawia tylko z nią. Naraz trwa jedna scena, a podpowiedź „zagadaj” daje ta misja, przy której stoi gracz.
// Misja (zwykle klasa dziedzicząca po Scena) ma: krok(dt, me, deska) poza sceną, podpowiedz (imię, { co, kto } albo null), zagadaj(), scena, klatka(dt), cel() → { x, z } albo null, wToku, menu() → wpis do zakładki Miasto.
// Misja z własnym wnętrzem ma rysuj(post, sky): gdy zwróci true, main.js nie rysuje miasta w tej klatce.
export class Misje {
  constructor(minimapa) { this.lista = []; this.minimapa = minimapa; }
  dodaj(m) { this.lista.push(m); return m; }
  get teraz() { return this.lista.find((m) => m.scena) ?? null; }
  get scena() { return this.teraz?.scena ?? null; }
  klatka(dt) { this.teraz?.klatka(dt); }
  rysuj(post, sky) { return !!this.teraz?.rysuj?.(post, sky); }
  get podpowiedz() { const p = this.scena ? null : this.lista.find((m) => m.podpowiedz)?.podpowiedz; return !p ? null : p.kto ? p : { co: 'zagadaj', kto: p }; }
  zagadaj() { return !this.scena && !!this.lista.find((m) => m.podpowiedz)?.zagadaj(); }
  // Co klatkę poza sceną. me: gracz { x, y, z, v }, deska: czy jedzie. Na minimapie widać cel misji w toku, a bez niej najbliższej nowej.
  krok(dt, me, deska) {
    let cel = null, d = Infinity; for (const m of this.lista) { m.krok(dt, me, deska); const c = m.cel?.(), q = c ? Math.hypot(c.x - me.x, c.z - me.z) + (m.wToku ? 0 : 1e5) : Infinity; if (q < d) { d = q; cel = c; } }
    const M = this.minimapa(); if (M) M.goal = cel;
  }
  menu() { return this.lista.map((m) => m.menu?.()).filter(Boolean); }
}
