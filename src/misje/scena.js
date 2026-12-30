// Wspólna podstawa misji: rozmowa z podpisami i wyborem odpowiedzi, widok z oczu Oskara, ściemnienie, wejście z pada, myszy i klawiatury. Misja dziedziczy po Scena, a scenariusz to generator: każde `yield` oddaje jedną klatkę.
// Dopóki trwa scena, main.js oddaje kamerę i ciało gracza misji (klatka), a controls.js klawisze i mysz (klawisz, wskaznik). Lista misji: misje.js, przykład: szachista.js, opis: docs/misje.md.
import * as THREE from 'three';
import { B, nameOf } from '../player/gamepad.js';
import { EkranMisji } from '../ui/misja.js';
import { spotOdblokowany } from '../ui/odblokowany.js';
import { Postac } from './postac.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k), czasKwestii = (t) => 1.1 + t.length / 15.5, klucz = (q) => `${q.kto}:${q.tekst}`; // s: ile kwestia zostaje na ekranie bez nagrania
const KLUCZ = 'warszawa.misje', JASNIEJ = { day: 1, golden: 1.3, night: 1.15 }; // ekspozycja w rozmowie
const czytaj = () => { try { return JSON.parse(localStorage.getItem(KLUCZ)) ?? {}; } catch { return {}; } };

export class Scena {
  // g: { scene, camera, renderer, sky, target(), collision, controls, sound, hud, skate, mover, body, stride, minimap(), captions(), walkers, toggleBoard(), widok() }; nazwa: klucz zapisu; imiona: { O: 'Oskar', … }
  constructor(g, nazwa, imiona, zapis = {}) {
    this.g = g; this.nazwa = nazwa; this.imiona = { O: 'Oskar', ...imiona }; this.ekran = new EkranMisji(g.hud.root); this.zapis = { ...zapis, ...czytaj()[nazwa] }; this.scena = null; this.podpowiedz = null; /* imię osoby, którą można zagadać, albo { co: 'wejdź', kto: 'Sklep' } */ this.z = null; /* rozmówca: Postac */ this.osoby = {}; /* litera z kwestii → Postac, gdy rozmówców jest kilku */ this.naCo = {}; /* punkty, na które można patrzeć w trakcie kwestii */
    this.klawisze = []; this.mysz = { x: 0, y: 0, klik: false, puszczone: false, ruszona: false, dol: null }; this.stanPada = { t: 0, k: '' }; this.trzymane = new Set(); this.obrot = [0, 0]; this.poziom = 0; /* wysokość podłogi, na której stoi Oskar; misja w dole (np. na Patelni) podaje własną */ this.chodzi = false; // chodzi: gracz sam porusza się w scenie, więc wolno złapać kursor
  }
  zapisz(o = {}) { Object.assign(this.zapis, o); try { localStorage.setItem(KLUCZ, JSON.stringify({ ...czytaj(), [this.nazwa]: this.zapis })); } catch { /* tryb prywatny: misja działa do zamknięcia karty */ } }
  // Do nadpisania w misji.
  zOczuOskara(dt) { return this.oczyRozmowy(dt); } // widok w tej klatce: { p, c, fov, obrot }
  tempo = 1; // poniżej 1 miasto i rozmówcy zwalniają, a Oskar, kamera i wybieranie zostają szybkie
  swiatlo() { return JASNIEJ[this.g.sky.current.id] ?? 1; }
  wTle() { return false; } // czy kwestia leci w tle, więc nie da się jej pominąć
  ruch() {} // ruch postaci i rzeczy w klatce sceny
  poScenie() {}
  skutek() {} // odpowiedź z polem `skutek`
  glosniej() { if (this.sciszone) { this.sciszone = false; this.g.sound.mixer.scena(false); } }
  // Nagrania: misja ustawia this.nagr (Kwestie z src/audio/kwestie.js) i dostaje głos w kwestia() i rozmowa(). Klucz to litera mówiącego i tekst; kwestia bez pliku idzie na samych napisach.
  gotujGlos(l) { if (this.nagr) this.nagr.gotuj(l.flatMap((q) => (q.wybor ?? [q]).flatMap((p) => [p, ...(p.dalej ?? []).slice(0, 1)])).filter((q) => q?.tekst).map(klucz)); }
  // Okrzyk poza sceną, z miejsca `skad` [x, y, z]: strona i głośność według odległości. Oddaje { dur, usta } albo null, gdy nagranie jeszcze się nie wczytało.
  glos(q, skad = null) {
    const b = this.nagr?.wez(klucz(q))?.b; if (!b) return null; if (!skad) return this.nagr.graj(b); const m = this.g.mover, w = this.g.controls.yaw ?? 0, dx = skad[0] - m.x, dz = skad[2] - m.z, d = Math.hypot(dx, dz);
    return this.nagr.graj(b, { pan: clamp((Math.cos(w) * dx - Math.sin(w) * dz) / (d + 1), -1, 1) * 0.7, g: 1 / (1 + (d / 14) ** 2) });
  }

