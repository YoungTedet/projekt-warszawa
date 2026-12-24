import { LADDER } from './graphics.js';

// Tryb automatyczny: schodzi o szczebel (LADDER w graphics.js), gdy klatki trwają za długo, i ostrożnie wraca. Ręcznie wybranego zestawu nie rusza.
// Każda nieudana próba powrotu podwaja czas czekania na następną, więc jakość nie skacze w górę i w dół.
const WINDOW = 90, HOLD = 10, HOLD_MAX = 640; // okno pomiaru w klatkach; czekanie liczone w oknach (10 okien = ok. 15 s)
export class Quality {
  constructor(graphics) { this.g = graphics; this.reset(); graphics.on(() => { if (graphics.auto !== this.was) this.reset(); }); }
  reset() { this.was = this.g.auto; this.t = []; this.good = this.bad = 0; this.hold = HOLD; this.raised = 1e9; this.first = null; this.mid = this.rest = 0; }
  // Cel: 60 klatek na sekundę albo niższy limit wybrany przez gracza.
  get target() { const l = this.g.get('limit'); return l && l < 60 ? 1000 / l : 1000 / 60; }
  // now: chwila klatki. Po powrocie karty i po zacięciu systemu pierwsze 2 s są zawsze gorsze, więc ich nie liczymy.
  tick(ms, now = 0) {
    if (ms > 250 || globalThis.document?.hidden) { this.t.length = 0; this.bad = Math.min(0, this.bad); this.rest = now + 2000; return; }
    if (now < this.rest) return;
    this.t.push(ms); if (this.t.length < WINDOW) return;
    const mid = (this.mid = this.t.sort((a, b) => a - b)[WINDOW >> 1]); this.t = []; if (!this.g.auto) return;
    const T = this.target, r = this.g.rung; this.raised++;
    if (mid > T * 1.2) {
      this.good = 0; if (++this.bad < (mid > T * 2.2 ? 1 : 2)) return; this.bad = 0; this.first ??= [r, mid];
      if (r === 0) { // na samym dole nadal wolno i nic się nie poprawiło: winna jest nie grafika, tylko oszczędzanie baterii albo zajęty procesor, więc obraz wraca
        if (mid > this.first[1] * 0.92 && this.first[0] > 0) { const top = this.first[0]; this.first = null; this.bad = -HOLD_MAX; this.g.step(top); } return; }
      if (this.raised < 6) this.hold = Math.min(HOLD_MAX, this.hold * 2); // świeży powrót się nie udał
      this.g.step(r - 1);
    } else {
      this.bad = 0; if (mid > T * 1.06) { this.good = 0; return; } this.first = null;
      if (++this.good >= this.hold && r < LADDER.length - 1) { this.good = 0; this.raised = 0; this.g.step(r + 1); }
    }
  }
}
// Ogranicznik klatek: true, gdy pora narysować następną. Odmierza stały rytm, a nie odstęp od ostatniej klatki, żeby średnia zgadzała się z limitem.
export class Pace {
  constructor() { this.next = 0; }
  due(now, limit) { if (!limit) return true; const step = 1000 / limit; if (now < this.next - 1.5 && this.next - now < step * 2) return false; this.next += step; if (this.next < now || this.next - now > step * 2) this.next = now + step; return true; }
}
