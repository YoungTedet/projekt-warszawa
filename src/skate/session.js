import { Carry, canCarry } from './carry.js';
import { Skater, TUNE, LEVELS, SIMPLE } from './skater.js';
import { Rider } from './rider.js';
import { FLIPS, GOALS, howto, why } from './tricks.js';
import { cityEdges } from './edges.js';
import { Places } from '../audio-places.js';
import { DRAG } from './opor.js';
import { Kerbs } from './kerbs.js';
import { stand } from './stand.js';
import { mount, canReach } from './parked.js';
import { przed, daleko } from './wskok.js';
import { SkateInput } from './input.js';
import { Plytki } from './plytki.js';
import { SkateCam, trunks } from './camera.js';
import { Oczy } from './oczy.js';
import { labels, TABLE } from './labels.js';
import { LESSONS, TRUD, placeSpots } from './spots.js';
import { trasyTrudne } from '../misje/linie/trudne.js';
import { zamek } from '../obszar.js';
import { SHAPES, shapePoints } from './gestures.js';
import { hasZagroda, toWorld, FRAME } from './zagroda.js';
import { createSkateHud } from '../ui/skatehud.js';
import { createMenu } from '../ui/menu.js';
import { graphicsTab } from '../ui/graphics-menu.js';
import { gestureSvg } from '../ui/stick.js';
import { B, nameOf } from '../player/gamepad.js';
import { portfel, zl } from '../gracz/portfel.js';
import { poziom, ranking } from '../gracz/ranking.js';
import { zaplac } from './nagrody.js';

const KEY = 'warszawa3d.deska', calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SETTINGS = { scheme: 'gesty', level: 'normalny', goofy: false, rumble: true, sens: 1, stick: true, kamera: 'za' };
const NONE = { fwd: 0, back: 0, side: 0, crouch: 0 }, Z_MISJI = new Set(['skejt', 'linia', 'statysta']); // Z_MISJI: miejsca, w których start ustala misja, więc gracz nie stawia tam znacznika
const caly = (c) => Number.isFinite(c.x + c.y + c.z + c.yaw + c.pitch + c.fov); // zepsuta kamera (NaN) zostałaby taka do zejścia z deski, więc wraca za jeźdźca
const cap = (t) => t[0].toUpperCase() + t.slice(1), num = (v, d = 0) => v.toFixed(d).replace('.', ',');

