import './mapa.css';
import { B, nameOf } from '../player/gamepad.js';
import { MIEJSCA, ZAMKOWE, DO_ZAMKU } from '../../config/mapa.js';
import { zamek } from '../obszar.js';
import { KOLORY, POLE_DALI, Rysunek, otoczenie, plotno, podpisy } from './mapa-rysunek.js';
// Mapy w telefonie. Kamera odjeżdża od gracza do tyłu i w górę, a z wysoka obraz miasta przechodzi w rysunek mapy o tej samej skali i środku.
// Stany: „odlot” (kamera w górę), „mapa” (rysunek zasłania grę, więc gra się nie rysuje), „przelot” (mapa jedzie do celu), „ladowanie” (kamera w dół).
// Miejsce z drugiego kawałka mapy (`obszar`) po przelocie wczytuje grę od nowa (`wyjedz`); tam mapa zaczyna od stanu „czeka” i ląduje, gdy miasto jest gotowe.
// Bez three.js: kamerę dostaje jako obiekt z position, rotation i fov, a przeniesienie gracza robi `przenies` z main.js.
const TYPY = [['', 'Wszystko'], ['m', 'Budynki'], ['p', 'Place i parki'], ['k', 'Komunikacja'], ['d', 'Na deskę']], ZNAK = { m: 'M-4.5 5V-3L0-6.5 4.5-3V5ZM-1.3 5V1.2H1.3V5', p: 'M0-6.5C3.6-6.5 5-4 4.3-2 6-.5 5 2.5 2 2.5H.8V6H-.8V2.5H-2C-5 2.5-6-.5-4.3-2-5-4-3.6-6.5 0-6.5Z', k: 'M-4-6H4Q5-6 5-5V2.5Q5 3.5 4 3.5L5 6H3.2L2.4 3.5H-2.4L-3.2 6H-5L-4 3.5Q-5 3.5-5 2.5V-5Q-5-6-4-6ZM-3.5-4V-.5H3.5V-4ZM-3 1.2V2.3H-1.5V1.2ZM1.5 1.2V2.3H3V1.2Z', d: 'M-7-2.5Q-5.5-1-4-1H4Q5.5-1 7-2.5L7.6-1.5Q6 .8 4 .8H-4Q-6 .8-7.6-1.5ZM-4 1.6A1.5 1.5 0 1 0-3.9 1.6ZM4 1.6A1.5 1.5 0 1 0 4.1 1.6Z' };
const BARWA = { m: '#cf7a3a', p: '#4f9a4b', k: '#2f6fd6', d: '#d43f6b' }, ODLOT = 2.5, LADOWANIE = 2.2, SZCZYT = 760, PI = Math.PI, PODPIS = 9;
const gladko = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, miedzy = (a, b, k) => a + (b - a) * k, kat = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), metry = (d) => (d < 950 ? `${Math.max(10, Math.round(d / 10) * 10)} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`);

// Oba kawałki mapy na jednej liście: swoje miejsca i trzy z drugiego, przesunięte o prawdziwą odległość.
const Z = zamek ? -1 : 1, TU = zamek ? ZAMKOWE : MIEJSCA, TAM = (zamek ? MIEJSCA : ZAMKOWE).slice(0, 3).map((m) => ({ ...m, obszar: zamek ? 'centrum' : 'zamek', at: [m.at[0] + Z * DO_ZAMKU[0], m.at[1] + Z * DO_ZAMKU[1]] }));

