// Hulajnogi na wynajem: te, które stoją w mieście (src/player/rzeczy.js), można wypożyczyć i pojechać nimi, dokąd się chce, a potem zostawić w dowolnym miejscu.
// Jazda, postać i kamera są te same co w wyścigu na Kukirinach (src/misje/wyscig), tylko wolniejsze i bez turbo oraz buchów. To nie jest scena misji, więc telefon, mapa, radio i minimapa działają normalnie.
// Szukane gotowe rozwiązania i powody, czemu jazda jest własna: docs/hulajnogi.md.
import * as THREE from 'three';
import { Postac } from '../misje/postac.js';
import { Dzwiek } from '../misje/wyscig/dzwiek.js';
import { J as PROGI, Jazda, KMH } from '../misje/wyscig/jazda.js';
import { Jezdziec } from '../misje/wyscig/jezdziec.js';
import { nowaKamera, zOczu, zzaPlecow } from '../misje/wyscig/kamera.js';
import { slupki } from '../misje/wyscig/slupki.js';
import { Hulajka } from '../misje/wyscig/sprzet.js';
import { portfel } from '../gracz/portfel.js';
import { compile } from '../world/shaders.js';
import { flota } from '../world/street.js';
import { B, nameOf } from './gamepad.js';
import { NAJEM, ogranicz, przyHulajnodze } from './najem-zasady.js';

const { sin, cos, min, max, abs, exp, hypot, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), wrap = (a) => Math.atan2(sin(a), cos(a)), ease = (k) => k * k * (3 - 2 * k), KLUCZ = 'warszawa3d.najem', BLISKA = 0.07;

export class Najem {
  // g: świat misji (main.js), do tego rzeczy (Rzeczy) i telefon().
  constructor(g) {
    this.g = g; this.h = null; this.t = 0; this.root = new THREE.Group(); this.root.name = 'wypożyczona hulajnoga'; this.root.userData.place = 'both'; g.scene.add(this.root); this.modele = new Map(); this.dz = new Dzwiek(g.sound); this.nac = new Set(); try { this.zza = localStorage.getItem(KLUCZ) === 'za'; } catch { this.zza = false; }
  }
  get jedzie() { return !!this.h; }
  get v() { return this.h ? abs(this.J.v) : 0; }

