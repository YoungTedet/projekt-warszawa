// Falisty dach Złotych Tarasów: powłoka z trójkątnych szyb, rozwinięta od środka do krawędzi, plus wejścia, daszek nad witrynami i zwieńczenie rotundy.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tarasyMaterial } from './tarasy-dach.js';
import { szyldy } from './tarasy-szyldy.js';
import { ATRIUM, roofTarget, edgeHeights } from '../zlote-tarasy.js';
import { paint } from '../../world/parts.js';
import { mat, made } from '../../world/przedmioty.js';

const STEPS = 46;
export default function zloteTarasy({ propMaterial, lampMaterial, worldUniforms }) {
  if (!ATRIUM.outline) return [];
  // Uskoki obrysu na froncie to wiatrołapy: szkło je omija, a drzwi stają dokładnie w nich. [x, z, x, z] końce ściany z drzwiami.
  const DOORS = [[-183.9, 214.6, -185.4, 216.4], [-188.4, 219, -190.3, 220.1], [-194, 221.5, -197.7, 223.1], [-204.5, 227.8, -208.8, 232.1]];
  const jog = [...DOORS.slice(0, 3).flatMap(([a, b, c, d]) => [[a, b], [c, d]]), [-208.8, 232.1]];
  const ring = ATRIUM.outline.filter(([x, z]) => !jog.some((j) => Math.hypot(j[0] - x, j[1] - z) < 0.4));
  const hb = edgeHeights(ring), [cx, cz] = ATRIUM.center, n = ring.length;
  // Promienie ze środka: przez wszystkie wierzchołki obrysu i co ok. 1,2 m pomiędzy nimi.
  const rays = [];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(L / 1.6));
    for (let k = 0; k < m; k++) { const t = k / m; rays.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, hb[i] + (hb[(i + 1) % n] - hb[i]) * t]); }
  });
  const P = [], net = [], tris = [], mb = { i: tris, vert: (p, a, b) => { P.push(...p); net.push(a, b); return P.length / 3 - 1; }, tri: (a, b, c) => tris.push(a, b, c) };
  const O = mb.vert([cx, roofTarget(cx, cz), cz], 0, 0), idx = [];
  for (const [x, z, h0] of rays) {
    const dx = x - cx, dz = z - cz, R = Math.hypot(dx, dz), ux = dx / R, uz = dz / R, W = h0 < 8 ? 15 : 9 + h0 * 0.1, col = [O];
    let arc = 0, pr = 0, py = roofTarget(cx, cz);
    for (let k = 1; k <= STEPS; k++) {
      const s = k / STEPS, r = R * (1 - (1 - s) ** 1.9) , d = R - r, px = cx + ux * r, pz = cz + uz * r, t = Math.min(1, d / W);
      const y = h0 + (roofTarget(px, pz) - h0) * Math.sqrt(Math.max(0, 1 - (1 - t) ** 2)) ;
      arc += Math.hypot(r - pr, y - py); pr = r; py = y;
      col.push(mb.vert([px, y, pz], ux * arc, uz * arc));
    }
    idx.push(col);
  }
  idx.forEach((a, i) => { const b = idx[(i + 1) % idx.length]; for (let k = 0; k < STEPS; k++) { if (k) mb.tri(a[k], b[k], b[k + 1]); mb.tri(a[k], b[k + 1], a[k + 1]); } });
  const [p0, p1, p2] = mb.i.slice(0, 3).map((i) => P.slice(i * 3, i * 3 + 3));
  if ((p1[2] - p0[2]) * (p2[0] - p0[0]) - (p1[0] - p0[0]) * (p2[2] - p0[2]) < 0) for (let i = 0; i < mb.i.length; i += 3) [mb.i[i + 1], mb.i[i + 2]] = [mb.i[i + 2], mb.i[i + 1]];
  const skin = new THREE.BufferGeometry(); skin.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); skin.setAttribute('aNet', new THREE.Float32BufferAttribute(net, 2)); skin.setIndex(tris); skin.computeVertexNormals(); skin.computeBoundingSphere();
  const roof = new THREE.Mesh(skin, tarasyMaterial()); roof.name = 'dach Złotych Tarasów'; roof.castShadow = roof.receiveShadow = true; roof.renderOrder = -0.5;

  const parts = [], glow = [];
  const place = (g, x, y, z, a) => g.rotateY(-a).translate(x, y, z), bx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  // Rynna i stalowa rura na krawędzi szkła.
  for (let i = 0; i < rays.length; i++) {
    const [ax, az, ay] = rays[i], [qx, qz, qy] = rays[(i + 1) % rays.length], L = Math.hypot(qx - ax, qz - az, qy - ay);
    if (L < 0.05) continue;
    const g = new THREE.CylinderGeometry(0.17, 0.17, L + 0.05, 5, 1, true).rotateX(Math.PI / 2); g.lookAt(new THREE.Vector3(qx - ax, qy - ay, qz - az));
    parts.push(paint(g.translate((ax + qx) / 2, (ay + qy) / 2 + 0.18, (az + qz) / 2), 0.60, 0.62, 0.63));
  }
  // Wejścia: ciemne wiatrołapy ze stalową ramą i szklanym daszkiem.
  for (const [xa, za, xb, zb] of DOORS) {
    const a = Math.atan2(zb - za, xb - xa), w = Math.max(3.2, Math.hypot(xb - xa, zb - za)), big = w > 5, sx = -Math.sin(a), sz = Math.cos(a), mx = (xa + xb) / 2, mz = (za + zb) / 2;
    const out = (mx + sx - cx) ** 2 + (mz + sz - cz) ** 2 > (mx - cx) ** 2 + (mz - cz) ** 2 ? 1 : -1, x = mx - sx * out * 0.4, z = mz - sz * out * 0.4;
    const add = (g, ...k) => parts.push(paint(place(g, x, 0, z, a), ...k));
    add(bx(w, 3.0, 1.6, 0, 1.5, -0.35 * out), ...mat('lakier', 0.05, 0.065, 0.075));
    for (const u of [-w / 2, -w / 6, w / 6, w / 2]) add(bx(0.12, 3.1, 0.14, u, 1.55, 0.5 * out), 0.56, 0.58, 0.6);
    for (const y of [2.35, 3.06]) add(bx(w, 0.12, 0.14, 0, y, 0.5 * out), 0.56, 0.58, 0.6);
    add(bx(w + 1.2, 0.1, big ? 4 : 2.6, 0, 3.5, (big ? 0.6 : 0.3) * out), 0.42, 0.54, 0.53);
    add(bx(w + 1.3, 0.18, 0.1, 0, 3.46, (big ? 2.6 : 1.6) * out), 0.5, 0.52, 0.53);
    glow.push(paint(place(bx(w - 0.4, 0.05, 0.1, 0, 3.2, 0.9 * out), x, 0, z, a), 3, 2.8, 2.4));
  }
  // Szklany daszek na wspornikach wzdłuż witryn od strony placu (obrys podium OSM w238317273).
  const shop = [[-133.5, 214.8], [-142, 216], [-151, 216.3], [-159, 214.2], [-167, 211.2], [-171, 209.2], [-177, 205.2]];
  for (let i = 0; i < shop.length - 1; i++) {
    const [ax, az] = shop[i], [qx, qz] = shop[i + 1], L = Math.hypot(qx - ax, qz - az), a = Math.atan2(qz - az, qx - ax), mx = (ax + qx) / 2, mz = (az + qz) / 2, s = Math.cos(a) < 0 ? -1 : 1;
    parts.push(paint(place(new THREE.BoxGeometry(L + 0.3, 0.07, 2.6).rotateX(0.10 * s).translate(0, 4.62, 1.35 * s), mx, 0, mz, a), 0.40, 0.52, 0.51));
    parts.push(paint(place(bx(L + 0.3, 0.16, 0.12, 0, 4.5, 2.62 * s), mx, 0, mz, a), 0.55, 0.57, 0.58));
    for (let k = 0, m = Math.max(1, Math.round(L / 2.4)); k < m; k++) parts.push(paint(place(new THREE.BoxGeometry(0.09, 0.16, 2.6).translate(-L / 2 + ((k + 0.5) * L) / m, 4.72, 1.35 * s), mx, 0, mz, a), 0.55, 0.57, 0.58));
    glow.push(paint(place(bx(L * 0.8, 0.04, 0.12, 0, 4.4, 0.8 * s), mx, 0, mz, a), 3, 2.8, 2.4));
  }
  // Rotunda: biały pierścień z promienistymi żebrami i ciemny szklany środek.
  const rx = -232, rz = 234.2, R = 13.4;
  parts.push(paint(new THREE.CylinderGeometry(R, R, 0.7, 48, 1, true).translate(rx, 30.3, rz), ...mat('tynk', 0.80, 0.81, 0.80)));
  parts.push(paint(new THREE.RingGeometry(6.2, R, 48, 1).rotateX(-Math.PI / 2).translate(rx, 30.65, rz), ...mat('tynk', 0.84, 0.85, 0.83)));
  parts.push(paint(new THREE.SphereGeometry(9.2, 32, 6, 0, Math.PI * 2, 0, Math.asin(6.25 / 9.2)).translate(rx, 30.65 - Math.sqrt(9.2 ** 2 - 6.25 ** 2), rz), 0.06, 0.10, 0.14));
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; parts.push(paint(new THREE.BoxGeometry(R - 6.2, 0.05, 0.09).translate((R + 6.2) / 2, 30.7, 0).rotateY(a).translate(rx, 0, rz), 0.5)); }
  for (const r of [8.5, 11]) parts.push(paint(new THREE.TorusGeometry(r, 0.05, 3, 48).rotateX(Math.PI / 2).translate(rx, 30.7, rz), 0.5));
  const props = new THREE.Mesh(made('stal', mergeGeometries(parts)), propMaterial); props.castShadow = props.receiveShadow = true;
  return [roof, props, new THREE.Mesh(mergeGeometries(glow), lampMaterial), ...szyldy({ propMaterial, worldUniforms })];
}
