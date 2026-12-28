// Pierwsza misja: Tentacion X siedzi z szachami na najlepszym murku przy iglicy. Oskar próbuje go stamtąd wyprosić i wyzywa go na partię; po wygranej murek jest wolny, a szachista gra na ławce.
// Scenariusz to generator: każde `yield` oddaje jedną klatkę. Dopóki trwa scena (`scena`), main.js oddaje kamerę i ciało gracza temu modułowi, a controls.js klawisze i mysz.
// Miejsce: miejsce.js, teksty: kwestie.js, zasady: szachy.js, plansza: plansza.js, postacie: postac.js, ekran: src/ui/misja.js. Opis i źródła: docs/misje.md.
import * as THREE from 'three';
import { B, nameOf } from '../player/gamepad.js';
import { gracz } from '../people/miasto.js';
import { STALI } from '../people/obsada.js';
import { compile } from '../world/shaders.js';
import { EkranMisji } from '../ui/misja.js';
import { Postac } from './postac.js';
import { Partia, COFNIEC, NAZWA, ruchBota } from './szachy.js';
import { Plansza, wczytajSzachy } from './plansza.js';
import { PLANSZA, ON, MY, STOI, LAWKA, BRYLA, WYS, KAT_W, punkt, zajety } from './miejsce.js';
import * as K from './kwestie.js';

const KLUCZ = 'warszawa.misje', BLISKO = 3, WCZYTAJ = 75, FIGURY = 26, WIDAC = 110, EJ_CO = 14, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k), KOL = 'abcdefgh';
const JASNIEJ = { day: [1, 1.08], golden: [1.3, 1.6], night: [1.15, 1.35] }; // ekspozycja w rozmowie i nad planszą
const DOPELNIACZ = { p: 'piona', n: 'skoczka', b: 'gońca', r: 'wieżę', q: 'hetmana' };
const czytaj = () => { try { return JSON.parse(localStorage.getItem(KLUCZ)) ?? {}; } catch { return {}; } };
const wPunkcie = ({ u, w }, y) => { const [x, z] = punkt(u, w); return [x, y, z]; };

export class Szachista {
  // g: { scene, camera, renderer, sky, target(), collision, controls, sound, hud, skate, mover, body, stride, minimap(), captions(), walkers, paczka(), toggleBoard(), widok() }
  constructor(g, { odNowa = false } = {}) {
    this.g = g; this.ekran = new EkranMisji(g.hud.root); this.zapis = { stan: 'nowa', wygrane: 0, przegrane: 0, ruchy: null, cofniete: 0, ...(odNowa ? { nagroda: !!czytaj().szachista?.nagroda } : czytaj().szachista) }; this.scena = null; this.podpowiedz = null; this.ejT = 0; this.klawisze = []; this.mysz = { x: 0, y: 0, klik: false, puszczone: false, ruszona: false, dol: null }; this.stanPada = { t: 0, k: '' };
    this.root = new THREE.Group(); this.root.name = 'szachista'; this.root.visible = false; g.scene.add(this.root); this.grupa = new THREE.Group(); this.root.add(this.grupa); this.kam = { p: new THREE.Vector3(), c: new THREE.Vector3(), fov: 50 };
    this.bryla = { id: 'szachista', y0: WYS, y1: WYS + 0.95, rings: [BRYLA], zywy: true, off: true }; g.collision.add(this.bryla); g.walkers?.post(...punkt(STOI.u, STOI.w), 0.5);
    this.wolna = this.zapis.stan === 'wygrana'; if (!this.wolna) this.zajmij(); this.cel();
  }
  zapisz(o = {}) { Object.assign(this.zapis, o); try { localStorage.setItem(KLUCZ, JSON.stringify({ ...czytaj(), szachista: this.zapis })); } catch { /* tryb prywatny: misja działa do zamknięcia karty */ } }
  zajmij() { this.oddaj ??= this.g.skate.skater.zajmij(zajety); this.bryla.off = false; }
  zwolnij() { this.oddaj?.(); this.oddaj = null; this.bryla.off = true; }
  // Cel na minimapie, dopóki murek jest zajęty.
  cel() { const m = this.g.minimap(); if (m) { const [x, z] = punkt(ON.u, ON.w); m.goal = this.wolna ? null : { x, z }; } }
  odNowa() { if (this.scena) return; this.wolna = false; this.zapisz({ stan: 'nowa', ruchy: null, cofniete: 0 }); this.zajmij(); this.cel(); this.usadz(); }
  get gdzie() { return this.wolna ? [LAWKA.x, LAWKA.z] : punkt(ON.u, ON.w); }

