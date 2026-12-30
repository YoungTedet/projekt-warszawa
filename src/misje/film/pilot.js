// Pilot: prowadzi drugiego skatera po trasie i robi z nim triki w wyznaczonych miejscach. Steruje tą samą fizyką, którą jeździ gracz (src/skate/skater.js), więc triki są prawdziwe. Bez three.js, sprawdza go scripts/misja-film-test.mjs.
// Trasa: { droga: [[x, z], …], tempo (m/s), triki: [{ s, co, … }] }, gdzie `s` to metry od początku drogi do miejsca wybicia.
//  co: nazwa flipa z tricks.js albo 'ollie' | 'slizg' (z polem `na`: punkt na krawędzi, w który celuje; `flip`: flip przed wejściem; `poprzek`: 1 albo −1 obraca deskę w poprzek; `zejdz`: po tylu metrach ślizgu zeskakuje, `flip2`: flip przy zeskoku) | 'manual' (z polem `do`: metr końca).
//  Rodzaj ślizgu: `koniec` 'nose' | 'tail' (gałka stóp w locie), `skos` ±1 obraca deskę w poprzek jeszcze przed krawędzią; `obrot2`: połówki obrotu przy zeskoku ze ślizgu wzdłuż krawędzi.
//  obrot: połówki obrotu ciała przy flipie albo ollie (dodatnie frontside dla regular), nollie: wybicie z nosa; trasa z `sw: true` startuje w ustawieniu switch.
//  gleba: true → na tym triku skater się przewraca.
const { hypot, atan2, min, max, sign, abs } = Math, clamp = (v, a = -1, b = 1) => min(b, max(a, v)), wrap = (a) => atan2(Math.sin(a), Math.cos(a));
const NIC = { fwd: 0, back: 0, side: 0, crouch: 0, gest: true }, PRZYSIAD = 0.45; // s: tak długo ładuje wybicie

export class Droga {
  constructor(p) { this.p = p; this.at = [0]; for (let i = 1; i < p.length; i++) this.at.push(this.at[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.dl = this.at.at(-1); }
  punkt(s) { const { p, at } = this; let i = 1; while (i < p.length - 1 && at[i] < s) i++; const k = (s - at[i - 1]) / (at[i] - at[i - 1]); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; } // za końcami liczona dalej po prostej
  // Metr drogi najbliższy punktowi, szukany w pobliżu poprzedniego, żeby droga mogła się krzyżować.
  metr(x, z, od = null) { const { p, at } = this; let best = 0, d = Infinity; for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0], dz = p[i][1] - p[i - 1][1], L = at[i] - at[i - 1], t = clamp(((x - p[i - 1][0]) * dx + (z - p[i - 1][1]) * dz) / (L * L), 0, 1), s = at[i - 1] + t * L, e = hypot(p[i - 1][0] + dx * t - x, p[i - 1][1] + dz * t - z) + (od === null ? 0 : max(0, abs(s - od) - 6)); if (e < d) { d = e; best = s; } } return best; }
  kat(s = 0) { const [a, b] = this.punkt(s), [c, d] = this.punkt(s + 1); return atan2(-(c - a), -(d - b)); } // kierunek jak w fizyce deski
}

