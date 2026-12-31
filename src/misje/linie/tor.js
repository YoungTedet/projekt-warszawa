// Tor wyzwania w świecie gry (wybór Tadeusza): cienka linia pokazuje cały przejazd, a kropki miejsca na triki. Barwa mówi o trudności: zielona łatwe, żółta średnie, czerwona trudne (TRUD w skate/spots.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const KRYCIE = 0.25; // życzenie Tadeusza
// Tor nie leży cały czas, bo przeszkadza (życzenie Tadeusza): rozwija się od gracza do przodu, zwija za nim i na sekundę znika. Czasy w sekundach, ZASIEG = ile metrów pokazuje w trakcie jazdy.
const ROZWIJA = 1, CZEKA = 0.4, ZWIJA = 0.6, PRZERWA = 1, CYKL = ROZWIJA + CZEKA + ZWIJA + PRZERWA, ZASIEG = 40, BRZEG = 2.5;
const GRUBOSC = 0.022, KROPKA = 0.15, NAD = 0.03, { hypot } = Math;
// Żeby nic nie nakładało się dwa razy, rysuje się tylko przednia strona rurki, kropki idą pierwsze i zapisują głębię.
// Rurka o czterech bokach wzdłuż punktów: na ziemi czyta się jak kreska, a w locie jak łuk.
function kreska(p) {
  const n = p.length, V = [], I = []; for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], L = hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / L, nz = (b[0] - a[0]) / L, [x, y, z] = p[i]; V.push(x + nx * GRUBOSC, y + NAD, z + nz * GRUBOSC, x, y + NAD + GRUBOSC, z, x - nx * GRUBOSC, y + NAD, z - nz * GRUBOSC, x, y + NAD - GRUBOSC, z); if (i) for (let k = 0; k < 4; k++) { const q = (i - 1) * 4, r = i * 4, l = (k + 1) % 4; I.push(q + k, r + k, q + l, q + l, r + k, r + l); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); return g;
}
export function siatkaToru({ p, kropki }, trud, nazwa, TRUD) {
  const m = [0]; for (let i = 1; i < p.length; i++) m.push(m[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2]));
  const najblizej = (x, z) => { let k = 0, d = Infinity; p.forEach((q, i) => { const e = hypot(q[0] - x, q[2] - z); if (e < d) { d = e; k = i; } }); return m[k]; };
  const metry = (g, f) => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.setAttribute('aM', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, (_, i) => f(i)), 1)); return g; };
  const g = mergeGeometries([...kropki.map(([x, y, z]) => { const k = najblizej(x, z); return metry(new THREE.CircleGeometry(KROPKA, 20).rotateX(-Math.PI / 2).translate(x, y + NAD + GRUBOSC + 0.008, z), () => k); }), metry(kreska(p), (i) => m[i >> 2])]);
  const uOkno = { value: new THREE.Vector2(0, 0) }, mat = new THREE.MeshBasicMaterial({ color: TRUD[trud].barwa, transparent: true, opacity: KRYCIE, depthWrite: true, side: THREE.FrontSide, fog: false });
  mat.onBeforeCompile = (sh) => { sh.uniforms.uOkno = uOkno; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aM; varying float vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = aM;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vM; uniform vec2 uOkno;').replace('#include <color_fragment>', `#include <color_fragment>\nfloat okno = smoothstep(uOkno.x - ${BRZEG.toFixed(1)}, uOkno.x, vM) * (1. - smoothstep(uOkno.y - ${BRZEG.toFixed(1)}, uOkno.y, vM)); if (okno < .004) discard; diffuseColor.a *= okno;`); };
  mat.customProgramCacheKey = () => 'tor linii';
  const M = new THREE.Mesh(g, mat); M.name = `tor: ${nazwa}`; M.renderOrder = 2; M.visible = false; M.userData.tor = { uOkno, dl: m.at(-1), najblizej, t: 0, od: 0, do: m.at(-1) }; return M;
}
// Raz na klatkę dla widocznego toru. `gracz` = [x, z] w trakcie linii (rozwija się od niego), null = cały tor od startu.
export function rozwin(M, dt, gracz) {
  const T = M.userData.tor; if (!M.visible) { T.t = 0; return; } if (T.t === 0 || (T.t += dt) >= CYKL) { T.t = 1e-6; T.od = gracz ? T.najblizej(...gracz) : 0; T.do = (gracz ? Math.min(T.dl, T.od + ZASIEG) : T.dl) + BRZEG; }
  const { w, z } = okno(T.t), L = T.do - T.od; if (z >= 1) T.uOkno.value.set(1e6, -1e6); else T.uOkno.value.set(T.od + L * z, T.od + L * w);
}
// Część toru rozwinięta z przodu (w) i zwinięta od tyłu (z) w chwili t cyklu.
export const okno = (t) => { const e = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }; return { w: e(t / ROZWIJA), z: e((t - ROZWIJA - CZEKA) / ZWIJA) }; };
