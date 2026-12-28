// Prawdziwe nagranie z gry: obraz z taśmy (tasma.js) i dźwięk miasta idą do MediaRecorder przeglądarki (Safari zapisuje MP4, Chrome MP4 albo WebM). Nic nie opuszcza komputera gracza.
const FPS = 30, TYPY = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export class Nagranie {
  static mozna() { return typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream; }
  // mixer: src/audio/mixer.js; bez dźwięku nagrywa sam obraz.
  constructor(mixer = null) { this.mixer = mixer; this.rec = null; this.t = 0; }
  // zrodlo: płótno, które widać w wizjerze.
  start(zrodlo) {
    this.t = 0; this.kawalki = []; if (!Nagranie.mozna()) return false;
    try {
      const tory = [...zrodlo.captureStream(FPS).getVideoTracks()];
      if (this.mixer?.ctx?.state === 'running' && this.mixer.end) { this.ucho = this.mixer.ctx.createMediaStreamDestination(); this.mixer.end.connect(this.ucho); tory.push(...this.ucho.stream.getAudioTracks()); }
      const typ = TYPY.find((t) => MediaRecorder.isTypeSupported?.(t)); this.tory = tory; this.rec = new MediaRecorder(new MediaStream(tory), { ...(typ ? { mimeType: typ } : {}), videoBitsPerSecond: 6e6 }); this.rec.ondataavailable = (e) => { if (e.data?.size) this.kawalki.push(e.data); }; this.rec.start(1000); return true;
    } catch (e) { console.warn('Nagranie:', e.message); this.sprzatnij(); return false; }
  }
  czas(dt) { if (this.rec?.state === 'recording') this.t += dt; }
  pauza(on) { const r = this.rec; try { if (on && r?.state === 'recording') r.pause(); else if (!on && r?.state === 'paused') r.resume(); } catch { /* bez pauzy film ma tylko dłuższy postój */ } }
  sprzatnij() { for (const t of this.tory ?? []) t.stop(); this.tory = null; if (this.ucho) { try { this.mixer.end.disconnect(this.ucho); } catch { /* już odłączone */ } this.ucho = null; } this.rec = null; }
  // Kończy i oddaje { url, typ, czas } albo null, gdy nagranie się nie udało.
  stop() {
    const r = this.rec, czas = this.t; if (!r) return Promise.resolve(null); return new Promise((ok) => { let po = false; const koniec = () => { if (po) return; po = true; this.sprzatnij(); const typ = r.mimeType || 'video/mp4', blob = new Blob(this.kawalki, { type: typ }); ok(blob.size > 2000 ? { url: URL.createObjectURL(blob), typ, czas } : null); }; r.onstop = koniec; setTimeout(koniec, 2500); try { r.stop(); } catch { koniec(); } });
  }
}
export const zwolnij = (klip) => { if (klip?.url) URL.revokeObjectURL(klip.url); };
export function zapiszNaDysk(klip, nazwa) { const a = document.createElement('a'); a.href = klip.url; a.download = `${nazwa}.${/mp4/.test(klip.typ) ? 'mp4' : 'webm'}`; a.click(); }
