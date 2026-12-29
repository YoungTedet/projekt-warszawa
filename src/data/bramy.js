// Otwarte bramy: przejścia pod budynkami, które OSM zna jako tunnel=building_passage. Bez three.js, bo korzystają z tego też kolizje i testery.
// openGates() dopisuje do bryły b.gaps = [{ i, a, b, h }] i b.gate (krawędź pierwszego pierścienia, odcinek w metrach od jej początku, wysokość prześwitu)
// i b.gate = [indeks wlotu, indeks wylotu]. buildings.js nie rysuje tam ściany, collision.js dzieli bryłę (splitGate), wnętrze buduje world/bramy.js.
// g – id bryły, line – oś przejścia od ulicy do podwórka (OSM, czasem przesunięta, żeby wlot nie wypadł na narożniku), w szerokość, h wysokość; reszta to wystrój.
export const GATES = [
  { id: 'w1537328018', g: 'w29021451', line: [473.7, -31.0, 469.5, -42.5], w: 3.0, h: 3.5, look: 'belki', wall: 0xe4e1d8, trim: 0x3a3029, dado: 0x8a8578, arch: 0.34, cases: 2, boxes: 12, ad: 'Chmielna|30' }, // Chmielna 30
  { id: 'w1537328012', g: 'w29021449', line: [490.5, -36.6, 486.8, -48.3], w: 2.9, h: 3.5, look: 'łuk', wall: 0xcfc4ac, trim: 0xb59a5e, dado: 0x6f7a62, arch: 0.5, cases: 1, boxes: 16, ad: 'Chmielna|28' }, // Chmielna 28
  { id: 'w832246635', g: 'w29021440', line: [547.0, -54.0, 542.5, -67.0], w: 3.4, h: 3.6, look: 'krata', wall: 0xd6cba6, trim: 0x9c9484, dado: 0x6d6f66, arch: 0.5, cases: 0, boxes: 16, ad: 'Chmielna|24' }, // Chmielna 24
  { id: 'w472427007', g: 'w983125346', line: [-240.0, -298.2, -251.2, -294.2], w: 3.6, h: 3.9, look: 'płaska', wall: 0xc4beb0, trim: 0x77736a, dado: 0xa09b8e, arch: 0, cases: 0, boxes: 0, ad: 'Emilii Plater|36' }, // Emilii Plater 36
];
const pts = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };

// Usuwa prawie współliniowe wierzchołki, które wypadłyby w świetle bramy. Pilnuje, żeby litery ścian (f) i przedziały (w) zostały przy swoich krawędziach.
function smooth(b, [x0, z0], [dx, dz], hw, end) {
  for (let guard = 0; guard < 24; guard++) {
    const P = pts(b.r[0]), n = P.length, k = P.findIndex((p, i) => {
      const s = (p[0] - x0) * dx + (p[1] - z0) * dz, t = -(p[0] - x0) * dz + (p[1] - z0) * dx; if (Math.abs(t) > hw || Math.abs(s - end) > 1.6) return false;
      const a = P[(i + n - 1) % n], c = P[(i + 1) % n], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return Math.abs((p[0] - a[0]) * (c[1] - a[1]) - (p[1] - a[1]) * (c[0] - a[0])) / L < 0.45;
    });
    if (k < 0 || n < 5) return;
    b.r = [[...b.r[0].slice(0, 2 * k), ...b.r[0].slice(2 * k + 2)], ...b.r.slice(1)]; if (b.f) b.f = b.f.slice(0, k) + b.f.slice(k + 1);
    if (b.w) { const w = {}; for (const [q, v] of Object.entries(b.w)) { const [ri, i] = q.split(':').map(Number); if (ri || i !== k) w[ri || i < k ? q : `0:${i - 1}`] = v; } b.w = w; }
  }
}

export function openGates(city) {
  const all = new Map(); for (const t of Object.values(city.tiles)) for (const b of t.buildings) all.set(b.id, b);
  for (const G of GATES) {
    const b = all.get(G.g); if (!b || b.gaps || b.r.length > 1 || b.y0 > 0) continue;
    const [x0, z0, x1, z1] = G.line, L = Math.hypot(x1 - x0, z1 - z0), d = [(x1 - x0) / L, (z1 - z0) / L], hw = G.w / 2;
    smooth(b, [x0, z0], d, hw + 0.25, 0); smooth(b, [x0, z0], d, hw + 0.25, L);
    // Oś przecina obrys: szukamy krawędzi, przez którą oba brzegi przejścia wychodzą na zewnątrz przy wlocie i przy wylocie.
    const P = pts(b.r[0]), cut = (end) => {
      let best = null;
      P.forEach((p, i) => {
        const q = P[(i + 1) % P.length], ex = q[0] - p[0], ez = q[1] - p[1], E = Math.hypot(ex, ez), den = ex * d[1] - ez * d[0]; if (E < G.w + 0.3 || Math.abs(den) < 0.3 * E) return;
        const hit = (o) => { const ox = x0 - d[1] * o, oz = z0 + d[0] * o, t = ((ox - p[0]) * d[1] - (oz - p[1]) * d[0]) / den; return { t: t * E, s: (p[0] + ex * t - ox) * d[0] + (p[1] + ez * t - oz) * d[1] }; };
        const u = hit(-hw), v = hit(hw), a = Math.min(u.t, v.t), c = Math.max(u.t, v.t), off = Math.abs((u.s + v.s) / 2 - end); if (a < 0.05 || c > E - 0.05 || off > 2.5) return;
        if (!best || off < best.off) best = { i, a, b: c, h: G.h, off, p, ex: ex / E, ez: ez / E };
      });
      return best;
    };
    const A = cut(0), B = cut(L); if (!A || !B || A.i === B.i) continue;
    b.gaps = [A, B]; b.gate = G; G.ends = [A, B].map((q) => ({ p: [q.p[0] + q.ex * q.a, q.p[1] + q.ez * q.a], q: [q.p[0] + q.ex * q.b, q.p[1] + q.ez * q.b] })); G.top = b.y1 / 100;
    if (b.sh) { const sh = []; for (let i = 0; i < b.sh.length; i += 4) { const x = b.sh[i] / 100, z = b.sh[i + 1] / 100, s = (x - x0) * d[0] + (z - z0) * d[1], t = Math.abs(-(x - x0) * d[1] + (z - z0) * d[0]); if (t > hw + 1.75 || s < -2 || s > L + 2) sh.push(...b.sh.slice(i, i + 4)); } b.sh = sh; } // lokal nie może stać w bramie
  }
}

// Bryła z bramą dla kolizji: dwie części poniżej prześwitu i całość powyżej.
export function splitGate(b, ring) {
  const [A, B] = b.gaps[0].i < b.gaps[1].i ? b.gaps : [b.gaps[1], b.gaps[0]], n = ring.length, at = (g, t) => [g.p[0] + g.ex * t, g.p[1] + g.ez * t], h = A.h, top = (b.y1 - (b.rh || 0)) / 100;
  const one = [at(A, A.b), ...ring.slice(A.i + 1, B.i + 1), at(B, B.a)], two = [at(B, B.b), ...ring.slice(B.i + 1, n), ...ring.slice(0, A.i + 1), at(A, A.a)];
  return [{ id: `${b.id}/a`, rings: [one], y0: 0, y1: h }, { id: `${b.id}/b`, rings: [two], y0: 0, y1: h }, { id: b.id, rings: [ring], y0: h, y1: top }];
}
