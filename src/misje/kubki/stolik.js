// Stolik z kartonów, trzy metalowe kubki i czerwona kulka. Położenia liczy zasady.js, tu są siatki, dłonie Waldka i znak wybranego kubka.
// Kubki, kulka i karton to proste bryły obrotowe i pudełka z naszych materiałów; gotowego kompletu na wolnej licencji nie było (docs/misje.md).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, propMaterial } from '../../world/parts.js';
import { made, mat, okryj, ruchomy } from '../../world/przedmioty.js';
import { palm } from '../../people/clips.js';
import { STOLIK, DNO, BLAT, zeStolika } from './miejsce.js';
import { ODSTEP } from './zasady.js';

export const WYS = 0.112, KULKA = 0.019;
const V2 = (l) => l.map((p) => new THREE.Vector2(...p)), col = (g, h) => paint(g, ...new THREE.Color(h).toArray());
// Obrócony kubek: dno na górze, szerszy brzeg z wywinięciem na blacie, ściana ma grubość, więc po przechyleniu widać środek.
const PROFIL = [[0.0005, WYS - 0.003], [0.029, WYS - 0.003], [0.0315, WYS], [0.0335, WYS - 0.004], [0.0375, WYS * 0.55], [0.0415, 0.007], [0.0445, 0.005], [0.0448, 0.002], [0.043, 0], [0.0398, 0.003], [0.036, WYS * 0.55], [0.0315, WYS - 0.008], [0.0005, WYS - 0.008]].reverse();

