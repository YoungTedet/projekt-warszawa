// Cztery puszki od Jonasza: model 0,5 l narysowany w kodzie (66 × 168 mm), z etykietą zmyślonego browaru, tego samego co na skrzynkach w mieście. Gotowe puszki na wolnej licencji wymagały konta (docs/misje.md).
// Puszka stoi na murku albo jest w dłoni; łyk to generator, który prowadzi rękę postaci (postac.js: cel, siega, puszka).
import * as THREE from 'three';

const R = 0.033, H = 0.168, ease = (k) => k * k * (3 - 2 * k), W_GORE = new THREE.Vector3(0, 1, 0);
const PROFIL = [[0, 0.006], [0.02, 0.004], [0.0255, 0], [0.028, 0.002], [0.0325, 0.012], [R, 0.018], [R, 0.143], [0.0318, 0.15], [0.0275, 0.161], [0.0272, 0.1655], [0.0278, H], [0.0262, H - 0.001], [0.0255, 0.1625], [0, 0.1625]];

function etykieta() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), y = (h) => 512 * (1 - h / H), pas = (kolor, a, b) => { g.fillStyle = kolor; g.fillRect(0, y(b), 1024, y(a) - y(b)); };
  pas('#c9ccd0', 0, H); const t = g.createLinearGradient(0, y(0.146), 0, y(0.014)); t.addColorStop(0, '#1c5b43'); t.addColorStop(1, '#123a2d'); pas(t, 0.014, 0.146); pas('#e9b63a', 0.1385, 0.1405); pas('#e9b63a', 0.0195, 0.0215);
  g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [256, 768]) { // z obu stron to samo
    g.fillStyle = '#e9b63a'; const w = (a, b, h, k) => g.fillRect(x - a / 2, y(h) - k, b ?? a, k); // sylwetka Pałacu
    for (const [sz, h, k] of [[128, 0.083, 26], [92, 0.0915, 24], [54, 0.099, 62], [36, 0.119, 16], [18, 0.1245, 14]]) w(sz, sz, h, k); g.beginPath(); g.moveTo(x - 6, y(0.129)); g.lineTo(x, y(0.137)); g.lineTo(x + 6, y(0.129)); g.fill();
    g.fillStyle = '#efe5c5'; g.font = '700 30px Georgia, serif'; g.fillText('BROWAR', x, y(0.0745)); g.font = '700 46px Georgia, serif'; g.fillText('pod Pałacem', x, y(0.06), 290); g.fillStyle = '#e9b63a'; g.font = '600 24px Georgia, serif'; g.fillText('JASNE PEŁNE', x, y(0.045)); g.font = '500 19px Georgia, serif'; g.fillText('0,5 l   5,2% obj.', x, y(0.034));
  }
  g.fillStyle = '#efe5c5'; g.font = '500 17px Georgia, serif'; for (const x of [0, 512, 1024]) { g.fillText('Uwarzone w Warszawie', x, y(0.085)); g.fillText('Tylko dla dorosłych', x, y(0.075)); } const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; m.wrapS = THREE.RepeatWrapping; return m;
}

export class Piwo {
  constructor() {
    this.root = new THREE.Group(); this.root.name = 'piwo'; const g = new THREE.LatheGeometry(PROFIL.map(([r, h]) => new THREE.Vector2(r, h - H / 2)), 40), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setY(i, (P.getY(i) + H / 2) / H);
    const kluczyk = new THREE.TorusGeometry(0.0075, 0.0016, 6, 16).rotateX(Math.PI / 2).scale(1.35, 0.6, 1).translate(0.004, 0.1645 - H / 2, 0), K = kluczyk.attributes.uv; for (let i = 0; i < K.count; i++) K.setXY(i, 0.5, 0.99); this.G = [g, kluczyk]; this.M = new THREE.MeshPhongMaterial({ map: etykieta(), shininess: 70, specular: new THREE.Color(0.42, 0.42, 0.42) }); this.puszki = Array.from({ length: 4 }, (_, i) => this.puszka(i));
  }
  puszka(i) { const p = new THREE.Group(); for (const g of this.G) { const m = new THREE.Mesh(g, this.M); m.castShadow = m.receiveShadow = true; p.add(m); } p.visible = false; p.userData.kat = i * 1.7 + 0.4; this.root.add(p); return p; }
  // Stawia puszkę dnem na wysokości y. Obrót etykiety jest stały dla puszki, żeby nie skakała po odłożeniu.
  staw(i, [x, y, z]) { const p = this.puszki[i]; p.visible = true; p.position.set(x, y + H / 2, z); p.quaternion.setFromAxisAngle(W_GORE, p.userData.kat); p.userData.dom = [x, y, z]; }
  schowaj(...l) { for (const i of l.length ? l : [0, 1, 2, 3]) this.puszki[i].visible = false; }
  // Łyk z puszki i: sięga, unosi (`toast`: punkt, w którym się stukają), pije `ile` sekund i odstawia. Każde yield to klatka; `stuk` odzywa się przy stuknięciu, `lyk` przy piciu.
  *lyk(kto, i, { toast = null, ile = 1.5, stuk = () => {}, lyk = () => {} } = {}) {
    const p = this.puszki[i], [x, y, z] = p.userData.dom, stoi = [x, y + H / 2, z], os = new THREE.Vector3(), q0 = new THREE.Quaternion().setFromAxisAngle(W_GORE, p.userData.kat), q = new THREE.Quaternion(), dol = [x, y + H / 2, z]; let c = [...stoi], t = 0;
    kto.puszka = 0; kto.trzyma = false; kto.wraca = false; kto.cel = stoi; while (kto.siega < 1) kto.siega = Math.min(1, kto.siega + (yield) * 2.4); kto.trzyma = true;
    const dlon = (a) => { const s = a * 1.35; os.set(...kto.swiat([-Math.sin(s), Math.cos(s), 0])).sub(new THREE.Vector3(...kto.swiat([0, 0, 0]))).normalize(); p.quaternion.copy(q.setFromUnitVectors(W_GORE, os)).multiply(q0); kto.puszka = a; kto.cel = c; p.position.set(...c); };
    const do_ = function* (cel, czas, a0, a1, luk = 0) { const od = [...c]; for (t = 0; t < 1; ) { t = Math.min(1, t + (yield) / czas); const e = ease(t), b = typeof cel === 'function' ? cel(a0 + (a1 - a0) * e) : cel; c = od.map((v, n) => v + (b[n] - v) * e + (n === 1 ? luk * Math.sin(e * Math.PI) : 0)); dlon(a0 + (a1 - a0) * e); } };
    const przyUstach = (a) => { const s = a * 1.35, u = kto.lokal(kto.usta()); return kto.swiat([u[0] + Math.sin(s) * (H / 2 + 0.004), u[1] - Math.cos(s) * (H / 2 + 0.004), u[2]]); };
    if (toast) { yield* do_(toast, 0.75, 0, 0.1, 0.03); stuk(); for (t = 0; t < 0.35; ) { t += yield; dlon(0.1); } }
    yield* do_(przyUstach, 0.7, toast ? 0.1 : 0, 0.62); lyk(); kto.pije = 1; for (t = 0; t < ile; ) { t += yield; const a = 0.62 + 0.38 * ease(Math.min(1, t / ile)); c = przyUstach(a); dlon(a); } kto.pije = 0;
    yield* do_(dol, 0.85, 1, 0, 0.06); kto.trzyma = false; this.staw(i, p.userData.dom); while (kto.siega > 0) kto.siega = Math.max(0, kto.siega - (yield) * 2.6); kto.cel = null; kto.puszka = null;
  }
}
