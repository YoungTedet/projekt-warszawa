// Rzeczy BTN-a: kamera na piersi, woreczek z magnezją, naczynko z yerbą. Leżą na kościach postaci.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { barwa } from './scianka.js';
import { J } from '../../people/rig.js';
const bez = (l) => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g))), M4 = new THREE.Matrix4(), RZ = new THREE.Matrix4();
export class Sprzet {
  constructor(postac, grupa) {
    this.p = postac; if (!grupa) return; const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), b = (w, h, d, x, y, z, c) => barwa(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c), siatka = (l) => { const m = new THREE.Mesh(bez(l), mat); m.matrixAutoUpdate = false; m.castShadow = true; m.frustumCulled = false; grupa.add(m); return m; };
    this.kamera = siatka([b(0.012, 0.06, 0.07, -0.012, 0, 0, '#17191b'), b(0.03, 0.045, 0.062, 0.006, 0, 0, '#24272a'), barwa(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 14).rotateZ(Math.PI / 2).translate(0.026, 0.006, 0.014), '#0a0c10'), b(0.004, 0.006, 0.006, 0.022, 0.016, -0.018, '#ff2a1f'), ...[-1, 1].map((k) => barwa(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.012, 0.01, 0.028], [-0.002, 0.09, 0.052], [-0.006, 0.16, 0.078], [-0.05, 0.245, 0.1], [-0.1, 0.262, 0.092], [-0.135, 0.262, 0.07]].map(([x, y, z]) => new THREE.Vector3(x, y, z * k))), 26, 0.011, 6), '#17191b')), barwa(new THREE.TorusGeometry(0.088, 0.017, 8, 30).rotateX(Math.PI / 2).scale(1.02, 1, 1.04).rotateZ(-0.42).translate(-0.135, 0.272, 0), '#e9e2d3')]);
    this.worek = siatka([barwa(new THREE.CylinderGeometry(0.062, 0.05, 0.135, 14).translate(-0.135, 0.0, 0.03), '#e0532a'), barwa(new THREE.CylinderGeometry(0.056, 0.056, 0.012, 14).translate(-0.135, 0.07, 0.03), '#f6f4ee'), barwa(new THREE.TorusGeometry(0.06, 0.008, 6, 18).rotateX(Math.PI / 2).translate(-0.135, 0.068, 0.03), '#1d1d20')]);
    this.yerba = siatka([barwa(new THREE.SphereGeometry(0.042, 14, 10).scale(1, 1.05, 1), '#7a4a24'), barwa(new THREE.CylinderGeometry(0.034, 0.036, 0.02, 14).translate(0, 0.04, 0), '#c9ccd0'), barwa(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 6).rotateZ(0.35).translate(-0.02, 0.09, 0), '#d6d9dc')]); this.yerba.visible = false;
  }
  // Kość `i` w układzie grupy postaci razy przesunięcie w spoczynku.
  kosc(i, x, y, z) { const D = this.p.f.data, k = i * 12, s = this.p.f.a.tall || 1; M4.set(D[k], D[k + 1], D[k + 2], D[k + 3], D[k + 4], D[k + 5], D[k + 6], D[k + 7], D[k + 8], D[k + 9], D[k + 10], D[k + 11], 0, 0, 0, 1); return RZ.makeScale(s, s, s).multiply(M4).multiply(new THREE.Matrix4().makeTranslation(x, y, z)); }
  krok() { this.kamera.matrix.copy(this.kosc(2, 0.158, J.neckY - 0.2, 0)); this.worek.matrix.copy(this.kosc(0, 0, J.hipY + 0.04, 0)); if (this.yerba.visible) this.yerba.matrix.copy(this.kosc(9, 0.05, J.wristY - 0.1, 0)); }
}
// Czapka z daszkiem i plakietka: ochroniarz (granat, napis OCHRONA) i policja (granat, biały pas). Bez nich Zenon wygląda jak gość hotelu.
const napis = (t, tlo, kolor) => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d'); g.fillStyle = tlo; g.fillRect(0, 0, 256, 96); g.fillStyle = kolor; g.font = '800 46px Inter, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128, 50, 236); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x; };
const OBR = new THREE.Matrix4().makeRotationX(Math.PI); // krótkofalówka w dłoni stoi anteną do góry, gdy palce patrzą w górę
export class Mundur extends Sprzet {
  constructor(postac, grupa, { kolor = '#1b2433', pas = '#c9a33a', tekst = 'OCHRONA' } = {}) {
    super(postac, null); const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), dodaj = (g, m) => { const q = new THREE.Mesh(g, m); q.matrixAutoUpdate = false; q.castShadow = true; q.frustumCulled = false; grupa.add(q); return q; };
    const S = [1.52, 1, 1.12], glowa = (g) => g.scale(...S); this.czapka = dodaj(bez([barwa(glowa(new THREE.CylinderGeometry(0.1, 0.103, 0.044, 28)).translate(0, 0.196, 0), kolor), barwa(glowa(new THREE.SphereGeometry(0.1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2)).scale(1, 0.62, 1).translate(0, 0.217, 0), kolor), barwa(new THREE.CylinderGeometry(0.1, 0.106, 0.007, 28, 1, false, 0, Math.PI).scale(1.05, 1, 0.98).rotateZ(-0.16).translate(0.11, 0.176, 0), kolor), barwa(new THREE.BoxGeometry(0.006, 0.026, 0.07).rotateZ(0.2).translate(0.152, 0.213, 0), pas), barwa(new THREE.SphereGeometry(0.008, 8, 6).translate(0, 0.28, 0), kolor)]), mat);
    this.radio = dodaj(bez([barwa(new THREE.BoxGeometry(0.034, 0.1, 0.05).translate(0, 0, 0), '#15171a'), barwa(new THREE.CylinderGeometry(0.005, 0.005, 0.1, 6).translate(0, 0.1, 0.014), '#15171a')]), mat); this.plakietka = dodaj(new THREE.PlaneGeometry(0.1, 0.0375).rotateY(Math.PI / 2), new THREE.MeshLambertMaterial({ map: napis(tekst, kolor, '#fff') }));
  }
  widac(v) { for (const m of [this.czapka, this.radio, this.plakietka]) m.visible = v; }
  krok() { this.czapka.matrix.copy(this.kosc(3, 0.022, J.neckY + 0.012, 0)); this.radio.matrix.copy((this.p.R?.fala ?? 0) > 0.35 ? this.kosc(8, 0.03, J.wristY - 0.09, -J.shoulderZ + 0.035).multiply(OBR) : this.kosc(0, 0.06, J.hipY + 0.03, 0.2)); this.p.chwytL = (this.p.R?.fala ?? 0) > 0.35 ? 0.7 : undefined; this.plakietka.matrix.copy(this.kosc(2, 0.2, J.neckY - 0.17, 0.085)); }
}