  // ---------- wypożyczenie ----------
  // Hulajnoga w zasięgu ręki; main.js pyta kilka razy na sekundę o podpowiedź i raz po naciśnięciu klawisza.
  blisko() { const m = this.g.mover, S = this.g.skate; if (this.h || S.active || m.flying || !this.g.body.gotowe || this.g.rzeczy.trzyma) return null; if (this.g.rzeczy.najblizsza(m.x, m.z, m.y, 7)) this.przygotuj(); return przyHulajnodze(this.g.rzeczy, m, this.g.controls.yaw); }
  podpowiedz() { const h = this.blisko(); return h && (h.oplacona ? ['wsiądź na hulajnogę', 'wypożyczona'] : ['wypożycz hulajnogę', `${NAJEM.cena} zł, do ${Math.round(NAJEM.V * KMH)} km/h`]); }
  // Słupki całego miasta i materiały hulajnogi liczą się, zanim gracz na nią wsiądzie, żeby pierwsza klatka jazdy nie szarpnęła.
  przygotuj() {
    if (this.J) return; const g = this.g; this.slupy = slupki(g.city); this.J = new Jazda(g.collision, g.skate.skater.places ?? g.sound.places, this.slupy, (co, d) => this.zdarzenie(co, d)); this.J.dno = -Infinity; const H = this.model(g.rzeczy.hulajnogi[0]), l = []; H.kier.zEkranem(); H.root.visible = false; H.root.traverse((o) => { if (o.isMesh) l.push(o); }); compile(g.renderer, l, g.camera, g.scene, g.target()).catch((e) => console.warn('Hulajnoga:', e.message));
  }
  model(h) { const k = flota(h.dom[0], h.dom[1]); let m = this.modele.get(k); if (!m) { m = new Hulajka(k); m.root.visible = false; this.root.add(m.root); this.modele.set(k, m); } return m; }
  wsiadz() {
    const g = this.g, h = this.blisko(), S = g.skate; if (!h) return false;
    const nowa = !h.oplacona; if (nowa && !portfel.wydaj(NAJEM.cena, 'Hulajnoga na wynajem')) { S.ui.toast(`Hulajnoga kosztuje ${NAJEM.cena} zł, a tyle nie masz`); return true; } h.oplacona = true;
    if (S.carry.on) S.carry.stop(); S.ui.foot?.(null); this.przygotuj(); g.rzeczy.wypozycz(h); this.h = h; const J = this.J, m = g.mover, b = g.body, c = g.camera; const a = this.dokad(h); J.staw(h.x, h.z, a); J.y = h.y || 0; J.ochrona = 0.5;
    const P = new Postac(b.full, { oczami: b.bare }); P.staw(h.x, J.y, h.z, a); if (this.H) { this.H.P = P; this.H.w = b.root; } else this.H = new Jezdziec(this.root, P, b.root, { epapieros: null, sprzet: false }); for (const q of this.modele.values()) q.root.visible = false; this.H.H = this.model(h); this.H.H.kier.g ?? this.H.H.kier.zEkranem(); this.H.widac(true); this.H.gleba = 0;
    this.near = c.near; this.kam = null; this.plynnie(0.55); this.obrot = [0, 0]; this.obrotT = 0; this.zad = 0; this.uczyT = nowa ? 11 : 5; this.stoiT = 0; this.nac.clear(); this.oczy = null; this.cele(); this.dz.start(); this.dz.graj('puszka'); this.puls(0.3, 90); if (nowa) S.ui.toast(`Wypożyczona za ${NAJEM.cena} zł. Zostaw ją, gdzie chcesz`); return true;
  }
  // Gracz ustawia hulajnogę tam, gdzie patrzy; gdy stoi przed nią ściana albo rząd innych, w stronę, w którą jest wyjazd.
  dokad(h) { const C = this.g.collision, y = h.y || 0, wolne = (a) => { let d = 0.6; for (; d < 4; d += 0.3) if (C.hits(h.x + cos(a) * d, h.z + sin(a) * d, y, 0.33, 1.6)) break; return d; }, q = -this.g.controls.yaw - PI / 2; let best = q, top = 0; for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, PI]) { const d = wolne(q + o); if (d >= 4) return wrap(q + o); if (d > top) { top = d; best = q + o; } } return wrap(best); }
  plynnie(czas) { const c = this.g.camera; this.od = { t: 0, czas, p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov }; }
  puls(k, ms) { this.g.controls.pad.rumble(k, k * 0.7, ms); }
  // Gracz (mover) jedzie razem z hulajnogą: od niego liczą się mapa, ruch uliczny, światło i podziemia.
  cele() { const J = this.J, m = this.g.mover; Object.assign(m, { x: J.x, y: J.y, z: J.z, vx: cos(J.tor) * J.v, vy: 0, vz: sin(J.tor) * J.v }); this.byl = [J.x, J.z]; }
  // Podróż z mapy: hulajnoga jedzie razem z graczem.
  przestaw() { const m = this.g.mover, y = m.y; this.J.staw(m.x, m.z, -this.g.controls.yaw - PI / 2); this.J.y = y; this.kam = null; this.od = null; this.cele(); }

  // ---------- zejście ----------
  // Zwykłe zejście stawia gracza obok; w biegu hulajnoga jedzie jeszcze kawałek i się przewraca.
  zejdz() {
    const J = this.J, g = this.g; if (!this.h || J.lezy || J.y > J.poziom(J.x, J.z) + 0.25) return false; const v = J.v, a = J.ang, y = J.poziom(J.x, J.z), C = g.collision; let p = null;
    for (const [u, w] of [[0, -0.62], [0, 0.62], [-0.95, 0], [0.95, 0], [-0.7, -0.7], [-0.7, 0.7]]) { const x = J.x + cos(a) * u - sin(a) * w, z = J.z + sin(a) * u + cos(a) * w; if (C.hits(x, z, y, 0.3, 1.7) || abs(C.floor(x, z, y, 0.4) - y) > 0.35) continue; p = [x, z]; break; }
    const [x, z] = p ?? [J.x, J.z]; this.odloz(p ? 0 : 0.6); const m = g.mover, bieg = clamp(v, 0, 5); Object.assign(m, { x, z, y, vx: cos(J.tor) * bieg, vy: 0, vz: sin(J.tor) * bieg, flying: false }); m.calm?.(); m.held = true; g.controls.yaw = m.yaw = -J.tor - PI / 2; g.controls.pitch = -0.12; g.stride.reset(); g.widok(g.camera); return true;
  }
  // Sprząta po jeździe i zostawia hulajnogę tam, gdzie jest. cofa: o ile metrów za graczem, gdy obok nie ma miejsca.
  odloz(cofa = 0) {
    const J = this.J, g = this.g, h = this.h, b = g.body, y = J.poziom(J.x, J.z), c = g.camera; this.h = null; g.rzeczy.zostaw(h, J.x - cos(J.ang) * cofa, J.z - sin(J.ang) * cofa, y, J.ang); if (abs(J.v) > 2.4 || J.lezy) g.rzeczy.tracona(h, cos(J.tor) * J.v, sin(J.tor) * J.v);
    this.H.widac(false); this.dz.stop(); if (g.post) g.post.ped = 0; b.root.rotation.set(0, 0, 0); b.full.grip = [0, 0]; b.bare.grip = [0, 0]; b.bare.mesh.position.set(0, 0, 0); b.outside = null; b.reset(); if (c.near !== this.near) { c.near = this.near; c.updateProjectionMatrix(); } g.hud.chwyt(null);
  }
  // Na początku klatki: coś innego przejęło gracza (misja, deska, lot, przeniesienie z menu), więc jazda się kończy bez ruszania go.
  straznik() { const m = this.g.mover; if (this.h && (this.g.misje()?.scena || this.g.skate.active || m.flying || hypot(m.x - this.byl[0], m.z - this.byl[1]) > 1.5)) this.odloz(); }

  // ---------- wejście ----------
  // Naciśnięcie klawisza w trakcie jazdy; true, gdy nie ma trafić dalej. Dźwięk, pora dnia i pomoc działają jak zawsze.
  klawisz(k) { if (!this.h || /^Key[MNH]$/.test(k)) return false; if (k === 'KeyB') this.zejdz(); else this.nac.add(k); return true; }
  czytaj(dt) {
    const C = this.g.controls, now = performance.now(), N = this.nac, K = (...k) => +k.some((q) => C.keys.has(q)); let p = C.pad.poll(); C.padT = now;
    if (C.menu?.open) { if (p) C.menu.pad(p, now, B); N.clear(); return null; } if (p && (p.hit(B.MENU) || p.hit(B.VIEW))) { C.menu?.show(); return null; } if (p) { p = this.g.telefon()?.pad(p, now) ?? p; if (p.any) this.pad = true; } if (C.keys.size) this.pad = false;
    const v = (i) => { const q = p?.value(i) ?? 0; return q > 0.06 ? q : 0; }, h = (i) => !!p?.hit(i); if (h(B.Y)) { if (this.zejdz()) return null; } if (h(B.R3) || N.has('KeyV')) { this.zza = !this.zza; try { localStorage.setItem(KLUCZ, this.zza ? 'za' : 'oczy'); } catch { /* bez zapisu */ } }
    if (h(B.L3) || N.has('KeyF')) this.dz.graj('dzwonek'); // rozglądanie: prawa gałka albo mysz, po chwili głowa wraca na drogę
    const O = this.obrot, dy = this.ustYaw === undefined ? 0 : wrap(C.yaw - this.ustYaw), dp = this.ustYaw === undefined ? 0 : C.pitch - this.ustPitch; if (p && (p.rx || p.ry)) { O[0] += (-p.rx * 1.5 - O[0]) * min(1, dt * 7); O[1] += (p.ry * 0.6 - O[1]) * min(1, dt * 7); this.obrotT = 0.15; } else if (abs(dy) + abs(dp) > 1e-4) { O[0] = clamp(O[0] + dy, -2.4, 2.4); O[1] = clamp(O[1] + dp, -0.9, 0.7); this.obrotT = 1.1; } else if ((this.obrotT -= dt) < 0) { O[0] *= exp(-dt * 5); O[1] *= exp(-dt * 5); }
    const w = { gaz: max(v(B.RT), K('KeyW', 'ArrowUp')), ham: max(v(B.LT), K('KeyS', 'ArrowDown')), sk: clamp((K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft')) || (p?.lx ?? 0), -1, 1), slizg: !!p?.on(B.B) || !!p?.on(B.LB) || !!K('Space'), skok: h(B.A) || N.has('KeyE'), turbo: false, buch: false }; N.clear(); return w;
  }

  // ---------- klatka ----------
  klatka(dt) {
    const g = this.g, J = this.J, H = this.H, b = g.body, w = this.czytaj(dt); if (!w) { if (this.h) { this.dz.cisza(); this.ustYaw = undefined; } return; } this.t += dt; w.gaz = ogranicz(w.gaz, J.v); this.wstal = false; J.krok(dt, w); if (!this.h) return;
    if (this.wstal) { const { y } = J; J.podnies({ x: J.x, z: J.z, ang: J.ang }); J.y = y; this.kam = null; this.plynnie(0.6); }
    this.ludzie(); this.cele(); H.jazda(dt, this.stan(dt), 1, PROGI.lezy); H.H.kier.licznik({ kmh: abs(J.v) * KMH, turbo: abs(J.v) / NAJEM.V, chybo: J.lezy ? 0 : J.chybo, t: this.t });
    try { this.dz.start(); this.dz.krok(J, { gaz: w.gaz, ham: w.ham, faza: 0, rywal: null, auta: [], slupy: this.slupy, tlum: 0 }, dt); } catch (e) { if (!this.dzZly) console.warn('Dźwięk hulajnogi:', e); this.dzZly = true; }
    const kop = J.lezy ? 0 : max(J.trzesie * 0.3, clamp((abs(J.poslizg) - 0.08) * 1.3) * 0.45) * (J.y > J.poziom(J.x, J.z) + 0.06 ? 0 : 1); if ((this.drgaT = (this.drgaT ?? 0) - dt) < 0 && kop > 0.06) { this.drgaT = 0.09; this.puls(kop, 110); }
    if (g.post) g.post.ped = J.lezy ? 0 : 0.11 * clamp((this.v - 4) / 8.5) ** 1.5; b.root.visible = true; b.root.updateMatrixWorld(true); /* oczy liczą się z położenia ciała w tej klatce, a nie w poprzedniej */ this.kamera(dt); this.napis(dt);
  }
  stan(dt) { const J = this.J, na = J.y > J.poziom(J.x, J.z) + 0.06 ? clamp(J.vy * 0.05, -0.15, 0.22) : 0; this.zad += (na - this.zad) * min(1, dt * 11); return { resor: [J.ugiecie, J.nurt], skret: clamp(J.ster * 1.15 + J.drga * 0.4, -0.42, 0.42) + J.trzesie * 0.012 * sin(this.t * 57), x: J.x, y: J.y + 0.03 * sin(J.podskok * PI), z: J.z, ang: J.ang, tor: J.tor, v: J.v, pochyl: J.pochyl, buchT: 0, lezyT: J.lezyT, zadarcie: this.zad }; }
  // Kto nie zdążył odskoczyć, przewraca się razem z graczem; przy toczeniu się powoli hulajnoga tylko się o niego opiera.
  ludzie() {
    const J = this.J, F = this.g.walkers?.fright; if (!F || J.lezy) return; const p = F.touch(J.x, J.z, J.y, 0.24); if (!p) return; const c = cos(J.tor), s = sin(J.tor), v = J.v; if (v > NAJEM.potraca) { if (J.ochrona > 0) return; F.knock(p, { v, ux: c, uz: s, x: J.x, z: J.z, rag: null }); J.wywroc('czlowiek'); return; }
    const dx = J.x - p.x, dz = J.z - p.z, d = hypot(dx, dz) || 1; J.tracony(dx / d, dz / d, 1); J.v *= 0.7;
  }
  // Pojazd z ruchu ulicznego (Traffic.hit): mocne uderzenie to gleba, a lekkie otarcie tylko odpycha.
  potracony(q) {
    const J = this.J, g = this.g, mocno = hypot(cos(J.tor) * J.v - (q.vx ?? 0), sin(J.tor) * J.v - (q.vz ?? 0)) > 3; if (q.rower && mocno) g.ruch()?.sim.potrac(q.rower, true, null); if (mocno) J.wywroc('auto'); else J.v *= 0.6; const k = min(0.4, q.depth); g.collision.move(J, q.nx * k, q.nz * k, J.y, PROGI.r, PROGI.h); this.cele();
  }
  // Hulajnogi stojące na drodze (Rzeczy.przejazd) przewracają się i trochę hamują.
  przejazd(dt) { const J = this.J, n = J.lezy ? 0 : this.g.rzeczy.przejazd(J.x, J.z, J.y, cos(J.tor) * J.v, sin(J.tor) * J.v, 0.33, dt); if (n) { J.v *= 0.84 ** n; J.chybo = min(0.6, J.chybo + 0.12); } }
  zdarzenie(co, d = {}) { const D = this.dz; if (co === 'wstaje') this.wstal = true; else if (co === 'gleba') { D.graj('gleba'); this.puls(1, 420); this.H.kier = this.J.glebaKier; } else if (co === 'szarpie') { D.graj(co); this.puls(0.6, 150); } else if (co === 'hop' || co === 'laduje' || co === 'kraweznik' || co === 'ociera') { D.graj(co); this.puls(co === 'laduje' ? 0.6 : 0.25, 80); } }

  // ---------- obraz ----------
  widok(oczy) { if (this.oczy === oczy) return; this.oczy = oczy; const b = this.g.body; b.full.mesh.layers.set(oczy ? 1 : 0); b.bare.mesh.visible = oczy; }
  // Mapa z lotu ptaka: widać całą postać na hulajnodze, a jazda stoi.
  zGory() { this.widok(false); this.g.body.root.visible = true; this.dz.cisza(); this.ustYaw = undefined; }
  kamera(dt) {
    const J = this.J, c = this.g.camera, C = (this.kam ??= nowaKamera(J)), cel = this.zza ? 1 : 0; C.o = C.o === null ? cel : C.o + clamp(cel - C.o, -dt / 0.5, dt / 0.5); const o = ease(C.o), O = this.od, daleko = O && O.t < O.czas * 0.75; this.widok(o < 0.06 && !daleko && !J.lezy); if (o < 0.06 && J.lezy) { this.g.body.full.mesh.layers.set(1); this.oczy = null; } this.H.s.zOczu = o < 0.5;
    const q = { J, H: this.H, t: this.t, swiat: this.g.collision }, E = zOczu(q, dt, C); let { p, c: na, fov, przechyl } = E, obrot = this.obrot; if (o > 0.002) { const W = zzaPlecow(q, dt, C, 0, -this.obrot[0]), mix = (a, w) => a.map((v, i) => v + (w[i] - v) * o); p = mix(p, W.p); na = mix(na, W.c); fov += (min(84, C.fov) - fov) * o; przechyl += (C.z - przechyl) * o; obrot = obrot.map((v) => v * (1 - o)); }
    c.position.set(...p); c.up.set(0, 1, 0); c.rotation.order = 'YXZ'; c.lookAt(...na); c.rotation.y += obrot[0]; c.rotation.x = clamp(c.rotation.x + obrot[1], -1.5, 1.2); c.rotation.z = przechyl;
    if (O) { O.t += dt; const k = ease(clamp(O.t / O.czas)); if (k < 1) { c.position.lerpVectors(O.p, c.position, k); c.quaternion.slerpQuaternions(O.q, c.quaternion.clone(), k); fov = O.fov + (fov - O.fov) * k; } else this.od = null; }
    if (c.near !== BLISKA || abs(c.fov - fov) > 0.02) { c.near = BLISKA; c.fov = fov; c.updateProjectionMatrix(); } const C2 = this.g.controls; C2.yaw = this.g.mover.yaw = this.ustYaw = c.rotation.y; C2.pitch = this.ustPitch = clamp(c.rotation.x, -1.5, 1.5);
  }
  // Pomoc na dole ekranu: przez pierwsze sekundy sterowanie, potem tylko podpowiedź zejścia, gdy hulajnoga stoi.
  napis(dt) {
    this.uczyT -= dt; this.stoiT = this.v < 0.4 ? this.stoiT + dt : 0; const n = (i) => nameOf(this.g.controls.pad.kind, i), z = `${this.pad ? n(B.Y) : 'B'}: zejdź`;
    this.g.hud.chwyt(this.J.lezy ? null : this.uczyT > 0 ? (this.pad ? `${n(B.RT)}: gaz, ${n(B.LT)}: hamulec, ${n(B.A)}: podskok, ${n(B.B)}: poślizg` : 'W: gaz, S: hamulec, A D: skręt, E: podskok, spacja: poślizg') : this.stoiT > 1 ? z : null, this.uczyT > 0 ? `${z}, ${this.pad ? n(B.R3) : 'V'}: widok` : '', true);
  }
}
