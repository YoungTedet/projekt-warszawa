import { wczytajWstawanie } from './people/upadek.js';
import { loadReady } from './world/gotowe.js';
import * as THREE from 'three';
import { GRACZ } from './people/obsada.js';
import { nagrania } from './people/human.js';
import { wczytajPalce } from './people/palce.js';
import { loadCity } from './data/load.js';
import { applyLandmarks, MODELS, RESTYLE } from './landmarks/registry.js';
import { rowerowe } from './data/rowerowe.js';
import { zamek, teren, wczytajTeren } from './obszar.js'; // ?obszar=zamek: osobny kawałek mapy, docs/zamek/plan.md
import { worldUniforms } from './world/shared.js';
import { World } from './world/world.js';
import { aim } from './world/view.js';
import { createFacadeMaterial } from './world/facade.js';
import { Sky, TIMES } from './world/sky.js';
import { CollisionWorld } from './player/collision.js';
import { Wspinaczka, wPulapce } from './player/wspinaczka.js';
import { Mover } from './player/movement.js';
import { Controls } from './player/controls.js';
import { Stride } from './player/stride.js';
import { Body } from './player/body.js';
import { TelefonReka, CHWYT_TEL } from './player/telefon-reka.js';
import { motion, motionItem } from './player/motion.js';
import { createHud } from './ui/hud.js';
import { StreetIndex } from './ui/streets.js';
import { Minimap } from './ui/minimap.js';
import { STOL } from './karty/miejsce.js';
import { portfel } from './gracz/portfel.js';
import { Graphics } from './graphics.js';
import { applyGraphics } from './graphics-apply.js';
import { Quality, Pace } from './quality.js';
import { frameCounter } from './ui/graphics-menu.js';
import { textures } from './world/textures.js';
import { Post } from './post.js';
import { Szklo } from './ui/szklo.js';
import { PrzyPostaci } from './misje/przy-postaci.js';
import { Znaki3D } from './misje/znaki-3d.js';
import { Sound } from './audio.js';
import { SkateSession } from './skate/session.js';
import { SKATE } from '../config/skate.js';
import { TrafficView } from './traffic/render.js';
import { Underground } from './underground/index.js';
import { Woda } from './world/kaluze.js';
import { Samolot } from './world/samolot.js';
import { SpotyModele } from './world/spoty-modele.js';
import { SPOTY, wMiescie, start as startSpotu } from './landmarks/spoty.js';
import { PRZY_PALACU } from './landmarks/palac-spoty.js';
import { START as CENTRUM } from '../config/places.js';
import { DO_ZAMKU, KRAJE, MIEJSCA, ZAMKOWE } from '../config/mapa.js';
import { applyZamek, START as PLAC } from './landmarks/zamek.js';
import { TerenGL } from './world/teren-gl.js';
import { loadFoto } from './world/grafiki.js';
import { loadGraffiti } from './world/graffiti.js';
import { loadBodies, preloadBodies, ready } from './world/nadwozia.js';
import { clearDir, stand } from './skate/stand.js';
import { Rzeczy, CHWYT } from './player/rzeczy.js';
import { RzeczyWidok } from './world/rzeczy.js';
import { nameOf, B } from './player/gamepad.js';
import { Wyzwanie } from './karty/wyzwanie.js';
import { AUTO, startAuta } from './misje/auto/miejsce.js';
import { START as START_FILMU, startFilmu } from './misje/film/miejsce.js';
import { ZLECENIA, gdzieStoi, startZlecenia } from './misje/film/seria/zlecenia.js';
import { STOLIK as KUBKI, startKubkow } from './misje/kubki/miejsce.js';
import { WEJSCIE as PRZY_BAKED, startRandki, zeBaked } from './misje/randka/miejsce.js';
import { startMariola, BTN_CZEKA, zWejscia } from './misje/mariola/miejsce.js';
import { SZEF as SZEF_LESSI, start as startKebaba, zBudy } from './misje/kebab/miejsce.js';
import { X0 as PLAN_X, Z0 as PLAN_Z, startStatysty } from './misje/statysta/miejsce.js';
import { LESZEK as PROTEST, startProtestu } from './misje/protest/miejsce.js';
import { HOST as BOLO, SPOTY as SKEJTY, startSkejt, startSpotu as startSkejtu } from './misje/skejt/miejsce.js';
import { TRUD } from './skate/spots.js';
import { linie, startLinii } from './misje/linie/zadania.js';
import { START as WYSCIG, startWyscigu } from './misje/wyscig/miejsce.js';
import { ON as SZACHISTA, START as START_MISJI, punkt as punktMisji } from './misje/miejsce.js';
import { loadSzyldy } from './world/szyldy.js';
import { hasZagroda, toWorld, FRAME as ZAGRODA, START as ZSTART } from './skate/zagroda.js';

