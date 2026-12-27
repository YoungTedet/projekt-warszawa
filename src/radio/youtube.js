// Oficjalny odtwarzacz YouTube (IFrame Player API). Zasady YouTube: film musi być widoczny i mieć co najmniej 200 × 200 px, nie wolno go zasłaniać ani puszczać w tle.
// https://developers.google.com/youtube/iframe_api_reference, https://developers.google.com/youtube/terms/developer-policies
const ADRES = 'https://www.youtube.com/iframe_api', CZEKAJ = 12000;
// Safari puszcza film z dźwiękiem dopiero po kliknięciu w sam film; jedno kliknięcie wystarcza na całą grę.
export const wymagaKliku = (ua = globalThis.navigator?.userAgent ?? '') => /safari/i.test(ua) && !/chrome|chromium|crios|edg|android/i.test(ua);
let api = null;
const wczytaj = () => (api ??= new Promise((ok, zle) => {
  if (window.YT?.Player) return ok(window.YT); const stare = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { stare?.(); ok(window.YT); };
  const s = document.createElement('script'); s.src = ADRES; s.async = true; const koniec = () => { api = null; s.remove(); zle(new Error('Nie udało się połączyć z YouTube.')); }; s.onerror = koniec; setTimeout(() => window.YT?.Player || koniec(), CZEKAJ); document.head.append(s);
}));

export class YouTube {
  // ramka: element, w którym stanie film; on: { koniec, blad(kod), gra, stoi, blokada }.
  constructor(ramka, on) { this.ramka = ramka; this.on = on; this.glos = 60; this.p = null; this.moja = false; } // moja: pauza z gry, a nie kliknięta na filmie
  async start() {
    if (this.p) return this.p; const YT = await wczytaj();
    return (this.p ??= await new Promise((ok, zle) => {
      const cel = document.createElement('div'); this.ramka.replaceChildren(cel); const zegar = setTimeout(() => zle(new Error('YouTube nie odpowiada.')), CZEKAJ);
      const gracz = new YT.Player(cel, {
        width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0, fs: 0, disablekb: 1, iv_load_policy: 3, origin: location.origin },
        events: {
          onReady: () => { clearTimeout(zegar); gracz.setVolume(this.glos); ok(gracz); },
          onStateChange: ({ data }) => { if (data === YT.PlayerState.ENDED) this.on.koniec(); else if (data === YT.PlayerState.PLAYING) { this.moja = false; this.on.gra(); } else if (data === YT.PlayerState.PAUSED) { if (!this.moja) this.on.stoi(); this.moja = false; } },
          onError: ({ data }) => this.on.blad(data), onAutoplayBlocked: () => this.on.blokada(),
        },
      });
      const f = this.ramka.querySelector('iframe'); if (f) { f.referrerPolicy = 'strict-origin-when-cross-origin'; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.title = 'Film z YouTube'; } // bez adresu strony odsyłającej YouTube zgłasza błąd 153
    }));
  }
  async pokaz(id) { (await this.start()).cueVideoById(id); } // sama okładka, gdy mówi prowadzący
  async graj(id) { const p = await this.start(); if (id) p.loadVideoById(id); else p.playVideo(); }
  stop() { if (this.p?.getPlayerState?.() !== 1 && this.p?.getPlayerState?.() !== 3) return; this.moja = true; this.p.pauseVideo(); }
  set volume(v) { this.glos = Math.round(100 * Math.min(1, Math.max(0, v))); this.p?.setVolume?.(this.glos); }
  get czas() { return this.p?.getCurrentTime ? [this.p.getCurrentTime(), this.p.getDuration()] : [0, 0]; }
}
