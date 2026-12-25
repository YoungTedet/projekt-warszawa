// Scenka 183 przy paczkomacie: otwarta skrytka na samej górze, ciężka paczka, drzwiczki. Dane i numery kwestii: SCENKI w data/scenki.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, cyl, isFine } from '../world/parts.js';
import { mat, made } from '../world/przedmioty.js';
import { siatka, noszone } from './scenki-material.js';
import { naSwiat, gest } from '../data/scenki.js';
import { wrap } from './dog-rig.js';
import { gaze } from './crowd.js';
import { CLIPS, rowOf } from './human.js';
import { act } from './rozmowa.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (v) => v * v * (3 - 2 * v), lerp = (a, b, k) => a + (b - a) * k, LICO = 0.31;
// Z bliska: szczelina klap pod taśmą, kreski kodu i adresu na etykiecie, przetarte rogi.
const wykrojKartonu = (a, h, b, s) => { const z = -b * 0.18, l = []; for (const y of [-1, 1]) l.push(paint(box(a - 0.02, 0.001, 0.003, 0, (y * h) / 2, 0.03), s * 0.35, s * 0.24, s * 0.15), paint(box(a - 0.02, 0.001, 0.003, 0, (y * h) / 2, -0.03), s * 0.35, s * 0.24, s * 0.15));
  for (let i = 0; i < 12; i++) l.push(paint(box(0.001, h * 0.11, i % 3 ? 0.002 : 0.0038, a / 2 + 0.0022, h * 0.19, z - b * 0.13 + i * b * 0.0236), 0.03)); for (const [y, w] of [[0.09, 0.26], [0.055, 0.2], [0.02, 0.23], [-0.05, 0.12]]) l.push(paint(box(0.001, 0.004, b * w, a / 2 + 0.0022, h * y, z - b * (0.13 - w / 2)), 0.12)); return l; };
const karton = (a, h, b, s = 0.5) => made('papier', mergeGeometries([paint(box(a, h, b, 0, 0, 0), s, s * 0.72, s * 0.46), paint(box(a + 0.004, h + 0.004, 0.05, 0, 0, 0), ...mat('plastik', s * 1.25, s * 1.05, s * 0.75)), paint(box(0.004, h * 0.4, b * 0.34, a / 2, h * 0.08, -b * 0.18), 0.86, 0.86, 0.83), ...(isFine() ? wykrojKartonu(a, h, b, s) : [])])); // karton z taśmą i etykietą bez napisu