  // ---------- wczytanie i zwykłe życie ----------
  async wczytaj() {
    const { renderer, camera, scene } = this.g, [f, s] = await Promise.all([gracz(STALI.szachista, renderer), wczytajSzachy()]); this.on = new Postac(f); this.on.f.mesh.name = 'szachista'; this.grupa.add(f.mesh);
    this.plansza = new Plansza(s); this.plansza.dzwiek = (co, m) => this.stuk(co, m); this.plansza.ustaw(new Partia(this.zapis.ruchy ?? []).figury()); this.root.add(this.plansza.root); const l = []; this.root.traverse((o) => { if (o.isMesh) l.push(o); }); this.root.visible = false; await compile(renderer, l, camera, scene, this.g.target()); this.usadz(); this.gotowy = true;
  }
  // Ustawia jego i planszę tam, gdzie ma siedzieć: na murku albo po przegranej na ławce, z planszą obok siebie.
  usadz() {
    if (!this.on) return; const P = this.plansza.root; if (this.wolna && !this.scenaGry) { const c = Math.cos(LAWKA.a), s = Math.sin(LAWKA.a); this.on.staw(LAWKA.x - c * 0.06 + s * 0.42, 0, LAWKA.z - s * 0.06 - c * 0.42, LAWKA.a); this.on.robi('sit', 0); P.position.set(LAWKA.x - s * 0.28, 0.452, LAWKA.z + c * 0.28); P.rotation.y = -LAWKA.a + 0.12; P.scale.setScalar(0.8); this.plansza.ustaw(new Partia().figury()); }
    else { const [x, z] = punkt(ON.u, ON.w); this.on.staw(x, WYS, z, KAT_W); this.on.robi('siad', 0); const [a, b] = punkt(PLANSZA.u, PLANSZA.w); P.position.set(a, WYS, b); P.rotation.y = Math.atan2(-Math.cos(KAT_W), -Math.sin(KAT_W)); P.scale.setScalar(1); }
    this.on.naScene(this.grupa);
  }
  stuk(co, m) { const S = this.g.sound; if (!S.ctx) return; const p = new THREE.Vector3(); m.getWorldPosition(p); const o = S.at(p.x, p.z, 18, p.y, S.bus.deska, 2.2); if (!o) return; const g = co === 'stawia' ? 1 : 0.6, r = 0.92 + Math.random() * 0.16; S.hit(1150 * r, 0.035, 0.5 * g, 3, 'bandpass', { to: o.to, delay: o.delay }); S.hit(420 * r, 0.07, 0.7 * g, 2.2, 'bandpass', { to: o.to, delay: o.delay }); S.hit(150 * r, 0.05, 0.35 * g, 1, 'lowpass', { to: o.to, delay: o.delay }); }
  // Co klatkę poza sceną. me: gracz { x, y, z, v }, deska: czy jedzie.
  krok(dt, me, deska) {
    const [X, Z] = this.gdzie, d = Math.hypot(me.x - X, me.z - Z); if (d < WCZYTAJ && !this.praca) this.praca = this.wczytaj().catch((e) => { console.warn('Szachista:', e.message); this.blad = true; this.zwolnij(); });
    if (!this.gotowy) return; this.root.visible = d < WIDAC; if (!this.root.visible) return this.podpis(null); this.szczegoly(d);
    if (d < 45) { // pozycja na planszy, a co jakiś czas zerknięcie na gracza
      const A = this.on; this.zerka = (this.zerka ?? 3) - dt; if (this.zerka < -2.6) this.zerka = 3 + Math.random() * 6; const oczy = [me.x, me.y + 1.6, me.z], nad = this.wolna ? [this.plansza.root.position.x, 0.5, this.plansza.root.position.z] : wPunkcie(PLANSZA, WYS); A.wzrok = d < 7 && this.zerka < 0 ? oczy : this.wolna ? [LAWKA.x + Math.cos(LAWKA.a) * 9, 1.1, LAWKA.z + Math.sin(LAWKA.a) * 9] : nad;
      this.ejT -= dt; if (deska && !this.wolna && d < 3.8 && me.v > 1.6 && this.ejT < 0) { this.ejT = EJ_CO; this.krzyk(); } A.mowi = this.mowiDo > 0 ? 1 : 0; this.mowiDo = (this.mowiDo ?? 0) - dt; A.krok(dt); this.plansza.krok(dt);
    }
    const blisko = d < BLISKO && Math.abs(me.y - (this.wolna ? 0 : 0.25)) < 0.6 && !(deska && me.v > 1.5); this.podpis(blisko ? 'on' : null);
    if (!this.wolna && !this.znak && d < 16 && this.zapis.stan === 'nowa') { this.znak = true; this.g.skate.ui.toast('Ktoś siedzi na najlepszym murku. Podejdź i pogadaj z nim.'); }
  }
  szczegoly(d) { const P = this.plansza, on = d < FIGURY; if (P.bliskie === on) return; P.bliskie = on; for (const m of P.root.children) if (m !== P.deska) m.visible = on; if (on) P.pokaz({}); }
  krzyk() { const q = K.EJ[Math.floor(Math.random() * K.EJ.length)], dur = K.czasKwestii(q.tekst); this.mowiDo = dur; const h = () => { const [x, y, z] = this.on.oczy(); return { x, y, z, top: y + 0.22 }; }; this.g.captions()?.bubbles.say({ key: 'szachista', group: 'szachista', kto: K.IMIE.T, tekst: q.tekst, mood: 'krzyk', dur, src: h }); this.glos(q); }
  podpis(k) { this.podpowiedz = k; }
  // Nagrania dojdą po zatwierdzeniu tekstów; do tego czasu rozmowa idzie na podpisach.
  glos() { return null; }
  przycisk() { const C = this.g.controls; return C.pad.raw && (this.g.skate.input.device === 'pad' || !C.keys.size) && C.pad.index !== null && this.g.skate.usesPad() ? nameOf(C.pad.kind, B.B) : 'E'; }

