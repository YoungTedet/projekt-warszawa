// Kręcenie zapisanej linii z dowolnego miejsca: przejazd leci w kółko, a gracz ustawia kamerę. Nagranie zaczyna przejazd od początku i samo się kończy, można je robić ile razy się chce.
// Dopóki trwa, zachowuje się jak scena misji (controls.scena, src/main.js), a przez skate.film wyłącza szkło i znaki nad ulicą, tak jak zwykłe filmowanie.
import { B, nameOf } from '../../player/gamepad.js';
import { Nagranie } from '../film/nagranie.js';
import { OKO } from '../film/ocena.js';
import { Tasma } from '../film/tasma.js';
import { Kamera, NAZWY } from './kamera.js';

const TEMPA = [1, 0.5, 0.25], SZER = 1920, WYS = 1080, TAN_CZYSTY = 0.42, TAN_VX = 0.466, CZEKA = 0.9, { min, max, atan, PI, hypot } = Math;
export class Plan {
  constructor(g, duch, ekran) { this.g = g; this.duch = duch; this.ekran = ekran; this.on = false; this.trzymane = new Set(); this.nowe = []; this.mysz = [0, 0]; this.chodzi = true; /* wolno złapać kursor */ this.vx = false; this.pad = false; this.nagranie = new Nagranie(g.sound.mixer); this.tempoNr = 0; }
  // jak: 'od nowa' stawia kamerę przy pierwszym triku, inaczej zostaje tam, gdzie była.
  start(L, nazwa, naKoniec, zostaw = false) {
    const g = this.g, D = this.duch; this.L = L; this.naKoniec = naKoniec; this.klip = null; this.nagrane = null; this.czeka = 0; this.pauza = false; D.wczytaj(L); D.ustaw(); D.jedz(); D.tempo = TEMPA[this.tempoNr];
    if (!zostaw || !this.kam) { const T = L.triki[0], t = T ? (T.od + T.do) / 2 : L.czas / 3; D.skocz(t); this.kam = new Kamera(g.collision); this.kam.postaw([D.s.x, D.s.y, D.s.z], D.s.dir); this.tempoNr = 0; D.tempo = 1; D.skocz(0); this.kam.byl = null; }
    g.scene.traverse((q) => { if (/^(tor|kreda): /.test(q.name)) q.visible = false; }); /* tor i kreda zadań nie wchodzą na film; po wyjściu włącza je znowu linie.js */ this.on = true; this.nowe.length = 0; this.trzymane.clear(); this.mysz = [0, 0]; g.controls.scena = this; g.skate.film = this; g.hud.chwyt(null); g.mover.flying = true; g.mover.vx = g.mover.vz = g.mover.vy = 0; g.body.root.visible = false; this.ekran.otworz(nazwa, L); g.ostrosc?.(); if (!g.controls.locked && navigator.userActivation?.isActive) g.controls.lock();
  }
  get tempo() { return this.pauza ? 0 : this.duch.tempo; } // miasto zwalnia razem ze skaterem
  get proporcje() { return this.vx ? 4 / 3 : SZER / WYS; }
  // ---------- z controls.js i session.js ----------
  klawisz(e) { this.trzymane.add(e.code); if (!e.repeat) { this.nowe.push(e.code); this.pad = false; } return true; }
  puszczony(kod) { this.trzymane.delete(kod); }
  wskaznik(typ, x, y, mx = 0, my = 0) { this.mysz[0] += mx; this.mysz[1] += my; if (hypot(mx, my) > 3) this.pad = false; if (typ === 'dol' && !this.g.controls.locked) this.g.controls.lock(); }
  key() { return true; }
  zdarzenie() {}
  ostrosc(linie) { return this.vx ? min(1, 800 / (this.ekran.kadr(4 / 3).h * linie)) : 1; } // taśma VX ma 576 linii
  wejscie() {
    const T = (...k) => +k.some((q) => this.trzymane.has(q)), C = this.g.controls, p = C.pad.poll(), z = this.nowe.splice(0), N = (k) => z.includes(k), m = 0.0019 * (C.sens ?? 1);
    const w = { lx: T('KeyD') - T('KeyA'), ly: T('KeyW') - T('KeyS'), rx: T('ArrowRight') - T('ArrowLeft'), ry: T('ArrowUp') - T('ArrowDown'), mx: -this.mysz[0] * m, my: -this.mysz[1] * m, pion: T('Space') - T('KeyC'), zoom: T('KeyE') - T('KeyQ'), srodek: N('KeyR'), os: T('KeyX') - T('KeyZ'), rec: N('Enter') || N('NumpadEnter'), tryb: N('KeyF'), wolno: N('KeyG'), obraz: N('KeyV'), pora: N('KeyN'), stop: N('KeyP'), wyjdz: N('Escape') || N('Backspace') || N('KeyB') }; this.mysz = [0, 0];
    if (p) { if (p.any) this.pad = true; w.lx ||= p.lx; w.ly ||= p.ly; w.rx ||= p.rx; w.ry ||= p.ry; w.pion ||= p.on(B.RB) - p.on(B.LB); w.zoom ||= p.value(B.RT) - p.value(B.LT); w.srodek ||= p.hit(B.R3); w.os ||= p.on(B.RIGHT) - p.on(B.LEFT); w.rec ||= p.hit(B.A); w.tryb ||= p.hit(B.X); w.wolno ||= p.hit(B.Y); w.obraz ||= p.hit(B.UP); w.stop ||= p.hit(B.DOWN); w.pora ||= p.hit(B.L3); w.wyjdz ||= p.hit(B.B); } return w;
  }
  // ---------- klatka ----------
  klatka(dt) {
    const D = this.duch, K = this.kam, w = this.wejscie(); let skok = false; this.dt = dt; if (w.wyjdz) { if (this.nagrane !== null) { this.odrzuc = true; this.stop(); } return this.zamknij(null); }
    if (w.tryb) K.nastepny(); if (w.wolno) { this.tempoNr = (this.tempoNr + 1) % TEMPA.length; D.tempo = TEMPA[this.tempoNr]; } if (w.pora && this.nagrane === null) this.g.sky.next();
    if (w.obraz && this.nagrane === null) { this.vx = !this.vx; this.g.ostrosc?.(); } if (w.stop && this.nagrane === null) this.pauza = !this.pauza;
    if (w.rec) { if (this.nagrane !== null) return this.gotowe(); this.pauza = false; D.skocz(0); skok = true; this.nagraj(); }
    if (w.os && this.nagrane === null) { D.skocz(D.t + w.os * dt * 5); this.czeka = 0; skok = true; } else if (!this.pauza) { D.krok(dt); if (D.t >= D.o.czas) { if (this.nagrane !== null) return this.gotowe(); if ((this.czeka += dt) > CZEKA) { this.czeka = 0; D.skocz(0); skok = true; } } } else D.widac(0);
    K.krok(dt, w, D.s, skok); this.naScene(); const q = D.trwa; this.ekran.klatka({ k: this.ekran.kadr(this.proporcje), tasma: this.vx ? this.tasma.plotno : null, t: D.t, czas: D.o.czas, trik: q?.nazwa ?? '', nagrane: this.nagrane, stan: [NAZWY[K.tryb], `Tempo ${TEMPA[this.tempoNr] * 100}%`, this.vx ? 'Obraz: VX-1000' : 'Obraz: czysty', ...(this.pauza ? ['Pauza'] : [])], klawisze: this.podpowiedzi() });
  }
  podpowiedzi() {
    const N = (i) => nameOf(this.g.controls.pad.kind, i), r = this.nagrane !== null; if (r) return this.pad ? [[N(B.A), 'zakończ nagranie'], [N(B.B), 'przerwij']] : [['Enter', 'zakończ nagranie'], ['Esc', 'przerwij']];
    return this.pad ? [[N(B.A), 'nagraj'], ['lewa gałka', 'ruch'], [`${N(B.LB)} ${N(B.RB)}`, 'niżej, wyżej'], ['prawa gałka', 'celuj'], [`${N(B.LT)} ${N(B.RT)}`, 'zbliżenie'], [N(B.X), 'prowadzenie kamery'], [N(B.Y), 'zwolnione tempo'], ['krzyżak ◂ ▸', 'przewiń'], ['krzyżak ▴', 'obraz'], ['krzyżak ▾', 'pauza'], ['L3', 'pora dnia'], [N(B.B), 'wyjdź']]
      : [['Enter', 'nagraj'], ['WASD', 'ruch'], ['C Spacja', 'niżej, wyżej'], [this.g.controls.locked ? 'mysz' : 'strzałki (mysz: kliknij)', 'celuj'], ['Q E', 'zbliżenie'], ['F', 'prowadzenie kamery'], ['G', 'zwolnione tempo'], ['Z X', 'przewiń'], ['V', 'obraz'], ['P', 'pauza'], ['N', 'pora dnia'], ['B', 'wyjdź']];
  }
  // Kamera gry i środek świata (szczegóły, cienie, ludzie) jadą za kamerą gracza. Wysokość gracza zostaje ponad autami, żeby nie hamowały przed kimś, kogo nie ma.
  naScene() {
    const g = this.g, c = g.camera, K = this.kam, m = g.mover, tan = this.vx ? (TAN_VX / K.zoom) * (1 + this.oko()) : TAN_CZYSTY / K.zoom, fov = (atan(tan / this.ekran.kadr(this.proporcje).h) * 360) / PI; c.position.set(K.p.x, K.p.y, K.p.z); c.rotation.order = 'YXZ'; c.rotation.set(K.pitch, K.yaw, 0); if (Math.abs(c.fov - fov) > 0.02) { c.fov = fov; c.updateProjectionMatrix(); }
    Object.assign(m, { x: K.p.x, y: K.p.y < 0 ? K.p.y : max(2.4, K.p.y), z: K.p.z, vx: 0, vy: 0, vz: 0, yaw: K.yaw, flying: true }); g.controls.yaw = K.yaw; g.controls.pitch = K.pitch; g.body.root.visible = false;
  }
  oko() { return OKO * min(1, max(0, 1 - (this.kam.zoom - 1) / 1.2)); } // rybie oko znika przy zbliżeniu
  get tasma() { return (this._tasma ??= new Tasma()); }
  get plotno() { if (!this._plotno) { this._plotno = Object.assign(document.createElement('canvas'), { width: SZER, height: WYS }); this.c = this._plotno.getContext('2d', { alpha: false }); } return this._plotno; }
  nagraj() { this.nagrane = 0; this.odrzuc = false; this.czeka = 0; this.ekran.nagrywa(true); if (this.vx) this.tasma.zeruj(); this.nagranie.start(this.vx ? this.tasma.plotno : this.plotno, this.vx ? {} : { fps: 60, bity: 16e6 }); this.g.controls.pad.rumble?.(0.4, 0.3, 90); }
  // Tuż po narysowaniu klatki gry: wycinek okna trafia na płótno, z którego powstaje film.
  po(obraz) {
    if (!this.on || !this.dt) return; const k = this.ekran.kadr(this.proporcje); if (this.vx) this.tasma.klatka(obraz, k, this.oko(), this.g.sky.current.id === 'night' ? 1 : 0, this.dt); else if (this.nagrane !== null) { const a = obraz.width, b = obraz.height; this.plotno; this.c.drawImage(obraz, k.x * a, k.y * b, k.w * a, k.h * b, 0, 0, SZER, WYS); }
    if (this.nagrane !== null) { this.nagrane += this.dt; this.nagranie.czas(this.dt); }
  }
  stop() { const k = this.nagranie.stop(); this.nagrane = null; this.ekran.nagrywa(false); if (this.odrzuc) k.then((q) => q && URL.revokeObjectURL(q.url)); return k; }
  gotowe() { this.zamknij(this.stop()); }
  // klip: obietnica nagrania albo null, gdy gracz wychodzi.
  zamknij(klip) { const g = this.g; this.on = false; g.controls.scena = null; g.skate.film = null; g.mover.flying = false; this.duch.schowaj(); g.ostrosc?.(); this.ekran.zamknij(); this.naKoniec(klip); }
}
