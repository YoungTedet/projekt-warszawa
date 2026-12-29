// Składa telefon gracza: radio, aparat i obudowę. Wczytywany tuż po pierwszej klatce (src/main.js).
import { Radio } from './radio.js';
import { YouTube, wymagaKliku } from './youtube.js';
import { Pamiec } from '../audio/pamiec.js';
import { Telefon } from '../ui/telefon.js';
import { Aparat } from '../ui/aparat.js';
import { Mapa } from '../ui/mapa.js';
import { dzwiekiKart } from '../karty/dzwieki.js';
import { Partia } from '../karty/partia.js';
import { MuzykaPartii } from '../karty/muzyka.js';
import { portfel } from '../gracz/portfel.js';
import { pokazPortfel } from '../gracz/portfel-hud.js';
const MOWY = Object.fromEntries(Object.entries(import.meta.glob('/glosy/radio/*.mp3', { eager: true, query: '?url', import: 'default' })).map(([k, v]) => [k.split('/').pop().replace('.mp3', ''), v]));

// Odtwarzacz <audio> podłączony do szyny radia; źródło to adres albo plik z dysku gracza.
function odtwarzacz(sound, { koniec, blad }) {
  const el = new Audio(); let adres = null, wpiety = false; el.preload = 'auto'; el.onended = koniec; el.onerror = () => { if (el.src) blad(); };
  const wepnij = () => { sound.start(); if (!wpiety && sound.ctx) { wpiety = true; sound.ctx.createMediaElementSource(el).connect(sound.bus.radio); } };
  return {
    graj(zrodlo) { wepnij(); if (zrodlo) { if (adres) URL.revokeObjectURL(adres); adres = typeof zrodlo === 'string' ? null : URL.createObjectURL(zrodlo); el.src = adres ?? zrodlo; } el.play().catch((e) => { if (e.name === 'NotSupportedError') blad(); }); },
    pauza() { el.pause(); }, stop() { el.pause(); }, get czas() { return [el.currentTime, el.duration]; },
  };
}
export function zalozTelefon({ root, controls, sound, pora, naDesce, miejsce, mapa }) {
  // Pod ścianą kart miasto stoi, więc jego dźwięki cichną; radio gra dalej.
  const cisza = (on) => { const M = sound.mixer, t = sound.ctx?.currentTime; if (sound.ctx) for (const n of Object.keys(M.bus)) if (n !== 'radio') M.bus[n].gain.setTargetAtTime(on ? 0 : M.busLevel(n), t, on ? 0.12 : 0.3); };
  let telefon = null; const pamiec = new Pamiec(undefined, undefined, 'warszawa3d.radio.slyszane'), slyszane = { kiedy: (id) => (pamiec.at[id] ? Math.max(0, pamiec.now() - pamiec.at[id]) : Infinity), dodaj: (id) => pamiec.add(id) };
  const radio = new Radio({ mowy: MOWY, slyszane, klik: wymagaKliku(), odtworz: (on) => odtwarzacz(sound, on), film: (on) => new YouTube(root.appendChild(document.createElement('div')), on), zmiana: () => { if (telefon) sound.mixer.gra = radio.gra; telefon?.rysuj(); } });
  const aparat = new Aparat(root, { miejsce, rodzaj: () => (telefon?.przez === 'pad' ? telefon.rodzaj : null), dzwiek: () => { if (!sound.ctx) return; const to = sound.bus.radio; sound.hit(3200, 0.035, 0.5, 2, 'bandpass', { to }); sound.hit(1700, 0.06, 0.4, 2, 'bandpass', { to, delay: 0.07 }); } });
  telefon = controls.telefon = new Telefon(root, { controls, radio, aparat, mixer: sound.mixer, pora, naDesce, karty: { dzwiek: dzwiekiKart(sound), cisza }, dzwonek: () => { if (!sound.ctx) return; const to = sound.bus.radio; sound.hit(1180, 0.14, 0.4, 14, 'bandpass', { to }); sound.hit(1570, 0.22, 0.4, 14, 'bandpass', { to, delay: 0.11 }); } }); pokazPortfel(root, portfel, { dzwiek: dzwiekiKart(sound) }); controls.partia = new Partia(root, { controls, kolekcja: () => telefon.talia.K, dzwiek: dzwiekiKart(sound), muzyka: (okno) => new MuzykaPartii({ sound, controls, okno }) }); radio.yt.ramka.remove(); radio.yt.ramka = telefon.film;
  // Szum powietrza podczas odlotu i lądowania mapy.
  const szum = (s, wGore) => { if (sound.ctx) sound.hit(wGore ? 260 : 1100, s * 0.9, 0.16, 0.7, 'bandpass', { to: sound.bus.radio, slide: wGore ? 4 : 0.25 }); };
  telefon.mapa = new Mapa(root, { ...mapa, szum, rodzaj: () => (telefon.przez === 'pad' ? telefon.rodzaj : null) });
  const glos = () => { radio.yt.volume = sound.mixer.radio; }; sound.mixer.onApply = glos; glos();
  // Przesiadka na drugi kawałek mapy wczytuje stronę od nowa: radio pamięta stację i piosenkę, a gra dalej, gdy tylko przeglądarka pozwoli na dźwięk.
  telefon.radioDalej = () => (radio.gra && radio.zrodlo === 'youtube' ? { y: (radio.teraz?.p ?? radio.kolejka.find((q) => q.p)?.p)?.y ?? null } : null);
  telefon.wznowRadio = (d) => {
    if (!d) return; const kiedy = ['pointerdown', 'keydown'], graj = () => { kiedy.forEach((k) => removeEventListener(k, graj)); if (!radio.gra) radio.graj(radio.lista.find((p) => p.y === d.y) ?? null); };
    if (navigator.userActivation?.hasBeenActive) graj(); else kiedy.forEach((k) => addEventListener(k, graj));
  };
  return telefon;
}
