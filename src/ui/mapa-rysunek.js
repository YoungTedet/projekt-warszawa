// Rysunek mapy miasta na płótnie: teren, ulice, budynki z cieniami i drzewa z city.json oraz otoczenie z far.bin. Bez three.js.
// Wszystko składa się raz w obiekty Path2D (metry), więc ten sam rysunek służy obrazowi z zapasem i wyostrzeniu widoku po zatrzymaniu.
import { unpack } from '../data/load.js';
import { FAR, KINDS } from '../../config/far.js';
export const KOLORY = {
  dzien: { tlo: '#e9e2d5', plac: '#f3eee3', parking: '#dcd5c7', trawa: '#c5d3a5', boisko: '#d9c49b', woda: '#9fc7d9', alejka: '#f6f1e6', brzeg: '#cfc5b3', droga: '#ffffff', glowna: '#fff6df', szyna: '#b3a896', cien: '#5b3d3340', dom: ['#d8ccb8', '#e0d5c3', '#e9e0d1', '#f3ede2'], obrys: '#b9a98f', wazny: '#cf8f55', waznyObrys: '#a5642f', drzewo: '#9fb87c', drzewoCien: '#5f6f4055', las: '#b9cb98', dal: '#e9e2d5b0', granica: '#b5462f', napis: '#5a4d3f', halo: '#fbf7eecc', plama: '#7a6a58', ulica: '#6d5f50' },
  noc: { tlo: '#141a27', plac: '#1a2130', parking: '#171d2a', trawa: '#18281f', boisko: '#26261f', woda: '#0f3044', alejka: '#222a3b', brzeg: '#0c101a', droga: '#38435c', glowna: '#5d5340', szyna: '#3a4257', cien: '#04060d8c', dom: ['#202839', '#273045', '#2f3a53', '#3a4766'], obrys: '#46536f', wazny: '#d9a24e', waznyObrys: '#ffd48a', drzewo: '#21392b', drzewoCien: '#00000059', las: '#16261d', dal: '#141a27b0', granica: '#ff8f6b', napis: '#d9dfec', halo: '#0d121dd0', plama: '#8f9bb5', ulica: '#a9b4cc' },
};
const CIEN = [0.26, 0.20], NAJ = 62; // cień: metry na metr wysokości (na południowy wschód), najwyżej tyle metrów wysokości
const obrys = (P, pts) => { pts.forEach(([x, z], i) => (i ? P.lineTo(x, z) : P.moveTo(x, z))); P.closePath(); };
const linia = (P, pts) => pts.forEach(([x, z], i) => (i ? P.lineTo(x, z) : P.moveTo(x, z)));
const kubelek = (M, k) => M.get(k) ?? M.set(k, new Path2D()).get(k);