  // ---------- wejście i wyjście ----------
  // Zaczyna scenę: zsiada z deski, bierze ciało gracza i kamerę. stoi: gdzie staje Oskar [x, z], z: z kim rozmawia, deska: gdzie odkłada deskę niesioną w ręku { x, z, dir }.
  zacznij(scenariusz, { z, stoi, deska = null }) {
    const g = this.g; if (this.scena || g.mover.flying) return false; if (g.skate.active) g.toggleBoard(); if (g.skate.active) return false;
    this.z = z; this.patrz = null; this.widokZOczu = null; this.kadr = null; this.scena = scenariusz; g.controls.scena = this; document.exitPointerLock?.(); g.hud.chwyt(null); this.odloz(deska); g.stride.reset(); g.mover.calm?.(); this.klawisze.length = 0; this.trzymane.clear(); this.mysz.klik = false; this.ekran.otworz(true); this.ekran.tryb('kino');
    const b = g.body; this.ja = new Postac(b.full, { oczami: b.bare }); b.root.visible = true; this.zOczu = null; this.obrot = [0, 0]; this.stoje(...stoi); const c = g.camera; this.bliska = c.near; this.od = { t: 0, p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov }; scenariusz.next(0); return true;
  }
  // Oskar staje przodem do rozmówcy.
  stoje(x, z) { const m = this.g.mover, T = this.z; Object.assign(m, { x, y: this.poziom, z, vx: 0, vz: 0, vy: 0 }); this.ja.staw(x, this.poziom, z, Math.atan2(T.z - z, T.x - x)); this.ja.robi('listen', 0); this.ja.naScene(this.g.body.root); this.g.controls.yaw = m.yaw = -this.ja.ang - Math.PI / 2; this.widokCiala(true); this.widokZOczu = null; }
  // Deska niesiona w dłoni ląduje na chodniku.
  odloz(d) { const s = this.g.skate; if (!s.carry.on && !s.parked) return; const mial = s.carry.on; s.carry.stop(); if (mial && d) s.parked = s.skater.loose = { x: d.x, y: this.poziom, z: d.z, dir: d.dir ?? 0, yaw: 0, roll: 0, vx: 0, vy: 0, vz: 0, wy: 0, wr: 0, rest: true, fell: false }; if (s.parked) s.rider.park(s.parked, [0, 0], 1); s.ui.foot(null); }
  koniec() {
    this.tempo = 1; const g = this.g, c = g.camera, m = g.mover, T = this.z; this.scena = null; this.glosniej(); g.sky.jasniej = 1; g.controls.scena = null; this.ekran.otworz(false); T.mowi = 0; T.wzrok = null; const [X, Z] = this.poRozmowie?.() ?? [T.x, T.z]; g.controls.yaw = m.yaw = Math.atan2(-(X - m.x), -(Z - m.z)); g.controls.pitch = -0.12; g.body.outside = null; g.body.bare.mesh.position.set(0, 0, 0); g.body.reset(); this.widokCiala(true); if (c.near !== this.bliska) { c.near = this.bliska; c.updateProjectionMatrix(); } g.widok(c); this.poScenie();
  }
  widokCiala(zOczu) { if (this.zOczu === zOczu) return; this.zOczu = zOczu; const b = this.g.body; b.full.mesh.layers.set(zOczu ? 1 : 0); b.bare.mesh.visible = zOczu; }

