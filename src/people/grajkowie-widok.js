// Dodatkowy akordeonista: osoba, instrument, futerał, słuchacz i monety w jednym z miejsc z grajkowie.js. Podgląd: ?grajek=1…5 (0 = nikogo).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, cyl, isFine, turned, pipe } from '../world/parts.js';
import { mat, made, withMaterial } from '../world/przedmioty.js';
import { siatka, noszone, dokladna } from './scenki-material.js';
import { worldUniforms } from '../world/shared.js';
import { gaze } from './crowd.js';
import { CLIPS, rowOf } from './human.js';
import { ubierz } from './scenki-wyglad.js';
import { MIECH } from './patelnia-ruchy.js';
import { accordion, still } from './patelnia-widok.js';
import { MIEJSCA, GRAJACY, Repertuar, Losowanie, SLYCHAC, KAWIARNIA, obok, grajkowieBryly } from './grajkowie.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Ręce i miech według nagrania: faza ruchu = kierunek miecha, a drugi klip (palce na klawiszach) dochodzi przy każdej nucie.
export function graj(p, rep) { p.clip = 'akordeon'; p.rowA = rowOf('akordeon', rep.faza); p.rowB = rowOf('akordeonGra', rep.faza); p.mix = rep.nuta; return MIECH(rep.faza); }
export function trzymaj(p, A, miech, m) { const c = Math.cos(p.ang), q = Math.sin(p.ang); miech.value = (0.17 + 0.12 * m) * p.tall; A.position.set(p.x + c * 0.26 * p.tall, p.y + 0.9 * p.tall, p.z + q * 0.26 * p.tall); A.rotation.set(0, -p.ang, 0.06); }

// Akordeon z patelnia-widok.js w materiałach: lakierowane skrzynki, mosiężne listwy, klawisze z plastiku i skórzany miech. Części rozpoznaje po barwie z accordion().
const CZESCI = [['lakier', '#8f1f2b'], ['stal', '#c9b48c'], ['plastik', '#f1efe6'], ['plastik', '#17181a'], ['skora', '#e4ddcc'], ['skora', '#5d1620']].map(([m, h]) => [m, new THREE.Color(h)]);
const barwy = (g) => { const a = g.attributes.color; for (let i = 0; i < a.count; i++) for (const [n, c] of CZESCI) if (Math.abs(a.getX(i) - c.r) + Math.abs(a.getY(i) - c.g) + Math.abs(a.getZ(i) - c.b) < 1e-3) { a.setX(i, mat(n, c.r, c.g, c.b)[0]); break; } return g; };
let akordeonHd; // jedna funkcja dla obu grajków, więc dokładny model powstaje raz
export function wykoncz(A) {
  const m = A.material, stary = m.onBeforeCompile, make = A.userData.make; barwy(A.geometry); dokladna(A, (akordeonHd ??= () => barwy(make())), 20);
  m.onBeforeCompile = (sh) => { withMaterial(sh); stary(sh); }; m.customProgramCacheKey = () => 'akordeon z materiałem'; return noszone(A);
}

const moneta = () => paint(isFine() ? turned([[0, -0.0014], [0.0112, -0.0014], [0.0116, -0.002], [0.0126, -0.002], [0.013, -0.0015], [0.013, 0.0015], [0.0126, 0.002], [0.0116, 0.002], [0.0112, 0.0014], [0, 0.0014]], 36) : cyl(0.013, 0.013, 0.004, 10, 0, 0, 0), ...mat('stal', '#d9b45c'));
// Głośnik na ścianie: skrzynka i siatka, z bliska także ramka, membrany pod siatką, dioda, uchwyt i przewód.
const glosnikG = () => mergeGeometries([paint(box(0.16, 0.34, 0.22, 0, 0, 0), ...mat('plastik', 0.03)), paint(box(0.012, 0.26, 0.17, 0.084, 0, 0), ...mat('plotno', 0.09)), ...(isFine() ? [...[-1, 1].flatMap((s) => [paint(box(0.014, 0.008, 0.19, 0.085, s * 0.134, 0), ...mat('plastik', 0.05)), paint(box(0.014, 0.276, 0.008, 0.085, 0, s * 0.091), ...mat('plastik', 0.05))]),
  ...[[-0.045, 0.068], [0.085, 0.03]].map(([y, r]) => paint(turned([[r, 0], [r * 0.94, 0.0035], [r * 0.82, 0.0035], [r * 0.76, 0.001]], 40).rotateZ(-Math.PI / 2).translate(0.0895, y, 0), ...mat('plotno', 0.05))), paint(cyl(0.0025, 0.0025, 0.003, 12, 0, 0, 0).rotateZ(Math.PI / 2).translate(0.081, -0.153, 0.08), ...mat('plastik', 0.1, 0.7, 0.2)), paint(box(0.05, 0.05, 0.05, -0.1, 0, 0), ...mat('stal', 0.2)), paint(pipe([[-0.08, -0.1, 0.03], [-0.115, -0.12, 0.03], [-0.125, -0.19, 0.03]], 0.004), ...mat('guma', 0.02))] : [])]);