// Łączy fizykę deski z wejściem, kamerą, wskaźnikami, menu i dźwiękiem.
// Lista wyzwań w menu, pogrupowana według trudności.
const poziomami = (l) => [1, 2, 3].flatMap((t) => l.filter((q) => q.trud === t).map((q, i) => (i ? q : { ...q, head: TRUD[t].dla })));
export class SkateSession {
  constructor({ scene, city, collision, controls, hudRoot, sound, onToggle, graphics = null }) {
    this.graphics = graphics; this.wide = 0; // wide: stopnie dodane do pola widzenia kamery w ustawieniach grafiki
    const kerbs = new Kerbs(city.tiles), later = [], edges = cityEdges(city, collision, kerbs, later);
    this.world = collision; this.controls = controls; this.sound = sound; this.active = false; this.hum = 0; this.memo = {};
    this.skater = new Skater(collision, edges, (t, d) => this.event(t, d ?? {})); this.skater.kerbs = kerbs; this.dokladaj(later[0]); this.walkers = null; this.skater.people = (x, z, y) => this.walkers?.fright?.touch(x, z, y) ?? null; /* walkers: piesi z symulacji ruchu, podstawiani w main.js po wczytaniu miasta */ this.rider = new Rider(scene); this.skater.cialo = () => this.rider.cialo(this.skater); this.rider.style = new URLSearchParams(location.search).get('styl') ?? 'uliczny'; this.input = new SkateInput(); this.cam = new SkateCam(collision, trunks(city.tiles)); this.oczy = new Oczy(); this.zOczu = false; /* widok z oczu skatera: teraz, w tej klatce */ this.film = null; /* filmowanie (src/misje/film/filmowanie.js): przejmuje sterowanie i kamerę, a fizyka i postać zostają */ this.nagrywa = null; /* zapis własnych linii (src/misje/moje-linie/zapis.js): dostaje zdarzenia i stan deski po każdym kroku */ this.onKamera = null; /* main.js robi z niego płynny przejazd kamery */
    const miejsca = (this.sound.places ??= new Places(city)); miejsca.plyta = (x, z) => this.plyty?.(x, z); this.skater.surface = (x, z) => (this.skater.y > 0.12 || this.skater.y < -0.05 ? 0 : DRAG[miejsca.at(x, z)] ?? 0); // plyty: drewniane płyty na trawie (rzeczy.js), podstawia main.js
    const plytki = new Plytki(city.tiles); this.skater.studs = (x, z, y) => plytki.at(x, z, y);
    this.spots = zamek ? [] : placeSpots(hasZagroda(city.bounds) ? { toWorld, angle: FRAME.angle } : null, trasyTrudne()); this.spot = null;
    let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* brak dostępu do pamięci */ }
    this.best = saved.best || 0; this.rec = { line: 0, grind: 0, air: 0, man: 0, ...saved.rec }; this.spotBest = saved.spots ?? {}; this.lesson = saved.lesson ?? 0; this.set = { ...SETTINGS, ...saved.set }; if (!LEVELS[this.set.level]) this.set.level = 'normalny'; if (this.set.scheme !== 'proste') this.set.scheme = 'gesty';
    this.skater.done = new Set(saved.done || []);
    this.ui = createSkateHud(hudRoot); this.menu = controls.menu = createMenu(hudRoot, { tabs: this.tabs(), onOpen: () => { document.exitPointerLock?.(); }, onClose: () => { this.input.feet.reset(); } });
    controls.pad.onChange = (what, kind) => { this.L = null; this.ui.toast({ 'podłączony': `Pad podłączony. Menu gry: ${nameOf(kind, B.MENU)}, deska: ${nameOf(kind, B.Y)}`, 'odłączony': 'Pad odłączony, gra przechodzi na klawiaturę', 'nieznany': 'Ten pad nie zgłasza standardowego układu przycisków, więc gra go nie obsłuży' }[what]); if (what === 'podłączony') this.input.device = 'pad'; else if (what === 'odłączony') this.input.device = 'klawiatura'; this.card(); this.menu.redraw(); };
    this.falls = 0; /* licznik gleb, czytają go głosy przechodniów */ this.parked = null; this.carry = new Carry(); /* deska w dłoni po zejściu */ this.onToggle = onToggle; this.tip = { t: 0 }; // parked = deska zostawiona w świecie
    this.apply(); this.ui.score(0, this.best, 1); this.ui.progress(this.skater.done.size, GOALS.length); zaplac(portfel, this.skater.done, this.spotBest);
  }
  // Reszta krawędzi (edges.js: rest) dochodzi w tle, po 3 ms naraz, żeby nie wydłużać wczytywania ani nie szarpać obrazem.
  dokladaj(more) {
    const step = () => { const t = performance.now(); while (performance.now() - t < 3) { const { value, done } = more.next(); if (done) { this.krawedzie = true; return; } if (value) this.skater.krawedz(value); } setTimeout(step, 12); };
    if (more) setTimeout(step, 300);
  }
  usesPad() { return !!this.controls.pad.raw && this.controls.pad.index !== null && (this.input.device === 'pad' || !this.active); }
  apply() { const S = this.set; this.input.scheme = S.scheme; this.input.sens = S.sens; this.controls.pad.rumbleOn = S.rumble; if (this.skater.goofy !== S.goofy) { this.skater.goofy = S.goofy; this.skater.switched = !this.skater.switched; } this.L = null; if (this.active) this.controls.steal = this.kradnie(); }
  // Mysz porusza stopami; z oczu patrzy, a stopami porusza dopiero z przytrzymanym lewym przyciskiem.
  kradnie() { return this.set.scheme === 'gesty' && (!this.zOczu || this.controls.lewy); }
  zmienKamere() { const S = this.set; S.kamera = S.kamera === 'oczy' ? 'za' : 'oczy'; this.save(); this.L = null; this.ui.toast(S.kamera === 'oczy' ? (this.input.device === 'pad' ? 'Kamera: oczami skatera' : S.scheme === 'gesty' ? 'Kamera: oczami skatera. Mysz obraca głowę, triki z przytrzymanym lewym przyciskiem' : 'Kamera: oczami skatera') : 'Kamera: za deską'); this.card(); }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ best: this.best, done: [...this.skater.done], rec: this.rec, spots: this.spotBest, lesson: this.lesson, set: this.set })); } catch { /* jw. */ } }

  // y = wysokość stóp pieszego; z lotu nisko nad podestem ląduje się na nim, z wysoka na ulicy.
  // pieszo: { legs, stride, me, run } gracza na nogach; z nich deska wchodzi pod stopy płynnie (wskok.js).
  enter(x, z, yaw, y = 0, flying = false, pieszo = null) {
    if (flying) { const f = this.world.floor(x, z, y); y = y - f < 4 ? f : 0; }
    const held = this.carry.on, reka = held ? Object.assign(new Carry(), this.carry) : null; this.carry.stop(); const B = this.parked, again = this.again && this.mark, p0 = again ? { x: this.mark[0], z: this.mark[1], dir: this.mark[2], y: this.mark[3], near: false } : B ? mount(this.world, { x, z, y }, B, yaw) : { ...stand(this.world, x, z, y), dir: yaw, near: false }, plynnie = pieszo && !again && !this.hop && Math.hypot(p0.x - x, p0.z - z) < (p0.near ? 4 : 0.6), p = plynnie && !p0.near ? { ...p0, ...przed(this.world, p0, p0.dir, daleko(Math.max(pieszo.run, 0.7 * Math.hypot(pieszo.me.vx, pieszo.me.vz))), stand) } : p0;
    this.far = !!again || !!this.hop; this.again = this.hop = false; this.parked = null; this.ui.foot(null); if (!again && !(this.mark && (B?.fell || this.moj))) this.mark = [p.x, p.z, p.dir, p.y]; // po glebie znacznik zostaje, a postawiony przez gracza (moj) zawsze; far: skok na inne miejsce, bez przejazdu kamery
    this.active = true; this.skater.place(p.x, p.z, p.dir, p.y); this.rider.mount(this.skater, p.near ? B : null, plynnie ? { world: this.world, ...pieszo, run: Math.min(5.5, pieszo.run), carry: reka } : null); this.input.reset(); this.rider.root.visible = true; this.ui.toggle(true); this.cam.reset(this.skater); this.oczy.reset(this.skater); this.controls.pitch = this.cam.pitch; this.controls.takeMouse(); this.controls.lastLook = 0; this.apply(); this.card();
  }
  // Zwraca miejsce dla pieszego (ten sam poziom, poza stopniami i ścianą) i kierunek kamery. Deska zostaje w świecie.
  leave() {
    if (!this.film) this.nagrywa?.zejscie(); const s = this.skater, hand = canCarry(s), pitch = this.zOczu ? Math.max(this.controls.pitch, -0.12) : this.controls.pitch; /* z oczu patrzył na deskę, a pieszo ma patrzeć przed siebie */ if (hand) this.rider.handOver(this.carry, s); s.stepOff(); this.active = false; this.zOczu = false; this.rider.zOczu(false); s.paused = false; this.controls.steal = false; this.parked = hand ? null : s.loose; if (hand) s.loose.rest = true; this.tip = { t: 0 }; this.L = null; if (!hand) this.rider.park(this.parked, null, 1); this.ui.toggle(false, !hand && this.parked.fell); this.sound.skate(null);
    return { x: s.x, y: s.y, z: s.z, yaw: this.controls.yaw, pitch, hand };
  }
  // Teleport w inne miejsce: deska nie zostaje w poprzednim.
  forget() { if (this.active) return; this.carry.stop(); this.parked = null; this.mark = null; this.moj = false; this.rider.root.visible = false; this.ui.foot(null); }
  // Powrót do znacznika pieszo, także tuż po glebie: od razu na desce.
  retry() { if (!(this.parked || this.carry.on) || !this.mark) return false; this.again = true; this.onToggle(); this.back(); return true; }
  // Co klatkę, gdy gracz chodzi: deska dotacza się i leży, a podpowiedź mówi, czy da się na nią wejść.
  // legs: nogi pieszego (kierunek ciała i chód), dopóki deska jest w dłoni.
  walk(dt, me, legs) {
    if (this.carry.on) { const C = this.carry, yaw = legs.yaw + Math.PI / 2; this.rider.carried(me, yaw, C.board(yaw, legs.sway), dt); this.rider.root.visible = !me.flying; const q = this.tip; q.t += dt; const show = !me.flying && q.t < 7; if (show !== q.show) { q.show = show; this.ui.foot(show ? `${this.lab().off}: deska na ziemię i jedziesz` : null, show ? `${this.lab().jump}: skok` : ''); } return; }
    const B = this.parked; if (!B) return; const s = this.skater, W = this.world, raw = this.controls.pad.raw, dev = raw && (raw.buttons.some((b) => b.value > 0.4) || raw.axes.some((a) => Math.abs(a) > 0.4)) ? 'pad' : this.controls.keys.size ? 'klawiatura' : this.input.device;
    if (dev !== this.input.device) { this.input.device = dev; this.L = null; this.tip.n = 0; }
    if (!this.menu.open) s.update(NONE, dt); const d = Math.hypot(B.x - me.x, B.z - me.z); this.rider.park(B, W.slope(B.x, B.z, B.y), dt);
    this.rider.root.visible = d < 120 && !(me.y - B.y > 2.5 && Number.isFinite(W.under?.ceil(B.x, B.z, B.y) ?? Infinity)); // przez ulicę nie widać deski leżącej w podziemiach
    const q = this.tip; q.t += dt; if (q.t < (q.n ?? 0)) return; q.n = q.t + 0.15; const near = canReach(W, me, B), L = this.lab(); if (near !== q.near) { q.near = near; q.since = q.t; }
    const show = !me.flying && (near || q.t - q.since < 9); this.ui.foot(show ? (near ? `${L.off}: wejdź na deskę` : `${L.off}: przywołaj deskę i jedź`) : null, show ? (B.fell ? `${cap(L.back)}: od znacznika` : `${L.jump}: skok`) : '');
  }
  back() { this.skater.place(...this.mark); this.input.reset(); this.cam.reset(this.skater); this.oczy.reset(this.skater); this.controls.yaw = this.mark[2]; this.ui.call('Od nowa', '', 'small'); this.event('wrocil', {}); }
  drop() { const s = this.skater; if (s.state !== 'roll') return; if (Z_MISJI.has(this.spot?.id)) return this.ui.call('Tu startujesz zawsze z tego samego miejsca', `Od nowa: ${this.lab().back}`, 'small'); this.mark = [s.x, s.z, s.dir, s.y]; this.moj = true; this.ui.call('Znacznik postawiony', `Powrót tutaj: ${this.lab().back}`, 'small'); }
  // Klawisz wciśnięty na desce; true, gdy nie ma trafić do reszty gry.
  key(code) {
    if (this.film) return this.film.key(code);
    if (!this.active) return code === 'KeyR' && this.retry();
    if (code === 'KeyR') { this.back(); return true; } if (code === 'KeyT') { this.drop(); return true; } if (code === 'KeyV') { this.zmienKamere(); return true; } if (code === 'KeyH') { this.menu.show('Triki'); return true; }
    return this.input.key(code);
  }
  goSpot(q) { if (!this.active) { this.hop = true; this.controls.onAction('key', 'KeyB'); } if (!this.active) return; const [x, z, yaw] = q.start, f = this.world.findFree(x, z); this.mark = [f.x, f.z, yaw]; this.moj = false; this.back(); this.spot = q; this.card(); }

  // ---------- menu ----------
  tabs() {
    const S = () => this.set, change = (k, list) => (d) => { const i = list.findIndex((v) => v === S()[k]); S()[k] = list[(i + d + list.length) % list.length]; this.apply(); this.save(); this.card(); }, on = (v) => (v ? 'tak' : 'nie'), key = (c) => () => { this.controls.onAction('key', c); };
    return [
      { name: 'Miasto', items: () => [{ label: this.active ? 'Zejdź z deski' : 'Wejdź na deskę', act: key('KeyB') }, { label: 'Mapa', sub: 'przenieś się w dowolne miejsce', act: () => { this.controls.telefon?.otworzMape(); } }, { label: 'Pora dnia', sub: 'dzień, złota godzina, noc', act: key('KeyN') }, { label: 'Lot', sub: 'włącz lub wyłącz', act: key('KeyF') }, { label: 'Dźwięk', sub: 'włącz lub wycisz', act: key('KeyM') }, { label: 'Portfel', sub: 'pieniądze za triki, wyzwania i misje', value: zl(portfel.stan), act: () => true }] },
      { name: 'Wyzwania', items: () => poziomami([...this.spots.map((q) => { const b = this.spotBest[q.id]; return { trud: q.trud, label: q.name, sub: q.text, on: b !== undefined, value: b === undefined ? 'jedź' : num(b, q.val[1] === ' m' ? 1 : 0) + q.val[1], act: () => this.goSpot(q) }; }), ...(this.linie?.() ?? [])]) }, // linie: src/misje/linie/linie.js
      { name: 'Moje linie', items: () => this.mojeLinie?.() ?? [] }, // src/misje/moje-linie/moje-linie.js
      { name: 'Ranking', html: () => { const p = poziom(ranking.elo), h = ranking.historia.slice(0, 6); return `<h3>Poziom ${p.nr}: ${p.nazwa}</h3><p>Miejsce ${ranking.miejsce}, ranking ${ranking.elo}${p.do ? `, następny poziom od ${p.do}` : ''}. Punkty dostajesz za mecze S.K.A.T.E., misje i wyzwania.</p><table>${ranking.tabela.map((s) => `<tr><td>${s.nr}. ${s.ja ? `<b>${s.imie}</b>` : s.imie}</td><td>${s.elo}</td><td>${s.gdzie}</td></tr>`).join('')}</table>${h.length ? `<h3>Ostatnio</h3><table>${h.map((q) => `<tr><td>${q.za}</td><td>${q.ile < 0 ? '−' : '+'}${Math.abs(q.ile)}</td></tr>`).join('')}</table>` : ''}`; } },
      { name: 'Triki', html: () => { const m = this.feetSide(), names = { ollie: 'Ollie', nollie: 'Nollie', ...Object.fromEntries(Object.entries(FLIPS).map(([k, f]) => [k, f.name])) }, R = this.rec; return `<h3>Gesty stopami (${this.lab().pad ? 'prawa gałka' : 'mysz lub strzałki'})</h3><div class="shapes">${Object.keys(SHAPES).map((k) => `<div>${gestureSvg(shapePoints(k, m), 60)}<br>${cap(names[k])}</div>`).join('')}</div><p>Czerwona kropka to przysiad. Rysunki są dla ustawienia ${m > 0 ? 'z lewą' : 'z prawą'} stopą z przodu; po obrocie na switch strony się odwracają.</p><h3>Rekordy</h3><table><tr><td>Punkty bez resetu</td><td>${this.best.toLocaleString('pl-PL')}</td></tr><tr><td>Najlepsza linia</td><td>${R.line.toLocaleString('pl-PL')} pkt</td></tr><tr><td>Najdłuższy ślizg</td><td>${num(R.grind, 1)} m</td></tr><tr><td>Najdłuższy manual</td><td>${num(R.man, 1)} m</td></tr><tr><td>Najwyższy lot</td><td>${num(R.air, 2)} m</td></tr></table><h3>Do zaliczenia: ${GOALS.filter(([id]) => this.skater.done.has(id)).length} z ${GOALS.length}</h3><table>${GOALS.map(([id, n]) => `<tr><td>${n}${this.skater.done.has(id) ? ' (zaliczony)' : ''}</td><td>${howto(id, this.lab(), m)}</td></tr>`).join('')}</table>`; } },
      { name: 'Sterowanie', html: () => { const k = this.controls.pad.kind, P = labels('pad', S().scheme, k), G = labels('klawiatura', 'gesty'), row = (a, b) => `<tr><td>${cap(a)}</td><td>${b}</td></tr>`, t = (L) => TABLE.gesty.filter(([id]) => L[id]).map(([id, x]) => row(L[id], x)).join(''); return `<h3>Pad na desce</h3><table>${t(P)}</table><h3>Pad pieszo i w locie</h3><table>${TABLE.pieszo.map(([a, x]) => row(typeof a === 'number' ? nameOf(k, a) : a, x)).join('')}</table><h3>Klawiatura i mysz, gesty${S().scheme === 'gesty' ? ' (włączone)' : ''}</h3><table>${t(G)}</table><h3>Klawiatura, sterowanie proste${S().scheme === 'proste' ? ' (włączone)' : ''}</h3><table>${TABLE.proste.map(([a, x]) => row(a, x)).join('')}</table>`; } },
      { name: 'Ustawienia', items: () => [
        { label: 'Klawiatura', sub: 'Gesty: mysz lub strzałki poruszają stopami. Proste: każdy trik ma swój klawisz.', value: S().scheme, adjust: change('scheme', ['gesty', 'proste']) },
        { label: 'Kamera na desce', sub: `Oczami skatera: szersze pole widzenia, mysz obraca głowę, a triki myszą robisz z lewym przyciskiem. Skrót: ${this.controls.pad.raw ? nameOf(this.controls.pad.kind, B.R3) : 'V'}.`, value: S().kamera === 'oczy' ? 'oczami skatera' : 'za deską', adjust: () => this.zmienKamere() },
        { label: 'Poziom', sub: { latwy: 'Deska zawsze wybija wysoko, trafia na krawędzie i łatwiej o balans.', normalny: 'O wysokości i triku decyduje gest. Łapanie deski jest automatyczne.', hardcore: 'Niższe wybicie, słabsze odepchnięcie, bez pomocy. Deskę łapiesz osobnym pchnięciem.' }[S().level], value: LEVELS[S().level].name, adjust: change('level', Object.keys(LEVELS)) },
        { label: 'Ustawienie', sub: 'Która stopa jedzie z przodu.', value: S().goofy ? 'goofy (prawa)' : 'regular (lewa)', adjust: change('goofy', [false, true]) },
        { label: 'Wibracje pada', value: on(S().rumble), adjust: change('rumble', [true, false]) }, { label: 'Czułość myszy', value: num(S().sens * 100) + '%', adjust: change('sens', [0.6, 0.8, 1, 1.3, 1.7]) }, { label: 'Podgląd gałki', value: on(S().stick), adjust: change('stick', [true, false]) },
        { label: 'Lekcje od początku', act: () => { this.lesson = 0; this.memo = {}; this.save(); this.card(); } }, { label: 'Pomiń lekcje', act: () => { this.lesson = LESSONS.length; this.save(); this.card(); } }] },
      ...(this.graphics ? [graphicsTab(this.graphics, { pixels: () => { const c = this.controls.dom; return `${c.width} × ${c.height}`; } })] : []),
    ];
  }

  // ---------- podpowiedzi ----------
  lab() { return (this.L ??= labels(this.input.device === 'pad' || (!this.active && !this.parked && this.controls.pad.index !== null) ? 'pad' : 'klawiatura', this.set.scheme, this.controls.pad.kind)); }
  feetSide() { return this.skater.switched ? -1 : 1; }
  card() {
    if (!this.active) return; const L = this.lab(), m = this.feetSide(), draw = (id) => (L.gest ? gestureSvg(shapePoints(id, m)) : ''), l = LESSONS[this.lesson];
    const wlasna = this.spot?.karta?.(); if (wlasna) return this.ui.card(wlasna.tytul, wlasna.tekst, wlasna.ksztalt ? draw(wlasna.ksztalt) : '', wlasna.stopka); // misja z własną podpowiedzią (src/misje/skejt)
    if (this.spot) { const q = this.spot, b = this.spotBest[q.id]; return this.ui.card(`${q.name}, ${TRUD[q.trud]?.nazwa ?? 'wyzwanie'}`, q.text + (b !== undefined ? ` Zaliczone, rekord ${num(b, q.val[1] === ' m' ? 1 : 0)}${q.val[1]}.` : ''), '', `Od nowa: ${L.back}`); }
    if (l) return this.ui.card(`Lekcja ${this.lesson + 1} z ${LESSONS.length}: ${l.name}`, l.text ? l.text(L) : howto(l.goal, L, m), l.shape ? draw(l.shape) : '', `Menu i pomijanie lekcji: ${L.menu}`);
    const next = GOALS.find(([id]) => !this.skater.done.has(id)); this.ui.card(next ? `Następny trik: ${next[1]}` : 'Wszystkie triki zaliczone', next ? howto(next[0], L, m) : 'Teraz łącz je w długie linie i popraw rekordy w wyzwaniach.', next ? draw(next[0]) : '', `Wyzwania, triki, sterowanie: ${L.menu}`, true);
  }
  learned() { this.ui.call(`${LESSONS[this.lesson].name}: gotowe`, '', 'small clean'); this.lesson++; this.memo = {}; this.save(); this.card(); }

  event(type, d) {
    this.sound.event(type, d); const s = this.skater, ui = this.ui, pad = this.input.device === 'pad' ? this.controls.pad : null; if (!this.active && type !== 'wrocil') return;
    if (type === 'knock') { this.walkers?.fright?.knock(d.person, { v: d.v, ux: -Math.sin(d.dir), uz: -Math.cos(d.dir), x: s.x, z: s.z, rag: s.fall?.rag ?? null }); return; } // człowiek też się przewraca
    if (!this.film) this.nagrywa?.zdarzenie(type, d);
    if (this.film) { if (type === 'bail') this.falls++; this.film.zdarzenie(type, d); return; }
    if (LESSONS[this.lesson]?.ev?.(type, d)) this.learned();
    if (type === 'pop') pad?.rumble(0.12, 0.35 * d.power, 45); else if (type === 'rzucona') pad?.rumble(0.3, 0.35, 60); else if (type === 'wskok') pad?.rumble(0.18, 0.2, 60); else if (type === 'touch') pad?.rumble(0.2 + s.impact * 0.7, 0.3, 90); else if (type === 'bail') pad?.rumble(1, 0.8, 260); else if (type === 'catch') pad?.rumble(0, 0.4, 40); else if (type === 'grind' || type === 'revert') pad?.rumble(0.3, 0.5, 80); else if (type === 'plytki') pad?.rumble(0.25 + 0.35 * d.k, 0.7, 110); else if (type === 'kerb') pad?.rumble(0.3 * (d.k ?? 0.3) + 0.15, 0.25, 60);
    if (type === 'land' && d.points) {
      const R = this.rec; ui.bank(d.points > R.line && R.line ? 'Nowy rekord linii' : d.clean ? 'Czyste lądowanie' : d.sketchy ? 'Krzywo, ale stoisz' : 'Wylądowane', d.points);
      this.best = Math.max(this.best, s.score); R.line = Math.max(R.line, d.points); for (const k of ['grind', 'air', 'man']) R[k] = Math.max(R[k], d.best[k]);
      for (const q of this.spots) if (Math.hypot(d.x - q.start[0], d.z - q.start[1]) < q.r + 15 && q.ok(d)) { const v = q.val[0](d), old = this.spotBest[q.id]; if (old === undefined || v > old) { this.spotBest[q.id] = v; this.naWyzwanie?.(q.id); ui.toast(old === undefined ? `Wyzwanie zaliczone: ${q.name}` : `Nowy rekord miejsca: ${num(v, q.val[1] === ' m' ? 1 : 0)}${q.val[1]}`); } }
      ui.score(s.score, this.best, s.combo); ui.progress(GOALS.filter(([id]) => s.done.has(id)).length, GOALS.length); this.save(); zaplac(portfel, s.done, this.spotBest); this.card();
    } else if (type === 'bail') { this.falls++; const tip = why(d.reason, d.why, this.lab()); ui.call(d.reason, tip, 'bail'); ui.gleba(d.points); ui.score(s.score, this.best, 1); }
    else if (type === 'catch' && !d.auto) ui.call(d.perfect ? 'Złapana idealnie' : 'Złapana', '', 'small');
    else if (type === 'missCatch') ui.call(d.early ? 'Za wcześnie' : 'Za późno', `o ${num(d.off, 2)} s`, 'small bail');
    else if (type === 'grind') ui.call(d.name, '', 'small');
    else if (type === 'fakie') this.card();
  }

  update(dt, camera) {
    const s = this.skater, C = this.controls, now = performance.now(), mouse = C.takeMouse(); let pad = C.pad.poll(); this.wyjdz = false; // wyjdz: w tej klatce na padzie wciśnięto B (wspinanie się z wykopu, main.js)
    s.paused = this.menu.open; if (s.paused) { if (pad) this.menu.pad(pad, now, B); this.sound.skate(null); this.view(camera, 1e-3); return; }
    if (pad) {
      if (pad.hit(B.MENU) || pad.hit(B.VIEW)) { this.input.device = 'pad'; this.L = null; this.menu.show(); this.view(camera, 1e-3); return; }
    }
    if (this.film) return this.filmuje(dt, camera, mouse, pad);
    if (pad) {
      pad = C.telefon?.pad(pad, now) ?? pad; if (pad.hit(B.R3)) this.zmienKamere(); this.wyjdz = pad.hit(B.B);
      if (pad.hit(B.Y)) { C.onAction('key', 'KeyB'); return; } if (pad.hit(B.DOWN)) this.drop(); if (pad.hit(B.UP)) this.back(); // otwarty telefon zabiera krzyżak dla siebie
    }
    const side = this.feetSide(), inp = this.input.frame(dt, { keys: C.keys, mouse, pad, s }), gest = this.input.gest; C.steal = this.kradnie();
    if (this.hand !== this.input.device) { this.hand = this.input.device; this.L = null; this.card(); } // podpowiedzi idą za urządzeniem, którego gracz użył ostatnio
    s.help = !gest && this.set.level === 'normalny' ? SIMPLE : LEVELS[this.set.level];
    if (s.fall && s.state === 'bail') s.fall.look = C.yaw;
    const wskok = this.rider.wskok?.wolno ?? 2; // dopóki gracz wskakuje, deska go jeszcze nie słucha
    s.update(this.rider.idle.wake(inp) || !wskok ? { ...NONE, gest: inp.gest } : wskok === 1 ? { ...NONE, gest: inp.gest, fwd: inp.fwd, side: inp.side } : inp, dt); if (!this.active) return; if (s.state === 'off') { this.view(camera, dt); this.onToggle(); return; } // postać wstała: dalej pieszo, na deskę wchodzi się klawiszem
    if (!this.rider.wskok) this.nagrywa?.krok(s, dt); if (side !== this.feetSide() && gest && s.state === 'roll') this.card();
    const l = LESSONS[this.lesson]; if (l?.ok?.(s, this.memo, dt)) this.learned();
    if (s.state === 'grind' && this.input.device === 'pad' && now - this.hum > 90) { this.hum = now; C.pad.rumble(s.grind.rail ? 0.05 : 0.18, s.grind.rail ? 0.3 : 0.2, 110); }
    if (s.drga > 0.2 && this.input.device === 'pad' && now - this.hum > 70) { this.hum = now; C.pad.rumble(0.15 + 0.3 * s.drga, 0.35 + 0.35 * s.drga, 90); }
    this.rider.update(s, dt); this.sound.skate(s); this.meters(gest); this.view(camera, dt);
  }
  // Jazda z telefonem w ręku: wejście i kamera z misji. Po glebie widać całe ciało, a koniec ujęcia i tak należy do misji, więc gracz nie zsiada sam.
  filmuje(dt, camera, mouse, pad) { const s = this.skater, F = this.film, C = this.controls; C.steal = true; const inp = F.wejscie(dt, { keys: C.keys, mouse, pad, s }); if (s.state !== 'off') s.update(inp, dt); this.rider.update(s, dt); this.sound.skate(s); this.view(camera, dt); }
  meters(gest) {
    const s = this.skater, f = s.flip && s.help.catch === 'self' ? FLIPS[s.flip.type] : null, span = 1.1, L = this.lab(), own = s.state === 'grind' ? s.bal : s.man ? s.man.bal : null;
    this.ui.meters({
      charge: s.charging ? Math.min(1, s.charge / span) : null, zone: [TUNE.chargeFull / span, gest ? 1 : (TUNE.chargeFull + TUNE.chargeHold) / span], chargeName: gest ? 'Pełny przysiad, wybij szybko' : 'Puść w polu',
      flipT: f ? (() => { const t = (s.flip.ang / f.period) % 1; return t < 0.15 && s.flip.ang > f.period * 0.9 ? 1 : t; })() : null, flipZone: (s.help.okno ?? TUNE.catchOk) / (Math.PI * 2), flipName: f ? (gest ? 'Pchnij, żeby złapać' : `Złap: ${{ kick: 'J', heel: 'K', shove: 'L', varial: 'U', tre: 'O' }[s.flip.type]}`) : '',
      balance: own, balanceKeys: s.man ? (gest ? (L.pad ? 'prawa gałka' : 'W S') : 'S W') : L.body,
    });
    const line = s.line.length ? s.line : s.tail?.line ?? [], now = s.flip ? [FLIPS[s.flip.type].name] : [], pts = s.line.length ? Math.round(s.points * s.combo * s.mult * s.help.points) : s.tail?.total ?? 0;
    this.ui.live([...line, ...now], pts, s.line.length ? s.mult : 1, !s.line.length && !!s.tail);
    this.ui.stick(gest && this.set.stick ? this.input.x : null, this.input.y, this.input.feet.crouch);
  }
  view(camera, dt) {
    if (this.film && this.skater.state !== 'bail' && this.skater.state !== 'off') { this.zOczu = true; return this.film.kamera(camera, dt, this.skater); }
    const s = this.skater, C = this.controls, look = !this.input.gest, oczy = this.set.kamera === 'oczy' && s.state !== 'bail' && s.state !== 'off' && !!this.rider.bez; if (oczy !== this.zOczu) { this.onKamera?.(s.state === 'bail'); this.zOczu = oczy; this.cam.reset(s); this.cam.yaw = this.oczy.yaw; if (oczy) { this.oczy.reset(s); this.was = null; } else C.pitch = this.cam.pitch; } // przy glebie widać całe ciało
    if (oczy) return this.widokZOczu(camera, dt); let c = this.cam.update(s, dt, look ? { yaw: C.yaw, pitch: C.pitch, calm: performance.now() - C.lastLook > 900 } : null); if (!caly(c)) { this.cam.reset(s); c = this.cam.update(s, 1 / 60, null); }
    C.yaw = c.yaw; if (!look || performance.now() - C.lastLook > 900) C.pitch = this.cam.pitch;
    camera.position.set(c.x, c.y - (calmMotion ? 0 : s.impact * 0.07), c.z); const tr = calmMotion ? 0 : s.drga * 0.0045, r = () => (Math.random() - 0.5) * 2 * tr; camera.position.y += r() * 1.6; camera.rotation.set(c.pitch + r(), c.yaw + r() * 0.5, calmMotion ? 0 : -s.lean * Math.min(1, s.v / 6) * 0.02 + r()); const fov = c.fov + this.wide; if (!(Math.abs(camera.fov - fov) <= 0.05)) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }
  widokZOczu(camera, dt) {
    const s = this.skater, C = this.controls; if (this.was) this.oczy.mysza(C.yaw - this.was[0], C.pitch - this.was[1]);
    let c = this.oczy.update(s, dt, this.rider.oczy(this.glowa ??= [])); if (!caly(c)) { this.oczy.reset(s); c = this.oczy.update(s, 1 / 60, this.rider.oczy(this.glowa)); } const tr = calmMotion ? 0 : s.drga * 0.0035, r = () => (Math.random() - 0.5) * 2 * tr; C.yaw = c.yaw; C.pitch = c.pitch; this.was = [c.yaw, c.pitch];
    camera.position.set(c.x, c.y - (calmMotion ? 0 : s.impact * 0.03) + r(), c.z); camera.rotation.set(c.pitch + r(), c.yaw + c.zerk + r() * 0.5, calmMotion ? 0 : c.roll); const fov = Math.min(118, c.fov + this.wide); if (!(Math.abs(camera.fov - fov) <= 0.05)) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }
}