export class Mapa {
  // gra(): { x, y, z, yaw, deska }; ulica(x, z): nazwa; przenies(cel): stawia gracza i zwraca jego { x, y, z, yaw }; wolne(x, y, z): czy kamera się tam mieści; szum(sek, w górę).
  constructor(root, { city, wazne, gra, ulica = () => '', przenies, wolne = () => true, noc = () => false, spoty = [], szum = () => {}, zamknieta = () => {}, rodzaj = () => null, wyjedz = () => {} }) {
    Object.assign(this, { root, city, gra, ulica, przenies, wolne, noc, szum, zamknieta, rodzaj, wyjedz }); this.on = false; this.stan = null; this.t = 0; this.B = city.bounds; this.trzyma = new Set(); this.typ = ''; this.widok = { x: 0, z: 0, s: 1 }; this.do = { ...this.widok }; this.bok = 0; this.ped = [0, 0]; this.oko = { x: 0, y: 0, z: 0 }; this.pad = false; this.zegar = 0;
    this.miejsca = [...[...TU.slice(0, 3), ...TAM, ...TU.slice(3)].map((m) => ({ ...m, x: m.at[0], z: m.at[1] })), ...spoty.map((q) => ({ id: `d:${q.id}`, name: q.name, typ: 'd', waga: 2, x: q.start[0], z: q.start[1], opis: q.text, spot: q.skate ? null : q, skate: q.skate }))]; this.rys = new Rysunek(city, wazne); this.napisy = podpisy(city); this.praca = null;
    const el = (this.el = document.createElement('div')); el.className = 'mapa'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Mapa');
    el.innerHTML = `<canvas class="spod"></canvas><canvas class="wierzch"></canvas><i class="celownik"></i>
      <aside><header><h2>Mapy</h2><button class="zamknij" aria-label="Wróć do gry"><svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></header><p class="pytanie">Dokąd chcesz się przenieść?</p><nav>${TYPY.map(([k, n]) => `<button data-typ="${k}">${n}</button>`).join('')}</nav><ul></ul></aside>
      <section class="karta" hidden><i></i><div><b></b><span></span></div><button class="jedz">Przenieś się</button></section>
      <div class="guziki"><button data-z="1.5" aria-label="Przybliż">+</button><button data-z=".667" aria-label="Oddal">−</button><button data-ja aria-label="Pokaż, gdzie jestem"><svg viewBox="0 0 16 16"><path d="M14 2L2 7l5 2 2 5z" fill="currentColor"/></svg></button></div><div class="skala"><i></i><span></span></div><p class="podpowiedz"></p>`;
    root.append(el); const $ = (s) => el.querySelector(s); this.spod = $('.spod'); this.wierzch = $('.wierzch'); this.lista = $('ul'); this.karta = $('.karta'); this.krzyzyk = $('.celownik'); this.podp = $('.podpowiedz');
    const w = this.wierzch; let start = null, ruch = 0, ost = null;
    w.addEventListener('pointerdown', (e) => { if (this.stan !== 'mapa') return; w.setPointerCapture?.(e.pointerId); start = [e.clientX, e.clientY]; ost = [e.clientX, e.clientY, performance.now()]; ruch = 0; this.ped = [0, 0]; this.mysz(); });
    w.addEventListener('pointermove', (e) => { this.kursor = [e.clientX, e.clientY]; if (!start) return; const dx = e.clientX - ost[0], dy = e.clientY - ost[1], n = performance.now(), dt = Math.max(1, n - ost[2]) / 1000; ruch += Math.hypot(dx, dy); if (ruch > 5) { this.przesun(-dx, -dy, true); this.ped = [miedzy(this.ped[0], -dx / dt, 0.4), miedzy(this.ped[1], -dy / dt, 0.4)]; w.classList.add('ciagnie'); } ost = [e.clientX, e.clientY, n]; });
    const puszcza = (e) => { w.classList.remove('ciagnie'); if (start && ruch <= 5 && e.type === 'pointerup') { this.ped = [0, 0]; this.wskaz(e.clientX, e.clientY); } else if (ost && performance.now() - ost[2] > 80) this.ped = [0, 0]; start = null; }; w.addEventListener('pointerup', puszcza); w.addEventListener('pointercancel', puszcza);
    w.addEventListener('dblclick', (e) => { const [x, z] = this.naSwiat(e.clientX, e.clientY); this.zoom(2, x, z); }); el.addEventListener('wheel', (e) => { if (this.stan !== 'mapa' || e.target.closest('aside')) return; e.preventDefault(); this.mysz(); const [x, z] = this.naSwiat(e.clientX, e.clientY); this.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0022)), x, z, true); }, { passive: false });
    el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; b.blur(); this.mysz(); if (b.classList.contains('zamknij')) this.zamknij(); else if (b.classList.contains('jedz')) this.jedz(); else if (b.dataset.typ !== undefined) this.filtr(b.dataset.typ); else if (b.dataset.z) this.zoom(Number(b.dataset.z)); else if (b.dataset.ja !== undefined) this.pokazMnie(); else if (b.dataset.id) this.wybierz(this.miejsca.find((m) => m.id === b.dataset.id), true); });
    addEventListener('keyup', (e) => this.trzyma.delete(e.code)); addEventListener('blur', () => this.trzyma.clear()); addEventListener('resize', () => this.on && this.rozmiar());
  }
  get zakryta() { return this.stan === 'mapa' || this.stan === 'przelot'; }
  // Składa rysunek w tle po wczytaniu miasta, a najpóźniej przy otwarciu telefonu. Obrazy liczy osobny wątek (mapa-robotnik.js); tu powstają tylko ścieżki do wyostrzania widoku.
  przygotuj() {
    return (this.praca ??= (async () => {
      const przerwy = async (it) => { let t = performance.now(); for (const _ of it) if (performance.now() - t > 2.5) { await new Promise((r) => setTimeout(r, 8)); t = performance.now(); } }, tu = async (powod) => { if (this.tutaj) return; console.warn('Mapa składa się w głównym wątku:', powod); this.robotnik?.terminate(); this.robotnik = null; this.tutaj = true; if (this.rys.gotowy) await dokoncz(); };
      const dokoncz = async () => { this.zapas(); try { const o = zamek ? null : await otoczenie(); if (o) { await przerwy(o.kroki()); this.dal = o; this.zapas(); } } catch (e) { console.warn('Otoczenie mapy:', e.message); } };
      try {
        const w = (this.robotnik = new Worker(new URL('./mapa-robotnik.js', import.meta.url), { type: 'module' })); w.onerror = (e) => { tu(e.message || 'błąd wątku'); }; w.onmessage = ({ data: m }) => { if ((m.barwy === 'noc') !== this.barwy) return; if (m.bliski) this.bliski = m.bliski; if (m.daleki) this.daleki = m.daleki; this.ostry = null; };
        const { bounds: B, tiles } = this.rys.city; w.postMessage({ B: { ...B }, wazne: [...this.rys.wazne], dane: zamek ? null : new URL(`${import.meta.env.BASE_URL}data/far.bin`, location.href).href });
        await przerwy((function* () { for (const [nr, t] of Object.entries(tiles)) { w.postMessage({ nr, kafel: { areas: t.areas.map((a) => ({ k: a.k, r: a.r })), paths: t.paths.map((p) => ({ w: p.w, p: p.p })), roads: t.roads.map((r) => ({ w: r.w, m: r.m, p: r.p })), rails: t.rails, buildings: t.buildings.map((b) => ({ k: b.k, g: b.g, y0: b.y0, y1: b.y1, r: b.r })), trees: t.trees } }); yield; } })()); this.zapas();
      } catch (e) { await tu(e.message); }
      await przerwy(this.rys.kroki()); if (this.tutaj) await dokoncz();
    })());
  }
  // Obraz całego miasta z zapasem ostrości i drugi, rzadszy, z otoczeniem. Przy ruchu mapy tylko je przesuwamy.
  zapas() {
    const noc = (this.barwy = this.noc()), barwy = noc ? 'noc' : 'dzien', C = (this.C = KOLORY[barwy]), { minX, minZ, maxX, maxZ } = this.B; if (this.robotnik) { this.robotnik.postMessage({ barwy }); return; }
    if (this.rys.gotowy) this.bliski = plotno(C, minX, minZ, maxX, maxZ, 2.6, (g, k) => this.rys.miasto(g, C, k)); if (this.dal) this.daleki = plotno(C, ...POLE_DALI, 0.62, (g, k) => this.dal.obraz(g, C, k)); this.ostry = null;
  }
  rozmiar() { const d = (this.d = Math.min(2, devicePixelRatio || 1)); this.W = innerWidth; this.H = innerHeight; for (const c of [this.spod, this.wierzch]) { c.width = Math.round(this.W * d); c.height = Math.round(this.H * d); } this.ostry = null; this.lewy = this.W > 1080 ? 362 : 312; this.el.style.setProperty('--srodek', `${this.lewy / 2}px`); }
  // Środek wolnej części ekranu: lista zasłania lewy brzeg, więc mapa odsuwa się od niej, gdy lista wjeżdża.
  get sx() { return this.W / 2 + this.bok; }
  get najdalej() { return Math.min(this.W / 2100, this.H / 1500, this.calosc().s); }
  // ---------- otwieranie, podróż, zamykanie ----------
  otworz() {
    if (this.on) return; const g = this.gra(); this.on = true; this.stan = 'odlot'; this.t = 0; this.bok = 0; this.skad = g; this.cel = { ...g }; this.wybrane = null; this.punkt = null; this.trzyma.clear(); this.ped = [0, 0]; this.pad = !!this.rodzaj(); this.pierwsza = null; document.exitPointerLock?.();
    this.praca ? this.barwy !== undefined && this.noc() !== this.barwy && this.zapas() : this.przygotuj(); this.C ??= KOLORY[this.noc() ? 'noc' : 'dzien']; this.el.hidden = false; this.root.classList.add('mapuje'); this.rozmiar(); this.el.dataset.noc = this.noc() ? '1' : ''; this.el.classList.remove('gotowa'); this.nisko = this.wybierzKat(g); this.szum(ODLOT, true); this.filtr(''); this.opisz(); this.kartuj();
  }
  // Kąt startu kamery: im ciaśniej za plecami, tym bardziej stromo. null = nad głową jest strop, więc zamiast odlotu mapa po prostu się pojawia.
  wybierzKat({ x, y, z, yaw }) { if (y < -0.6) return null; const p = { x: 0, y: 0, z: 0 }; for (const e of [0.12, 0.45, 0.85, 1.25, 1.5]) { let ok = true; for (let k = 0.16; k < 0.8 && ok; k += 0.02) { this.tor(k, { x, y, z, yaw }, e, p); if (p.y < 60 && !this.wolne(p.x, p.y, p.z)) ok = false; } if (ok) return e; } return null; }
  // Punkt toru kamery dla k = 0 (oczy gracza) … 1 (nad miastem). Odległość rośnie wykładniczo, więc oddalanie ma równe tempo.
  tor(k, { x, y, z, yaw }, nisko, out) { const e = gladko(0, 1, k) * 0.35 + k * 0.65, d = 0.5 * (SZCZYT / 0.5) ** e, el = miedzy(nisko, PI / 2, gladko(0.12, 0.74, k)), az = kat(yaw, 0, gladko(0.26, 0.74, k)); /* zanim rysunek mapy zacznie prześwitywać, kamera patrzy prosto w dół, z północą u góry */ out.x = x + Math.sin(az) * Math.cos(el) * d; out.y = y + 1.55 + Math.sin(el) * d; out.z = z + Math.cos(az) * Math.cos(el) * d; out.el = el; out.az = az; out.d = d; return out; }
  // Ustawia kamerę gry; przy samym graczu miesza się z tym, co gracz widział.
  kamera(camera) {
    const k = this.k, o = this.tor(k, this.stan === 'ladowanie' ? this.cel : this.skad, this.nisko ?? 1.5, this.oko), fov = 55; if (!this.pierwsza) { this.pierwsza = { p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov }; if (this.stan === 'odlot') this.fov = camera.fov; }
    camera.position.set(o.x, o.y, o.z); camera.rotation.set(-o.el, o.az, 0); const f = this.pierwsza, e = this.stan === 'odlot' ? 1 - gladko(0, 0.24, k) : 0; if (e > 0) { camera.position.lerp(f.p, e); camera.quaternion.slerp(f.q, e); } const v = this.stan === 'odlot' ? miedzy(f.fov, fov, gladko(0, 0.5, k)) : miedzy(this.fov ?? 70, fov, gladko(0.1, 0.6, k)); if (Math.abs(camera.fov - v) > 0.02) { camera.fov = v; camera.updateProjectionMatrix(); } this.skalaKamery = this.H / (2 * o.d * Math.tan((v * PI) / 360));
  }
  // Przylot z drugiego kawałka: rysunek mapy zasłania wczytywanie, a kamera zjeżdża, gdy `gotowe()` zwróci true.
  przylot(gotowe) { if (this.on) return; const g = this.gra(); Object.assign(this, { on: true, stan: 'czeka', t: 0, zegar: 0, k: 1, bok: 0, skad: g, cel: g, gotowe, pierwsza: null, wybrane: null, punkt: null }); this.przygotuj(); this.C ??= KOLORY[this.noc() ? 'noc' : 'dzien']; this.el.hidden = false; this.root.classList.add('mapuje'); this.rozmiar(); this.el.dataset.noc = this.noc() ? '1' : ''; this.el.classList.remove('gotowa'); this.nisko = this.wybierzKat(g); this.filtr(''); }
  jedz() { const c = this.wybrane ?? this.punkt; if (this.stan !== 'mapa' || !c || c.poza) return; this.stan = 'przelot'; this.t = 0; this.od = { ...this.widok }; this.bylBok = this.bok; this.ped = [0, 0]; this.dalej = c.obszar ? c : null; this.cel = c.obszar ? { x: c.x, y: 0, z: c.z, yaw: 0, deska: this.gra().deska } : this.przenies(c); this.pierwsza = null; this.nisko = this.wybierzKat(this.cel); const d = Math.hypot(this.cel.x - this.od.x, this.cel.z - this.od.z); this.czas = 0.7 + Math.min(1, d / 900) * 0.8; this.el.classList.remove('gotowa'); }
  zamknij() { if (!this.on || this.stan === 'ladowanie' || this.stan === 'przelot' || this.stan === 'wyjazd') return; const g = this.gra(); if (this.stan === 'czeka') { this.stan = 'ladowanie'; this.t = 0; return; } if (this.stan === 'odlot') { this.stan = 'ladowanie'; this.t = 1 - this.k; this.cel = g; return; } this.stan = 'przelot'; this.t = 0; this.czas = 0.6; this.od = { ...this.widok }; this.bylBok = this.bok; this.cel = g; this.nisko = this.wybierzKat(g); this.pierwsza = null; this.el.classList.remove('gotowa'); }
  koniec() { this.on = false; this.stan = null; this.el.hidden = true; this.root.classList.remove('mapuje'); this.zamknieta(this.nisko !== null); }
  // ---------- klatka ----------
  klatka(dt) {
    if (!this.on) return; dt = Math.min(dt, 0.05); this.zegar += dt; const v = this.widok, SK = this.H / (2 * SZCZYT * Math.tan((55 * PI) / 360));
    if (this.stan === 'odlot') {
      const szybko = this.nisko === null; this.t += dt / (szybko ? 0.45 : ODLOT); if (this.t > 1 && !this.bliski) this.t = 1; this.k = Math.min(1, this.t); const a = szybko ? this.k : gladko(0.76, 0.97, this.k); this.el.style.setProperty('--a', a); Object.assign(v, { x: this.skad.x, z: this.skad.z, s: szybko ? miedzy(5, SK, gladko(0, 1, this.k)) : this.skalaKamery ?? SK });
      if (this.k >= 1 && this.bliski) { this.stan = 'mapa'; this.el.style.setProperty('--a', 1); this.el.classList.add('gotowa'); this.do = this.calosc(); this.wolno = 1.1; }
    } else if (this.stan === 'mapa') this.steruj(dt);
    else if (this.stan === 'przelot') {
      this.t = Math.min(1, this.t + dt / this.czas); const e = gladko(0, 1, this.t); this.bok = this.bylBok * (1 - e); const luk = 1 - 0.35 * Math.sin(PI * e) * Math.min(1, Math.hypot(this.cel.x - this.od.x, this.cel.z - this.od.z) / 700); Object.assign(v, { x: miedzy(this.od.x, this.cel.x, e), z: miedzy(this.od.z, this.cel.z, e), s: Math.exp(miedzy(Math.log(this.od.s), Math.log(SK), e)) * luk });
      if (this.t >= 1 && this.dalej) { this.stan = 'wyjazd'; this.podp.textContent = 'Lecimy dalej…'; this.wyjedz(this.dalej, this.cel.deska); return this.rysuj(); }
      if (this.t >= 1) { this.stan = 'ladowanie'; this.t = 0; this.grzanie = 3; this.szum(LADOWANIE, false); }
    } else if (this.stan === 'czeka') { Object.assign(v, { x: this.cel.x, z: this.cel.z, s: SK }); this.el.style.setProperty('--a', 1); if (this.zegar > 60 || (this.zegar > 0.6 && this.bliski && this.gotowe())) { this.stan = 'ladowanie'; this.t = 0; this.grzanie = 3; this.szum(LADOWANIE, false); }
    } else if (this.stan === 'ladowanie') {
      const szybko = this.nisko === null; if (this.grzanie > 0) this.grzanie--; else this.t += dt / (szybko ? 0.45 : LADOWANIE); this.k = Math.max(0, 1 - this.t); const a = szybko ? 1 - gladko(0, 1, this.t) : gladko(0.76, 0.97, this.k); this.el.style.setProperty('--a', a); Object.assign(v, { x: this.cel.x, z: this.cel.z, s: szybko ? miedzy(5, SK, this.k) : this.skalaKamery ?? SK }); if (this.t >= 1) return this.koniec();
    }
    if (this.stan !== 'odlot' && this.stan !== 'ladowanie' || (this.k > 0.7 || this.nisko === null)) this.rysuj();
  }
  // Widok, w którym mieszczą się wszystkie granice mapy.
  calosc() { const { minX, minZ, maxX, maxZ } = this.B; return { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2, s: Math.min((this.W - this.lewy - 70) / (maxX - minX), (this.H - 84) / (maxZ - minZ)) }; }
  steruj(dt) {
    const T = this.trzyma, w = (...c) => (c.some((q) => T.has(q)) ? 1 : 0), P = this.galka ?? [0, 0, 0], x = w('ArrowRight', 'KeyD') - w('ArrowLeft', 'KeyA') || P[0], y = w('ArrowDown', 'KeyS') - w('ArrowUp', 'KeyW') || P[1], z = w('Equal', 'NumpadAdd', 'KeyE') - w('Minus', 'NumpadSubtract', 'KeyQ') || P[2], D = this.do, v = this.widok;
    if (x || y) { this.przesun(x * 780 * dt, y * 780 * dt); this.pad = true; this.cicho = 0; } if (z) this.zoom(Math.exp(z * 1.7 * dt)); if (Math.hypot(...this.ped) > 8) { this.przesun(this.ped[0] * dt, this.ped[1] * dt, true); const h = Math.exp(-dt * 4.5); this.ped = [this.ped[0] * h, this.ped[1] * h]; }
    // Po puszczeniu gałki mapa dosuwa się do najbliższego miejsca pod celownikiem.
    if (this.pad) { if (!x && !y && (this.cicho = (this.cicho ?? 0) + dt) > 0.12 && !this.dosuniete) { const m = this.blisko(this.sx, this.H / 2, 46); if (m) { D.x = m.x; D.z = m.z; } this.dosuniete = true; } if (x || y) this.dosuniete = false; const m = this.blisko(this.sx, this.H / 2, 24); if (m) this.wybierz(m); else if (!this.punkt || Math.hypot(this.punkt.x - D.x, this.punkt.z - D.z) > 1 || this.wybrane) this.postaw(D.x, D.z); }
    const r = 1 - Math.exp(-dt * ((this.wolno = Math.max(0, (this.wolno ?? 0) - dt)) > 0 ? 4 : 13)); this.bok += (this.lewy / 2 - this.bok) * r; v.x += (D.x - v.x) * r; v.z += (D.z - v.z) * r; v.s *= (D.s / v.s) ** r;
  }
  przesun(px, py, odRazu = false) { const D = this.do, B = this.B, g = (v, a, b) => Math.min(b, Math.max(a, v)), x = g(D.x + px / this.widok.s, B.minX, B.maxX), z = g(D.z + py / this.widok.s, B.minZ, B.maxZ); D.x = x; D.z = z; if (odRazu) { this.widok.x = x; this.widok.z = z; } }
  zoom(k, x, z, odRazu = false) { const D = this.do, s = Math.min(6, Math.max(this.najdalej, D.s * k)); if (x !== undefined) { const f = 1 - D.s / s; D.x += (x - D.x) * f; D.z += (z - D.z) * f; } D.s = s; this.przesun(0, 0); if (odRazu) this.wolno = 0; }
  pokazMnie() { const g = this.gra(); Object.assign(this.do, { x: g.x, z: g.z, s: Math.max(this.do.s, 1.6) }); this.wolno = 0.7; this.ped = [0, 0]; }
  mysz() { if (this.pad) { this.pad = false; this.opisz(); } }
  naSwiat(px, py) { const v = this.widok; return [v.x + (px - this.sx) / v.s, v.z + (py - this.H / 2) / v.s]; }
  naEkran(x, z) { const v = this.widok; return [this.sx + (x - v.x) * v.s, this.H / 2 + (z - v.z) * v.s]; }
  blisko(px, py, r) { let best = null, d = r; for (const m of this.widoczne) { const [x, y] = this.naEkran(m.x, m.z), q = Math.hypot(x - px, y - py); if (q < d) { d = q; best = m; } } return best; }
  wskaz(px, py) { const m = this.blisko(px, py, 20) ?? this.podNapisem(px, py); if (m) this.wybierz(m); else this.postaw(...this.naSwiat(px, py)); }
  podNapisem(px, py) { return this.pudla?.find((q) => px > q[0] && px < q[2] && py > q[1] && py < q[3])?.[4] ?? null; }
  wybierz(m, jedz = false) { if (jedz) { Object.assign(this.do, { x: m.x, z: m.z, s: Math.max(this.do.s, 1.5) }); this.wolno = 0.7; this.ped = [0, 0]; } if (this.wybrane === m) return; this.wybrane = m; this.punkt = null; this.stuk = this.zegar; this.kartuj(); }
  postaw(x, z) { const B = this.B, poza = x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2; this.wybrane = null; this.punkt = { x, z, poza, name: poza ? 'Tu mapa się kończy' : this.ulica(x, z) || 'Punkt na mapie', opis: poza ? 'Wybierz miejsce wewnątrz granicy' : 'Dowolny punkt' }; if (!this.pad) this.stuk = this.zegar; this.kartuj(); }
  filtr(k) { this.typ = k; this.widoczne = this.miejsca.filter((m) => !k || m.typ === k); this.el.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.typ === k)); const g = this.gra(); this.lista.innerHTML = this.widoczne.map((m) => `<li><button data-id="${esc(m.id)}"><i style="--b:${BARWA[m.typ]}"><svg viewBox="-8 -8 16 16"><path d="${ZNAK[m.typ]}" fill="#fff" fill-rule="evenodd"/></svg></i><span><b>${esc(m.name)}</b><small>${esc(m.opis)}</small></span><em>${metry(Math.hypot(m.x - g.x, m.z - g.z))}</em></button></li>`).join(''); this.lista.scrollTop = 0; if (this.wybrane && !this.widoczne.includes(this.wybrane)) { this.wybrane = null; } this.kartuj(); }
  kartuj() {
    const c = this.wybrane ?? this.punkt, K = this.karta; K.hidden = !c; this.lista.querySelectorAll('button').forEach((b) => { const on = b.dataset.id === this.wybrane?.id; if (on && !b.classList.contains('on')) b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); b.classList.toggle('on', on); }); if (!c) return; const g = this.gra(), d = metry(Math.hypot(c.x - g.x, c.z - g.z)), html = `<svg viewBox="-8 -8 16 16"><path d="${ZNAK[c.typ] ?? 'M0-6A4.5 4.5 0 0 1 4.5-1.5C4.5 2 0 6.5 0 6.5S-4.5 2-4.5-1.5A4.5 4.5 0 0 1 0-6ZM0-3.2A1.7 1.7 0 1 0 0 .2 1.7 1.7 0 0 0 0-3.2Z'}" fill="#fff" fill-rule="evenodd"/></svg>`;
    const i = K.querySelector('i'); i.style.setProperty('--b', BARWA[c.typ] ?? '#c8432b'); if (i.innerHTML !== html) i.innerHTML = html; K.querySelector('b').textContent = c.name; K.querySelector('span').textContent = c.poza ? c.opis : `${c.opis}, ${d}`; const b = K.querySelector('.jedz'); b.disabled = !!c.poza; b.textContent = c.typ === 'd' ? 'Jedź tam' : 'Przenieś się';
  }
  opisz() { const r = this.rodzaj(); this.krzyzyk.hidden = !this.pad; this.podp.textContent = r && this.pad ? `Lewa gałka: przesuwanie, spusty: zbliżenie, krzyżak: następne miejsce, ${nameOf(r, B.A)}: przenieś się, ${nameOf(r, B.B)}: wróć` : 'Przeciągnij mapę, kółko: zbliżenie, klik: wybór miejsca, Enter: przenieś się, Esc: wróć'; }
  // ---------- wejście ----------
  klawisz(e) { const c = e.code; if (/^F\d/.test(c)) return false; if (c === 'Escape' || c === 'Backspace' || c === 'KeyP') { if (!e.repeat) this.zamknij(); } else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { if (!e.repeat) this.jedz(); } else if (c === 'Tab') this.nastepne(e.shiftKey ? -1 : 1); else { this.trzyma.add(c); if (/^(Arrow|Key[WASD])/.test(c) && !this.pad) { this.pad = true; this.opisz(); } } return true; }
  zPada(p) { const m = (v) => (Math.abs(v) < 0.12 ? 0 : v * Math.abs(v)); this.galka = [m(p.lx) || m(p.rx), -(m(p.ly) || m(p.ry)), p.value(B.RT) - p.value(B.LT)]; if (p.any && !this.pad) { this.pad = true; this.opisz(); } if (p.hit(B.RIGHT) || p.hit(B.DOWN)) this.nastepne(1); if (p.hit(B.LEFT) || p.hit(B.UP)) this.nastepne(-1); if (p.hit(B.LB) || p.hit(B.RB)) { const i = TYPY.findIndex(([k]) => k === this.typ); this.filtr(TYPY[(i + (p.hit(B.RB) ? 1 : -1) + TYPY.length) % TYPY.length][0]); } if (p.hit(B.A)) this.jedz(); else if (p.hit(B.B)) this.zamknij(); }
  nastepne(d) { if (this.stan !== 'mapa') return; const L = this.widoczne, i = L.indexOf(this.wybrane); this.wybierz(L[(i + d + L.length) % L.length] ?? L[0], true); this.dosuniete = true; }
  // ---------- rysowanie ----------
  rysuj() {
    const { d, W, H, C, widok: v } = this; if (!C) return; const g = this.spod.getContext('2d'), k = v.s * d, ox = this.sx * d - v.x * k, oy = (H / 2) * d - v.z * k; g.setTransform(1, 0, 0, 1, 0, 0);
    // Gdy widok stoi, rysunek powstaje jeszcze raz w pełnej ostrości.
    const klucz = `${this.bok.toFixed(1)},${v.x.toFixed(2)},${v.z.toFixed(2)},${v.s.toFixed(4)}`; if (klucz !== this.klucz) { this.klucz = klucz; this.stoi = this.zegar; }
    if (this.ostry?.klucz !== klucz) {
      g.fillStyle = C.tlo; g.fillRect(0, 0, W * d, H * d); g.imageSmoothingQuality = 'high'; for (const q of [this.daleki, this.bliski]) if (q) g.drawImage(q.c, q.x * k + ox, q.z * k + oy, (q.c.width / q.k) * k, (q.c.height / q.k) * k);
      if (this.stan === 'mapa' && this.bliski && this.rys.gotowy && this.zegar - this.stoi > 0.16) { g.setTransform(k, 0, 0, k, ox, oy); this.rys.miasto(g, C, v.s); this.ostry = { klucz }; } else this.ostry = null;
    }
    this.nakladka(k, ox, oy);
  }
  nakladka(k, ox, oy) {
    const { d, W, H, C, widok: v, B: Q } = this, g = this.wierzch.getContext('2d'), t = this.zegar; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); const E = (x, z) => this.naEkran(x, z);
    // granica obszaru gry: przygaszone otoczenie i linia
    const [ax, ay] = E(Q.minX, Q.minZ), [bx, by] = E(Q.maxX, Q.maxZ); g.save(); g.beginPath(); g.rect(-9, -9, W + 18, H + 18); g.rect(ax, ay, bx - ax, by - ay); g.fillStyle = this.barwy ? '#05080f70' : '#5a4a3a2e'; g.fill('evenodd'); g.clip('evenodd'); g.shadowColor = '#0009'; g.shadowBlur = 26; g.fillRect(ax, ay, bx - ax, by - ay); g.restore();
    g.strokeStyle = C.granica; g.lineWidth = 2; g.setLineDash([12, 7]); g.lineDashOffset = -t * 6; g.strokeRect(ax, ay, bx - ax, by - ay); g.setLineDash([]); g.lineWidth = 7; g.globalAlpha = 0.16; g.strokeRect(ax, ay, bx - ax, by - ay); g.globalAlpha = 1;
    g.font = '600 11px -apple-system, Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.granica; const NG = 'GRANICA MAPY'; g.letterSpacing = '2px'; g.fillText(NG, Math.min(W - 80, Math.max(400, (ax + bx) / 2)), ay - 13); g.fillText(NG, Math.min(W - 80, Math.max(400, (ax + bx) / 2)), by + 14); for (const [x, a] of [[ax - 13, -PI / 2], [bx + 13, PI / 2]]) { g.save(); g.translate(x, (ay + by) / 2); g.rotate(a); g.fillText(NG, 0, 0); g.restore(); } g.letterSpacing = '0px';
    const zaj = (this.zaj = []), wolne = (x0, y0, x1, y1) => { for (const q of zaj) if (x0 < q[2] && x1 > q[0] && y0 < q[3] && y1 > q[1]) return false; zaj.push([x0, y0, x1, y1]); return true; }, gotowa = this.stan === 'mapa'; g.lineJoin = 'round';
    for (const m of this.widoczne) { const [x, y] = E(m.x, m.z); m.sx = x; m.sy = y; m.wid = x > -20 && y > -20 && x < W + 20 && y < H + 20; if (m.wid) zaj.push([x - 13, y - 13, x + 13, y + 13]); }
    // podpisy miejsc: najpierw ważniejsze
    const pudla = (this.pudla = []), L = [...this.widoczne].sort((a, b) => (b === this.wybrane) - (a === this.wybrane) || b.waga - a.waga), prog = v.s > 2.4 ? 0 : v.s > 1.5 ? 2.5 : v.s > 0.95 ? 3.5 : 5.5;
    for (const m of L) { if (!m.wid || (m !== this.wybrane && m.waga < prog && !this.typ)) { m.pod = false; continue; } g.font = `600 ${m.waga > 6 ? 13.5 : 12.5}px -apple-system, Inter, "Segoe UI", sans-serif`; m.w ??= g.measureText(m.name).width; const w = m.w; m.pod = false; for (const [x0, y0, a] of [[m.sx + 17, m.sy - 9, 0], [m.sx - w / 2, m.sy + 15, 1], [m.sx - 17 - w, m.sy - 9, 2], [m.sx - w / 2, m.sy - 32, 3]]) if (x0 + w < W - 8 && x0 > 8 && wolne(x0 - 2, y0, x0 + w + 2, y0 + 18)) { m.pod = [x0, y0 + 9]; pudla.push([x0 - 4, y0 - 2, x0 + w + 4, y0 + 20, m]); break; } void PODPIS; }
    // ulice
    g.fillStyle = C.ulica; g.strokeStyle = C.halo; for (const u of this.napisy) { const [x, y] = E(u.x, u.z); if (x < -60 || y < -60 || x > W + 60 || y > H + 60 || (u.w < 7 && v.s < 1.5) || (u.w < 12 && v.s < 0.8)) continue; const r = Math.min(14, 9.5 + v.s * 1.1); g.font = `500 ${r}px -apple-system, Inter, "Segoe UI", sans-serif`; const w = (u.m ??= g.measureText(u.n).width / r) * r, dx = (Math.abs(Math.cos(u.a)) * w + Math.abs(Math.sin(u.a)) * r) / 2 + 3, dy = (Math.abs(Math.sin(u.a)) * w + Math.abs(Math.cos(u.a)) * r) / 2 + 3; if (!wolne(x - dx, y - dy, x + dx, y + dy)) continue; g.save(); g.translate(x, y); g.rotate(u.a); g.lineWidth = 3.2; g.strokeText(u.n, 0, 0.5); g.fillText(u.n, 0, 0.5); g.restore(); }
    const g0 = this.stan === 'mapa' ? (this.ja = this.gra()) : (this.ja ?? this.gra()), [jx, jy] = E(g0.x, g0.z), cel = this.wybrane ?? this.punkt;
    // łuk od gracza do celu
    if (cel && !cel.poza && gotowa) { const [cx, cy] = E(cel.x, cel.z), D = Math.hypot(cx - jx, cy - jy); if (D > 30) { const mx = (jx + cx) / 2, my = (jy + cy) / 2 - D * 0.18; g.beginPath(); g.moveTo(jx, jy); g.quadraticCurveTo(mx, my, cx, cy); g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = this.barwy ? '#0009' : '#fffc'; g.stroke(); g.lineWidth = 3.5; g.strokeStyle = '#2f7bf6'; g.setLineDash([1, 9]); g.lineDashOffset = -t * 26; g.stroke(); g.setLineDash([]); } }
    // znaczniki
    const hov = this.kursor && !this.pad && gotowa ? this.blisko(...this.kursor, 18) ?? this.podNapisem(...this.kursor) : null; this.wierzch.style.cursor = hov ? 'pointer' : ''; g.textAlign = 'left';
    for (const m of [...L].reverse()) { if (!m.wid) continue; const wyb = m === this.wybrane, chce = wyb ? 1.45 : m === hov ? 1.18 : m.waga < 3 && !this.typ && v.s < 1.5 ? 0.68 : 1; /* spotów jest dużo, więc na całej mapie są mniejsze od miejsc */ m.r = miedzy(m.r ?? 0.4, chce, 0.22); const r = 11 * m.r; g.save(); g.translate(m.sx, m.sy); g.shadowColor = '#0007'; g.shadowBlur = 7; g.shadowOffsetY = 2; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = '#fff'; g.fill(); g.shadowColor = '#0000'; g.beginPath(); g.arc(0, 0, r - 1.8, 0, 7); g.fillStyle = BARWA[m.typ]; g.fill(); g.scale(m.r * 0.92, m.r * 0.92); g.fillStyle = '#fff'; g.fill((this.znaki ??= {})[m.typ] ??= new Path2D(ZNAK[m.typ]), 'evenodd'); g.restore();
      if (m.pod) { g.font = `600 ${m.waga > 6 ? 13.5 : 12.5}px -apple-system, Inter, "Segoe UI", sans-serif`; g.lineWidth = 4; g.strokeStyle = C.halo; g.strokeText(m.name, ...m.pod); g.fillStyle = C.napis; g.fillText(m.name, ...m.pod); } }
    if (this.punkt && gotowa && !this.pad) { const [x, y0] = E(this.punkt.x, this.punkt.z), q = Math.min(1, (t - (this.stuk ?? 0)) / 0.35), y = y0 - (1 - q) * (1 - q) * 40; g.save(); g.fillStyle = '#0004'; g.beginPath(); g.ellipse(x, y0, 7 * q, 3 * q, 0, 0, 7); g.fill(); g.translate(x, y); g.scale(2.3, 2.3); g.shadowColor = '#0006'; g.shadowBlur = 8; g.fillStyle = this.punkt.poza ? '#8a8f99' : '#e0432b'; g.beginPath(); g.arc(0, -10, 5.4, PI * 0.86, PI * 0.14); g.lineTo(0, 0); g.closePath(); g.fill(); g.shadowColor = '#0000'; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -10, 2, 0, 7); g.fill(); g.restore(); }
    // gracz: stożek widoku, puls i kropka
    const p = (t * 0.6) % 1; g.save(); g.translate(jx, jy); g.globalAlpha = 1 - p; g.fillStyle = '#2f7bf655'; g.beginPath(); g.arc(0, 0, 10 + p * 26, 0, 7); g.fill(); g.globalAlpha = 1; g.rotate(-g0.yaw); const G = g.createRadialGradient(0, 0, 6, 0, 0, 46); G.addColorStop(0, '#2f7bf6aa'); G.addColorStop(1, '#2f7bf600'); g.fillStyle = G; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 46, -PI / 2 - 0.55, -PI / 2 + 0.55); g.closePath(); g.fill(); g.shadowColor = '#0008'; g.shadowBlur = 6; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 9.5, 0, 7); g.fill(); g.shadowColor = '#0000'; g.fillStyle = '#2f7bf6'; g.beginPath(); g.arc(0, 0, 6.6, 0, 7); g.fill(); g.restore();
    const kr = [10, 20, 50, 100, 200, 500].find((m) => m * v.s > 62) ?? 500, sk = this.el.querySelector('.skala'); if (this.kr !== kr || Math.abs((this.krs ?? 0) - v.s) > 0.004) { this.kr = kr; this.krs = v.s; sk.firstChild.style.width = `${kr * v.s}px`; sk.lastChild.textContent = `${kr} m`; }
  }
}