// Płótno o `k` pikselach na metr; w osobnym wątku rysuje procesor, żeby nie zabierać karty graficznej grze.
export const POLE_DALI = [-2900, -2900, 2900, 2900];
export function plotno(C, x0, z0, x1, z1, k, rys) {
  const w = Math.round((x1 - x0) * k), h = Math.round((z1 - z0) * k), c = typeof document === 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d', typeof document === 'undefined' ? { willReadFrequently: true } : undefined);
  g.fillStyle = C.tlo; g.fillRect(0, 0, w, h); g.setTransform(k, 0, 0, k, -x0 * k, -z0 * k); rys(g, k); return { c, x: x0, z: z0, k };
}
export class Rysunek {
  constructor(city, wazne) { Object.assign(this, { city, wazne, gotowy: false, B: city.bounds }); this.A = {}; this.alejki = new Map(); this.ulice = new Map(); this.glowne = new Map(); this.szyny = new Path2D(); this.cienie = new Path2D(); this.domy = [0, 1, 2, 3].map(() => new Path2D()); this.znane = new Path2D(); this.drzewa = new Path2D(); this.drzewaCien = new Path2D(); }
  // Generator: każdy krok trwa ułamek klatki, więc mapa składa się w tle.
  *kroki() {
    for (const t of Object.values(this.city.tiles)) {
      for (const a of t.areas) { const P = (this.A[a.k] ??= new Path2D()); a.r.forEach((r) => obrys(P, unpack(r))); }
      for (const p of t.paths) linia(kubelek(this.alejki, Math.max(1.4, Math.round(p.w / 50) / 2)), unpack(p.p));
      for (const r of t.roads) linia(kubelek(!r.m && r.w >= 900 ? this.glowne : this.ulice, Math.round(r.w / 100)), unpack(r.p));
      for (const r of t.rails) linia(this.szyny, unpack(r));
      yield;
      for (const b of t.buildings) {
        if (b.k || b.y0 > 1200) continue; const h = Math.min(NAJ, b.y1 / 100), R = b.r.map(unpack), w = this.wazne.has(b.g), P = w ? this.znane : this.domy[h < 8 ? 0 : h < 18 ? 1 : h < 32 ? 2 : 3]; R.forEach((r) => obrys(P, r));
        const dx = h * CIEN[0], dz = h * CIEN[1], r = R[0]; if (h < 2.5) continue; obrys(this.cienie, r.map(([x, z]) => [x + dx, z + dz]));
        for (let i = 0; i < r.length; i++) { const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length]; if ((bx - ax) * dz - (bz - az) * dx >= 0) obrys(this.cienie, [[ax, az], [bx, bz], [bx + dx, bz + dz], [ax + dx, az + dz]]); else obrys(this.cienie, [[bx, bz], [ax, az], [ax + dx, az + dz], [bx + dx, bz + dz]]); }
      }
      yield;
      const T = t.trees; for (let i = 0; i < T.length; i += 2) { const x = T[i] / 100, z = T[i + 1] / 100, r = 2.3 + ((i * 7) % 5) * 0.28; this.drzewa.moveTo(x + r, z); this.drzewa.arc(x, z, r, 0, 7); this.drzewaCien.moveTo(x + 1.5 + r, z + 1.2); this.drzewaCien.arc(x + 1.5, z + 1.2, r, 0, 7); }
      yield;
    }
    this.gotowy = true;
  }
  // Rysuje miasto na płótnie, którego układ jest już ustawiony na metry. k = piksele na metr (od niego zależą najcieńsze linie).
  miasto(g, C, k) {
    const { minX, minZ, maxX, maxZ } = this.B; g.save(); g.beginPath(); g.rect(minX, minZ, maxX - minX, maxZ - minZ); g.clip(); g.fillStyle = C.tlo; g.fillRect(minX, minZ, maxX - minX, maxZ - minZ); g.lineCap = g.lineJoin = 'round';
    for (const [a, c] of [['plaza', C.plac], ['parking', C.parking], ['grass', C.trawa], ['pitch', C.boisko], ['water', C.woda]]) if (this.A[a]) { g.fillStyle = c; g.fill(this.A[a]); }
    g.strokeStyle = C.alejka; for (const [w, P] of this.alejki) { g.lineWidth = w; g.stroke(P); }
    for (const M of [this.ulice, this.glowne]) { g.strokeStyle = C.brzeg; for (const [w, P] of M) { g.lineWidth = w + 1.6 / Math.min(1.6, k); g.stroke(P); } } for (const [M, c] of [[this.ulice, C.droga], [this.glowne, C.glowna]]) { g.strokeStyle = c; for (const [w, P] of M) { g.lineWidth = w; g.stroke(P); } }
    g.strokeStyle = C.szyna; g.lineWidth = Math.max(0.35, 0.7 / k); g.stroke(this.szyny);
    g.fillStyle = C.drzewoCien; g.fill(this.drzewaCien); g.fillStyle = C.cien; g.fill(this.cienie); g.fillStyle = C.drzewo; g.fill(this.drzewa);
    g.strokeStyle = C.obrys; g.lineWidth = Math.max(0.25, 0.6 / k); this.domy.forEach((P, i) => { g.fillStyle = C.dom[i]; g.fill(P); g.stroke(P); }); g.fillStyle = C.wazny; g.fill(this.znane); g.strokeStyle = C.waznyObrys; g.stroke(this.znane); g.restore();
  }
}

