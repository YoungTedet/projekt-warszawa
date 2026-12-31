// Mechanika filmowania do użycia w każdej misji: gracz jedzie na desce z kamerą w ręku, celuje, a gra naprawdę nagrywa to, co widać w wizjerze, i ocenia kadr. Jak zrobić z tego nowe zadanie: docs/misje.md, „Filmowanie”.
//  const F = new Filmowanie(g, aktor, ekran); F.start({ trasa, styl, bok, nazwa, naKoniec }); potem co klatkę F.krok(dt) i F.po(płótno). Sesja deski oddaje sterowanie i kamerę przez pole skate.film.
// aktor: { cel: { x, y, z, v }, droga, metr, trwa, zaraz, koniec, gleba, ustaw(trasa), jedz(), krok(dt) }; dziś jest to skater z aktor.js, ale może to być ktokolwiek, kto się rusza.
import { B, nameOf } from '../../player/gamepad.js';
import { LEVELS } from '../../skate/skater.js';
import { zaSkaterem } from './miejsce.js';
import { nazwaTriku } from './aktor.js';
import { Ocena } from './ocena.js';
import { Operator } from './operator.js';
import { Nagranie } from './nagranie.js';
import { Tasma } from './tasma.js';

const { max, min, hypot, atan, atan2, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ODLICZA = 3.2, KONIEC = 1.1, ZGUBA = 26, NIC = { gest: true, fwd: 0, back: 0, side: 0, crouch: 0 };
const OSTRE = 800; // tyle linii gry na wysokość wizjera; zapas, bo rybie oko powiększa środek
const ZAPOWIEDZ = 2.1; // s przed trikiem wizjer mówi, co będzie

export class Filmowanie {
  constructor(g, aktor, ekran) { this.g = g; this.aktor = aktor; this.ekran = ekran; this.stan = null; this.nagranie = new Nagranie(g.sound.mixer); this.tasma = new Tasma(); ekran.wlozTasme(this.tasma.plotno); }
  // Ustawia obu na starcie i odlicza. naKoniec({ powod, ...wynik oceny, klip }): powod 'gotowe' | 'gleba' (gracza) | 'jego gleba' | 'zgubiony' | 'przerwane'. klip to obietnica nagrania.
  start({ trasa, styl = 'blisko', bok = 1.6, pomoc = 1, czeka = 7, nazwa = '', opis = '', naKoniec }) {
    const g = this.g, K = g.skate, A = this.aktor; A.ustaw(trasa); this.op = new Operator(A.droga, { styl, bok, pomoc }); this.oc = new Ocena(styl); this.czeka = max(czeka, this.oc.styl.dystans + 4); /* m: od tej odległości skater zwalnia */ this.naKoniec = naKoniec; this.stan = 'start'; this.t = 0; this.byl = null; this.zagubiony = 0; this.zaslona = false; this.zaslT = 0; this.powod = null; this.trikNr = null;
    const [x, z, dir] = zaSkaterem(trasa.droga, 2.6, bok * 0.6); g.goTo(x, z); if (!K.active) { K.hop = true; g.toggleBoard(); } K.film = this; g.controls.film = this; g.ostrosc?.(); K.skater.place(x, z, dir, trasa.y ?? 0); K.input.reset(); this.op.wyceluj(K.skater, A.cel); g.controls.yaw = this.op.yaw; this.tasma.zeruj(); this.ekran.otworz({ nazwa, opis }); if (!g.controls.locked && navigator.userActivation?.isActive) g.controls.lock();
  }
  // Taśma ma 576 linii, więc w trakcie ujęcia gra nie musi rysować w pełnej ostrości okna. linie: wysokość okna w pikselach obrazu.
  ostrosc(linie) { return min(1, OSTRE / (this.ekran.kadr().h * linie)); }
  get trwa() { return !!this.stan; }
  // ---------- z sesji deski (src/skate/session.js) ----------
  // Pad, klawisze i mysz → wejście fizyki.
  wejscie(dt, { keys, mouse, pad, s }) {
    const k = (...c) => (c.some((x) => keys.has(x)) ? 1 : 0), C = this.g.controls, w = (this.we = { skret: k('KeyD') - k('KeyA'), gaz: k('KeyW') - k('KeyS'), cx: k('ArrowRight') - k('ArrowLeft'), cy: k('ArrowUp') - k('ArrowDown'), mx: -mouse[0] * 0.0019 * (C.sens ?? 1), my: -mouse[1] * 0.0019 * (C.sens ?? 1), zoom: k('KeyE') - k('KeyQ'), skok: !!this.skok, srodek: !!k('KeyF') }); this.skok = false;
    if (pad) { if (pad.any) this.pad = true; else if (keys.size || hypot(...mouse) > 6) this.pad = false; w.skret ||= pad.lx; w.gaz ||= pad.on(B.B) ? -1 : pad.on(B.A) ? 1 : pad.ly; w.cx ||= pad.rx; w.cy ||= pad.ry; w.zoom ||= pad.value(B.RT) - pad.value(B.LT); w.skok ||= pad.hit(B.X); w.srodek ||= pad.on(B.RB); if (pad.hit(B.Y)) this.przerwij(); } else this.pad = false;
    s.help = LEVELS.latwy; return this.stan === 'start' || this.stan === 'jazda' ? this.op.jazda(dt, w, s, this.aktor.cel, this.aktor.metr, this.stan === 'start') : { ...NIC, back: this.stan === 'koniec' ? 0.6 : 0 };
  }
  key(kod) { if (kod === 'Space') this.skok = true; else if (kod === 'KeyB' || kod === 'Escape' || kod === 'Backspace') this.przerwij(); return kod !== 'KeyM'; } // dźwięk da się wyciszyć zawsze, reszta gry czeka
  // Kamera gry patrzy tam, gdzie kamera w ręku. Wizjer zajmuje środek okna, więc pole widzenia całego obrazu jest odpowiednio szersze.
  kamera(camera, dt, s) { if (this.stan !== 'koniec') this.op.celuj(dt, this.we ?? {}, s, this.aktor.cel, this.stan === 'start'); const k = (this.kam = this.op.kam(s, dt)), C = this.g.controls; camera.position.set(...k.p); camera.rotation.order = 'YXZ'; camera.rotation.set(k.pitch, k.yaw, 0); C.yaw = k.yaw; C.pitch = k.pitch; const fov = (atan(k.tan / this.ekran.kadr().h) * 360) / PI; if (Math.abs(camera.fov - fov) > 0.02) { camera.fov = fov; camera.updateProjectionMatrix(); } }
  zdarzenie(typ) { if (typ === 'bail') this.zakoncz('gleba'); }

  // ---------- klatka ----------
  krok(dt) {
    if (!this.stan) return; const A = this.aktor, s = this.g.skate.skater, stoi = this.g.skate.menu.open; this.nagranie.pauza(stoi); this.ekran.pokaz(!stoi); if (stoi) { this.dt = 0; return; } this.dt = dt; this.t += dt;
    if (this.stan === 'start') { A.krok(dt); const z = ODLICZA - this.t; this.ekran.ciemno(clamp(1 - this.t / 0.5)); this.ekran.odliczaj(z > 0 && z <= 3 ? Math.ceil(z) : null); if (z <= 0) { this.stan = 'jazda'; this.t = 0; this.nagranie.start(this.tasma.plotno); this.ekran.nagrywa(true); A.jedz(); this.drga(0.4, 90); } this.hud(); return; }
    if (this.stan === 'jazda') {
      A.pilot && (A.pilot.wolniej = clamp((this.op.dal - this.czeka) / 6)); A.krok(dt); this.ocen(dt); const d = hypot(A.cel.x - s.x, A.cel.z - s.z); this.zagubiony = d > ZGUBA ? this.zagubiony + dt : 0; this.hud(d);
      if (A.gleba) this.zakoncz('jego gleba', 2.2); else if (A.koniec) this.zakoncz('gotowe'); else if (this.zagubiony > 2.5) this.zakoncz('zgubiony'); return;
    }
    A.krok(dt); if (this.powod === 'jego gleba') this.ocen(dt); this.zostalo -= dt; this.ekran.ciemno(clamp(1 - this.zostalo / 0.45)); if (this.zostalo <= 0) this.zamknij();
  }
  ocen(dt) {
    const A = this.aktor, c = A.cel, k = this.kam; if (!k) return; if ((this.zaslT -= dt) < 0) { this.zaslT = 0.1; this.zaslona = this.zasloniety(k.p, [c.x, c.y + 1, c.z]); } const q = A.trwa, O = this.oc;
    if (q !== this.trikNr) { if (this.trikNr) { const w = O.skonczTrik(!A.gleba); if (w) { this.ekran.trik(w); this.drga(w.petarda ? 0.8 : w.ok ? 0.35 : 0.1, w.petarda ? 160 : 70); } } this.trikNr = q; if (q) O.zacznijTrik(nazwaTriku(q)); } O.klatka(dt, k, c, this.zaslona);
  }
  // Ściana, drzewo albo człowiek między kamerą a skaterem.
  zasloniety(a, b) {
    const L = hypot(b[0] - a[0], b[2] - a[2]), C = this.g.collision, n = Math.floor(L / 0.35); for (let i = 1; i < n; i++) { const t = i / n; if (C.hits(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, a[1] + (b[1] - a[1]) * t, 0.04, 0.05, 0, 0)) return true; }
    const F = this.g.walkers?.fright, ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L; for (const [t, r] of [[0.3, 0.3], [0.55, 0.25], [0.8, 0.2]]) { const p = F?.touch(a[0] + ux * L * t, a[2] + uz * L * t, 0, r); if (p && p !== this.aktor.gosc && p.host !== this.aktor) return true; } return false;
  }
  hud(d = 0) {
    const E = this.ekran, O = this.oc, Z = this.aktor.zaraz, q = this.aktor.trwa; E.stan({ q: O.zywa, powod: this.stan === 'jazda' && O.t > 0.6 ? O.powod : null, t: O.t, zoom: this.op.zoom, daleko: d > 14, zaraz: q ? { nazwa: nazwaTriku(q), teraz: true } : Z && this.stan === 'jazda' && Z.za < ZAPOWIEDZ ? { nazwa: nazwaTriku(Z.q), k: clamp(1 - Z.za / ZAPOWIEDZ) } : null, k: O.k });
    const N = (i) => nameOf(this.g.controls.pad.kind, i); E.klawisze(this.pad ? [['lewa gałka', 'skręt, tempo'], ['prawa gałka', 'celowanie'], [`${N(B.LT)} ${N(B.RT)}`, 'zbliżenie'], [N(B.RB), 'wróć do skatera'], [N(B.X), 'skok'], [N(B.Y), 'przerwij']] : [['WASD', 'jazda'], [this.g.controls.locked ? 'mysz' : 'strzałki (mysz: kliknij)', 'celowanie'], ['Q E', 'zbliżenie'], ['F', 'wróć do skatera'], ['Spacja', 'skok'], ['B', 'przerwij']]);
  }
  po(plotno) { if (!this.stan || !this.dt || !this.kam) return; this.nagranie.czas(this.dt); this.tasma.klatka(plotno, this.ekran.kadr(), this.kam.K, this.g.sky.current.id === 'night' ? 1 : 0, this.dt); }
  drga(m, ms) { if (this.pad) this.g.controls.pad.rumble(m, m * 0.7, ms); }
  przerwij() { if (this.stan === 'start' || this.stan === 'jazda') this.zakoncz('przerwane', 0.45); }
  zakoncz(powod, po = powod === 'gleba' ? 1.9 : KONIEC) { if (this.stan === 'koniec') return; if (this.trikNr) { const w = this.oc.skonczTrik(!this.aktor.gleba); if (w) this.ekran.trik(w); this.trikNr = null; } this.stan = 'koniec'; this.powod = powod; this.zostalo = po; this.ekran.odliczaj(null); this.ekran.uwaga({ gleba: 'Gleba! Ujęcie do powtórki', zgubiony: 'Skater uciekł', 'jego gleba': 'Leży!' }[powod] ?? null); if (powod === 'gleba') this.ekran.pokazKamere(false); }
  zamknij() { const K = this.g.skate; this.stan = null; const klip = this.nagranie.stop(); K.film = null; this.g.controls.film = null; this.g.ostrosc?.(); this.g.controls.steal = false; this.aktor.schowaj(); this.ekran.zamknij(true); this.naKoniec?.({ powod: this.powod, ...this.oc.wynik(), klip }); }
}