  // ---------- klatka sceny ----------
  klatka(dt) {
    this.dt = dt; this.we = this.wejscie(dt); const r = this.scena.next(dt); if (r.done) { if (this.scena) this.koniec(); return; }
    this.ruch(dt * this.tempo); this.ja.krok(dt); this.ja.naScene(this.g.body.root); this.kamera(dt); this.mysz.klik = this.mysz.puszczone = false;
  }
  // Wejście klatki: dx/dy jeden krok (pole, pozycja listy), a/b/x/y/lt/menu naciśnięcia (lt na klawiaturze to Q), nr cyfra, odp numer odpowiedzi w trakcie gry (LB, RB, RT albo cyfra); do swobodnego ruchu lx/ly/rx/ry wychylenia, mx/my mysz przy złapanym kursorze, trzymaA, bieg.
  wejscie(dt) {
    const C = this.g.controls, p = C.pad.poll(), w = { dx: 0, dy: 0, rx: 0, ry: 0, a: false, b: false, x: false, y: false, menu: false, lt: false, nr: 0, odp: 0, lx: 0, ly: 0, trzymaA: false, bieg: false, mx: this.mysz.mx ?? 0, my: this.mysz.my ?? 0 }, S = this.stanPada, T = (...k) => +k.some((q) => this.trzymane.has(q)); this.mysz.mx = this.mysz.my = 0; w.lx = T('KeyD', 'ArrowRight') - T('KeyA', 'ArrowLeft'); w.ly = T('KeyW', 'ArrowUp') - T('KeyS', 'ArrowDown'); w.trzymaA = !!T('KeyE', 'Enter', 'Space'); w.bieg = !!T('ShiftLeft', 'ShiftRight'); for (const k of this.klawisze.splice(0)) { if (k === 'ArrowLeft' || k === 'KeyA') w.dx = -1; else if (k === 'ArrowRight' || k === 'KeyD') w.dx = 1; else if (k === 'ArrowUp' || k === 'KeyW') w.dy = 1; else if (k === 'ArrowDown' || k === 'KeyS') w.dy = -1; else if (/^(Enter|NumpadEnter|Space|KeyE)$/.test(k)) w.a = true; else if (k === 'Escape' || k === 'Backspace') w.b = true; else if (k === 'KeyZ') w.x = true; else if (k === 'KeyC') w.y = true; else if (k === 'KeyQ') w.lt = true; else if (k === 'KeyP') w.menu = true; else if (/^(Digit|Numpad)[1-9]$/.test(k)) w.nr = w.odp = Number(k.at(-1)); this.urzadzenie = 'klawisze'; }
    if (p) {
      if (p.any) this.urzadzenie = 'pad'; w.lx ||= p.lx; w.ly ||= p.ly; w.trzymaA ||= p.on(B.A); w.bieg ||= p.on(B.L3); w.odp ||= p.hit(B.LB) ? 1 : p.hit(B.RB) ? 2 : p.hit(B.RT) ? 3 : 0; w.a ||= p.hit(B.A); w.b ||= p.hit(B.B); w.x ||= p.hit(B.X); w.y ||= p.hit(B.Y); w.menu ||= p.hit(B.MENU); w.lt ||= p.hit(B.LT); if (Math.hypot(p.rx, p.ry) > 0.18) { w.rx = p.rx; w.ry = p.ry; } // gałka i krzyżak: jedno pole na wychylenie, przytrzymane powtarza się
      const x = p.on(B.RIGHT) ? 1 : p.on(B.LEFT) ? -1 : Math.abs(p.lx) > 0.5 && Math.abs(p.lx) > Math.abs(p.ly) * 0.6 ? Math.sign(p.lx) : 0, y = p.on(B.UP) ? 1 : p.on(B.DOWN) ? -1 : Math.abs(p.ly) > 0.5 && Math.abs(p.ly) > Math.abs(p.lx) * 0.6 ? Math.sign(p.ly) : 0, k = `${x},${y}`; S.t -= dt; if (k !== S.k) { S.k = k; S.t = 0.34; if (x || y) { w.dx = x; w.dy = y; } } else if ((x || y) && S.t <= 0) { S.t = 0.13; w.dx = x; w.dy = y; }
    }
    if (this.mysz.ruszona || this.mysz.klik) { this.urzadzenie = 'mysz'; this.mysz.ruszona = false; } return w;
  }
  // Z controls.js: klawisz w trakcie sceny. Wszystko, czego scena nie zna, jest pomijane.
  klawisz(e) { this.trzymane.add(e.code); if (!e.repeat || /^(Arrow|Key[WASD])/.test(e.code)) this.klawisze.push(e.code); return true; }
  puszczony(kod) { this.trzymane.delete(kod); }
  wskaznik(typ, x, y, mx = 0, my = 0) { const M = this.mysz; M.mx = (M.mx ?? 0) + mx; M.my = (M.my ?? 0) + my; const nx = (x / innerWidth) * 2 - 1, ny = 1 - (y / innerHeight) * 2; if (Math.hypot(nx - M.x, ny - M.y) > 0.002) M.ruszona = true; M.x = nx; M.y = ny; if (typ === 'dol') { M.klik = true; M.dol = [nx, ny]; } else if (typ === 'gora') { M.puszczone = !!M.dol && Math.hypot(nx - M.dol[0], ny - M.dol[1]) > 0.04; M.dol = null; } }