const START = zamek ? PLAC : CENTRUM, DANE = `${import.meta.env.BASE_URL}data/`;
const cityPromise = zamek ? Promise.all([loadCity(`${DANE}zamek.json`), wczytajTeren(`${DANE}zamek-teren.bin`)]).then(([c]) => c) : loadCity(); // pobieranie rusza równolegle z inicjalizacją WebGL
const renderer = new THREE.WebGLRenderer({ antialias: false, reversedDepthBuffer: true, powerPreference: 'high-performance' });
const graphics = new Graphics(), quality = new Quality(graphics), pace = new Pace(); // ustawienia grafiki, tryb automatyczny, limit klatek
document.getElementById('app').append(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(graphics.get('fov'), 1, 0.1, 6000);
camera.rotation.order = 'YXZ';
const sky = new Sky(scene, renderer);
const post = new Post(renderer, scene, camera);

const hud = createHud({ onStart: () => { sound.start(); controls.lock(); } });
const sound = new Sound(); sound.open();
addEventListener('pointerdown', () => sound.start()); addEventListener('keydown', () => { if (sound.ctx?.state !== 'running') sound.start(); });
let city;
try { city = (zamek ? applyZamek : applyLandmarks)(await cityPromise); } catch (e) {
  const p = document.createElement('p'); p.id = 'error'; p.textContent = e.message; document.body.append(p);
  throw e;
}
rowerowe(city, zamek ? { jeden: [], pasy: [] } : {}); // rowery, strzałki i pasy dla pieszych na drogach rowerowych; po landmarkach, przed kaflami
const wzgorze = teren.siatka ? new TerenGL(renderer, teren.siatka, teren.y(0, 0)) : null; // przed pierwszym shaderem
const SRODEK = { x: (city.bounds.minX + city.bounds.maxX) / 2, z: (city.bounds.minZ + city.bounds.maxZ) / 2 }; // środek mapy: cienie podczas lotu nad miastem
const collision = CollisionWorld.fromCity(city), ZNANE = new Set([...MODELS.map((m) => m.id), ...Object.keys(RESTYLE)]); // bryły wyróżnione na minimapie
const mover = new Mover(collision), stride = new Stride(); // stride: rytm kroku, z niego kamera, dźwięk i nogi
const controls = new Controls(renderer.domElement, { onAction });
const skate = new SkateSession({ scene, city, collision, controls, hudRoot: hud.root, sound, onToggle: toggleBoard, graphics });
const TORY = []; // miejsca z własnym wejściem na deskę: na mapie w telefonie i pod adresem ?deska
if (city.skate) TORY.push({ id: 'miejscowka', name: 'Miejscówka na deskę', opis: 'Skrzynki, rurki i kąty przy Pałacu', skate: [city.skate.x - Math.cos(city.skate.a) * (SKATE.length / 2 - 1), city.skate.z - Math.sin(city.skate.a) * (SKATE.length / 2 - 1), city.skate.a] });
if (hasZagroda(city.bounds)) TORY.push({ id: 'zagroda', name: 'Skatepark Zagroda', opis: 'Betonowy skatepark z niecką', skate: [...toWorld(ZSTART.u, ZSTART.v), (ZAGRODA.angle * Math.PI) / 180] });
if (!zamek) for (const s of PRZY_PALACU) TORY.push(s);
for (const s of SPOTY) if (wMiescie(s, city.bounds) && s.id !== 'galeria-2') TORY.push({ id: s.id, name: s.name, opis: s.opis, skate: startSpotu(s) }); // skate ma wysokość na końcu, gdy spot stoi na tarasie
const world = new World(scene, city, { buildingMaterial: createFacadeMaterial(), onTile: () => sky.refresh(), onLevel: (l) => sky.close(l === 'down') }); world.post = post; world.renderer = renderer;
const underground = new Underground({ scene, world, city }); const body = new Body(scene, collision), eye = new THREE.Vector3(); let glide = null; /* przejazd kamery po zejściu z deski */ const legPose = body.legs.pose.bind(body.legs); body.legs.pose = (m, st, back) => { body.legs.sway = Math.sin(Math.PI * st.s) * body.legs.go; const P = legPose(m, st, back); return skate.carry.on ? skate.carry.pose(P, body.legs.yaw + Math.PI / 2, body.legs.sway) : trzyma.poza(P); }; // deska niesiona w dłoni (skate/carry.js) albo telefon
const trzyma = (skate.rider.telefon = new TelefonReka()); // telefon w prawej dłoni postaci
const samolot = new Samolot(scene);
const spotyModele = new SpotyModele(scene, renderer, () => sky.refresh()); // koparka, namioty, palety… na spotach
underground.keep(skate.rider.root, body.root, body.root.children); // przejścia i metro pod ulicą

const woda = new Woda(scene, city, { deska: (k) => sound.ctx && sound.bank.play('kaluza:kola', { to: sound.bus.deska, gain: 0.18 + 0.5 * k, rate: 1.12 - 0.16 * k }), krok: (k) => sound.ctx && sound.bank.play('kaluza:krok', { to: sound.bus.ludzie, gain: 0.22 * Math.min(1.4, k) }), kola: (x, z, k) => { const o = sound.ctx && sound.at(x, z, 45, 0.5, sound.bus.miasto); if (o) sound.bank.play('kaluza:kola', { to: o.to, delay: o.delay, gain: 0.3 + 0.7 * k, rate: 0.9, far: true }); } }); // kałuże: src/world/kaluze.js
// Hulajnogi do przewracania, ławki i drewniane płyty do przenoszenia (src/player/rzeczy.js); obraz dochodzi, gdy stoją kafle.
const rzeczy = new Rzeczy(city, collision, { edges: skate.skater, on: (co, r, d) => halas(co, r, d) }); let ruszone = null, zlap = { t: 0, sz: 0 };
rzeczy.widac = (x, z) => traffic?.sim.seen(x, z); skate.plyty = (x, z) => rzeczy.naPlycie(x, z);
function halas(co, r, d = {}) { if (!sound.ctx) return; const me = skate.active ? skate.skater : mover, k = 1 / (1 + (Math.hypot(r.x - me.x, r.z - me.z) / 6) ** 2), gra = (n, gain, o = {}) => sound.bank.play(n, { to: sound.bus.deska, gain: gain * k, ...o });
  if (co === 'trącona') gra('clatter', 0.35 + 0.06 * Math.min(8, d.v ?? 2), { rate: 1.15 }); else if (co === 'upadła') { gra('clatter', 0.3 + 0.7 * d.v, { rate: 0.78 }); gra('blat:metal', 0.25 + 0.6 * d.v, { rate: 0.8 }); }
  else if (co === 'spadła' || (co === 'odstawiona' && r.typ === 'ławka')) { gra('pop', 0.7, { rate: 0.6 }); gra('bail', 0.35, { rate: 0.8 }); } else if (co === 'wzięta') gra('push', 0.4, { rate: 0.7 }); else if (co === 'szura') gra('push', 0.16 + 0.12 * d.v, { rate: 0.55 + 0.1 * Math.random() }); }
const stanGracza = () => { if (najem?.jedzie) return { x: mover.x, y: mover.y, z: mover.z, v: najem.v }; const s = skate.active ? skate.skater : mover; return { x: s.x, y: s.y, z: s.z, v: skate.active ? Math.abs(s.v) : mover.speed }; };
// Klawisz E albo B na padzie, tylko pieszo: łapie to, co jest w zasięgu, albo odstawia. Q albo RB obraca.
function chwyt() { if (skate.active || mover.flying || wspin.trwa) return false; if (rzeczy.trzyma) { rzeczy.odstaw(); return true; } const q = rzeczy.siega(mover.x, mover.z, mover.y, controls.yaw); if (!q) return false; if (q.zajeta) skate.ui.toast('Ktoś siedzi na tej ławce'); else if (skate.carry.on) skate.ui.toast(`Najpierw odłóż deskę (${skate.lab().off})`); else rzeczy.wez(q.r, { x: mover.x, z: mover.z, y: mover.y, yaw: controls.yaw }); return true; }
// Wspinanie (src/player/wspinaczka.js): ten sam przycisk, gdy nie ma czego złapać. Z deski w wykopie najpierw się schodzi.
const wspin = new Wspinaczka(collision, city.pulapki); wspin.dzwiek = (co) => { if (!sound.ctx) return; const g = (n, gain, rate) => sound.bank.play(n, { to: sound.bus.deska, gain, rate }); if (co === 'chwyt') { g('push', 0.45, 0.62); g('bail', 0.16, 1.35); } else if (co === 'przejscie') g('push', 0.3, 0.8); };
const stoiNaDesce = () => { const s = skate.skater; return skate.active && (s.state === 'off' || (s.state === 'roll' && Math.abs(s.v) < 1.2)) && !!wPulapce(city.pulapki, s.x, s.z, s.y); };
function wspinaj() {
  if (mover.flying || wspin.trwa || rzeczy.trzyma) return false; const zDeski = skate.active; if (zDeski) { if (!stoiNaDesce()) return false; toggleBoard(); if (skate.active) return false; }
  if (!wspin.start(mover, controls.yaw)) return false; if (skate.parked && wPulapce(city.pulapki, mover.x, mover.z, mover.y)) skate.forget(); /* deska nie zostaje na dnie: następne wejście bierze ją z ręki */ body.reset(); return true;
}
// Karciarze na placu Centralnym (src/karty/wyzwanie.js): ten sam przycisk E albo B; z wolno jadącej deski najpierw się schodzi. Partię prowadzi controls.partia, a runda zmienia porę dnia.
let poraPrzed = null; const wyzwanie = (controls.wyzwanie = new Wyzwanie(hud.root, { widok: () => traffic?.idlers.karciarze, partia: () => controls.partia, niebo: poraRundy, naKoniec: () => { body.reset(); stride.reset(); } }));
function poraRundy(r) { if (r === null) { if (poraPrzed === null) return; r = poraPrzed; poraPrzed = null; } else poraPrzed ??= sky.index; if (r !== sky.index) { sky.set(r); } }
const przyStole = () => { const s = skate.active ? skate.skater : mover; return mover.flying || wspin.trwa || misje?.scena || rzeczy.trzyma || telefon?.otwarty || telefon?.mapa?.on || (skate.active && !(s.state === 'roll' && Math.abs(s.v) < 1.5)) ? -1 : wyzwanie.blisko(s.x, s.z, s.y); };
function wyzwij(pad = false) { const n = przyStole(); if (n < 0) return false; if (skate.active) { toggleBoard(); if (skate.active) return false; } mover.vx = mover.vz = 0; return wyzwanie.otworz(n, pad ? { kind: controls.pad.kind } : 'klawisze'); }
function rzeczyKrok(dt) {
  if (najem?.jedzie) { najem.przejazd(dt); rzeczy.step(dt, mover); ruszone?.update(dt); return; }
  const naDesce = skate.active, me = naDesce ? skate.skater : mover; if (naDesce) { const s = me, [fx, fz] = s.fwd(), n = s.state === 'off' ? 0 : rzeczy.przejazd(s.x, s.z, s.y, fx * s.v, fz * s.v, 0.32, dt); if (n && s.state === 'roll') { s.v *= 0.84 ** n; s.wob = Math.max(s.wob, 0.5); } } else if (!mover.flying) { const n = rzeczy.przejazd(mover.x, mover.z, mover.y, mover.vx, mover.vz, 0.36, dt); if (n && mover.speed > 2.4) { mover.vx *= 0.8; mover.vz *= 0.8; } }
  if (rzeczy.trzyma) { if (naDesce || mover.flying) rzeczy.odstaw(); else { rzeczy.nies(dt, { x: mover.x, z: mover.z, y: mover.y, yaw: controls.yaw }); const r = rzeczy.trzyma; if (r?.typ === 'ławka' && r.sunie > 0.25 && (zlap.sz -= dt * (0.5 + r.sunie)) < 0) { zlap.sz = 0.34; halas('szura', r, { v: Math.min(2, r.sunie) }); } } }
  rzeczy.step(dt, me); ruszone?.update(dt);
  if ((zlap.t -= dt) < 0) { zlap.t = 0.12; const pad = controls.pad.raw && skate.input.device === 'pad', k = pad ? nameOf(controls.pad.kind, B.B) : 'E', o = pad ? nameOf(controls.pad.kind, B.RB) : 'Q', q = naDesce || mover.flying || telefon?.mapa?.on ? null : rzeczy.trzyma ? { r: rzeczy.trzyma } : rzeczy.siega(mover.x, mover.z, mover.y, controls.yaw), nazwa = q && (q.r.typ === 'ławka' ? 'ławkę' : 'płytę'); const m = q || mover.flying || wspin.trwa || telefon?.mapa?.on ? null : naDesce ? (stoiNaDesce() && wspin.mozna(skate.skater, controls.yaw)) : wspin.mozna(mover, controls.yaw, wspin.nacisk > 0.25); const h = naDesce || telefon?.mapa?.on ? null : najem?.podpowiedz(); if (wyzwanie.zajete) hud.chwyt(null); else if (misje?.podpowiedz) hud.chwyt(`${k}: ${misje.podpowiedz.co}`, misje.podpowiedz.kto); else if (przyStole() >= 0) hud.chwyt(`${k}: rzuć wyzwanie`, 'Warszawomony'); else if (h) hud.chwyt(`${k}: ${h[0]}`, h[1]); else if (m) hud.chwyt(`${k}: ${m.pulapka ? 'wyjdź górą' : 'przejdź górą'}`, ''); else hud.chwyt(!q || q.zajeta ? null : rzeczy.trzyma ? `${k}: odstaw ${nazwa}` : `${k}: złap ${nazwa}`, rzeczy.trzyma ? `${o}: obróć` : ''); }
}
skate.onKamera = (gleba) => { glide = { t: 0, time: gleba ? 0.3 : 0.45, p: camera.position.clone(), q: camera.quaternion.clone() }; }; // za deską ↔ z oczu
skate.skater.water = (x, z) => woda.map.at(x, z);

const szklo = new Szklo(hud.root), przyPostaci = new PrzyPostaci(hud, collision), znaki3d = zamek ? null : new Znaki3D(scene, collision); /* znaki zadań nad miejscami startu */
preloadBodies(); const parts = { renderer, post, sky, world, textures }, applied = applyGraphics(graphics, parts), counter = frameCounter(hud.root); // ruch i dalekie tło dopisują się niżej
const view = () => { skate.wide = graphics.get('fov') - 70; if (!skate.active) { camera.fov = graphics.get('fov'); camera.updateProjectionMatrix(); } counter.show(!!graphics.get('counter')); };
graphics.on(view); graphics.on(() => skate.menu.redraw()); view();

function onAction(type, v) {
  if (type === 'lock') { if (v) hud.help(false); return; }
  if (najem?.klawisz(v)) return; // na wypożyczonej hulajnodze
  if (skate.film && skate.key(v)) return; // w trakcie filmowania klawisze należą do misji
  if (wyzwanie.zajete && v !== 'KeyM') return; if (v === 'KeyE' && wyzwij(controls.pad.raw && skate.input.device === 'pad')) return;
  if (v === 'KeyE' && (misje?.zagadaj() || (stoiNaDesce() && wspinaj()))) return;
  if (skate.key(v)) hud.help(false);
  else if (v === 'KeyB') toggleBoard();
  else if (v === 'KeyE') najem?.wsiadz() || chwyt() || wspinaj();
  else if (v === 'KeyQ') rzeczy.obroc();
  else if (v === 'KeyM') sound.toggle();
  else if (v === 'KeyF') toggleFly();
  else if (v === 'KeyN') nextTime();
  else if (v === 'KeyH') hud.help();
  else if (/^(Key[WASD]|Arrow)/.test(v)) hud.help(false);
}
function toggleBoard() {
  const from = { t: 0, p: camera.position.clone(), q: camera.quaternion.clone() };
  if (skate.active) { const { dir, v, state } = skate.skater, run = state === 'bail' || state === 'off' ? 0 : Math.min(5.5, Math.max(0, v)), p = skate.leave(); /* zejście w ruchu: pęd zostaje, nogi go wybiegają; kamera patrzy dalej tam, gdzie patrzyła */ view(); controls.yaw = p.yaw; controls.pitch = p.pitch; Object.assign(mover, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, vx: -Math.sin(dir) * run, vy: 0, vz: -Math.cos(dir) * run, flying: false }); mover.calm(); mover.held = true; /* spacja skraca wstawanie i nie może od razu dać skoku */ stride.reset(); body.reset(); glide = from; if (p.hand) from.time = 0.75; return; }
  const run = mover.flying ? 0 : Math.max(0, -Math.sin(controls.yaw) * mover.vx - Math.cos(controls.yaw) * mover.vz), near = !mover.flying && body.root.visible;
  skate.enter(mover.x, mover.z, controls.yaw, mover.y, mover.flying, near && body.gotowe && mover.ground ? { me: { x: mover.x, y: mover.y, z: mover.z, vx: mover.vx, vz: mover.vz, yaw: controls.yaw }, legs: body.legs, stride, run } : null); if (!skate.rider.wskok) skate.skater.v = Math.min(5.5, run); glide = near && !skate.far ? from : null; if (glide && skate.rider.wskok) Object.assign(glide, { time: 0.6, bok: [-Math.cos(controls.yaw) * 0.55, 0.22, Math.sin(controls.yaw) * 0.55] }); /* kamera omija głowę z lewej strony, bo w prawej ręce jest deska */ mover.flying = false; // z rozbiegu deska od razu jedzie
  hud.help(false); // poziom zostaje ten sam: przejście, peron, antresola
}
// Przejazd kamery między oczami a widokiem zza deski; zwraca true, dopóki trwa.
// Siedzący i stojący w stałych miejscach są twardzi także dla idącego gracza: zatrzymują go i zsuwają w bok, więc nie da się przez nich przeskoczyć.
function obok() {
  const W = traffic.sim.walkers, p = W.fright?.touch(mover.x, mover.z, mover.y, 0.16); if (!p || !(p.spot || (p.arrived && p.goal?.what === 'sit'))) return;
  const dx = mover.x - p.x, dz = mover.z - p.z, d = Math.hypot(dx, dz) || 1, k = Math.max(0.02, 0.36 - d) * 0.7; collision.move(mover, (dx / d) * k, (dz / d) * k, mover.y, 0.3, 1.7);
}
function slide(dt) {
  if (!glide) return false; glide.t += dt / (skate.carry.quick ? 0.38 : glide.time ?? 0.45); // ruch gracza przyspiesza przejazd
  const k = 1 - Math.min(1, glide.t), e = k * k * (3 - 2 * k); camera.position.lerp(glide.p, e); if (glide.bok) camera.position.addScaledVector(eye.set(...glide.bok), Math.sin(Math.PI * (1 - e) ** 0.6)); camera.quaternion.slerp(glide.q, e); if (k === 0) glide = null; return true;
}
function toggleFly() { if (skate.active) toggleBoard(); mover.flying = !mover.flying; }
function nextTime() { sky.next(); }
// Podróż z mapy w telefonie (src/ui/mapa.js): stawia gracza w wybranym miejscu i oddaje jego położenie, bo tam zjeżdża kamera. Kto jechał na desce, na niej zostaje.
function przenies(c) {
  if (najem?.jedzie && (c.skate || c.spot)) najem.odloz(); const naHulajnodze = najem?.jedzie, naDesce = skate.active, S = skate.skater; hud.help(false);
  if (c.skate) goSkate(c.skate);
  else if (c.spot) { skate.goSpot(c.spot); glide = null; }
  else {
    if (naDesce) toggleBoard(); if (c.stoi) goTo(...c.stoi); else naPunkt(c.x, c.z);
    if (naDesce) { skate.hop = true; toggleBoard(); glide = null; } if (naHulajnodze) najem.przestaw();
  }
  if (skate.active) skate.update(1 / 60, camera); // postać i deska od razu w nowym miejscu, bo podczas lądowania fizyka stoi
  seen = [Infinity, 0]; return gdzie();
}
// Dowolny punkt mapy: najbliższe wolne miejsce i kierunek, w którym jest gdzie iść.
function naPunkt(x, z) { const p = stand(collision, x, z), yaw = clearDir(collision, p, controls.yaw) ?? controls.yaw; goTo(p.x, p.z, THREE.MathUtils.radToDeg(-yaw), 0); if (p.y > 0) Object.assign(mover, { x: p.x, y: p.y, z: p.z }); }
const gdzie = () => (skate.active ? { x: skate.skater.x, y: skate.skater.y, z: skate.skater.z, yaw: skate.skater.dir, deska: true } : { x: mover.x, y: mover.y, z: mover.z, yaw: controls.yaw, deska: false });
// Start na końcu miejscówki, przodem do przeszkód.
function goSkate([x, z, a, y = 0] = (TORY.find((t) => t.id === 'zagroda') ?? TORY[0]).skate) {
  wspin.stop(); if (skate.active) skate.leave(); skate.forget(); // przeskok w inne miejsce: na końcu glide = null, bez przejazdu kamery
  mover.teleport(x, z, undefined, y); mover.flying = false; controls.yaw = Math.atan2(-Math.cos(a), -Math.sin(a)); toggleBoard(); glide = null;
}
function goTo(x, z, yawDeg = 0, pitchDeg = 0, y = 0) {
  controls.yaw = THREE.MathUtils.degToRad(-yawDeg); controls.pitch = THREE.MathUtils.degToRad(pitchDeg);
  skate.forget(); mover.teleport(x, z, controls.yaw, y); stride.reset(); body.reset(); glide = null;
}