  // ---------- wejście i wyjście ze sceny ----------
  // Klawisz E albo B na padzie obok niego; true, gdy zaczyna się rozmowa.
  zagadaj() {
    if (this.scena || !this.gotowy || !this.podpowiedz) return false; const g = this.g; if (g.skate.active) g.toggleBoard(); if (g.skate.active) return false;
    this.scenaGry = false; this.scena = this.scenariusz(); g.controls.scena = this; document.exitPointerLock?.(); g.hud.chwyt(null); this.odloz(); g.stride.reset(); g.mover.calm?.(); this.klawisze.length = 0; this.mysz.klik = false; this.ekran.otworz(true); this.ekran.tryb('kino');
    const b = g.body; this.ja = new Postac(b.full, { oczami: b.bare }); b.root.visible = true; this.zOczu = null; const [x, z] = this.wolna ? [LAWKA.x + Math.cos(LAWKA.a) * 1.25 - Math.sin(LAWKA.a) * -0.5, LAWKA.z + Math.sin(LAWKA.a) * 1.25 + Math.cos(LAWKA.a) * -0.5] : punkt(STOI.u, STOI.w); this.stoje(x, z);
    const c = g.camera; this.bliska = c.near; this.od = { t: 0, p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov }; this.ujecie('oba'); this.scena.next(0); return true;
  }
  // Oskar staje przodem do szachisty.
  stoje(x, z) { const m = this.g.mover, [X, Z] = this.gdzie; Object.assign(m, { x, y: 0, z, vx: 0, vz: 0, vy: 0 }); this.ja.staw(x, 0, z, Math.atan2(Z - z, X - x)); this.ja.robi('listen', 0); this.ja.naScene(this.g.body.root); this.g.controls.yaw = m.yaw = -this.ja.ang - Math.PI / 2; this.widokCiala(false); }
  // Deska niesiona w dłoni ląduje obok na chodniku.
  odloz() {
    const s = this.g.skate; if (s.carry.on || s.parked) { const mial = s.carry.on; s.carry.stop(); if (mial) { const [x, z] = this.wolna ? [LAWKA.x + Math.cos(LAWKA.a) * 1.6 + Math.sin(LAWKA.a) * 1.3, LAWKA.z + Math.sin(LAWKA.a) * 1.6 - Math.cos(LAWKA.a) * 1.3] : punkt(STOI.u + 0.25, STOI.w - 1.3); s.parked = s.skater.loose = { x, y: 0, z, dir: -KAT_W - Math.PI / 2 + 0.25, yaw: 0, roll: 0, vx: 0, vy: 0, vz: 0, wy: 0, wr: 0, rest: true, fell: false }; } if (s.parked) s.rider.park(s.parked, [0, 0], 1); s.ui.foot(null); }
  }
  koniec() {
    const g = this.g, c = g.camera; this.scena = null; g.sky.jasniej = 1; g.controls.scena = null; this.ekran.otworz(false); this.plansza.pokaz({}); this.scenaGry = false; this.on.mowi = 0; this.on.siega = 0; this.on.cel = null; const [X, Z] = this.gdzie, m = g.mover; g.controls.yaw = m.yaw = Math.atan2(-(X - m.x), -(Z - m.z)); g.controls.pitch = -0.12; g.body.outside = null; g.body.bare.mesh.position.set(0, 0, 0); g.body.reset(); this.widokCiala(true); if (c.near !== this.bliska) { c.near = this.bliska; c.updateProjectionMatrix(); } g.widok(c); this.cel();
  }
  widokCiala(zOczu) { if (this.zOczu === zOczu) return; this.zOczu = zOczu; const b = this.g.body; b.full.mesh.layers.set(zOczu ? 1 : 0); b.bare.mesh.visible = zOczu; }

  // ---------- klatka sceny ----------
  klatka(dt) {
    const g = this.g; this.dt = dt; this.we = this.wejscie(dt); const r = this.scena.next(dt); if (r.done) { if (this.scena) this.koniec(); return; }
    this.on.krok(dt); this.on.naScene(this.grupa); this.ja.krok(dt); this.ja.naScene(g.body.root); this.plansza.krok(dt); this.kamera(dt); this.mysz.klik = this.mysz.puszczone = false; this.root.visible = true;
  }
  wejscie(dt) {
    const C = this.g.controls, p = C.pad.poll(), w = { dx: 0, dy: 0, rx: 0, ry: 0, a: false, b: false, x: false, y: false, menu: false }, S = this.stanPada; for (const k of this.klawisze.splice(0)) { if (k === 'ArrowLeft' || k === 'KeyA') w.dx = -1; else if (k === 'ArrowRight' || k === 'KeyD') w.dx = 1; else if (k === 'ArrowUp' || k === 'KeyW') w.dy = 1; else if (k === 'ArrowDown' || k === 'KeyS') w.dy = -1; else if (/^(Enter|NumpadEnter|Space|KeyE)$/.test(k)) w.a = true; else if (k === 'Escape' || k === 'Backspace') w.b = true; else if (k === 'KeyZ') w.x = true; else if (k === 'KeyC') w.y = true; else if (k === 'KeyP') w.menu = true; this.urzadzenie = 'klawisze'; }
    if (p) {
      if (p.any) this.urzadzenie = 'pad'; w.a ||= p.hit(B.A); w.b ||= p.hit(B.B); w.x ||= p.hit(B.X); w.y ||= p.hit(B.Y); w.menu ||= p.hit(B.MENU); if (Math.hypot(p.rx, p.ry) > 0.18) { w.rx = p.rx; w.ry = p.ry; } // gałka i krzyżak: jedno pole na wychylenie, przytrzymane powtarza się
      const x = p.on(B.RIGHT) ? 1 : p.on(B.LEFT) ? -1 : Math.abs(p.lx) > 0.5 && Math.abs(p.lx) > Math.abs(p.ly) * 0.6 ? Math.sign(p.lx) : 0, y = p.on(B.UP) ? 1 : p.on(B.DOWN) ? -1 : Math.abs(p.ly) > 0.5 && Math.abs(p.ly) > Math.abs(p.lx) * 0.6 ? Math.sign(p.ly) : 0, k = `${x},${y}`; S.t -= dt; if (k !== S.k) { S.k = k; S.t = 0.34; if (x || y) { w.dx = x; w.dy = y; } } else if ((x || y) && S.t <= 0) { S.t = 0.13; w.dx = x; w.dy = y; }
    }
    if (this.mysz.ruszona || this.mysz.klik) { this.urzadzenie = 'mysz'; this.mysz.ruszona = false; } return w;
  }
  // Z controls.js: klawisz w trakcie sceny. Wszystko, czego scena nie zna, jest pomijane.
  klawisz(e) { if (!e.repeat || /^(Arrow|Key[WASD])/.test(e.code)) this.klawisze.push(e.code); return true; }
  wskaznik(typ, x, y) { const M = this.mysz, nx = (x / innerWidth) * 2 - 1, ny = 1 - (y / innerHeight) * 2; if (Math.hypot(nx - M.x, ny - M.y) > 0.002) M.ruszona = true; M.x = nx; M.y = ny; if (typ === 'dol') { M.klik = true; M.dol = [nx, ny]; } else if (typ === 'gora') { M.puszczone = !!M.dol && Math.hypot(nx - M.dol[0], ny - M.dol[1]) > 0.04; M.dol = null; } }