export class Grajkowie {
  constructor(scene, idlers, collision) {
    this.idlers = idlers; this.pool = idlers.pool; const q = new URLSearchParams(globalThis.location?.search ?? '').get('grajek'), G = (this.group = new THREE.Group()); G.name = 'grajek w mieście'; G.userData.place = 'both'; G.visible = false;
    this.los = new Losowanie(MIEJSCA, { tylko: q === null ? null : +q - 1 }); this.rep = new Repertuar(); this.miech = { value: 0.2 }; const A = accordion(this.miech); this.akordeon = wykoncz(A);
    this.rzeczy = siatka(() => still([{ kind: 'stolek', x: 0, z: 0, ang: 0 }, { kind: 'futeral', x: 1.06, z: 0.1, ang: 0 }], undefined, 0), 'stołek i futerał', 18); A.castShadow = true;
    this.moneta = noszone(siatka(moneta, 'moneta', 6)); this.moneta.children[0].castShadow = this.moneta.children[0].receiveShadow = false; this.moneta.visible = false; A.frustumCulled = this.moneta.children[0].frustumCulled = false; G.add(this.rzeczy, this.akordeon, this.moneta); scene.add(G);
    const K = KAWIARNIA, glosnik = noszone(siatka(() => glosnikG().rotateZ(-0.25).rotateY(-K.ang), 'głośnik kawiarni', 14)); glosnik.children[0].castShadow = glosnik.children[0].receiveShadow = false; glosnik.position.set(K.x, K.y, K.z); glosnik.name = 'głośnik kawiarni'; scene.add(glosnik);
    this.solids = grajkowieBryly(); for (const l of this.solids) for (const s of l) { s.off = true; collision.add(s); }
    const a = () => this.pool.add({ live: false, x: 0, y: 0, z: 0, ang: 0, rowA: 1, rowB: 1, mix: 0, shift: 0, clip: 'listen', turn: 0, nod: 0, twist: 0, eye: 0, eyeY: 0, until: 0, talk: null, play: null, dodge: null, open: 0, smile: 0, brow: 0 }); this.osoba = a(); this.sluchacz = a();
    this.muzyka = null; this.gosc = null; this.glos = 0; this.dali = new WeakSet(); this.nast = 0; this.sluchacze = new Set(); this.stoja = [];
  }
  get gra() { return this.rep.gra; }
  sluchaj(f) { this.sluchacze.add(f); return () => this.sluchacze.delete(f); } // { co: 'moneta' } albo { co: 'miejsce', gdzie }
  emit(e) { for (const f of this.sluchacze) f(e); }
  mow(id, { czas = 3 } = {}) { this.glos = this.pool.time + czas; } cisza() { this.glos = 0; }
  // Gracz może zobaczyć miejsce: blisko zawsze, dalej tylko przed kamerą i na tym samym poziomie.
  widac(m, C) { const dx = m.x - C.x, dz = m.z - C.z, d = Math.hypot(dx, dz), low = C.y < -1.2; if (low !== m.y < -1.2) return false; return d < 60 || (d < 260 && (dx * C.fx + dz * C.fz) / d > 0.35); }
  zmien(m, t) {
    this.solids.forEach((l, i) => { for (const s of l) s.off = MIEJSCA[i] !== m; }); const W = this.idlers.sim?.walkers; for (const [l, s] of this.stoja) { const i = l.indexOf(s); if (i >= 0) l.splice(i, 1); } this.stoja = [];
    this.osoba.live = this.sluchacz.live = !!m; this.group.visible = !!m; if (!m) { this.muzyka = this.gosc = null; this.emit({ co: 'miejsce', gdzie: null }); return; }
    const i = MIEJSCA.indexOf(m), seed = ((t * 0.137 + i * 0.31) % 1) * 0.98 + 0.01, w = GRAJACY[(i + Math.floor(t / 97)) % GRAJACY.length], put = (a, x, z, ang, s, opt) => { a.opis = null; a.wyglad = { ziarno: s, opt, model: opt.model }; ubierz(this.pool, a, a.wyglad); Object.assign(a, { x, y: m.y, z, ang, shift: s * 7, turn: 0, nod: 0, until: 0 }); };
    put(this.osoba, m.x, m.z, m.ang, seed, { ...w, without: ['sun', 'phones', 'bag', 'pack', 'cross', 'tote', 'backpack'] }); const [x, z] = obok(m, ...m.sluchacz); put(this.sluchacz, x, z, Math.atan2(m.z - z, m.x - x), (seed * 3.7) % 1, { woman: !w.woman, without: ['phones', 'cross', 'bag', 'tote', 'backpack', 'pack'] });
    this.rzeczy.position.set(m.x, m.y, m.z); this.rzeczy.rotation.y = -m.ang; this.rep = new Repertuar(); this.muzyka = { x: m.x + Math.cos(m.ang) * 0.3, y: m.y + 0.9, z: m.z + Math.sin(m.ang) * 0.3, pod: !!m.pod, glos: 1, rep: this.rep }; this.gosc = { osoba: this.osoba, miejsce: m, rep: this.rep, get gra() { return this.rep.gra; } }; this.kasa = null; this.nast = t + 15 + 20 * Math.random();
    // Przechodnie przystają przed grającym tak samo jak przed witryną (walkers.pause).
    if (W?.shops && m.y === 0) for (const [p, r] of [[2.1, -1.5], [2.5, 0.2], [2.1, 1.7]]) { const [sx, sz] = obok(m, p, r), a = Math.atan2(sz - m.z, sx - m.x), k = `${Math.floor(sx / 20)},${Math.floor(sz / 20)}`, s = { x: sx, z: sz, a, grajek: true }; if (!W.shops.has(k)) W.shops.set(k, []); const l = W.shops.get(k); l.push(s); this.stoja.push([l, s]); }
    this.emit({ co: 'miejsce', gdzie: m.id });
  }
  wrzuc(a, t) { this.kasa = { from: [...this.idlers.patelnia.grip(a, 1)], t }; this.dzieki = t + 0.5; this.emit({ co: 'moneta' }); }
  frame(dt, t, C) {
    const noc = worldUniforms.uNight.value > 0.5; if (C.ready && this.los.step(t, noc, (m) => this.widac(m, C))) this.zmien(this.los.gdzie, t); const m = this.los.gdzie, p = this.osoba, l = this.sluchacz; if (!m) return; for (const a of [p, l]) ubierz(this.pool, a, a.wyglad); this.rep.step(dt);
    const d = Math.hypot(C.x - m.x, C.z - m.z), on = d < 140 && Math.abs(C.y - m.y) < 40; this.group.visible = on && !this.pool.out?.(m.x, m.y, m.z) && m.y <= this.pool.roof; p.live = l.live = on; if (!on) return; this.muzyka.glos = t < this.glos ? 0.3 : 1;
    const M = graj(p, this.rep); if (!p.dodge?.view) trzymaj(p, this.akordeon, this.miech, M); this.akordeon.visible = !p.dodge?.view; gaze(p, 0.35 * Math.sin(t * 0.35 + p.shift), t - (this.dzieki ?? -9) < 1.4 ? 0.35 : 0.04, dt, 0.12);
    // Słuchacz: kiwa się do muzyki, klaszcze po utworze, czasem schyla się z monetą.
    if (!l.dodge || l.dodge.stage === 'wait') { const po = !this.rep.gra && this.rep.byl && this.rep.cisza > 8.5, daje = this.rzut && t - this.rzut < 1.6, clip = daje ? 'ulotka' : po ? 'clap' : 'listen'; if (l.clip !== clip) { l.z0 = l.clip; l.clip = clip; l.k = 0; } l.k = Math.min(1, (l.k ?? 1) + dt * 2.6); const row = (c) => rowOf(c, (c === 'ulotka' && daje ? (t - this.rzut) / 6.4 : t / CLIPS[c].dur + l.shift)); l.rowA = row(l.z0 ?? clip); l.rowB = row(clip); l.mix = l.k; const [fx, fz] = obok(m, 1.06, 0.1), w = daje ? wrap(Math.atan2(fz - l.z, fx - l.x) - l.ang) : 0; gaze(l, -w * 0.7, daje ? 0.35 : this.rep.gra ? 0.06 * Math.sin(this.rep.faza * Math.PI * 4) : 0, dt, 0.2); if (daje && !this.oddal && t - this.rzut > 0.8) { this.oddal = true; this.wrzuc(l, t); } }
    if (t > this.nast) { // moneta: ktoś z przystających albo słuchacz
      this.nast = t + 25 + 45 * Math.random(); let kto = null; for (const a of this.pool.actors) if (a.p && a.live && !this.dali.has(a.p) && Math.abs(a.y - m.y) < 0.5 && Math.hypot(a.x - m.x, a.z - m.z) < 4.2) { kto = a; break; } if (kto) { this.dali.add(kto.p); this.wrzuc(kto, t); } else { this.rzut = t; this.oddal = false; }
    }
    const q = this.kasa, u = q ? (t - q.t) / 0.45 : 2; this.moneta.visible = u < 1; if (u < 1) { const [x, z] = obok(m, 1.06, 0.1); this.moneta.position.set(q.from[0] + (x - q.from[0]) * u, q.from[1] + (m.y + 0.1 - q.from[1]) * u * u + 0.3 * u * (1 - u), q.from[2] + (z - q.from[2]) * u); this.moneta.rotation.set(u * 14, 0, 0); }
  }
}
export { SLYCHAC };
