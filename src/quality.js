// Pilnuje płynności: gdy klatki trwają za długo, obniża rozdzielczość renderowania (i ostrożnie ją przywraca).
export class Quality {
  constructor(renderer, max = Math.min(devicePixelRatio, 1.5)) {
    this.r = renderer; this.max = max; this.ratio = max; this.t = []; this.cool = 0;
    renderer.setPixelRatio(max);
  }
  tick(ms) {
    if (ms > 90 || document.hidden) { this.t.length = 0; return; } // karta w tle albo zacięcie systemu
    this.t.push(ms);
    if (this.t.length < 90) return;
    const mid = this.t.sort((a, b) => a - b)[45];
    this.t = [];
    if (mid > 20 && this.ratio > 0.8) { this.set(Math.max(0.8, this.ratio - 0.25)); this.cool = 12; }
    else if (mid < 17.5 && this.ratio < this.max && --this.cool < 0) { this.set(Math.min(this.max, this.ratio + 0.25)); this.cool = 40; }
  }
  set(v) { this.ratio = v; this.r.setPixelRatio(v); this.onChange?.(v); }
}