  // ---------- kamera ----------
  ujecie(k) { if (k === this.kadr) return; this.kadr = k; this.kadrT = 0; }
  // Miejsce kamery, cel i pole widzenia dla ujęcia; t: sekundy od cięcia, bo każde ujęcie lekko płynie.
  plan(k, t) {
    const J = this.ja, T = this.on, oj = J.oczy(), ot = T.oczy(), dx = oj[0] - ot[0], dz = oj[2] - ot[2], L = Math.hypot(dx, dz) || 1, fx = dx / L, fz = dz / L, sx = this.scenaGry ? -fz : fz, sz = this.scenaGry ? fx : -fx, p = Math.min(t, 9) * 0.014; // f: od niego do Oskara, s: na bok, zawsze po tej samej stronie osi rozmowy
    if (k === 'T') return { p: [oj[0] + fx * (0.55 - p) + sx * 0.58, oj[1] + 0.04, oj[2] + fz * (0.55 - p) + sz * 0.58], c: [ot[0] + sx * 0.05, ot[1] - 0.1, ot[2] + sz * 0.05], fov: 36 };
    if (k === 'O') return { p: [ot[0] - fx * (0.5 - p) + sx * 0.44, ot[1] + 0.16, ot[2] - fz * (0.5 - p) + sz * 0.44], c: [oj[0] + sx * 0.04, oj[1] - 0.12, oj[2] + sz * 0.04], fov: 38 };
    if (k === 'Tbliz') return { p: [ot[0] + fx * (1.05 - p) + sx * 0.3, ot[1] + 0.02, ot[2] + fz * (1.05 - p) + sz * 0.3], c: [ot[0], ot[1] - 0.06, ot[2]], fov: 34 };
    const mx = (oj[0] + ot[0]) / 2, mz = (oj[2] + ot[2]) / 2; return { p: [mx + sx * (3.1 - p * 2) + fx * 0.5, 1.45, mz + sz * (3.1 - p * 2) + fz * 0.5], c: [mx, 1.05, mz], fov: 42 };
  }
  // Partia z oczu Oskara: siedzi naprzeciwko, widzi swoje ręce, planszę i Tentaciona X. G.on: 0 pochylony wybiera ruch, 1 siedzi prosto i ma przed sobą jego i planszę, 2 patrzy mu w twarz. Widok 1: z góry na planszę.
  planGry(dt) {
    const w = (u, v, y) => { const [x, z] = punkt(PLANSZA.u + u, PLANSZA.w + v); return [x, WYS + y, z]; }, G = (this.gra ??= { widok: 0, on: 0, p: null }), o = this.ja.oczy(), t = this.on.oczy(), mix = (a, b, k) => a.map((q, n) => q + (b[n] - q) * k);
    G.lift = (G.lift ?? 1) + (G.on - (G.lift ?? 1)) * (1 - Math.exp(-dt * 2.8)); G.siad ??= o; const l = Math.min(1, G.lift), f = Math.max(0, G.lift - 1), glowa = mix(G.siad, o, 0.35), nad = w(0, 0.44, 0.7); // głowa idzie za tułowiem tylko trochę, żeby obraz nie skakał przy każdym sięganiu
    const q = G.widok === 1 ? { p: w(0, 0.14, 0.95), c: w(0, 0.01, 0), fov: 41 } : { p: mix(mix(glowa, nad, 0.42), glowa, l), c: mix(mix(w(0, -0.1, 0.03), w(0, -0.25, 0.27), l), [t[0], t[1] - 0.1, t[2]], f), fov: 58 + 11 * l - 17 * f };
    if (!G.p) { G.p = q.p; G.c = q.c; G.fov = q.fov; } const z = 1 - Math.exp(-dt * 6); for (let n = 0; n < 3; n++) { G.p[n] += (q.p[n] - G.p[n]) * z; G.c[n] += (q.c[n] - G.c[n]) * z; } G.fov += (q.fov - G.fov) * z; this.rozgladaj(dt, G); return G;
  }
  // Rozglądanie się: prawa gałka albo mysz przy krawędzi ekranu; po puszczeniu wzrok wraca.
  rozgladaj(dt, G) {
    const w = this.we ?? {}, M = this.mysz, brzeg = (v) => Math.sign(v) * clamp((Math.abs(v) - 0.84) / 0.16), mysz = this.urzadzenie === 'mysz' && !this.ekran.opcje.length && G.widok === 0, x = w.rx || (mysz ? brzeg(M.x) : 0), y = w.ry || (mysz ? Math.max(0, brzeg(M.y)) : 0), z = 1 - Math.exp(-dt * (x || y ? 3.4 : 5)); G.obrot ??= [0, 0]; const cel = G.widok === 1 ? [0, 0] : [-x * 1.25, y > 0 ? y * 0.8 : y * 0.35]; for (const n of [0, 1]) G.obrot[n] += (cel[n] - G.obrot[n]) * z;
  }
  kamera(dt) {
    const swiatlo = JASNIEJ[this.g.sky.current.id] ?? JASNIEJ.day; this.g.sky.jasniej = swiatlo[this.scenaGry && this.kadr === 'gra' ? 1 : 0]; // jak oko, które przyzwyczaja się do cienia: czarne figury mają być czytelne
    const c = this.g.camera; this.kadrT = (this.kadrT ?? 0) + dt; const oczy = this.scenaGry && this.kadr === 'gra', q = oczy ? this.planGry(dt) : this.plan(this.kadr, this.kadrT); c.position.set(...q.p); c.up.set(0, 1, 0); c.lookAt(...q.c); let fov = q.fov; c.rotation.order = 'YXZ'; if (oczy) { c.rotation.y += q.obrot[0]; c.rotation.x = clamp(c.rotation.x + q.obrot[1], -1.5, 0.6); }
    if (this.od) { const O = this.od; O.t += dt / 0.9; const k = ease(clamp(O.t)); if (k < 1) { c.position.lerpVectors(O.p, c.position, k); c.quaternion.slerpQuaternions(O.q, c.quaternion.clone(), k); fov = O.fov + (fov - O.fov) * k; } else this.od = null; }
    const blisko = oczy ? 0.3 : this.bliska; if (c.near !== blisko) { c.near = blisko; c.fov = 0; } // własny kołnierz nie wchodzi w kadr
    if (Math.abs(c.fov - fov) > 0.02) { c.fov = fov; c.updateProjectionMatrix(); } this.g.controls.yaw = this.g.mover.yaw = c.rotation.y;
  }

