// Gwar z nagranych głosów: która pętla gra, gdzie i jak głośno. Pliki glosy/gwar.<miejsce>.<numer>.mp3 leżą w prywatnym repozytorium; bez nich gwaru nie ma.
// Pętle robi robocze/dzwiek/gwar/gwar.py; plik ma 0,4 s zapasu, więc loopStart = LEAD, a loopEnd = koniec − 0,3 s i szwu nie słychać mimo opóźnienia dekodera.
export const LEAD = 0.1;
// Najgłośniej jak wolno (rozmowy grają z siłą ok. 1), zasięg w metrach i ilu ludzi blisko daje połowę tej siły.
export const PLACES = { ulica: { top: 0.24, reach: 28, half: 6 }, lessi: { top: 0.28, reach: 12, half: 3 }, przejscie: { top: 0.27, reach: 34, half: 7 }, dworzec: { top: 0.29, reach: 45, half: 12 } };
// Długość pętli w sekundach według numeru wersji (z gwar.json).
export const LONG = { 'ulica.1': 48, 'ulica.2': 48, 'ulica.3': 48, 'ulica.4': 48, 'przejscie.1': 44, 'przejscie.2': 44, 'przejscie.3': 44, 'dworzec.1': 52, 'dworzec.2': 52, 'dworzec.3': 52, 'dworzec.4': 52, 'lessi.1': 40, 'lessi.2': 40, 'lessi.3': 40 };
// people: odległości do ludzi w metrach; talk: 0–1, ktoś mówi blisko (to samo co mixer.talk). Pusto = cisza, jedna osoba to jeszcze nie gwar.
export function murmur(place, people, talk = 0) {
  const P = PLACES[place]; if (!P) return 0; let n = 0; for (const d of people) if (d < P.reach) n += (1 - d / P.reach) ** 0.7;
  return n < 1.5 ? 0 : P.top * ((n - 1.5) / (n - 1.5 + P.half)) * (1 - 0.65 * Math.min(1, Math.max(0, talk || 0)));
}
// Miejsce według położenia: hala Dworca także na poziomie ulicy, pod ziemią przejście albo metro.
export const place = (x, y, z, hall) => (hall ? 'dworzec' : y < -1.5 ? 'przejscie' : y < 12 && Math.hypot(x - 118.7, z - 284) < 13 ? 'lessi' : 'ulica');

export class Murmur {
  // files: Map 'gwar.ulica.1' → adres; get(adres) → ArrayBuffer
  constructor(ctx, bus, files, get = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error('brak pliku'); return r.arrayBuffer(); })) { this.ctx = ctx; this.bus = bus; this.files = files; this.get = get; this.now = null; this.left = 0; this.last = {}; this.level = 0; }
  // Losowa wersja dla miejsca, nigdy dwa razy z rzędu ta sama.
  pick(where) { const all = [...this.files.keys()].filter((k) => k.startsWith(`gwar.${where}.`)), l = all.length > 1 ? all.filter((k) => k !== this.last[where]) : all; return (this.last[where] = l[Math.floor(Math.random() * l.length)] ?? null); }
  stop(s, time) { const t = this.ctx.currentTime; s.g.gain.setTargetAtTime(0, t, time / 4); s.src.onended = () => s.g.disconnect(); s.src.stop(t + time * 1.4); }
  async start(where) {
    const id = this.pick(where); if (!id) return; this.busy = true;
    try {
      const b = await this.ctx.decodeAudioData(await this.get(this.files.get(id))), src = this.ctx.createBufferSource(), g = this.ctx.createGain(), dl = Math.min(LONG[id.slice(5)] ?? b.duration - 0.45, b.duration - LEAD);
      if (this.now) this.stop(this.now, 4); src.buffer = b; src.loop = true; src.loopStart = LEAD; src.loopEnd = LEAD + dl; g.gain.value = 0; src.connect(g).connect(this.bus); src.start(this.ctx.currentTime, LEAD + Math.random() * dl * 0.9); this.now = { src, g, where, id }; this.left = 32 + Math.random() * 28;
    } catch { this.files.delete(id); } finally { this.busy = false; } // uszkodzony plik wypada z listy
  }
  // Co 0,1 s: people = odległości do ludzi. W pamięci jest tylko grająca wersja.
  frame(where, people, talk, dt) {
    if (!this.files.size) return; const want = murmur(where, people, talk); this.level += (want - this.level) * Math.min(1, dt * 1.5); this.left -= dt; this.quiet = want ? 0 : (this.quiet ?? 0) + dt;
    if (want && !this.busy && (!this.now || this.now.where !== where || this.left < 0)) this.start(where); else if (this.now && this.quiet > 6) { this.stop(this.now, 1); this.now = null; }
    this.now?.g.gain.setTargetAtTime(this.now.where === where ? this.level : this.level * 0.3, this.ctx.currentTime, 0.7);
  }
}