// ---------- otoczenie za granicą mapy ----------
class Czytnik { constructor(b) { this.b = b; this.i = 0; } byte() { return this.b[this.i++]; } u() { let v = 0, m = 1, c; do { c = this.b[this.i++]; v += (c & 127) * m; m *= 128; } while (c > 127); return v; } s() { const v = this.u(); return v & 1 ? -(v + 1) / 2 : v / 2; } }
// Te same dane co w src/world/far.js, tylko płasko: zieleń, woda, ulice i obrysy domów w promieniu `R` metrów.
export async function otoczenie(R = 3000, url = `${import.meta.env.BASE_URL}data/far.bin`) {
  const res = await fetch(url); if (!res.ok) return null; let buf = new Uint8Array(await res.arrayBuffer()); if (buf[0] === 0x1f && buf[1] === 0x8b) buf = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = new DataView(buf.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + n))), S = {}; let at = 4 + n; for (const [k, len] of head.streams) { S[k] = new Czytnik(buf.subarray(at, at + len)); at += len; }
  const pola = {}, drogi = new Map(), tory = new Path2D(), domy = new Path2D(), blisko = (p) => Math.abs(p[0]) < R && Math.abs(p[1]) < R;
  const kroki = function* () {
    let px = 0, pz = 0; for (let k = 0; k < head.areas; k++) { const kind = KINDS[S.area.byte()], nr = S.area.u(); for (let r = 0; r < nr; r++) { const m = S.area.u(), p = []; for (let q = 0; q < m; q++) { px += S.ax.s(); pz += S.az.s(); p.push([px / 2, pz / 2]); } obrys((pola[kind] ??= new Path2D()), p); } if (k % 60 === 59) yield; }
    for (const [i, j, nb, nr] of head.tiles) {
      const T = head.tile, ox = (i + 0.5) * T, oz = (j + 0.5) * T; px = pz = 0;
      for (let k = 0; k < nb; k++) { const f = S.kind.byte(), nrr = (S.h.u(), f & 64 && S.base.u(), (f >> 2) & 7 && S.rh.u(), S.col.byte(), S.col.byte(), f & 32 ? S.n.u() : 1); for (let r = 0; r < nrr; r++) { const m = S.n.u(), p = []; for (let q = 0; q < m; q++) { px += S.x.s(); pz += S.z.s(); p.push([ox + px / 5, oz + pz / 5]); } if (blisko(p[0])) obrys(domy, p); } if (k % 200 === 199) yield; }
      px = pz = 0; for (let k = 0; k < nr; k++) { const kind = S.road.byte(), w = S.road.u() / 4, m = S.road.u(), p = []; for (let q = 0; q < m; q++) { px += S.rx.s(); pz += S.rz.s(); p.push([ox + px / 4, oz + pz / 4]); } if (p.some(blisko)) linia(kind > 2 ? tory : kubelek(drogi, Math.max(4, Math.round(w))), p); } yield;
    }
  };
  return { kroki, obraz(g, C, k) { this.rysuj(g, C, k); g.fillStyle = C.dal; g.fillRect(POLE_DALI[0], POLE_DALI[1], POLE_DALI[2] * 2, POLE_DALI[3] * 2); }, rysuj(g, C, k) {
    g.lineCap = g.lineJoin = 'round'; for (const [a, c] of [['forest', C.las], ['park', C.trawa], ['grass', C.trawa], ['yard', C.tlo], ['pitch', C.boisko], ['plaza', C.plac], ['sand', C.boisko], ['water', C.woda]]) if (pola[a]) { g.fillStyle = c; g.fill(pola[a], 'evenodd'); }
    g.strokeStyle = C.droga; for (const [w, P] of drogi) { g.lineWidth = w; g.stroke(P); } g.strokeStyle = C.szyna; g.lineWidth = Math.max(1, 0.8 / k); g.stroke(tory); g.fillStyle = C.dom[1]; g.fill(domy);
  } };
}
export const ZASIEG = FAR.radius;

// Podpisy ulic: najdłuższe proste odcinki, co około 330 m, z kątem czytanym od lewej do prawej.
export function podpisy(city) {
  const wg = new Map(); for (const t of Object.values(city.tiles)) for (const r of t.roads) { if (!r.n || /^(Rondo|Parkingowa)/.test(r.n)) continue; const p = unpack(r.p); for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], L = Math.hypot(bx - ax, bz - az); if (L > 14) (wg.get(r.n) ?? wg.set(r.n, []).get(r.n)).push({ x: (ax + bx) / 2, z: (az + bz) / 2, L, w: r.w / 100, a: Math.atan2(bz - az, bx - ax) }); } }
  const out = []; for (const [n, l] of wg) { l.sort((a, b) => b.L - a.L); const mam = []; for (const q of l) { if (mam.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 330)) continue; let a = q.a; if (a > Math.PI / 2) a -= Math.PI; else if (a <= -Math.PI / 2) a += Math.PI; mam.push(q); out.push({ n, x: q.x, z: q.z, a, w: Math.max(...l.map((o) => o.w)) }); } }
  return out.sort((a, b) => b.w - a.w);
}
