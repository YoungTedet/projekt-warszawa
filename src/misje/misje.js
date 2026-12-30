import { Trasa } from './trasa.js';
// Lista misji: main.js rozmawia tylko z nią. Naraz trwa jedna scena, a podpowiedź „zagadaj” daje ta misja, przy której stoi gracz.
// Misja (zwykle klasa dziedzicząca po Scena) ma: krok(dt, me, deska) poza sceną, podpowiedz (imię, { co, kto } albo null), zagadaj(), scena, klatka(dt), cel() → { x, z } albo null, wToku, menu() → wpis do zakładki Miasto.
// Cel z `trasa: true` dostaje też drogę chodnikami (trasa.js), a z `r` jest obszarem do przeszukania, a nie punktem; `nazwa` to podpis w Mapach.
// Misja z własnym wnętrzem ma rysuj(post, sky): gdy zwróci true, main.js nie rysuje miasta w tej klatce.
export class Misje {
  constructor(minimapa, cele = () => null) { this.lista = []; this.minimapa = minimapa; this.cele = cele; this.droga = null; this.cel = null; }
  dodaj(m) { this.lista.push(m); return m; }
  get teraz() { return this.lista.find((m) => m.scena) ?? null; }
  get scena() { return this.teraz?.scena ?? null; }
  klatka(dt) { this.teraz?.klatka(dt); }
  rysuj(post, sky) { return !!this.teraz?.rysuj?.(post, sky); }
  po(plotno) { for (const m of this.lista) m.po?.(plotno); } // tuż po narysowaniu klatki: nagrywanie obrazu
  get mecz() { return this.lista.some((m) => m.mecz); } // trwa mecz S.K.A.T.E.: inne misje nie zaczepiają i nie mają podpisów
  get podpowiedz() { const p = this.scena || this.mecz ? null : this.lista.find((m) => m.podpowiedz)?.podpowiedz; return !p ? null : p.kto ? p : { co: 'zagadaj', kto: p }; }
  // Najbliższa osoba, do której można podejść: { imie, p: Postac, d }. Misja z wieloma osobami podaje w `zaczepni` ({ litera: imię }) tylko te, które da się zagadać; imię musi być takie samo jak w `podpowiedz`.
  postac(me) {
    if (this.scena || this.mecz) return null; const teraz = performance.now(); let r = null; for (const m of this.lista) for (const k in m.osoby) { const p = m.osoby[k], imie = (m.zaczepni ?? m.imiona)[k]; if (!p?.f || !(teraz - p.kiedy < 400) || !imie) continue; const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < 13 && Math.abs(p.y - me.y) < 1.2 && (!r || d < r.d)) r = { imie, p, d }; } return r;
  }
  zagadaj() { return !this.scena && !this.mecz && !!this.lista.find((m) => m.podpowiedz)?.zagadaj(); }
  // Co klatkę poza sceną. me: gracz { x, y, z, v }, deska: czy jedzie. Na minimapie widać cel misji w toku, a bez niej najbliższej nowej.
  krok(dt, me, deska) {
    let cel = null, d = Infinity; for (const m of this.lista) { m.krok(dt, me, deska); const c = m.cel?.(), q = c ? Math.hypot(c.x - me.x, c.z - me.z) + (m.wToku ? 0 : 1e5) : Infinity; if (q < d) { d = q; cel = c; } }
    this.wytycz(cel, me); const M = this.minimapa(); if (M) { M.goal = cel; M.route = this.droga; }
  }
  // Droga do celu odświeża się co 3 m ruchu gracza, a nie co klatkę.
  wytycz(cel, me) {
    const C = cel?.trasa ? this.cele() : null, k = C ? `${cel.x} ${cel.z} ${cel.r ?? 0}` : '', o = this.skad; this.cel = cel; if (!C) { this.droga = null; this.byl = ''; return; } if (k === this.byl && Math.hypot(me.x - o[0], me.z - o[1]) < 3) return;
    this.byl = k; this.skad = [me.x, me.z]; this.trasa ??= new Trasa(C); this.droga = this.trasa.z(me.x, me.z, cel);
  }
  menu() { return this.lista.map((m) => m.menu?.()).filter(Boolean); }
}