export class Pilot {
  constructor(skater, trasa) { this.s = skater; this.trasa = trasa; this.droga = new Droga(trasa.droga); this.m = 0; this.t = 0; this.jedzie = false; this.koniec = false; this.nr = 0; this.faza = null; this.trik = null; this.wolniej = 0; }
  staw() { const [x, z] = this.trasa.droga[0]; this.s.place(x, z, this.droga.kat(0)); if (this.trasa.sw) this.s.switched = !this.s.switched; }
  // Skręt w stronę punktu.
  ku([x, z], moc = 2.4) { const s = this.s; return clamp(-wrap(atan2(-(x - s.x), -(z - s.z)) - s.dir) * moc); }
  prosto() { return this.ku(this.droga.punkt(this.m + 2 + this.s.v * 0.45)); }
  // Obrót ciała: zamach w przysiadzie, a w locie gałka puszczona tak, żeby rozpęd wytracił się dokładnie na celu.
  obrot(q) { const cel = q.obrot * Math.PI, e = cel - this.s.body - this.s.spin / 5.5; return abs(e) < 0.12 || sign(e) !== sign(cel) ? 0 : -sign(e); }
  // Jedna klatka: zwraca wejście dla Skater.update(). `wolniej` 0–1: czeka na kamerzystę, który został z tyłu.
  wejscie(dt) {
    const s = this.s, T = this.trasa; if (!this.jedzie || this.koniec) return { ...NIC, back: s.state === 'roll' && s.v > 0.08 && this.koniec ? 1 : 0 };
    this.t += dt; if (s.state === 'bail' || s.state === 'off') { this.koniec = this.gleba = true; return NIC; }
    this.m = this.droga.metr(s.x, s.z, this.m); const q = (this.trik = T.triki[this.nr] ?? null), naZiemi = s.state === 'roll', side = this.prosto(), tempo = (q?.tempo ?? T.tempo) * (1 - 0.42 * this.wolniej);
    if (this.m > this.droga.dl - 0.5) { this.koniec = true; return NIC; }
    const jazda = () => ({ ...NIC, side, fwd: naZiemi && s.v < tempo - 0.45 ? 1 : 0, goal: tempo, back: s.v > tempo + 0.9 ? 1 : 0 });
    if (!q) return jazda();
    if (q.co === 'manual') {
      if (this.m < q.s) return jazda(); if (this.m > q.do || (this.faza === 'man' && !s.man)) { this.nast(); return { ...NIC, side: side * 0.4 }; } if (s.man) this.faza = 'man'; const b = s.man ? s.man.bal + s.man.balV * 0.35 : 0; return { ...NIC, soft: 'manual', side: side * 0.5, tip: b > 0.02 ? 1 : b < -0.02 ? -1 : 0 };
    }
    const cel = q.na ? this.ku(q.na, 3) : side;
    if (!this.faza) { const od = q.s - s.v * PRZYSIAD; if (this.m < od - (q.na ? 2.5 : 0)) return jazda(); if (this.m < od) return { ...jazda(), side: cel, fwd: 0 }; this.faza = 'przysiad'; }
    if (this.faza === 'przysiad') { if (this.m < q.s) return { ...NIC, crouch: 1, side: (q.obrot || q.skos) && this.m > q.s - s.v * (q.obrot ? 0.3 : 0.12) ? -sign(q.obrot || q.skos) : cel * 0.6 }; this.faza = 'lot'; this.po = 0; return { ...NIC, side: q.obrot ? -sign(q.obrot) : 0, flick: { k: q.moc ?? 0.95, nollie: !!q.nollie }, trick: q.flip || q.co !== 'slizg' && q.co !== 'ollie' ? { id: q.flip ?? q.co, q: 1 } : null }; }
    if (this.faza === 'lot') { this.po += dt; if (q.gleba && s.state !== 'air' && this.po > 0.1 || q.gleba && this.po > 0.42) { s.bail(q.powod ?? 'Obrót niedokręcony'); return NIC; } if (s.state === 'grind') this.faza = 'slizg'; else if (naZiemi && this.po > 0.1) { this.faza = 'dol'; this.po = 0; } return { ...NIC, side: q.obrot ? this.obrot(q) : q.skos ? this.obrot({ obrot: q.skos / 2 }) : 0, ...(q.koniec && this.po > 0.12 ? { soft: q.koniec, fresh: true } : null) }; }
    if (this.faza === 'slizg') { if (s.state !== 'grind') { this.faza = naZiemi ? 'dol' : 'zeskok'; this.po = 0; return NIC; } const b = s.bal + s.balV * 0.35; return { ...NIC, side: b > 0.02 ? -1 : b < -0.02 ? 1 : 0, turn: q.poprzek && s.grind.kind === '5050' && s.grind.time > 0.4 ? q.poprzek : 0, ...this.zejscie(q, dt) }; }
    if (this.faza === 'zeskok') { if (s.state === 'grind' && T.triki[this.nr + 1]?.co === 'slizg') { this.nr++; this.faza = 'slizg'; return NIC; } /* z krawędzi prosto na następną krawędź */ if (naZiemi) { this.faza = 'dol'; this.po = 0; } if (q.gleba) { s.bail(q.powod ?? 'Obrót niedokręcony'); return NIC; } return { ...NIC, side: q.obrot2 ? this.obrot({ obrot: q.obrot2 }) : 0 }; }
    if ((this.po += dt) > 0.3) this.nast(); return { ...NIC, side: side * 0.4 };
  }
  // Wybicie z krawędzi po `zejdz` metrach ślizgu, zanim deska wytraci rozpęd; `flip2`: flip przy zeskoku.
  zejscie(q, dt) { const g = this.s.grind; if (!q.zejdz) return null; if (g.len < q.zejdz) return g.len > q.zejdz - this.s.v * 0.35 ? { crouch: 1 } : null; return { flick: { k: 0.9 }, trick: q.flip2 ? { id: q.flip2, q: 1 } : null }; }
  nast() { this.nr++; this.faza = null; }
}