  // ---------- kamera ----------
  // W każdej rozmowie patrzymy oczami Oskara (życzenie Tadeusza z 28.12.2026: zawsze). `kadr` to nazwa stanu dla misji, np. 'gra'.
  ujecie(k) { this.kadr = k; }
  // Oczy Oskara: patrzy na rozmówcę (this.z) albo na punkt `this.patrz`, przy zmianie płynnie odwraca głowę. Kamera idzie za głową tylko trochę, żeby obraz nie skakał przy gestach.
  oczyRozmowy(dt) {
    const o = this.ja.oczy(), t = this.patrz ?? this.z.oczy(), d = Math.hypot(t[0] - o[0], t[2] - o[2]), V = (this.widokZOczu ??= { od: o, p: [...o], c: null, fov: 0 }), c = [t[0], t[1] - (this.patrz ? 0 : 0.09), t[2]], fov = clamp(60 - d * 6, 38, 52), k = 1 - Math.exp(-dt * 5);
    V.c ??= [...c]; V.fov ||= fov; for (let n = 0; n < 3; n++) { V.p[n] += (V.od[n] + (o[n] - V.od[n]) * 0.35 - V.p[n]) * k; V.c[n] += (c[n] - V.c[n]) * k; } V.fov += (fov - V.fov) * k; this.rozgladaj(dt); V.obrot = this.obrot; return V;
  }
  // Rozglądanie się: prawa gałka albo mysz przy krawędzi ekranu; po puszczeniu wzrok wraca.
  rozgladaj(dt, wolno = true) {
    const w = this.we ?? {}, M = this.mysz, brzeg = (v) => Math.sign(v) * clamp((Math.abs(v) - 0.84) / 0.16), mysz = this.urzadzenie === 'mysz' && !this.ekran.opcje.length && !this.ekran.nadOdpowiedzia, x = w.rx || (mysz ? brzeg(M.x) : 0), y = w.ry || (mysz ? Math.max(0, brzeg(M.y)) : 0), z = 1 - Math.exp(-dt * (x || y ? 3.4 : 5)), cel = wolno ? [-x * 1.25, y > 0 ? y * 0.8 : y * 0.35] : [0, 0]; for (const n of [0, 1]) this.obrot[n] += (cel[n] - this.obrot[n]) * z;
  }
  kamera(dt) {
    this.g.sky.jasniej = this.swiatlo(); const c = this.g.camera, q = this.zOczuOskara(dt); c.position.set(...q.p); c.up.set(0, 1, 0); c.rotation.order = 'YXZ'; c.lookAt(...q.c); let fov = q.fov; c.rotation.y += q.obrot[0]; c.rotation.x = clamp(c.rotation.x + q.obrot[1], -1.5, 0.6); c.rotation.z = q.przechyl ?? 0;
    if (this.od) { const O = this.od; O.t += dt / 0.9; const k = ease(clamp(O.t)); if (k < 1) { c.position.lerpVectors(O.p, c.position, k); c.quaternion.slerpQuaternions(O.q, c.quaternion.clone(), k); fov = O.fov + (fov - O.fov) * k; } else this.od = null; }
    const bliska = q.bliska ?? 0.3; if (c.near !== bliska) { c.near = bliska; c.fov = 0; } // własny kołnierz nie wchodzi w kadr; `bliska` zmniejsza misja, gdy coś ma być tuż przed oczami
    if (Math.abs(c.fov - fov) > 0.02) { c.fov = fov; c.updateProjectionMatrix(); } this.g.controls.yaw = this.g.mover.yaw = c.rotation.y;
  }