// Widok z adresu: ?x=&z=&y=&yaw=&pitch=&pora=day|golden|night. Przydaje się do zrzutów i zgłaszania błędów.
const q = new URLSearchParams(location.search), qn = (k, d) => (q.has(k) ? Number(q.get(k)) : d);
const loki = import('./people/miasto.js').then((m) => m.gracz(GRACZ, renderer, { wersja: 2 - graphics.get('trees') })); loki.catch(() => {}); // postać gracza pobiera się od razu, zanim powstanie pierwsza klatka; dokładność siatki jak drzew: pełna od „wysokiej”
stride.amount = motion.load(); skate.menu.extend('Ustawienia', () => [motionItem(stride)]);
skate.menu.extend('Ustawienia', () => sound.settings()); // suwaki głośności: src/audio/mixer.js
let voices = null, captions = null; skate.menu.extend('Ustawienia', () => (captions ? captions.items() : [])); // głosy: docs/glosy.md
const MISJA_KEBAB = !zamek && q.get('misja') === 'kebab'; // ?misja=kebab: przy budzie Kebab Lessi
const MISJA_FILM = !zamek && q.get('misja') === 'film'; // ?misja=film: na placu przed Pałacem
const MISJA_NAGRANIE = !zamek && q.get('misja') === 'nagranie' ? THREE.MathUtils.clamp(Math.round(qn('nr', 1)), 1, ZLECENIA.length) - 1 : null; // ?misja=nagranie&nr=1…10: od razu przy tej osobie, także gdy nie jest jeszcze odblokowana
const MISJA_STATYSTA = !zamek && q.get('misja') === 'statysta'; // ?misja=statysta: przy planie filmowym na placu Defilad
const MISJA_RANDKA = !zamek && q.get('misja') === 'randka'; // ?misja=randka: przy śniadaniowni Baked na Żurawiej
const MISJA_PROTEST = !zamek && q.get('misja') === 'protest'; // ?misja=protest: za Domami Centrum, przy Leszku
const MISJA_SKEJT = !zamek && q.get('misja') === 'skejt'; // ?misja=skejt: gra w S.K.A.T.E. na Zagrodzie, także przed wygraniem wyścigu
const MISJA_LINIE = !zamek && /^linia-/.test(q.get('misja') ?? '') && q.get('misja').slice(6); // ?misja=linia-palac (rurka, maluch, fortepian, budowa, igla, kluska, fela, gwozdz, rysa, mlody, pestka): przy kredzie na starcie linii
const MISJA_TURNIEJ = !zamek && q.get('misja') === 'turniej'; // ?misja=turniej: turnieje S.K.A.T.E. u Bola na Zagrodzie, także przed wygraniem wyścigu
const MISJA_WYSCIG = !zamek && q.get('misja') === 'wyscig'; // ?misja=wyscig: przy skejtach koło Zagrody
const MISJA_MARIOLA = !zamek && q.get('misja') === 'mariola'; // ?misja=mariola: przed hotelem Mariola, przy BTN-ie
const MISJA = !zamek && q.get('misja') === 'szachista', MISJA_AUTO = !zamek && q.get('misja') === 'auto', MISJA_KUBKI = !zamek && q.get('misja') === 'kubki'; // ?misja=szachista: start przy iglicy, ?misja=auto: na parkingu pod Pałacem, ?misja=kubki: na Patelni; misja od początku
const PRZYLOT = q.has('cel') ? (zamek ? ZAMKOWE : MIEJSCA).find((m) => m.id === q.get('cel')) ?? (q.has('px') ? { name: KRAJE[zamek ? 'zamek' : 'centrum'], x: qn('px', 0), z: qn('pz', 0) } : null) : null; // z drugiego kawałka mapy: ?obszar=…&cel=<id z config/mapa.js> albo cel=punkt&px=…&pz=…
if (PRZYLOT) PRZYLOT.stoi ? goTo(...PRZYLOT.stoi) : naPunkt(PRZYLOT.x, PRZYLOT.z); else if (MISJA) goTo(...punktMisji(START_MISJI.u, START_MISJI.w), START_MISJI.yaw, -4); else if (MISJA_NAGRANIE !== null) goTo(...startZlecenia(ZLECENIA[MISJA_NAGRANIE])); else if (MISJA_AUTO) goTo(...startAuta()); else if (MISJA_PROTEST) goTo(...startProtestu()); else if (MISJA_KUBKI) goTo(...startKubkow()); else if (MISJA_RANDKA) goTo(...startRandki()); else if (MISJA_STATYSTA) goTo(...startStatysty()); else if (MISJA_FILM) goTo(...startFilmu()); else if (MISJA_WYSCIG) goTo(...startWyscigu()); else if (MISJA_SKEJT || MISJA_TURNIEJ) goTo(...startSkejt()); else if (MISJA_LINIE) goTo(...startLinii(MISJA_LINIE)); else if (MISJA_KEBAB) goTo(...startKebaba()); else if (MISJA_MARIOLA) goTo(...startMariola()); else goTo(qn('x', START.x), qn('z', START.z), qn('yaw', START.yaw), qn('pitch', START.pitch), qn('y', 0));
sky.set(Math.max(0, TIMES.findIndex((t) => t.id === (q.get('pora') ?? 'golden')))); // bez „pora” w adresie gra zaczyna się o złotej godzinie
document.getElementById('osm')?.append(zamek ? ' | Wysokości terenu: GUGiK, NMT' : ' | Wysokości i dachy: GUGiK');
hud.help(!q.has('x') && !q.has('deska') && !PRZYLOT && !MISJA && !MISJA_AUTO && !MISJA_PROTEST && !MISJA_KUBKI && !MISJA_RANDKA && !MISJA_STATYSTA && !MISJA_FILM && MISJA_NAGRANIE === null && !MISJA_KEBAB && !MISJA_WYSCIG && !MISJA_SKEJT && !MISJA_TURNIEJ && !MISJA_LINIE && !MISJA_MARIOLA); if (PRZYLOT && q.has('jazda')) toggleBoard();
if (q.has('deska')) q.has('x') ? toggleBoard() : goSkate();