  // ---------- klocki scenariusza ----------
  *czekaj(s) { for (let t = 0; t < s; ) t += yield; }
  *mrok(na, czas = 0.32) { const od = Number(this.ekran.mrok.style.opacity) || 0; for (let t = 0; t < 1; ) { t = Math.min(1, t + (yield) / czas); this.ekran.ciemno(od + (na - od) * t); } }
  dalejNapis() { const u = this.urzadzenie; return u === 'pad' ? `${nameOf(this.g.controls.pad.kind, B.A)}: dalej` : u === 'klawisze' ? 'Spacja: dalej' : 'Kliknij: dalej'; }
  *kwestia(q, { kadr = true } = {}) {
    const m = q.kto === 'O' ? this.ja : this.on, s = q.kto === 'O' ? this.on : this.ja, oczy = this.scenaGry && this.kadr === 'gra', gra = oczy && !this.poPartii, czas = Math.max(K.czasKwestii(q.tekst), this.glos(q)?.dur ?? 0); this.ekran.mowa(q.kto, K.IMIE[q.kto], q.tekst);
    if (kadr && !oczy) this.ujecie(q.kadr ?? q.kto); if (q.kto === 'O' && this.ja.co !== 'siad') { this.ja.robi(q.klip ?? 'talk'); } m.mowi = 1; s.mowi = 0; m.nastroj = q.nastroj ?? null; s.nastroj = null; const patrzy = () => { this.ja.wzrok = this.on.oczy(); this.on.wzrok = q.wzrok === 'plansza' ? [this.plansza.root.position.x, WYS, this.plansza.root.position.z] : this.ja.oczy(); };
    for (let t = 0; t < czas; ) { patrzy(); if (!gra) this.ekran.dalej(this.dalejNapis()); t += yield; if (t > 0.25 && !gra && (this.we.a || this.mysz.klik)) break; if (t > czas - 0.35) m.mowi = 0; }
    m.mowi = 0; if (this.ja.co !== 'siad' && q.kto === 'O') this.ja.robi('listen'); this.ekran.dalej(null); this.ekran.mowa(null); yield* this.czekaj(gra ? 0.05 : 0.12);
  }
  *rozmowa(l) { for (const q of l) yield* this.kwestia(q); }
  // Wybór odpowiedzi; zwraca jej numer, a po anulowaniu numer `nie`.
  *wybor(l, nie = l.length - 1) { this.ekran.wybor(l); this.ja.nastroj = null; for (;;) { yield; const w = this.we, d = w.dx || -w.dy; if (d) this.ekran.wskaz(this.ekran.nr + d); const k = this.ekran.klik >= 0 ? this.ekran.klik : w.a ? this.ekran.nr : w.b ? nie : -1; if (k >= 0) { this.ekran.wybor(null); return k; } } }

