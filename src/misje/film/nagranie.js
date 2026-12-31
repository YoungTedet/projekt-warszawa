// Prawdziwe nagranie z gry: obraz z taśmy (tasma.js) i dźwięk miasta idą do MediaRecorder przeglądarki (Safari zapisuje MP4, Chrome MP4 albo WebM). Nic nie opuszcza komputera gracza.
const FPS = 30, TYPY = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export class Nagranie {
  static mozna() { return typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream; }
  // mixer: src/audio/mixer.js; bez dźwięku nagrywa sam obraz.
  constructor(mixer = null) { this.mixer = mixer; this.rec = null; this.t = 0; }
  // zrodlo: płótno, które widać w wizjerze; bity: na sekundę obrazu.
  start(zrodlo, { fps = FPS, bity = 6e6 } = {}) {
    this.t = 0; this.zegar = 0; this.od = performance.now(); this.mapa = [0, 0]; this.kawalki = []; if (!Nagranie.mozna()) return false;
    try {
      const tory = [...zrodlo.captureStream(fps).getVideoTracks()];
      if (this.mixer?.ctx?.state === 'running' && this.mixer.end) { this.ucho = this.mixer.ctx.createMediaStreamDestination(); this.mixer.end.connect(this.ucho); tory.push(...this.ucho.stream.getAudioTracks()); }
      const typ = TYPY.find((t) => MediaRecorder.isTypeSupported?.(t)); this.tory = tory; this.rec = new MediaRecorder(new MediaStream(tory), { ...(typ ? { mimeType: typ } : {}), videoBitsPerSecond: bity }); this.rec.ondataavailable = (e) => { if (e.data?.size) this.kawalki.push(e.data); }; this.rec.start(1000); return true;
    } catch (e) { console.warn('Nagranie:', e.message); this.sprzatnij(); return false; }
  }
  get filmu() { return (this.zegar + (this.rec?.state === 'paused' ? 0 : performance.now() - this.od)) / 1000; }
  czas(dt) { if (this.rec?.state !== 'recording') return; this.t += dt; if (this.t - this.mapa.at(-2) > 0.2) this.mapa.push(this.t, this.filmu); }
  pauza(on) { const r = this.rec; try { if (on && r?.state === 'recording') { r.pause(); this.zegar += performance.now() - this.od; } else if (!on && r?.state === 'paused') { r.resume(); this.od = performance.now(); } } catch { /* bez pauzy film ma tylko dłuższy postój */ } }
  sprzatnij() { for (const t of this.tory ?? []) t.stop(); this.tory = null; if (this.ucho) { try { this.mixer.end.disconnect(this.ucho); } catch { /* już odłączone */ } this.ucho = null; } this.rec = null; }
  // mapa: pary [sekunda gry, sekunda filmu]. Gdy gra się przytnie, jej zegar zwalnia, a nagranie biegnie dalej, więc bez mapy cięcia mijałyby się z trikami.
  // Kończy i oddaje { url, typ, czas, mapa } albo null, gdy nagranie się nie udało.
  stop() {
    const r = this.rec, czas = this.t, mapa = [...(this.mapa ?? [0, 0]), czas, r ? this.filmu : czas]; if (!r) return Promise.resolve(null); return new Promise((ok) => { let po = false; const koniec = () => { if (po) return; po = true; this.sprzatnij(); const typ = r.mimeType || 'video/mp4', blob = new Blob(this.kawalki, { type: typ }); ok(blob.size > 2000 ? { url: URL.createObjectURL(blob), typ, czas, mapa } : null); }; r.onstop = koniec; setTimeout(koniec, 2500); try { r.stop(); } catch { koniec(); } });
  }
}
// Przelicza czas po odcinkach mapy; z = 0: gra na film, z = 1: film na grę.
function przelicz(m, t, z) { let i = 2; while (i < m.length - 2 && m[i + z] < t) i += 2; const a = m[i - 2 + z], b = m[i + z], c = m[i - 1 - z], d = m[i + 1 - z]; return b > a ? c + ((t - a) / (b - a)) * (d - c) : d; }
export const naFilm = (klip, t) => (klip.mapa ? przelicz(klip.mapa, t, 0) : t), naGre = (klip, t) => (klip.mapa ? przelicz(klip.mapa, t, 1) : t);
export const zwolnij = (klip) => { if (klip?.url) URL.revokeObjectURL(klip.url); };
export function zapiszNaDysk(klip, nazwa) { const a = document.createElement('a'); a.href = klip.url; a.download = `${nazwa}.${/mp4/.test(klip.typ) ? 'mp4' : 'webm'}`; a.click(); }
