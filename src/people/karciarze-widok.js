// Karciarze na placu Centralnym: karty w dłoniach i na stole (jedno wywołanie rysowania) oraz ruch graczy, kibiców i widzów. Dane i przebieg rozdania: karciarze-scena.js.
import * as THREE from 'three';
import { gaze } from './crowd.js';
import { CLIPS, rowOf } from './human.js';
import { KARTY, TALIE } from '../karty/dane.js';
import { STOLY, BLAT, SRODEK, RYWALE, LUDZIE, REKA, KLADZIE, USTAP, Rozdanie, naStole, katStolu } from './karciarze-scena.js';
import { WACHLARZ } from './karciarze-ruchy.js';

const IDS = Object.keys(KARTY), KOL = 8, RZ = Math.ceil((IDS.length + 1) / KOL), CW = 128, CH = 180, SZER = 0.076, WYS = 0.107, ILE = 80, BLISKO = 45, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k);
const TLO = { B: ['#efe4cd', '#bd9d63'], M: ['#c5ecd6', '#56b189'], T: ['#ffd0b4', '#ee7a4e'], R: ['#d9d6fa', '#8e86de'], S: ['#ffd8e4', '#ef82a8'], Z: ['#bdeef2', '#3fb0c4'] }, komorka = (nr) => [(nr % KOL) / KOL, 1 - (Math.floor(nr / KOL) + 1) / RZ], TYL = IDS.length; // barwy klas jak w karta.css
// Atlas kart: obrazki z public/img/karty w uproszczonej ramce; na stole karta ma kilkadziesiąt pikseli, więc wystarczy 128 × 180.
function atlas() {
  const c = document.createElement('canvas'); c.width = KOL * CW; c.height = RZ * CH; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; let zostalo = IDS.length;
  const rama = (nr) => { const x = (nr % KOL) * CW, y = Math.floor(nr / KOL) * CH; g.fillStyle = '#f6bd0b'; g.fillRect(x, y, CW, CH); return [x, y]; };
  IDS.forEach((id, nr) => {
    const K = KARTY[id], [x, y] = rama(nr), q = g.createLinearGradient(x, y, x, y + CH); TLO[K.t].forEach((b, i) => q.addColorStop(i, b)); g.fillStyle = q; g.fillRect(x + 6, y + 6, CW - 12, CH - 12); g.fillStyle = '#1a1410'; g.font = '700 13px "Cabin Condensed", "Gill Sans", sans-serif'; g.fillText(K.n, x + 11, y + 24, 80); g.fillStyle = '#c4161c'; g.font = '700 21px "Cabin Condensed", sans-serif'; g.textAlign = 'right'; g.fillText(K.s, x + CW - 11, y + 26); g.textAlign = 'left';
    g.fillStyle = '#0006'; for (let i = 0; i < 3; i++) g.fillRect(x + 13, y + 132 + i * 11, [100, 92, 60][i], 3);
    const o = new Image(); o.onload = o.onerror = () => { if (o.naturalWidth) { g.fillStyle = '#7a5608'; g.fillRect(x + 11, y + 31, CW - 22, 90); g.drawImage(o, 0, o.naturalHeight * 0.08, o.naturalWidth, o.naturalHeight * 0.83, x + 13, y + 33, CW - 26, 86); } if (--zostalo % 12 === 0) t.needsUpdate = true; }; o.src = `${import.meta.env?.BASE_URL ?? '/'}img/karty/${id}.webp`;
  });
  { const [x, y] = rama(TYL); g.fillStyle = '#17233f'; g.fillRect(x + 6, y + 6, CW - 12, CH - 12); g.strokeStyle = '#f6bd0b'; g.lineWidth = 2; g.strokeRect(x + 13, y + 13, CW - 26, CH - 26); g.fillStyle = '#ffe04a'; g.textAlign = 'center'; g.font = '700 62px "Titan One", "Cabin Condensed", sans-serif'; g.fillText('W', x + CW / 2, y + CH / 2 + 20); g.textAlign = 'left'; }
  return t;
}
function siatkaKart() {
  const p = [], n = [], uv = [], bok = [], w = SZER / 2; // przód (+z) i tył; początek w środku dolnej krawędzi
  for (const s of [1, -1]) for (const [x, y] of [[-w * s, 0], [w * s, 0], [w * s, WYS], [-w * s, 0], [w * s, WYS], [-w * s, WYS]]) { p.push(x, y, s * 0.0004); n.push(0, 0, s); uv.push(x * s / SZER + 0.5, y / WYS); bok.push(s > 0 ? 0 : 1); }
  const g = new THREE.BufferGeometry(); for (const [k, a, i] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2], ['bok', bok, 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), i)); g.setAttribute('aKarta', new THREE.InstancedBufferAttribute(new Float32Array(ILE * 2), 2));
  const m = new THREE.MeshLambertMaterial({ map: atlas() }); m.name = 'karty na stole'; m.customProgramCacheKey = () => 'karty na stole';
  m.onBeforeCompile = (sh) => { const [a, b] = komorka(TYL); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float bok; attribute vec2 aKarta;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = (bok > 0.5 ? vec2(${a.toFixed(5)}, ${b.toFixed(5)}) : aKarta) + vec2(0.006 + uv.x * 0.988, 0.005 + uv.y * 0.99) * vec2(${(1 / KOL).toFixed(5)}, ${(1 / RZ).toFixed(5)});`); };
  const M = new THREE.InstancedMesh(g, m, ILE); M.name = 'karty karciarzy'; M.count = 0; M.receiveShadow = true; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.boundingSphere = new THREE.Sphere(new THREE.Vector3(SRODEK[0], 0.8, SRODEK[1]), 4.5); return M;
}
export class Karciarze {
  constructor(scene, idlers) {
    this.scene = scene; this.idlers = idlers; this.stoly = STOLY.map((_, nr) => new Rozdanie(LUDZIE.filter((q) => q.stol === nr && q.gracz !== undefined).sort((a, b) => a.gracz - b.gracz).map((q) => TALIE[RYWALE[q.id].talia].k))); this.kto = {}; this.gosc = null; this.karty = null;
    this.mx = new THREE.Matrix4(); this.X = new THREE.Vector3(); this.Y = new THREE.Vector3(); this.Z = new THREE.Vector3();
  }
  // Oskar siada naprzeciw rywala: dotychczasowy gracz wstaje i staje za ławką.
  siada(rywal) { const r = LUDZIE.find((q) => q.id === rywal), o = LUDZIE.find((q) => q.stol === r.stol && q.gracz === 1 - r.gracz); this.gosc = { stol: r.stol, miejsce: o.gracz, rywal, ustapil: o.id }; this.stoly[r.stol].siada(o.gracz); this.przesun(o.id, true); return this.gosc; }
  wstaje() { const G = this.gosc; if (!G) return; this.gosc = null; this.przesun(G.ustapil, false); this.stoly[G.stol].wstaje(); }
  wynik(wygrana) { const G = this.gosc; if (G) this.brawa = { stol: G.stol, do: performance.now() + 5500, wygrana }; } // koniec partii: widzowie klaszczą, rywal mówi po wygranej
  sprzatnij() { const G = this.gosc; if (G) this.stoly[G.stol].nowe(); } // nowa runda: karty schodzą ze stołu
  przesun(id, stoi) { const p = this.kto[id]; if (!p) return; const s = p.spot, S = this.siedzi ??= {}; if (stoi) { S[id] = [p.x, p.y, p.z, p.ang]; const q = Math.sign(s.uv[1]); [p.x, p.z] = naStole(s.stol, 0.5, q * USTAP); p.y = 0; p.ang = katStolu(s.stol, 0, -q); p.clip = 'crossed'; p.mix = 0; } else if (S[id]) { [p.x, p.y, p.z, p.ang] = S[id]; p.clip = s.clip; p.mix = 0; delete S[id]; } }
  // Ruch zgłoszony przez partię: kto = 'gracz' | 'rywal'.
  ruch({ kto, karta, zakryta, pas }) { const G = this.gosc; if (!G) return; const R = this.stoly[G.stol], s = kto === 'gracz' ? G.miejsce : 1 - G.miejsce; if (pas) { R.pas = { s, t: R.t }; return; } R.poloz(s, KARTY[karta] ? karta : undefined, !!zakryta); }
  klatka(dt, t, C) {
    const d = Math.hypot(C.x - SRODEK[0], C.z - SRODEK[1], C.y - 1); this.on = d < BLISKO * Math.max(1, this.idlers.pool.far ?? 1) && C.y > -1; this.kto = {}; for (const p of this.idlers.people) if (p.live && p.spot?.rola === 'karty') this.kto[p.spot.id] = p;
    for (const m of this.idlers.city.karciarze?.meble ?? []) if (m.userData.gotowy) m.visible = d < 130; if (!this.on) { if (this.karty) this.karty.visible = false; return; }
    if (!this.karty) this.scene.add((this.karty = siatkaKart())); for (const R of this.stoly) R.krok(dt); this.uloz(); this.karty.visible = true;
  }
  // Prowadzi jedną osobę; woła Idlers.animate.
  act(p, dt, t, C) {
    if (!this.on && !this.gosc) { const c = CLIPS[p.clip]; p.rowA = p.rowB = rowOf(p.clip, t / c.dur + p.shift); p.mix = 0; return; }
    const s = p.spot, R = this.stoly[s.stol], gosc = this.gosc?.stol === s.stol, wstal = this.gosc?.ustapil === s.id, brawa = this.brawa?.stol === s.stol && performance.now() < this.brawa.do, koniec = R.koniec || brawa;
    let clip = s.clip, faza = null, wzrok = 0, dol = 0; const do_ = (x, z) => clamp(-wrap(Math.atan2(z - p.z, x - p.x) - p.ang), -1, 1), T = STOLY[s.stol];
    if (wstal) { clip = 'crossed'; wzrok = do_(T.x, T.z); dol = 0.1; }
    else if (s.gracz !== undefined) { const f = R.faza(s.gracz); if (f < 0 && (brawa ? !this.brawa.wygrana : koniec && R.wygral === s.gracz)) clip = 'sitTalk'; else faza = Math.max(0, f); wzrok = f < 0 && Math.sin(t * 0.37 + p.shift) > 0.45 ? 0.05 * Math.sin(t) : 0; dol = f < 0 && Math.sin(t * 0.37 + p.shift) > 0.45 ? -0.28 : 0; if (gosc && f < 0 && R.ruch[s.gracz] >= R.ruch[1 - s.gracz]) { wzrok = 0; dol = Math.sin(t * 0.9 + p.shift) > -0.6 ? -0.42 : 0; } } // rywal po swoim ruchu patrzy na Oskara, potem znów w karty
    else { const strona = R.ruch[0] > R.ruch[1] ? 0 : 1, swiezo = R.t - Math.max(...R.ruch) < 2.6, L = LUDZIE.find((q) => q.stol === s.stol && q.gracz === strona), [x, z] = swiezo ? [T.x, T.z] : Math.sin(t * 0.23 + p.shift * 3) > 0.2 ? naStole(s.stol, ...L.uv) : [T.x, T.z]; wzrok = do_(x, z); dol = s.widz ? 0.26 : 0.2; if (koniec) clip = s.widz ? (p.shift % 1 < 0.6 ? 'clap' : 'talk') : 'sitTalk'; }
    if (p.clip !== clip) { p.zKlipu = p.clip; p.fazaZ = p.rowA; p.clip = clip; p.k = 0; } p.k = Math.min(1, (p.k ?? 1) + dt * 2.6); const c = CLIPS[clip];
    p.rowB = rowOf(clip, faza !== null ? Math.min(0.999, faza) : (t * (0.94 + 0.12 * (p.shift % 1))) / c.dur + p.shift); if (p.k < 1) { p.rowA = p.fazaZ; p.mix = ease(p.k); } else { p.rowA = p.rowB; p.mix = 0; }
    gaze(p, wzrok, dol, dt, gosc && s.gracz !== undefined ? 0.05 : 0.2);
  }
  // Jedna karta: punkt dolnej krawędzi, kierunek od właściciela, pochylenie (0 stoi przodem do właściciela, 90° leży obrazkiem w górę), obrót w płaszczyźnie.
  karta(x, y, z, ang, th, roll, nr, tyl = false) {
    const i = this.n; if (i >= ILE) return; this.n++; const c = Math.cos(ang), s = Math.sin(ang), ct = Math.cos(th), st = Math.sin(th), Y = this.Y.set(c * st, ct, s * st), Z = this.Z.set(-c * ct, st, -s * ct), X = this.X.crossVectors(Y, Z); if (roll) { const a = Math.cos(roll), b = Math.sin(roll), y0 = Y.x, y1 = Y.y, y2 = Y.z; Y.set(y0 * a + X.x * b, y1 * a + X.y * b, y2 * a + X.z * b); X.crossVectors(Y, Z); } if (tyl) { X.negate(); Z.negate(); }
    this.mx.makeBasis(X, Y, Z).setPosition(x, y, z); this.karty.setMatrixAt(i, this.mx); const [u, v] = komorka(nr); this.karty.geometry.attributes.aKarta.setXY(i, u, v);
  }
  uloz() {
    this.n = 0; const [KA, KB] = KLADZIE;
    this.stoly.forEach((R, nr) => {
      for (let s = 0; s < 2; s++) {
        const L = LUDZIE.find((q) => q.stol === nr && q.gracz === s), znak = Math.sign(L.uv[1]), ang = katStolu(nr, 0, -znak), p = this.gosc?.stol === nr && s === this.gosc.miejsce ? null : this.kto[L.id], f = R.faza(s), dl = p ? this.wachlarz(p) : [...naStole(nr, 0, znak * 0.62), 0].map((_, i, a) => [a[0], 0.98, a[1]][i]);
        const reka = p ? R.reka(s) + (f >= 0 && f < KA ? 1 : 0) : 0; for (let i = 0; i < reka; i++) { const r = (i - (reka - 1) / 2) * 0.17; this.karta(dl[0] - Math.cos(ang) * 0.0012 * i, dl[1], dl[2] - Math.sin(ang) * 0.0012 * i, p.ang - (p.twist ?? 0), 0.5, r, (s * 11 + i * 7 + R.ile[s]) % IDS.length); }
        R.lezy[s].forEach((K, i) => { const ost = i === R.lezy[s].length - 1 && f >= 0, k = ost ? clamp((f - KA) / (KB - KA), 0, 1) : 1; if (ost && f < KA) return; const e = ease(k), u = znak * (i - 2) * 0.088, [x, z] = naStole(nr, u, znak * 0.045 + znak * WYS), th = 0.5 + (Math.PI / 2 - 0.5) * e, h = BLAT + 0.002 + 0.0006 * i; this.karta(dl[0] + (x - dl[0]) * e, dl[1] + (h - dl[1]) * e + 0.05 * Math.sin(Math.PI * k), dl[2] + (z - dl[2]) * e, ang, th, Math.sin(i * 5.3 + nr * 2 + s) * 0.05, Math.max(0, IDS.indexOf(K.karta)), K.zakryta); });
        const [x, z] = naStole(nr, -znak * 0.42, znak * 0.27); for (let i = 0; i < 4; i++) this.karta(x, BLAT + 0.003 + i * 0.004, z, ang, Math.PI / 2, 0.03 * (i - 1.5), TYL, false); // talia do dobierania
      }
    });
    const K = this.karty; K.count = this.n; K.instanceMatrix.needsUpdate = true; K.geometry.attributes.aKarta.needsUpdate = true;
  }
  wachlarz(p) { const c = Math.cos(p.ang), s = Math.sin(p.ang), T = p.tall ?? 1, a = WACHLARZ[0] * T, b = WACHLARZ[2] * T; return [p.x + a * c - b * s, p.y + WACHLARZ[1] * T, p.z + a * s + b * c]; }
}