  // ---------- scenariusz ----------
  *scenariusz() {
    const Z = this.zapis; yield* this.czekaj(0.55); if (this.wolna) return yield* this.naLawce();
    if (Z.stan === 'nowa') { yield* this.rozmowa(K.POCZATEK); this.zapisz({ stan: 'wyzwanie' }); } else yield* this.rozmowa(K.ZNOWU);
    this.ujecie('oba'); const trwa = !!Z.ruchy?.length, l = trwa ? ['Dokończ partię', 'Nowa partia', 'Nie teraz'] : ['Zagraj', 'Nie teraz'], k = yield* this.wybor(l); if (k === l.length - 1) return yield* this.rozmowa(K.NIE_TERAZ);
    yield* this.rozmowa(trwa && k === 0 ? K.DOKONCZ : K.SIADAJ); let p = new Partia(trwa && k === 0 ? Z.ruchy : [], trwa && k === 0 ? Z.cofniete : 0);
    for (;;) {
      const w = yield* this.partia(p); if (!w) { yield* this.wstaje(); return yield* this.rozmowa(K.WYCHODZI); }
      this.ekran.tryb('kino'); yield* this.czekaj(0.4); // rozmowa po partii dalej z oczu Oskara
      if (w.kto === 'w') { yield* this.rozmowa(w.jak === 'mat' ? K.WYGRANA.mat : K.WYGRANA.poddanie); yield* this.rozmowa(K.WYGRANA.dalej); return yield* this.oddajeMurek(); }
      yield* this.rozmowa(w.kto === 'b' ? K.PRZEGRANA[w.jak] ?? K.PRZEGRANA.mat : K.REMIS); if ((yield* this.wybor(['Rewanż', 'Nie teraz'])) === 1) { yield* this.wstaje(); return yield* this.rozmowa(K.NIE_TERAZ); } p = new Partia();
    }
  }
  *naLawce() {
    yield* this.rozmowa(K.NA_LAWCE); this.ujecie('oba'); if ((yield* this.wybor(['Rewanż', 'Nie teraz'])) === 1) return yield* this.rozmowa(K.NIE_TERAZ.slice(0, 1)); yield* this.rozmowa(K.REWANZ); this.zajmij(); const w = yield* this.partia(new Partia());
    if (w) { this.ekran.tryb('kino'); yield* this.rozmowa(K.PO_REWANZU[w.kto ?? 'r']); } yield* this.mrok(1); this.scenaGry = false; this.zwolnij(); this.usadz(); this.stoje(LAWKA.x + Math.cos(LAWKA.a) * 1.25, LAWKA.z + Math.sin(LAWKA.a) * 1.25); this.kadr = null; this.ujecie('oba'); yield* this.mrok(0);
  }
  *siada() { yield* this.mrok(1); this.scenaGry = true; this.usadz(); const [x, z] = punkt(MY.u, MY.w); Object.assign(this.g.mover, { x, y: WYS, z }); this.ja.staw(x, WYS, z, KAT_W + Math.PI); this.ja.robi('siad', 0); this.widokCiala(false); this.poPartii = false; this.gra = { widok: this.gra?.widok ?? 0, on: 0, p: null }; }
  *wstaje() { yield* this.mrok(1); this.scenaGry = false; this.ekran.tryb('kino'); const [x, z] = punkt(STOI.u, STOI.w); this.stoje(x, z); this.kadr = null; this.ujecie('T'); yield* this.mrok(0); }
  *oddajeMurek() {
    yield* this.mrok(1, 0.6); this.wolna = true; this.scenaGry = false; this.zwolnij(); this.zapisz({ stan: 'wygrana', ruchy: null, cofniete: 0, wygrane: this.zapis.wygrane + 1 }); this.usadz(); const [x, z] = punkt(STOI.u + 1.3, STOI.w + 1.2); this.stoje(x, z); this.ekran.tryb('kino'); this.on.wzrok = null; yield* this.czekaj(0.35);
    const [a, b] = punkt(9.5, 4.2), [e, f] = punkt(3.4, 0); this.stalyKadr = { p: [a, 1.7, b], c: [e, 0.75, f], fov: 46 }; this.plan = (k, t) => ({ ...this.stalyKadr, p: this.stalyKadr.p.map((v, i) => v + (i === 1 ? -0.012 : 0) * t) }); yield* this.mrok(0, 0.6); this.g.skate.ui.toast('Iglica odblokowana. Najlepszy murek jest wasz.'); this.g.sound.menuDzwiek?.(); yield* this.czekaj(2.6);
    if (!this.zapis.nagroda && this.g.paczka()) { this.zapisz({ nagroda: true }); this.g.skate.ui.toast('Nagroda: paczka kart. Czeka w telefonie, w aplikacji „Twoja Talia”.'); yield* this.czekaj(1.6); } delete this.plan;
  }