function ostrosc() { renderer.setPixelRatio(Math.min(graphics.dpr(), 2) * graphics.get('res') * (skate.film?.ostrosc(innerHeight * Math.min(graphics.dpr(), 2) * graphics.get('res')) ?? 1)); } // w trakcie filmowania wystarczy mniej ostry obraz, bo taśma ma 576 linii; okno mogło też trafić na inny ekran
function resize() { ostrosc(); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); graphics.emit(); }
addEventListener('resize', resize); resize();
world.sortFrom(mover.x, mover.z);
world.step(6);

// Na Starym Mieście centrum widać tylko z mapy w telefonie: tło wczytuje się przy pierwszym otwarciu i znika razem z mapą.
let tloPraca = null; function tloCentrum(on) {
  if (on) tloPraca ??= import('./world/far.js').then(({ FarCity }) => { far = new FarCity(scene, { sky, facadeMaterial: world.material, bounds: city.bounds, przesun: [-DO_ZAMKU[0], -DO_ZAMKU[1]], centrum: `${DANE}city.json` }); if (import.meta.env.DEV) window.__app.far = far; return far.build(); }).catch((e) => console.warn('Widok centrum:', e.message));
  if (far) far.group.visible = on; else if (on) tloPraca.then(() => { if (far) far.group.visible = !!telefon?.mapa?.on; }); sky.setFar(on);
}
let telefon = null; // radio i aparat: src/radio/start.js
let misje = null; // lista misji: src/misje/misje.js
let najem = null; // hulajnogi na wynajem: src/player/najem.js
let last = performance.now(), streets, minimap, traffic, far, n = 0, seen = [0, 0], settled = false; // settled: miasto wczytane, więc czas klatki coś mówi o jakości
function frame(now) {
  const ms = Math.max(0, now - last); let dt = Math.min(100, Math.max(1, ms)) / 1000; last = now; // dwie klatki z tym samym czasem dałyby dt = 0, a dzielenie przez nie psuje prędkość i kamerę
  { const T = telefon?.talia; if (T?.on) { const p = controls.pad.poll(); if (p) T.pad(p, now); T.klatka(dt); n++; return; } } // „Twoja Talia” zasłania cały ekran: miasto stoi i nic nie kosztuje (src/karty/apka.js)
  controls.partia?.klatka(now); mover.yaw = controls.yaw; let M = telefon?.mapa?.on ? telefon.mapa : null, chod = null; trzyma.krok(dt, !!M || !!(telefon?.otwarty && !telefon.aparat.on));
  if (M) { const p = controls.pad.poll(); if (p) M.zPada(p); M.klatka(dt); if (!M.on) M = null; }
  najem?.straznik(); const R = !M && misje?.scena ? misje : null; // rozmowa albo partia: scena prowadzi kamerę i ciało gracza
  if (R) { R.klatka(dt); dt *= R.teraz?.tempo ?? 1; } // tempo: misja zwalnia miasto wokół gracza
  else if (M) { // mapa: gracz stoi, a kamera krąży nad miastem
    M.kamera(camera); if (skate.active) skate.rider.zOczu(false); else if (najem?.jedzie) najem.zGory(); else body.update(mover, stride, dt, { show: !mover.flying, outside: !M.wMgle });
  } else if (wyzwanie.siedzi) { // przy stole karciarzy: gracz siedzi, dół ekranu zajmuje partia
    wyzwanie.kamera(camera, now); body.update(mover, stride, dt, { show: false }); glide = null;
  } else if (najem?.jedzie) { // wypożyczona hulajnoga (src/player/najem.js)
    najem.klatka(dt); glide = najem.jedzie ? null : glide;
  } else if (skate.active) {
    skate.update(dt, camera); if (skate.wyjdz && !misje?.zagadaj() && !wyzwij(true) && stoiNaDesce()) wspinaj(); if (body.root.visible) body.update(mover, stride, dt, { show: false });
    const s = skate.skater, inside = slide(dt) && camera.position.distanceTo(eye.set((skate.rider.wskok?.m ?? s).x, s.y + 1.6, (skate.rider.wskok?.m ?? s).z)) < 0.5; const zGlowy = skate.zOczu && !skate.film?.zBoku; /* kamera na rywala patrzy na Oskara z boku, więc ma on głowę */ skate.rider.zOczu(zGlowy && (!glide || camera.position.distanceTo(eye.set(...skate.rider.oczy())) < 0.3)); if (!zGlowy) skate.rider.fig.mesh.layers.set(inside ? 1 : 0); mover.x = s.x; // dopóki kamera jest w głowie, z postaci zostaje cień
    mover.y = s.y; mover.z = s.z;
  } else {
    const go = controls.input(); if (rzeczy.trzyma) { const k = CHWYT.wolniej[rzeczy.trzyma.typ]; go.fast = go.jump = false; go.fwd *= k; go.side *= k; } skate.carry.step(dt, !!(go.fwd || go.side || go.jump)); if (wspin.trwa) { controls.yaw = mover.yaw = wspin.krok(dt, mover, controls.yaw); } else { mover.update(go, dt); wspin.nacisk = !mover.flying && go.fwd > 0.3 && mover.speed < 0.5 ? wspin.nacisk + dt : Math.max(0, wspin.nacisk - dt * 0.4); if (traffic && !mover.flying) obok(); } const o = (chod = stride.update(mover, dt)), c = Math.cos(controls.yaw), s = Math.sin(controls.yaw); // kierunek patrzenia (controls) zostaje czysty, ruch głowy dostaje tylko kamera
    camera.position.set(mover.x + c * o.x + stride.wx, mover.y + mover.profile.eye + o.y, mover.z - s * o.x + stride.wz);
    camera.rotation.set(controls.pitch + o.pitch + wspin.pitch, controls.yaw + o.yaw, o.roll + wspin.roll);
    slide(dt);
    const away = glide ? camera.position.distanceTo(eye.set(mover.x, mover.y + mover.profile.eye, mover.z)) : 0; body.update(mover, stride, dt, { pitch: controls.pitch, show: !mover.flying, outside: away > 0.45 });
    if (away <= 0.45) body.bare.mesh.visible = away < 0.1; // ciało bez głowy dopiero z oczu: kamera nad karkiem widziałaby pusty kołnierz
    skate.walk(dt, mover, body.legs); for (const f of [body.full, body.bare]) { const held = skate.carry.grip > 0.5; if (f.grip) f.grip[1] = held ? 1 : trzyma.widac ? CHWYT_TEL : 0; else if (held && f.mesh.iFx.array[0] !== 8) { f.mesh.iFx.array[0] = 8; f.mesh.iFx.needsUpdate = true; } } // prawa dłoń zaciśnięta na desce
  }
  if (!M && !R) { misje?.krok(dt, stanGracza(), skate.active); rzeczyKrok(dt); }
  if (!skate.active) trzyma.przypnij(body.full, skate.carry.on || najem?.jedzie ? 0 : 1);
  { const na = skate.active; parts.opadle?.ruch(na ? skate.skater : mover, na, traffic?.sim.cars, !na && mover.flying); }
  woda.deska(skate.skater, dt, skate.active); if (!skate.active && stride.hit && !mover.flying && Math.abs(mover.y) < 0.06) woda.krok(mover.x, mover.z, stride.hit); if (traffic) woda.auta(traffic.sim.cars, mover); woda.update();
  telefon?.aparat.kadr(dt, camera, graphics.get('fov')); const turned = aim(camera), O = M ? camera.position : mover; // co jest w kadrze: pule kafli, aut i dalekich drzew
  if (traffic) {
    const board = skate.active, me = board ? skate.skater : mover, hul = !!najem?.jedzie; // na hulajnodze ludzie odskakują tak samo jak przed deską
    traffic.update(dt, { x: me.x, z: me.z, y: me.y, v: board ? me.v : hul ? najem.v : 0, board: board || hul, loose: board ? (me.state === 'bail' ? me.loose : null) : skate.parked }); // loose: deska tocząca się bez jeźdźca
    const h = me.y < 2.2 && me.y > -1 && traffic.sim.hit(me.x, me.z, board ? 0.3 : 0.35, !(board && me.state === 'bail') && !(hul && najem.J.lezy)), lezal = !!h?.rower?.upadek;
    if (h && hul) najem.potracony(h); else if (h) { // zderzenie z pojazdem: na desce gleba, pieszo odepchnięcie
      if (board) me.bail('Potrącenie');
      if (h.rower) traffic.sim.potrac(h.rower, board, board ? me.fall?.rag ?? null : null); // rowerzysta albo hulajnogista też się przewraca
      const k = Math.min(lezal ? 0.05 : 0.4, h.depth); collision.move(me, h.nx * k, h.nz * k, me.y, 0.3, 1.7);
    }
    if (traffic.sim.brzek) { const q = traffic.sim.brzek, o = sound.ctx && sound.at(q.x, q.z, 50, 0.5, sound.bus.miasto); traffic.sim.brzek = null; if (o) for (const [delay, gain, rate] of [[0.03, 0.5, 0.8], [0.42, 0.8, 0.62]]) sound.bank.play('clatter', { to: o.to, delay: o.delay + delay, gain, rate }); }
    sound.world(dt, { city, traffic, samolot: samolot.leci ? samolot : null, x: me.x, y: M ? Math.max(me.y, O.y) : me.y, z: me.z, yaw: controls.yaw, board, flying: mover.flying || !!M, ...(board || hul || mover.flying || M || R ? null : { step: stride.hit, land: mover.land, effort: stride.effort, breath: stride.breath }), night: sky.current.id === 'night', golden: sky.current.id === 'golden' });
    voices?.update(dt, { me: { x: me.x, y: me.y, z: me.z }, yaw: controls.yaw, flying: mover.flying, board, skater: skate.skater, falls: skate.falls, traffic: traffic.sim, actors: scene.userData.people.actors, stages: [...voices.stages.update(dt, me, sky.current.id === 'night'), ...(traffic.idlers.scenki?.sceny(voices.lektor) ?? [])], groups: voices.groups.update(dt, me, sky.current.id === 'night'), night: sky.current.id === 'night', v: board ? skate.skater.v : hul ? najem.v : 0, patelnia: traffic.idlers.patelnia });
  }
  if (O.y < 90 && n % 2 === 0) sky.touch(); // ruchome obiekty: mapa cieni co drugą klatkę
  if (worldUniforms.uTime) worldUniforms.uTime.value += dt; worldUniforms.uGracz.value.set(mover.x, mover.y, mover.z);
  if ((n % (M ? 4 : 20) === 0 || Math.hypot(O.x - seen[0], O.z - seen[1]) > 20) && ((seen = [O.x, O.z]), true) && world.updateLod(O.x, O.y, O.z)) { sky.touch(); world.fill(); } else if (turned) world.turn(O.x, O.y, O.z);
  if (turned) far?.fill(O.x, O.y, O.z);
  underground.update(dt, O, camera); sky.under = underground.depth;
  const gora = M && O.y > 60 ? SRODEK : mover; sky.zGory(M ? M.wysoko : 0); sky.update(gora.x, O.y, gora.z); /* z wysoka cienie obejmują całe miasto, więc nie muszą iść za kamerą */ if (settled) { const q = M ? M.srodek : mover; spotyModele.update(dt, q.x, O.y, q.z, world.detail); } samolot.update(dt, camera, sky.current.lit, controls.yaw, O.y);
  if (far && n % (M ? 4 : 10) === 0) far.update(O.x, O.y, O.z);
  captions?.frame(dt, camera);
  przyPostaci.klatka(dt, misje, skate.active ? skate.skater : mover, camera, !!(M || R || mover.flying || telefon?.otwarty || skate.film || skate.menu.open || wyzwanie.zajete || controls.partia?.on || najem?.jedzie));
  znaki3d?.klatka(dt, camera, telefon?.mapa.miejsca, (m) => !!m.spot && skate.spotBest[m.spot.id] !== undefined, !!(M || R || !misje || misje.mecz || skate.film || telefon?.aparat?.on || wyzwanie.siedzi || controls.partia?.on || mover.y < -7)); // w rozmowie, meczu, na nagraniu i zdjęciu znaków nie widać
  post.szklo = szklo.zbierz(post.enabled && !post.hold && !skate.film && !telefon?.aparat?.zrob && !(misje?.teraz?.faza?.sila > 0.01)); /* obraz, który ktoś nagrywa, nie może mieć szkła bez napisów */
  if (wzgorze) { wzgorze.poziom = M?.poziom ?? (teren.siatka.miejscowy && !mover.flying ? teren.y(mover.x, mover.z) : null); /* w centrum grunt ma uskoki, więc kamera trzyma się poziomu gracza, a nie tego, co jest pod nią */ wzgorze.klatka(camera.position, dt); } world.draw(() => { if (R?.rysuj(post, sky)) return; if (!(M?.zaslona && n % 4)) post.render(); }); /* pod zdjęciem przelotu wystarczy co czwarta klatka, karta ma wtedy czas na płynny ruch zdjęcia */ if (telefon) { telefon.aparat.po(renderer.domElement); telefon.klatka(now, chod); } misje?.po(renderer.domElement);
  if (settled && !M && (textures.ready || now > 90000)) quality.tick(ms, now); counter.tick(ms, now, graphics.title);
  if (minimap && !M) minimap.draw(mover.x, mover.z, controls.yaw, mover.y, sky.current.id === 'night');
  if (streets && n % 10 === 0) { hud.setStreet(underground.name(mover.x, mover.y, mover.z) ?? streets.at(mover.x, mover.z)); }
  n++;
}
// Pierwsza klatka od razu (można chodzić), reszta kafli, mapa i nazwy ulic dochodzą w tle.
frame(last);
// Błąd w jednej części gry nie może zatrzymać obrazu: reszta klatki przepada, ale kamera i obraz idą dalej. Ostatnie błędy zostają w localStorage pod `warszawa.bledy`.
const bledy = new Map();
function klatka(now) {
  try { frame(now); } catch (e) {
    n++; const k = String(e?.stack ?? e).split('\n').slice(0, 6).join('\n'), ile = (bledy.get(k) ?? 0) + 1; bledy.set(k, ile);
    if (ile === 1) { console.error(e); try { localStorage.setItem('warszawa.bledy', JSON.stringify([...bledy.keys()].slice(-8).map((co) => ({ co, kiedy: new Date().toISOString(), gdzie: [mover.x, mover.y, mover.z].map(Math.round), deska: skate.active })))); } catch { /* brak miejsca na zapis nie przeszkadza w grze */ } }
    try { post.render(); } catch { /* obraz wróci w następnej klatce */ }
  }
}
if (mover.y < -0.6) world.open(world.decorate(mover.x > -40 ? 'wschod' : 'zachod').then(() => underground.build())); // start pod ziemią: obraz dopiero z posadzką i ścianami
const stats = { interactive: performance.now(), complete: 0 };
import('./radio/start.js').then(({ zalozTelefon }) => { telefon = zalozTelefon({ root: hud.root, controls, sound, pora: () => sky.current.id, naDesce: () => skate.active || !!najem?.jedzie, miejsce: () => streets?.at(mover.x, mover.z) || 'Warszawa', mapa: { city, gra: gdzie, ulica: (x, z) => streets?.at(x, z) || '', przenies, wolne: (x, y, z) => !collision.hits(x, z, y, 0.25, 0.3, 0, 0), noc: () => sky.current.id === 'night', pora: () => sky.current.id, spoty: zamek ? [] : [...TORY.map((t) => ({ ...t, start: t.skate, text: t.opis })), ...skate.spots], dodatki: zamek ? [] : [{ id: 'szachista', name: 'Szachista z iglicy', typ: 'q', waga: 9, x: punktMisji(SZACHISTA.u, SZACHISTA.w)[0], z: punktMisji(SZACHISTA.u, SZACHISTA.w)[1], opis: 'Misja: ktoś zajął najlepszy murek', stoi: [...punktMisji(START_MISJI.u, START_MISJI.w), START_MISJI.yaw], znika: () => !!misje?.lista?.find((m) => m.nazwa === 'szachista')?.wolna }, { id: 'mariola', name: 'Człowiek-Ściana', typ: 'q', waga: 9, x: zWejscia(...BTN_CZEKA)[0], z: zWejscia(...BTN_CZEKA)[1], opis: 'Misja poboczna: BTN chce wejść po ścianie na hotel', stoi: startMariola(), znika: () => !!misje?.lista?.find((m) => m.nazwa === 'mariola')?.wygrana }, { id: 'skejt', name: 'Bolo i ranking skaterów', typ: 's', waga: 9, x: BOLO[0], z: BOLO[1], opis: 'Kto jest najlepszy w Warszawie i gdzie z nim zagrać', stoi: startSkejt(), znika: () => !misje?.lista?.find((q) => q.nazwa === 'skejt')?.dostepna }, ...[['dany', 'Dany', 'murek', 'S.K.A.T.E. z murka pod Pałacem'], ['kulka', 'Kulka', 'rurka', 'S.K.A.T.E. z niskiej rurki, na początek'], ['domino', 'Domino', 'belka', 'S.K.A.T.E. z długiej ławy na Zagrodzie'], ['gustaw', 'Gustaw', 'granit', 'S.K.A.T.E. z granitowego murka'], ['igla', 'Igła', 'scena', 'S.K.A.T.E. z krawędzi sceny'], ['pola', 'Pola', 'porecz', 'S.K.A.T.E. z długiej poręczy'], ['majka', 'Majka', 'schody', 'S.K.A.T.E. ze schodów, gra rurka']].map(([k, imie, sp, opis]) => ({ id: `skejt-${k}`, name: `S.K.A.T.E.: ${imie}`, typ: 's', waga: 9, x: SKEJTY[sp].stoi[0], z: SKEJTY[sp].stoi[1], opis, stoi: startSkejtu(sp), znika: () => { const m = misje?.lista?.find((q) => q.nazwa === 'skejt'); return !m?.dostepna || m.pokonany(k); } })), ...linie().map((L) => ({ id: `linia-${L.id}`, name: L.nazwa, typ: 'b', waga: 8, x: L.start[0], z: L.start[1], opis: `${TRUD[L.trud].dla}: ${L.gdzie}`, stoi: startLinii(L.id), znika: () => !!misje?.lista?.find((m) => m.nazwa === 'linie')?.zaliczona(L) })), { id: 'wyscig', name: 'Brokuły na Zagrodzie', typ: 'q', waga: 9, x: WYSCIG[0], z: WYSCIG[1] - 13, opis: 'Misja poboczna: odbij skatepark w wyścigu na hulajnogach', stoi: startWyscigu(), znika: () => !!misje?.lista?.find((m) => m.nazwa === 'wyscig')?.wygrana }, { id: 'film', name: 'Nagraj mi to', typ: 'f', waga: 9, x: START_FILMU.x, z: START_FILMU.z, opis: 'Misja poboczna: skater szuka operatora', stoi: startFilmu(), znika: () => !!misje?.lista?.find((m) => m.nazwa === 'film')?.zalatwione }, ...ZLECENIA.map((z) => ({ id: `nagranie-${z.id}`, name: `Nagranie: ${z.imie}`, typ: 'f', waga: 9, ...gdzieStoi(z), opis: z.opis, stoi: startZlecenia(z), znika: () => !misje?.lista?.find((m) => m.nazwa === 'nagrania')?.czeka(z.id) })), { id: 'warszawomony', name: 'Warszawomony', typ: 'g', waga: 9, x: STOL.x, z: STOL.z, opis: 'Gracze przy stole, rzuć im wyzwanie', stoi: STOL.stoi }, { id: 'statysta', name: 'Plan filmowy', typ: 'q', waga: 9, x: PLAN_X, z: PLAN_Z, opis: 'Misja poboczna: szukają statysty', stoi: startStatysty(), znika: () => !!misje?.lista?.find((m) => m.nazwa === 'statysta')?.zalatwione }, { id: 'kubki', name: 'Trzy kubki', typ: 'q', waga: 9, x: KUBKI.x, z: KUBKI.z, opis: 'Misja poboczna: cwaniak ogrywa ludzi na Patelni', stoi: startKubkow(), znika: () => !!misje?.lista?.find((m) => m.nazwa === 'kubki')?.uciekl }, { id: 'protest', name: 'Ostatnia małpka', typ: 'q', waga: 9, x: PROTEST.x, z: PROTEST.z, opis: 'Misja poboczna: zakazali sprzedaży alkoholu, poprowadź protest pod Pałac', stoi: startProtestu(), znika: () => !!misje?.lista?.find((m) => m.nazwa === 'protest')?.wygrana }, { id: 'auto', name: 'Zepsuta Łata', typ: 'q', waga: 9, x: AUTO.x, z: AUTO.z, opis: 'Misja poboczna: ktoś prosi o pomoc', stoi: startAuta(), znika: () => !!misje?.lista?.find((m) => m.nazwa === 'auto')?.zalatwione }, { id: 'randka', name: 'Randka w ciemno', typ: 'q', waga: 9, x: zeBaked(...PRZY_BAKED)[0], z: zeBaked(...PRZY_BAKED)[1], opis: 'Misja poboczna: Gracjan ma randkę w Baked', stoi: startRandki(), znika: () => !!misje?.lista?.find((m) => m.nazwa === 'randka')?.nieMa }, { id: 'kebab', name: 'Kebab o trzeciej w nocy', typ: 'q', waga: 9, x: zBudy(...SZEF_LESSI)[0], z: zBudy(...SZEF_LESSI)[1], opis: 'Misja poboczna: szef budy szuka kogoś na zmianę', stoi: startKebaba(), znika: () => !!misje?.lista?.find((m) => m.nazwa === 'kebab')?.zalatwione }], tlo: zamek ? tloCentrum : null, misja: () => misje, wyjedz: (c, deska, punkt, lot) => { const p = new URLSearchParams({ ...(c.obszar === 'zamek' ? { obszar: 'zamek' } : {}), cel: c.cel ?? 'punkt', ...(punkt ? { px: punkt[0].toFixed(1), pz: punkt[1].toFixed(1) } : {}), pora: sky.current.id, ...(deska ? { jazda: 1 } : {}) }); try { sessionStorage.setItem('warszawa3d.przesiadka', JSON.stringify({ lot, radio: telefon.radioDalej() })); } catch { /* tryb prywatny: przejście od początku zdjęcia i bez radia */ } location.assign(`${location.pathname}?${p}`); }, zamknieta: (plynnie) => { glide = plynnie ? { t: 0, time: 0.6, p: camera.position.clone(), q: camera.quaternion.clone() } : null; view(); } } }); const zamknij = telefon.aparat.zamknij.bind(telefon.aparat); telefon.aparat.zamknij = () => { zamknij(); view(); }; if (PRZYLOT) { telefon.mapa.przylot(() => settled, PRZYLOT.name, window.__przesiadka); telefon.wznowRadio(window.__przesiadka?.radio); } if (import.meta.env.DEV) window.__app.telefon = telefon; }).catch((e) => { console.warn('Telefon:', e.message); window.__przesiadka?.zdejmij(); });
renderer.setAnimationLoop((now) => { if (pace.due(now, graphics.get('limit'))) klatka(now); });
// Właściwy skater wchodzi do gry, gdy tylko karta jest gotowa, obok wczytywania miasta. Postać zastępcza pokazuje się dopiero, gdy nie zdąży w 4 s od pierwszej klatki albo gdy pliku nie ma.
skate.rider.turn.visible = false; // postaci nie widać, dopóki się nie wczyta
loki.then(async () => { const [f, { Porcje, wgrajSiatke }, { compile }] = await Promise.all([loki, import('./world/porcje.js'), import('./world/shaders.js')]), cel = post.enabled ? post.main : null, porcje = new Porcje(renderer), deska = []; skate.rider.board.traverse((o) => { if (o.isMesh) deska.push(o); }); /* deska idzie na kartę razem z postacią, żeby pierwsza klatka jazdy nie czekała na jej materiały */ await wgrajSiatke(renderer, f.mesh.geometry, porcje); await compile(renderer, [f.mesh, ...deska], camera, scene, cel); await world.prime(renderer, camera, cel, 4, [f.mesh, ...deska]); skate.rider.wear(f, f.blizniak()); body.wear(f.blizniak(), f.blizniak()); skate.rider.turn.visible = true; performance.mark('skater'); if (import.meta.env.DEV) window.__app.wyglad = f; }).catch((e) => console.warn('Postać gracza:', e.message));
world.stream().then(async () => {
  const rest = () => new Promise((r) => setTimeout(r, 0)); // oddaje wątek między krokami, bo gracz może już chodzić
  streets = new StreetIndex(city); await rest();
  minimap = new Minimap(hud.canvas, city, ZNANE); if (!zamek) { const id = (k) => `wyzwanie-${k}`; minimap.znaki = [...skate.spots.filter((q) => skate.spotBest[q.id] === undefined).map((q) => ({ id: id(q.id), x: q.start[0], z: q.start[1], typ: 'deska', blisko: true })), STOL]; skate.naWyzwanie = (k) => { minimap.znaki = minimap.znaki.filter((q) => q.id !== id(k)); }; } minimap.low = (...a) => underground.map(...a);
  stats.complete = performance.now(); textures.load(renderer); loadSzyldy(renderer).then(() => loadFoto(renderer)).then(() => loadGraffiti(renderer)); // szyldy, zdjęcia reklam i witryn oraz graffiti dochodzą na końcu
  await rest();
  import('./world/opadle.js').then(({ Opadle }) => { const o = (parts.opadle = new Opadle(scene, { collision, kerbs: skate.skater.kerbs })); o.set([0, 0.5, 1][graphics.get('trees')]); graphics.on(() => o.set([0, 0.5, 1][graphics.get('trees')])); if (import.meta.env.DEV) window.__opadle = o; }); // pojedyncze liście pod drzewami
  traffic = parts.traffic = await TrafficView.make(rest, scene, city, collision); traffic.sim.sport.can = ready; loadBodies(); skate.walkers = rzeczy.walkers = traffic.sim.walkers; rzeczy.walkers.rzeczy = rzeczy; rzeczy.idlers = traffic.idlers.spots; applied.all(); if (q.has('szybkie')) traffic.sim.sport.test(qn('szybkie', 1)); if (import.meta.env.DEV) window.__app.traffic = traffic;
  if (!zamek) Promise.all([import('./misje/misje.js'), import('./misje/szachista.js'), import('./misje/auto/auto.js'), import('./misje/kubki/kubki.js')]).then(([{ Misje }, { Szachista }, { Auto }, { Kubki }]) => { // misje; modele szachisty pobierają się dopiero w pobliżu iglicy
    const lista = new Misje(() => minimap, () => traffic?.sim.walkers?.cele), swiat = { city, scene, camera, renderer, sky, collision, controls, sound, hud, skate, mover, body, stride, target: () => (post.enabled ? post.main : null), post, minimap: () => minimap, captions: () => captions, walkers: traffic.sim.walkers, ruch: () => traffic, ostrosc, paczka: () => { const K = telefon?.talia?.K; K?.dodajPaczki(1); portfel.raz('misja-szachista', 100, 'Misja: szachista z iglicy'); return !!K; }, karta: (id) => !!telefon?.talia?.K.dodaj(id), talia: () => telefon?.talia?.K, pora: poraRundy, idlers: () => traffic?.idlers, misje: () => misje, goTo, toggleBoard: () => { toggleBoard(); glide = null; }, widok: (c) => { view(); glide = { t: 0, time: 0.7, p: c.position.clone(), q: c.quaternion.clone() }; } }, szachista = lista.dodaj(new Szachista(swiat, { odNowa: MISJA })), auto = lista.dodaj(new Auto(swiat, { odNowa: MISJA_AUTO })), kubki = lista.dodaj(new Kubki(swiat, { odNowa: MISJA_KUBKI })); misje = lista;
    import('./player/najem.js').then(({ Najem }) => { najem = new Najem({ ...swiat, rzeczy, telefon: () => telefon, misje: () => misje }); if (import.meta.env.DEV) window.__app.najem = najem; }).catch((e) => console.warn('Hulajnogi:', e.message)); // hulajnogi na wynajem
    import('./misje/film/film.js').then(({ Film }) => { const film = lista.dodaj(new Film(swiat, { odNowa: MISJA_FILM })); if (import.meta.env.DEV) window.__app.film = film; return import('./misje/film/seria/seria.js').then(({ Seria }) => { const nagrania = lista.dodaj(new Seria(swiat, { film, nr: MISJA_NAGRANIE })); if (import.meta.env.DEV) window.__app.nagrania = nagrania; }); }).catch((e) => console.warn('Film:', e.message));
    import('./misje/statysta/statysta.js').then(({ Statysta }) => { const statysta = lista.dodaj(new Statysta(swiat, { odNowa: MISJA_STATYSTA })); if (import.meta.env.DEV) window.__app.statysta = statysta; }).catch((e) => console.warn('Statysta:', e.message));
    import('./misje/kebab/kebab.js').then(({ Kebab }) => { const kebab = lista.dodaj(new Kebab(swiat, { odNowa: MISJA_KEBAB })); if (import.meta.env.DEV) window.__app.kebab = kebab; }).catch((e) => console.warn('Kebab:', e.message));
    import('./misje/randka/randka.js').then(({ Randka }) => { const randka = lista.dodaj(new Randka(swiat, { odNowa: MISJA_RANDKA })); if (import.meta.env.DEV) window.__app.randka = randka; }).catch((e) => console.warn('Randka:', e.message));
    import('./misje/protest/protest.js').then(({ ProtestONic }) => { const protest = lista.dodaj(new ProtestONic(swiat, { odNowa: MISJA_PROTEST })); if (import.meta.env.DEV) window.__app.protest = protest; }).catch((e) => console.warn('Protest:', e.message));
    import('./misje/wyscig/wyscig.js').then(({ Wyscig }) => { const wyscig = lista.dodaj(new Wyscig(swiat, { odNowa: MISJA_WYSCIG })); if (import.meta.env.DEV) window.__app.wyscig = wyscig; }).catch((e) => console.warn('Wyścig:', e.message));
    import('./misje/skejt/skejt.js').then(({ Skejt }) => { const skejt = lista.dodaj(new Skejt(swiat, { odNowa: MISJA_SKEJT || MISJA_TURNIEJ })); if (import.meta.env.DEV) window.__app.skejt = skejt; }).catch((e) => console.warn('S.K.A.T.E.:', e.message));
    import('./misje/linie/linie.js').then(({ Linie }) => { const l = lista.dodaj(new Linie(swiat)); skate.linie = () => l.pozycje(); if (import.meta.env.DEV) window.__app.linie = l; }).catch((e) => console.warn('Linie:', e.message));
    import('./misje/turniej/turniej.js').then(({ Turniej }) => { const turniej = lista.dodaj(new Turniej(swiat, { odNowa: MISJA_TURNIEJ })); if (import.meta.env.DEV) window.__app.turniej = turniej; }).catch((e) => console.warn('Turnieje:', e.message));
    import('./misje/mariola/mariola.js').then(({ Mariola }) => { const mariola = lista.dodaj(new Mariola(swiat, { odNowa: MISJA_MARIOLA })); if (import.meta.env.DEV) window.__app.mariola = mariola; }).catch((e) => console.warn('Mariola:', e.message));
    skate.menu.extend('Miasto', () => misje.menu());
    if (import.meta.env.DEV) Object.assign(window.__app, { misje, szachista, auto, kubki });
  }).catch((e) => console.warn('Misja:', e.message));
  await rest();
  underground.keep(traffic.crowd.pool.sets); await underground.build(rest);
  // Mieszkańcy (296 osób) wczytują się porcjami od razu po ruchu ulicznym; do tego czasu ulice są puste, bo dawnych postaci już nie ma.
  import('./people/miasto.js').then(({ Miasto }) => new Miasto(traffic.crowd.pool).load({ renderer, camera, target: post.enabled ? post.main : null, world })).then((n) => { traffic.crowd.pool.miasto = parts.ludzie = n; n.blisko = !!graphics.get('skin'); stats.ludzie = performance.now(); skate.menu.extend('Ustawienia', () => [n.credits]); telefon?.mapa.przygotuj(); /* mapa w telefonie składa się w tle, gdy miasto jest już pełne */ if (import.meta.env.DEV) window.__app.ludzie = n; }).catch((e) => console.warn('Mieszkańcy:', e.message));
  // Głosy dochodzą po starcie; bez nagrań (bare) rozmowy idą na samych dymkach. ?glosy=proba (tylko serwer deweloperski) wstawia dźwięki zastępcze.
  const trial = import.meta.env.DEV && new URLSearchParams(location.search).get('glosy') === 'proba';
  (trial ? import('./audio/proba.js') : import('./audio/pliki.js')).then(async ({ URLS, get }) => {
    const bare = !Object.keys(URLS).length, [{ Voices, names, spoken }, { Aktorzy }, { Napisy }, { Grupy }] = await Promise.all([import('./audio/voices.js'), import('./audio/aktorzy.js'), import('./ui/napisy.js'), import('./audio/grupy.js')]);
    captions = new Napisy(hud.root, (x, y, z) => collision.hits(x, z, y, 0.06, 0.05, 0, 0)); const v = new Voices(sound, bare ? spoken() : names(URLS), { get, silent: bare, show: (q, job, person) => captions.show(q, job, person), say: (q) => captions.say(q), hush: (job) => captions.hush(job) }); v.lektor.mild = captions.mild; captions.onMild = (on) => v.lektor.soften(on);
    v.stages = new Aktorzy(scene, v.lektor, { seen: (x, z) => traffic.sim.seen(x, z), post: (x, z, r) => traffic.sim.walkers.post(x, z, r), seats: traffic.sim.walkers.seats }); v.groups = new Grupy(traffic.idlers, (r) => !!v.lektor.files(r), undefined, (r) => v.lektor.ago(r.id) < 1e8); v.groups.hidden = (p) => v.stages.hidden(p); v.groups.kept = (g) => v.lektor.kept(g); traffic.idlers.refresh(mover.x, mover.z); voices = v; if (import.meta.env.DEV) window.__app.voices = v;
  }).catch((e) => console.warn('Głosy:', e.message));
  const joined = world.decorate().then(() => { ruszone = new RzeczyWidok(scene, world, sky, rzeczy); return world.joinGround(); });
  // Dalekie tło dochodzi na końcu; bez pliku far.bin miasto działa jak dawniej.
  loadReady().then((ok) => ok && sky.refresh()); // meble uliczne z gotowych modeli
  (zamek ? Promise.reject(new Error('okolice Zamku nie mają dalekiego tła')) : import('./world/far.js')).then(({ FarCity }) => { far = new FarCity(scene, { sky, facadeMaterial: world.material, bounds: city.bounds, lods: world.lods }); if (import.meta.env.DEV) window.__app.far = far; parts.far = far; applied.all(); return far.build(); }).catch((e) => console.warn('Dalekie tło:', e.message)).then(() => joined).then(async () => { world.gather(); stats.joined = performance.now(); await world.warm(renderer, camera, post.enabled ? post.main : null).catch((e) => console.warn('Shadery:', e.message)); settled = true; renderer.debug.checkShaderErrors = q.has('shadery'); /* pytanie karty o błędy przy pierwszym użyciu shadera zatrzymuje klatkę; ?shadery zostawia je włączone */ nagrania().start(); wczytajPalce(); wczytajWstawanie(); });
});
if (import.meta.env.DEV) window.__app = { get ruch() { return traffic?.sim; }, rzeczy, woda, samolot, stride, body, underground, goTo, goSkate, toggleBoard, skate, sound, frame, mover, controls, renderer, scene, camera, sky, world, collision, quality, stats, post, graphics, textures };