  // ---------- klocki scenariusza ----------
  // Karta „Spot odblokowany” z dźwiękiem i drgnięciem pada. Sama znika, a scenariusz idzie dalej.
  odblokuj(nazwa, opis = '', naglowek = undefined) { spotOdblokowany(this.g.hud.root, nazwa, opis, naglowek); const S = this.g.sound; if (S.ctx) [660, 880, 1320].forEach((f, i) => S.hit(f, 0.5, 0.5, 16, 'bandpass', { delay: 0.32 + i * 0.09 })); this.g.controls.pad.rumble?.(0.35, 0.7, 180); }
  *czekaj(s) { for (let t = 0; t < s; ) t += yield; }
  *mrok(na, czas = 0.32) { const od = Number(this.ekran.mrok.style.opacity) || 0; for (let t = 0; t < 1; ) { t = Math.min(1, t + (yield) / czas); this.ekran.ciemno(od + (na - od) * t); } }
  dalejNapis() { const u = this.urzadzenie; return u === 'pad' ? `${nameOf(this.g.controls.pad.kind, B.A)}: dalej` : u === 'klawisze' ? 'Spacja: dalej' : 'Kliknij: dalej'; }
  // Jedna kwestia: { kto: 'O' to Oskar, każda inna litera to rozmówca (this.z), tekst, klip, nastroj, wzrok, patrz }. `wzrok` i `patrz` to nazwy punktów z this.naCo: na co patrzy mówiący, a na co Oskar. Pomija ją A, spacja albo klik.
  *kwestia(q) {
    if (this.osoby[q.kto]) this.z = this.osoby[q.kto]; const O = q.kto === 'O', m = O ? this.ja : this.z, s = O ? this.z : this.ja, gra = this.wTle(), b = this.nagr ? yield* this.nagr.czekaj(klucz(q)) : null, nagranie = b && this.nagr.graj(b), czas = nagranie ? nagranie.dur + 0.15 : czasKwestii(q.tekst); m.nagranie = nagranie?.usta ?? null; this.ekran.mowa(q.kto, this.imiona[q.kto], q.tekst); this.ostatnia = q;
    const siedzi = m.co === 'siad' || m.co === 'sit' || typeof m.co === 'function'; /* własna poza misji zostaje, np. Rysiek trzyma wąż */ if (!siedzi) m.robi(q.klip ?? 'talk'); m.mowi = 1; s.mowi = 0; m.nastroj = q.nastroj ?? null; s.nastroj = null; this.patrz = this.naCo?.[q.patrz] ?? null; const patrzy = (t) => { if (t > czas * 0.55) this.patrz = null; /* zerknął i wraca wzrokiem do rozmówcy */ this.ja.wzrok = this.z.oczy(); this.z.wzrok = this.naCo?.[q.wzrok] ?? this.ja.oczy(); };
    for (let t = 0; t < czas; ) { patrzy(t); if (!gra) this.ekran.dalej(this.dalejNapis()); t += yield; if (t > 0.25 && !gra && (this.we.a || this.mysz.klik)) break; if (t > czas - (nagranie ? 0.12 : 0.35)) m.mowi = 0; }
    m.mowi = 0; m.nagranie = null; if (nagranie) this.nagr.cicho(); if (!siedzi) m.robi('listen'); this.ekran.dalej(null); this.ekran.mowa(null); this.patrz = null; yield* this.czekaj(gra ? 0.05 : 0.12);
  }
  // Rozmowa to lista kwestii i wyborów. Wybór: { wybor: [kwestia Oskara, …] }, a każda odpowiedź może mieć `skrot` (napis na przycisku zamiast całej kwestii), `dalej` (co pada potem), `wynik` i `skutek` (trafia do metody skutek(): od słów Oskara coś się zmienia).
  // Gracz wskazuje, co powie Oskar, Oskar to mówi i rozmowa idzie dalej. Zwraca `wynik` ostatniej odpowiedzi, która go miała.
  *rozmowa(l) {
    let w; const ciszej = !this.sciszone && this.nagr && l.some((q) => (q.wybor ?? [q]).some((p) => p.tekst && this.nagr.ma(klucz(p)))); if (ciszej) { this.sciszone = true; this.g.sound.mixer.scena(true); } /* przechodnie cichną na czas nagranej rozmowy */ this.gotujGlos(l); for (const q of l) { if (!q.wybor) { yield* this.kwestia(q); continue; } const o = q.wybor[yield* this.wybor(q.wybor.map((p) => p.skrot ?? p.tekst), -1, this.ostatnia)]; if (o.skutek) this.skutek(o.skutek); if (o.tekst) yield* this.kwestia(o); if (o.wynik !== undefined) w = o.wynik; w = (yield* this.rozmowa(o.dalej ?? [])) ?? w; } if (ciszej) this.glosniej(); return w;
  }
  // Wybór z przycisków; zwraca numer, a po anulowaniu `nie` (−1: nie da się anulować). `po`: kwestia, na którą Oskar odpowiada; zostaje nad przyciskami.
  *wybor(l, nie = l.length - 1, po = null) {
    this.ekran.wybor(l, po && { kto: po.kto, imie: this.imiona[po.kto], tekst: po.tekst }); this.ja.nastroj = null;
    for (;;) { this.ekran.guzik(this.urzadzenie === 'pad' ? nameOf(this.g.controls.pad.kind, B.A) : this.urzadzenie === 'klawisze' ? 'Enter' : ''); yield; const w = this.we, d = w.dx || -w.dy; if (d) this.ekran.wskaz(this.ekran.nr + d); const k = this.ekran.klik >= 0 ? this.ekran.klik : w.nr && w.nr <= l.length ? w.nr - 1 : w.a ? this.ekran.nr : w.b ? nie : -1; if (k >= 0) { this.ekran.wybor(null); return k; } }
  }
}
