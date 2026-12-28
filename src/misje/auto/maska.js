// Maska auta z gotowego modelu: trójkąty leżące w jej prostokącie obracają się na zawiasie przy przedniej krawędzi (jak w dużym fiacie i jego kuzynach) i odsłaniają komorę silnika.
// Bez three.js poza geometrią, więc działa dla każdej z czterech wersji modelu „lada”, które podmienia ustawienie zasięgu szczegółów.
import * as THREE from 'three';

export const MASKA = { x0: 1.0, x1: 1.93, z: 0.655, y: 0.775, zawias: [1.93, 0.8], kat: 1.12 }; // m w osiach auta: x do przodu, z w prawo; kąt otwarcia w radianach
const NAD = (P, N, v) => { let ny = 0; for (const i of v) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (x < MASKA.x0 || x > MASKA.x1 || y < MASKA.y || Math.abs(z) > MASKA.z) return false; ny += N[i * 3 + 1]; } return ny > 1.5; };
// Strzępy spodu i osprzętu, które model ma pod maską: na ich miejscu stoi nasza komora (tlo() w modele.js).
const WNETRZE = (P, i) => P[i * 3] > 1.04 && P[i * 3] < 1.87 && Math.abs(P[i * 3 + 2]) < 0.59 && P[i * 3 + 1] > 0.33 && P[i * 3 + 1] < 0.97;
// Zwraca geometrię z otwartą maską. Wierzchołki maski są powielane, bo dzieli je z błotnikami.
export function otwarta(g) {
  const ix = g.index.array, P = g.attributes.position.array, N = g.attributes.normal.array, V = P.length / 3, stary = [], maska = []; for (let i = 0; i < ix.length; i += 3) { const v = [ix[i], ix[i + 1], ix[i + 2]]; if (NAD(P, N, v)) maska.push(...v); else if (!v.some((q) => WNETRZE(P, q))) stary.push(...v); }
  const nr = new Map(), od = []; for (const i of maska) if (!nr.has(i)) { nr.set(i, V + od.length); od.push(i); }
  const o = new THREE.BufferGeometry(), c = Math.cos(MASKA.kat), s = Math.sin(MASKA.kat), [hx, hy] = MASKA.zawias;
  for (const [k, a] of Object.entries(g.attributes)) { const n = a.itemSize, w = new Float32Array((V + od.length) * n); w.set(a.array); od.forEach((i, j) => w.set(a.array.subarray(i * n, i * n + n), (V + j) * n)); o.setAttribute(k, new THREE.BufferAttribute(w, n)); }
  const p = o.attributes.position.array, n = o.attributes.normal.array; for (let i = V; i < V + od.length; i++) { const x = p[i * 3] - hx, y = p[i * 3 + 1] - hy, nx = n[i * 3], ny = n[i * 3 + 1]; p[i * 3] = hx + x * c + y * s; p[i * 3 + 1] = hy - x * s + y * c; n[i * 3] = nx * c + ny * s; n[i * 3 + 1] = -nx * s + ny * c; }
  o.setIndex(new THREE.BufferAttribute(new Uint32Array([...stary, ...maska.map((i) => nr.get(i))]), 1)); o.userData.maska = maska.length / 3; return o;
}