// Sprzęt dziennikarzy: co drugi ma kamerę na ramieniu, reszta mikrofon z kostką w dłoni; na szyi plakietka.
export const PRASA = 'AEFKXYV', KOSTKI = ['#c8202f', '#1f6fd0', '#e8a21a', '#2c9a57'];
export class Prasowy extends Sprzet {
  constructor(postac, grupa, i) {
    super(postac, null); const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), dodaj = (l) => { const q = new THREE.Mesh(bez(l), mat); q.matrixAutoUpdate = false; q.castShadow = true; q.frustumCulled = false; grupa.add(q); return q; }, p = (w, h, d, x, y, z, c) => barwa(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c), w = (a, b, h, x, y, c) => barwa(new THREE.CylinderGeometry(a, b, h, 16).rotateZ(-Math.PI / 2).translate(x, y, 0), c);
    this.plakietka = dodaj([p(0.004, 0.1, 0.07, 0, 0, 0, '#f4f4f0'), p(0.006, 0.03, 0.07, 0, 0.034, 0, KOSTKI[i % 4])]);
    if (i % 2) this.kam = dodaj([p(0.3, 0.13, 0.1, 0, 0, 0, '#1d1f22'), p(0.1, 0.1, 0.085, -0.19, -0.005, 0, '#2b2e32'), w(0.042, 0.036, 0.13, 0.21, 0.005, '#121315'), w(0.05, 0.05, 0.025, 0.285, 0.005, '#24272b'), w(0.036, 0.036, 0.004, 0.299, 0.005, '#3a5f86'), p(0.05, 0.045, 0.06, 0.09, 0.02, -0.09, '#1d1f22'), p(0.16, 0.02, 0.03, 0.03, 0.095, 0, '#1d1f22'), w(0.016, 0.016, 0.19, 0.13, 0.1, '#44484d'), p(0.004, 0.01, 0.01, 0.151, 0.05, 0.035, '#ff2a1f')]);
    else this.mik = dodaj([barwa(new THREE.CylinderGeometry(0.013, 0.011, 0.17, 12), '#17181a'), barwa(new THREE.SphereGeometry(0.03, 14, 10).scale(1, 1.15, 1).translate(0, 0.115, 0), '#26282b'), p(0.055, 0.05, 0.055, 0, 0.055, 0, KOSTKI[i % 4])]);
  }
  widac() {}
  krok() { this.plakietka.matrix.copy(this.kosc(2, 0.165, J.neckY - 0.3, 0)); this.kam?.matrix.copy(this.kosc(2, 0.08, J.neckY + 0.13, 0.2)); this.mik?.matrix.copy(this.kosc(12, 0.03, J.wristY - 0.09, 0)); }
}