export class Paczkomat {
  constructor(scene, s) {
    this.s = s; const P = s.S.paczka, G = (this.group = new THREE.Group()), w = P.bok, h = P.wys, [p, y] = P.skrytka; G.name = 'paczkomat scenki'; G.userData.place = 'up'; G.position.set(s.S.x, s.S.y, s.S.z); G.rotation.y = -s.S.ang; // w grupie x = q, z = p
    G.add(siatka(() => made('lakier', mergeGeometries([paint(box(0.012, h, w, LICO, y, p), 0.035, 0.035, 0.04), ...[-1, 1].map((k) => paint(box(0.022, 0.014, w + 0.03, LICO, y + (k * h) / 2, p), 0.5, 0.51, 0.52)), ...[-1, 1].map((k) => paint(box(0.022, h, 0.014, LICO, y, p + (k * w) / 2), 0.5, 0.51, 0.52))])), 'skrytka')); // wnętrze jest czarną płytą: z poziomu ulicy i tak widać tylko cień
    this.drzwi = noszone(siatka(() => mergeGeometries([paint(box(0.014, h - 0.01, w - 0.01, 0, 0, w / 2), ...mat('lakier', 0.52, 0.53, 0.54)), paint(box(0.006, 0.05, 0.03, 0.009, 0, w - 0.06), ...mat('plastik', 0.15)), ...(isFine() ? [...[-1, 1].flatMap((k) => [paint(cyl(0.006, 0.006, 0.05, 12, -0.004, k * h * 0.32, 0.004), ...mat('stal', 0.45)), paint(box(0.004, 0.012, w - 0.05, -0.0085, k * (h / 2 - 0.02), w / 2), ...mat('lakier', 0.42, 0.43, 0.44))]), paint(box(0.016, 0.03, 0.012, -0.012, 0, w - 0.022), ...mat('stal', 0.5)), paint(cyl(0.005, 0.005, 0.004, 14, 0, 0, 0).rotateZ(Math.PI / 2).translate(0.013, 0, w - 0.06), ...mat('stal', 0.6))] : [])]), 'drzwiczki')); this.drzwi.position.set(LICO + 0.012, y, p - w / 2); G.add(this.drzwi);
    this.paczka = noszone(siatka(() => karton(0.3, 0.26, 0.36), 'ciężka paczka')); this.zwrot = noszone(siatka(() => karton(0.26, 0.22, 0.3, 0.42), 'paczka Bartosza')); this.zwrot.position.set(P.zwrot[0], 0.11, P.zwrot[1]); this.zwrot.rotation.y = 0.4; G.add(this.paczka, this.zwrot); scene.add(G); G.visible = false; this.reset();
  }
  reset() { this.otw = 1; /* otwiera się, zanim gracz podejdzie: paczkę na górze widać od początku */ this.max = -1; this.k = 0; this.stan = 'w'; this.od = null; }
  schowaj() { this.group.visible = false; }
  // Ruch jednej osoby: płynne przejście z tego, co robiła, do `clip`.
  ruch(a, clip, dt, t, v = 2.4) { if (a.cel !== clip) { a.rz = a.mix > 0.5 ? a.rowB : a.rowA; a.cel = clip; a.kk = 0; } a.kk = Math.min(1, a.kk + dt * v); a.rowA = a.rz; a.rowB = rowOf(clip, t / CLIPS[clip].dur + a.shift); a.mix = ease(a.kk); a.clip = clip; a.play = null; }
  idz(a, q, p, dt, v = 0.75) { const dq = q - a.q, dp = p - a.p, d = Math.hypot(dq, dp); if (d < 0.02) { a.idzie = Math.max(0, (a.idzie || 0) - dt * 4); return false; } const k = Math.min(d, v * dt); a.q += (dq / d) * k; a.p += (dp / d) * k; a.krok = (a.krok || 0) + k / ((CLIPS.old.stride ?? 0.94) * a.tall); a.idzie = Math.min(1, (a.idzie || 0) + dt * 4); return d > 0.06; }
  // Raz na klatkę. `nr` = kwestia rozmowy albo −1. Po rozmowie pozostaje najdalszy osiągnięty stan, więc paczka nie wraca do skrytki.
  graj(dt, t, nr, koniec, lektor) {
    const s = this.s, S = s.S, P = S.paczka, [ha, ba, ki] = s.osoby, G = this.group; G.visible = true; if (nr === 0 && this.max > P.oddal) this.reset(); /* rozmowa od początku */ if (nr >= 0) this.max = Math.max(this.max, nr); const n = koniec ? 99 : this.max;
    this.drzwi.rotation.y = this.otw * 1.95;
    // Gdzie kto stoi. Halina ustępuje, gdy podchodzi Bartosz.
    const cel = [n >= P.podchodzi && n < P.oddal ? P.ustapi : [S.osoby[0].q, S.osoby[0].p], n >= P.podchodzi && n < P.oddal ? P.doszedl : [S.osoby[1].q, S.osoby[1].p], [S.osoby[2].q, S.osoby[2].p]], ida = [0, 0, 0]; if (n >= P.oddal) cel[0] = [1.35, 0.35];
    s.osoby.forEach((a, i) => { if (koniec && i) return; ida[i] = this.idz(a, ...cel[i], dt); }); const wolna = Math.hypot(ha.q - ba.q, ha.p - ba.p) > 0.5;
    const niesie = n >= P.bierze && n < P.oddal && wolna, faza = !niesie ? null : n < P.trzyma && this.od === null ? 'gora' : n < P.stawia ? 'trzyma' : 'stawia'; if (niesie && this.od === null) this.od = t; const tb = this.od === null ? 0 : t - this.od;
    s.osoby.forEach((a, i) => {
      [a.x, a.z] = naSwiat(S, a.q, a.p); if (koniec && i) return; const g = nr >= 0 ? gest(S, nr, i) : null, wz = g?.[4], o = S.osoby[i];
      const face = i === 1 && n >= P.podchodzi && n < P.oddal ? Math.PI : i === 0 && n >= 4 && n < 5 ? Math.PI : i === 0 && n >= P.oddal ? Math.atan2(0.2 - a.p, 2.7 - a.q) /* rozmawia, więc odwraca się od szafy */ : Math.atan2(o.patrz[1] - a.p, o.patrz[0] - a.q); a.ang += clamp(wrap(face + S.ang - a.ang), -2.4 * dt, 2.4 * dt);
      const T = [a.turn, a.nod, a.twist];
      if (i === 1 && niesie) this.ruch(a, tb < 1.2 ? 'paczkaGora' : n < P.stawia ? 'paczkaTrzyma' : 'paczkaStawia', dt, t, 1.5); else if (koniec && !i) this.ruch(a, 'call', dt, t); /* „Ja zawsze dzwonię do syna” */ else if (ida[i]) { const c = rowOf('old', a.krok); if (a.cel !== 'krok') { a.rz = a.mix > 0.5 ? a.rowB : a.rowA; a.cel = 'krok'; a.kk = 0; } a.kk = Math.min(1, a.kk + dt * 5); a.rowA = a.rz; a.rowB = c; a.mix = a.kk; a.clip = 'listen'; a.play = null; }
      else if (g?.[3]) this.ruch(a, g[3], dt, t); else if (this.max < 0 && i === 2) this.ruch(a, 'phone', dt, t); else { if (a.cel) { a.cel = null; a.play = null; a.clip = 'listen'; } act(a, dt, t, s.osoby, { rest: 'listen', still: true }); if (!wz) { a.turn = clamp(a.turn, -1.1, 1.1); return; } }
      // Wzrok: skrytka, zwrot przy nodze albo telefon (wtedy głowę prowadzi sam ruch).
      [a.turn, a.nod, a.twist] = T; if (wz === 'telefon' || a.clip === 'phone') return gaze(a, 0, 0, dt, 0.1); const [q, p, y] = i === 1 && niesie ? [LICO, P.skrytka[0], tb < 1.2 ? P.skrytka[1] : 0.9] : wz === 'zwrot' ? [P.zwrot[0], P.zwrot[1], 0.1] : wz === 'skrytka' || niesie ? [LICO, P.skrytka[0], P.skrytka[1]] : [ha.q, ha.p, 1.5], D = Math.max(0.5, Math.hypot(q - a.q, p - a.p)); if (q === a.q && p === a.p) return gaze(a, 0, 0, dt, 0.1);
      gaze(a, -clamp(wrap(Math.atan2(p - a.p, q - a.q) + S.ang - a.ang), -1.2, 1.2), clamp(Math.atan2(1.55 * a.tall - y, D), -0.5, 0.6), dt, 0.3);
    });
    // Paczka: w skrytce, w rękach Bartosza (tak jak dłonie w ruchach paczka*), na ziemi.
    const pk = this.paczka, B = [ba.q - 0.47 * ba.tall, ba.p]; this.stan = n < P.bierze ? 'w' : niesie ? 'r' : this.od === null && !koniec ? 'w' : 'z';
    if (this.stan === 'w') { pk.visible = this.otw > 0.3; this.at = [LICO - 0.11, P.skrytka[1] - 0.015, P.skrytka[0]]; } else if (this.stan === 'r') { pk.visible = true; const x = tb < 1.2 ? lerp(LICO - 0.11, ba.q - 0.5 * ba.tall, ease(clamp((tb - 0.5) / 0.7))) : n < P.stawia ? ba.q - 0.4 * ba.tall : ba.q - 0.52 * ba.tall, y = tb < 1.2 ? P.skrytka[1] - 0.015 : n < P.stawia ? 1.1 * ba.tall : 0.3; const c = [x, y, B[1]]; const v = Math.min(1, dt * (tb < 1.2 ? 12 : 3.4)); this.at = this.at.map((q, i) => lerp(q, c[i], v)); }
    else { pk.visible = true; const c = [P.miejsce[0] - 0.45, 0.13, P.miejsce[1] + 0.5]; this.at = this.at.map((q, i) => lerp(q, c[i], Math.min(1, dt * 5))); }
    pk.position.set(...this.at); this.zwrot.visible = !koniec || (this.zwrot.visible && Math.hypot(ba.q - 1.5, ba.p + 1.15) < 0.4);
  }
}