  // ---------- partia ----------
  *partia(p) {
    this.p = p; yield* this.siada(); const P = this.plansza, E = this.ekran; this.szczegoly(0); P.ustaw(p.figury(), p.zbite()); this.kadr = null; this.ujecie('gra'); E.tryb('gra'); this.kursor ??= 'e2'; this.wybrane = null; this.ostatni = []; this.cisza = 0; this.ileRuchow = 0; this.odswiez(); this.widokCiala(true); this.gra.on = 1; this.gra.lift = 1.6; yield* this.mrok(0, 0.5); // siada i najpierw widzi jego
    let w; while (!(w = p.wynik())) {
      if (p.kolej === 'w') { const co = yield* this.mojRuch(p); if (co === 'wyjdz') { this.zapisz({ ruchy: this.wolna ? null : p.ruchy, cofniete: p.cofniete }); E.stan(null); E.zbite(null); E.klawisze(null); this.widokCiala(false); return null; } if (co === 'poddaj') p.poddaj('w'); }
      else { yield* this.jegoRuch(p); if (p.maDosc()) p.poddaj('b'); }
    }
    this.odswiez(); E.stan(w.jak === 'mat' ? 'Szach-mat' : w.kto === 'w' ? 'Tentacion X się poddaje' : w.kto === 'b' ? 'Poddajesz partię' : `Remis: ${w.jak}`, w.kto === 'w' ? '' : 'szach'); E.klawisze(null); this.gra.on = 1; yield* this.czekaj(1.6); E.stan(null); E.zbite(null); P.pokaz({}); this.gra.widok = 0; this.gra.on = 2; this.poPartii = true; this.zapisz({ ruchy: null, cofniete: 0, przegrane: this.zapis.przegrane + (w.kto === 'b' ? 1 : 0) }); return w;
  }
  odswiez() {
    const p = this.p, m = this.wybrane ? p.dokad(this.wybrane) : [], mysz = this.urzadzenie === 'mysz'; this.plansza.pokaz({ ostatni: this.ostatni, szach: p.szach(), wybrane: this.wybrane, mozna: m.filter((q) => !q.captured).map((q) => q.to), bicie: m.filter((q) => q.captured).map((q) => q.to), kursor: p.kolej === 'w' && !p.wynik() ? (mysz ? this.pod : this.kursor) : null }); this.ekran.zbite(p.zbite(), p.saldo());
  }
  napisy(p) {
    if (!p) return this.ekran.klawisze(null);
    const u = this.urzadzenie, k = this.g.controls.pad.kind, n = (i) => nameOf(k, i), zostalo = COFNIEC - p.cofniete, cof = zostalo > 0 && p.ruchy.length > 1 ? `cofnij ruch (${zostalo})` : null, wid = ['pochyl się nad planszę', 'usiądź prosto'][this.gra.widok];
    const l = u === 'pad' ? [['lewa gałka', 'wybór pola'], [n(B.A), this.wybrane ? 'połóż figurę' : 'weź figurę'], [n(B.B), this.wybrane ? 'odłóż' : 'odejdź od planszy'], cof && [n(B.X), cof], [n(B.Y), wid], ['prawa gałka', 'rozejrzyj się']] : [u === 'mysz' ? ['mysz', 'kliknij figurę, potem pole'] : ['strzałki', 'wybór pola'], u === 'mysz' ? null : ['Enter', this.wybrane ? 'połóż figurę' : 'weź figurę'], ['Esc', this.wybrane ? 'odłóż' : 'odejdź od planszy'], cof && ['Z', cof], ['C', wid], u === 'mysz' && ['krawędź ekranu', 'rozejrzyj się']]; this.ekran.klawisze(l.filter(Boolean));
  }
  *mojRuch(p) {
    const P = this.plansza, E = this.ekran; this.gra.on = 1; let stoi = 0; this.on.siega = 0; this.odswiez();
    for (;;) {
      const szach = p.szach(); E.stan(szach ? 'Szach! Broń króla' : 'Twój ruch', szach ? 'szach' : ''); this.napisy(p); this.ja.wzrok = P.punkt(this.kursor, 0); this.on.wzrok = stoi > 9 && stoi % 11 < 3 ? this.ja.oczy() : P.punkt(this.kursor, 0); const bylo = this.urzadzenie; stoi += yield; const w = this.we; let pole = null, zmiana = bylo !== this.urzadzenie;
      if (stoi > 45 && !this.ponaglil) { this.ponaglil = true; this.uwaga('dlugo'); } this.uwagaKrok();
      if (w.y) this.gra.widok = 1 - this.gra.widok; if (w.dx || w.dy || w.a || (this.urzadzenie === 'mysz' && this.pod)) this.gra.on = 0; // zaczyna wybierać: nachyla się i zostaje tak do końca ruchu
      if (w.dx || w.dy) { const c = clamp(KOL.indexOf(this.kursor[0]) + w.dx, 0, 7), r = clamp(Number(this.kursor[1]) + w.dy, 1, 8); this.kursor = KOL[c] + r; zmiana = true; }
      if (this.urzadzenie === 'mysz') { const t = P.wskaz(this.mysz.x, this.mysz.y, this.g.camera); if (t !== this.pod) { this.pod = t; zmiana = true; } if (t) this.kursor = t; if (this.mysz.klik) pole = t ?? 'nic'; else if (this.mysz.puszczone && this.wybrane && t && t !== this.wybrane) pole = t; }
      if (w.a) pole = this.kursor;
      if (w.x && p.cofnij()) { this.wybrane = null; this.ostatni = []; P.ustaw(p.figury(), p.zbite()); this.zapisz({ ruchy: this.wolna ? null : p.ruchy, cofniete: p.cofniete }); this.uwaga('cofa', 1); zmiana = true; }
      if (w.b) { if (this.wybrane) { this.wybrane = null; zmiana = true; } else { this.wybrane = null; this.odswiez(); E.klawisze(null); const k = yield* this.wybor(this.wolna ? ['Graj dalej', 'Zakończ'] : ['Graj dalej', 'Wstań i dokończ później', 'Poddaj partię'], 0); if (k === 1) return 'wyjdz'; if (k === 2) return 'poddaj'; zmiana = true; } }
      if (pole) {
        const f = pole === 'nic' ? null : p.figura(pole); zmiana = true;
        if (this.wybrane && p.dokad(this.wybrane).some((q) => q.to === pole)) { const r = p.ruch(this.wybrane, pole); this.wybrane = null; this.ponaglil = false; yield* this.kladzie(this.ja, r, 0.42); this.gra.on = 1; this.poRuchu(r); return 'ruch'; }
        this.wybrane = f?.color === 'w' && pole !== this.wybrane ? pole : null; if (this.wybrane) { this.stuknij(); if (!p.dokad(pole).length) { this.wybrane = null; E.stan('Ta figura nie ma ruchu', 'szach'); this.odswiez(); yield* this.czekaj(0.7); } }
      }
      if (zmiana) this.odswiez();
    }
  }
  stuknij() { const S = this.g.sound; if (S.ctx) { S.hit(1500, 0.02, 0.16, 4, 'bandpass', { to: S.bus.deska }); this.g.controls.pad.rumble(0, 0.25, 25); } }
  // Ręka bierze figurę, przenosi ją i odkłada; `czas` to sam przelot.
  *kladzie(kto, r, czas) {
    const P = this.plansza, szyb = kto === this.ja ? 5.2 : 2.6, m0 = P.pola.get(r.z); kto.cel = P.nadFigura(m0); kto.trzyma = true; kto.wraca = false; this.napisy(null); this.odswiez(); P.pokaz({ ostatni: [r.z] }); while (kto.siega < 1) { kto.cel = P.nadFigura(m0); kto.siega = Math.min(1, kto.siega + (yield) * szyb); }
    yield* this.czekaj(kto === this.ja ? 0.03 : 0.12); const m = P.zagraj(r, czas); while (P.ruchy.some((q) => q.m === m)) { kto.cel = P.nadFigura(m); kto.wzrok = P.punkt(r.na, 0); yield; } this.g.controls.pad.rumble(kto === this.ja ? 0.25 : 0.1, 0.2, 40); kto.trzyma = false;
    this.ostatni = [r.z, r.na]; this.odswiez(); const z = kto.cel; let t = 0; while (kto.siega > 0) { kto.cel = [z[0], z[1] + 0.05 * Math.min(1, t * 4), z[2]]; const d = yield; t += d; kto.siega = Math.max(0, kto.siega - d * szyb * 0.8); if (kto === this.ja && kto.siega < 0.5 && !P.trwa) { kto.wraca = true; break; } } while (P.trwa) yield; kto.cel = kto.siega > 0 ? kto.cel : null;
  }
  poRuchu(r) { this.ileRuchow++; this.zapisz({ ruchy: this.wolna ? null : this.p.ruchy, cofniete: this.p.cofniete }); if (this.p.wynik()) return; if (r.kolor === 'w') { if (r.bite?.typ === 'q') this.uwaga('tracihetmana', 1); else if (r.szach) this.uwaga('szachOskara'); else if (r.bite && r.bite.typ !== 'p') this.uwaga('traci', 0.7); } else if (r.szach) this.uwaga('szach', 0.8); else if (r.bite && r.bite.typ !== 'p') this.uwaga('bije', 0.7); }
  // Krótka uwaga przeciwnika nad planszą; najwyżej jedna na trzy ruchy, a `szansa` 1 mówi się zawsze.
  uwaga(rodzaj, szansa = 0.45) { if (this.mowiT > 0 || (szansa < 1 && (this.ileRuchow - (this.ostatniaUwaga ?? -9) < 3 || Math.random() > szansa))) return; this.ostatniaUwaga = this.ileRuchow; const l = K.W_GRZE[rodzaj], q = l[Math.floor(Math.random() * l.length)]; this.mowiT = Math.max(1.8, K.czasKwestii(q.tekst)); this.ekran.mowa('T', K.IMIE.T, q.tekst); this.on.mowi = 1; this.glos(q); }
  uwagaKrok(dt = this.dt) { if (!(this.mowiT > 0)) return; this.mowiT -= dt; if (this.mowiT < 0.4) this.on.mowi = 0; if (this.mowiT <= 0) { this.ekran.mowa(null); this.on.mowi = 0; } }
  // Myśli w osobnym wątku; gdy przeglądarka go nie da, liczy w tej klatce.
  pytaj(fen) {
    const o = { ruch: null }; if (this.watek === undefined) { try { this.watek = new Worker(new URL('./bot-watek.js', import.meta.url), { type: 'module' }); this.watek.onerror = () => { this.watek = null; if (this.czeka && !this.czeka.ruch) this.czeka.ruch = ruchBota(this.czeka.fen); }; } catch { this.watek = null; } }
    o.fen = fen; this.czeka = o; if (!this.watek) { o.ruch = ruchBota(fen); return o; } const nr = (this.nrPytania = (this.nrPytania ?? 0) + 1); this.watek.onmessage = ({ data }) => { if (data.nr === nr) o.ruch = data.ruch; }; this.watek.postMessage({ nr, fen }); return o;
  }
  *jegoRuch(p) {
    const E = this.ekran, P = this.plansza, o = this.pytaj(p.fen), wiele = p.c.moves().length, czas = (this.ileRuchow < 6 ? 0.7 : 1.1) + Math.random() * (wiele > 24 ? 1.5 : 0.7); E.stan('Tentacion X myśli…', 'on'); E.klawisze(null); this.gra.on = 1; let gdzie = 'e4', nast = 0;
    for (let t = 0; t < czas || !o.ruch; ) { if (t > nast) { nast = t + 0.35 + Math.random() * 0.5; gdzie = KOL[Math.floor(Math.random() * 6) + 1] + (3 + Math.floor(Math.random() * 4)); } this.on.wzrok = P.punkt(gdzie, 0); this.ja.wzrok = t < 0.5 ? P.punkt(gdzie, 0) : this.on.oczy(); t += yield; this.uwagaKrok(); if (t > 9 && !o.ruch) o.ruch = ruchBota(p.fen); if (this.we.y) this.gra.widok = 1 - this.gra.widok; }
    const r = p.ruch(o.ruch.from, o.ruch.to, o.ruch.promotion ?? 'q'); yield* this.kladzie(this.on, r, 0.62); E.stan(`Tentacion X: ${NAZWA[r.typ]} na ${r.na}${r.bite ? `, bije ${DOPELNIACZ[r.bite.typ]}` : ''}`, r.szach ? 'szach' : ''); this.poRuchu(r); if (!p.wynik()) yield* this.czekaj(0.35);
  }
}