function napis() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#b98f5e'; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(80,50,20,${0.02 + 0.03 * Math.abs(Math.sin(i * 7))})`; g.fillRect(0, (i * 7.4) % 512, 1024, 2); }
  g.textAlign = 'center'; g.fillStyle = '#1d1a17'; g.font = '800 118px "Marker Felt", "Chalkboard SE", "Comic Sans MS", cursive'; g.save(); g.translate(512, 210); g.rotate(-0.025); g.fillText('GDZIE KULKA?', 0, 0); g.restore(); g.fillStyle = '#b3261e'; g.font = '700 76px "Marker Felt", "Chalkboard SE", "Comic Sans MS", cursive'; g.save(); g.translate(512, 350); g.rotate(0.015); g.fillText('trafiasz: x2', 0, 0); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export class Stolik {
  constructor() {
    const R = (this.root = new THREE.Group()); R.name = 'trzy kubki'; R.position.set(STOLIK.x, DNO, STOLIK.z); R.rotation.y = -STOLIK.a; // osie: x = f, z = r
    const karton = [col(box(0.4, 0.44, 0.62, 0, 0.22, 0), '#a97f50'), col(box(0.43, 0.38, 0.66, 0, 0.63, 0), '#b98f5e'), col(box(0.435, 0.004, 0.09, 0, 0.822, 0), '#d8c49a'), col(box(0.05, 0.003, 0.62, 0.203, 0.24, 0), '#d8c49a')].map((g) => made('papier', g)), sukno = made('plotno', col(box(0.46, 0.036, 0.72, 0, BLAT - 0.018, 0), '#1f5a3f'));
    const s = new THREE.Mesh(mergeGeometries([...karton, sukno].map((g) => (g.index ? g.toNonIndexed() : g))), propMaterial); s.castShadow = s.receiveShadow = true; s.name = 'stolik z kartonów'; R.add(s);
    const n = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3).rotateY(Math.PI / 2), new THREE.MeshLambertMaterial({ map: napis() })); n.position.set(0.217, 0.64, 0); n.receiveShadow = true; R.add(n);
    const g = new THREE.LatheGeometry(V2(PROFIL), 40), m = ruchomy('kubki', { side: THREE.DoubleSide }); okryj(g, ...mat('stal', 0x868d93)); this.kubki = [0, 1, 2].map((i) => { const k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = true; k.name = `kubek ${i}`; k.rotation.order = 'YXZ'; R.add(k); return k; });
    this.kulka = new THREE.Mesh(new THREE.SphereGeometry(KULKA, 24, 16), new THREE.MeshPhongMaterial({ color: '#d3121a', specular: '#552222', shininess: 30 })); this.kulka.castShadow = true; R.add(this.kulka);
    this.znak = new THREE.Mesh(new THREE.RingGeometry(0.052, 0.063, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd60a', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false })); this.znak.position.y = BLAT + 0.002; this.znak.visible = false; R.add(this.znak);
    this.wyzej = [0, 0, 0]; this.podnies = [0, 0, 0]; /* cel uniesienia kubka 0–1 */ this.odkryta = false; this.gdzie = null; this.promien = new THREE.Raycaster(); this.dlonie = [this.wolna(-1), this.wolna(1)]; this.zlapane = [null, null];
  }
  wolna(s) { return [-0.17, BLAT + 0.035, s * 0.27]; }
  // Rysuje stan z Rozdanie.poloz(). `kto`: Rozdanie, z którego biorą się numery kubków.
  krok(dt, R) {
    const { kubki, kulka } = R.poloz(); kubki.forEach((q, i) => { this.wyzej[i] += (this.podnies[i] - this.wyzej[i]) * (1 - Math.exp(-dt * 11)); const u = this.wyzej[i], K = this.kubki[i]; K.position.set(q.f - 0.07 * u, BLAT + q.y + 0.15 * u, q.r); K.rotation.set(0, 0, 0.5 * u - q.pochyl); });
    const B = this.kulka, g = this.gdzie; B.visible = g ? true : kulka.widac || (this.odkryta && R.kulka !== null); if (g) B.position.set(g.f, BLAT + KULKA, g.r); else B.position.set(kulka.f, BLAT + KULKA + kulka.y, kulka.r); B.scale.setScalar(1 - 0.25 * kulka.reka); this.rece(dt, R, kubki, kulka);
  }
  // Dłoń trzyma kubek, który przesuwa, a między ruchami wraca nad blat. Przy podnoszeniu trzyma podniesiony.
  rece(dt, R, kubki, kulka) {
    const K = R.koniec || !R.ruszyl ? null : R.krokT, nad = (i) => [this.kubki[i].position.x - 0.005, this.kubki[i].position.y + WYS, this.kubki[i].position.z]; let cel = [this.wolna(-1), this.wolna(1)], trzyma = [false, false];
    if (K && K !== this.krokR) { this.krokR = K; const l = K.b === undefined ? (K.a === undefined ? [] : [K.a]) : [K.a, K.b].sort((a, b) => kubki[a].r - kubki[b].r); this.zlapane = l.length === 2 ? l : l.length ? (kubki[l[0]].r > 0.01 ? [null, l[0]] : [l[0], null]) : [null, null]; } // [ręka od strony −r, ręka od strony +r]
    if (K) this.zlapane.forEach((i, s) => { if (i === null || i === undefined) return; cel[s] = nad(i); trzyma[s] = true; });
    if (K?.typ === 'dlon') { const s = this.zlapane[0] === null ? 0 : 1; if (R.w / K.czas > 0.12) cel[s] = [kulka.f - 0.05, BLAT + KULKA + kulka.y + 0.03, kulka.r]; } // palce schodzą z kubka i zbierają kulkę zza niego
    this.podnies.forEach((u, i) => { if (u > 0.5) { const s = kubki[i].r > 0.01 ? 1 : 0; cel[s] = nad(i); trzyma[s] = true; } });
    this.dlonie.forEach((d, s) => { const v = 1 - Math.exp(-dt * (trzyma[s] ? 30 : 13)); for (let n = 0; n < 3; n++) d[n] += (cel[s][n] - d[n]) * v; }); this.trzyma = trzyma;
  }
  swiat([f, y, r]) { const [x, z] = zeStolika(f, r); return [x, DNO + y, z]; }
  // Kubek pod kursorem myszy: miejsce 0–2 albo −1.
  wskaz(x, y, kamera, R) { this.promien.setFromCamera({ x, y }, kamera); const l = this.promien.intersectObjects(this.kubki, false)[0]; return l ? R.miejsca[this.kubki.indexOf(l.object)] : -1; }
  zaznacz(miejsce) { this.znak.visible = miejsce !== null; if (miejsce !== null) this.znak.position.z = (1 - miejsce) * ODSTEP; }
}

// Waldek pochylony nad stolikiem: dłonie idą za kubkami. p: jego Postac, S: Stolik.
export function tasuje(t, p, S) {
  const reka = (d, s) => { const q = p.lokal(S.swiat(d)); return { to: [q[0] - 0.075, q[1] + 0.075, q[2] + s * 0.012], pole: [-0.55, -0.45, s * 0.9], handM: palm(s, [0.78, -0.62, -s * 0.12], [-0.15, -0.95, 0]) }; }, a = 0.5 + 0.5 * Math.sin(t * 1.4), bok = (S.dlonie[0][2] + S.dlonie[1][2]) * 0.35;
  return { hip: [-0.05, 0.895 - 0.004 * a, 0.02 * Math.sin(t * 0.7)], pelvis: [0, 0.17, 0], spine: [-bok, 0.17 + 0.01 * a, 0], chest: [-bok, 0.12, 0], head: [0, 0, 0], footL: { p: [0.03, 0.085, -0.13], yaw: 0.15, pitch: 0 }, footR: { p: [-0.08, 0.085, 0.13], yaw: -0.2, pitch: 0 }, armL: reka(S.dlonie[0], -1), armR: reka(S.dlonie[1], 1) };
}
