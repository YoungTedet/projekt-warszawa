// Iglica Pałacu Kultury w stanie z września 2026 (źródła: docs/referencje-iglica.md).
// Od dołu: hełm z zielonej blachy, trzon, kula z miedzianych paneli, balkon, złota rura z antenami, kratowa klatka z mniejszą kulą i pięć pakietów anten.
const COPPER = 0x74a08c, SEAM = 0x5c8573, DARKC = 0x40382f, RUST = 0x8c5a2e, GOLD = 0xd9b13c, PALE = 0xe3cc7c, CREAM = 0xeadfae, STEEL = 0x8f979c, BLACK = 0x24221f;
const TAU = Math.PI * 2;

export function iglica(c, U, V) {
  const at = (r, t, y) => [U + Math.cos(t) * r, y, V + Math.sin(t) * r];
  const ringBar = (r, y, n, w, col, off = 0) => { for (let i = 0; i < n; i++) c.bar(at(r, off + (i / n) * TAU, y), at(r, off + ((i + 1) / n) * TAU, y), w, col); };

  // Hełm: wklęsły ostrosłup czworoboczny z rąbkami i narożnymi grzebieniami.
  const H = [[5.9, 176.2], [5.5, 176.9], [4.1, 178.3], [3.1, 180], [2.45, 182], [2.05, 184], [1.9, 184.9]];
  for (let i = 1; i < H.length; i++) {
    const [r0, y0] = H[i - 1], [r1, y1] = H[i];
    c.taper(U, V, r0, r1, y0, y1, i % 2 ? COPPER : 0x7ba693);
    for (const a of [-1, 1]) for (const b of [-1, 1]) c.bar([U + a * r0, y0, V + b * r0], [U + a * r1, y1, V + b * r1], 0.22, SEAM);
    for (const t of [-0.5, 0, 0.5]) for (const s of [-1, 1]) { c.bar([U + t * r0, y0, V + s * r0], [U + t * r1, y1, V + s * r1], 0.08, SEAM); c.bar([U + s * r0, y0, V + t * r0], [U + s * r1, y1, V + t * r1], 0.08, SEAM); }
  }
  for (const [y, r] of [[184.9, 2.25], [186.1, 1.9]]) c.lathe(U, V, [[r * 0.7, y - 0.25], [r, y], [r, y + 0.3], [r * 0.7, y + 0.5]], 20, RUST);
  c.lathe(U, V, [[1.75, 184.9], [1.5, 185.6], [1.45, 186.6], [2, 187.1]], 20, DARKC);

  // Dolna kula: 20 × 10 płaskich paneli, dół mocniej przebarwiony na miedź.
  const R = 3.3, cy = 189.3, n = 20, m = 10, P = (i, j) => { const f = -1.18 + (j / m) * 2.5, t = (i / n) * TAU; return at(Math.cos(f) * R, t, cy + Math.sin(f) * R * 0.98); };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const q = (i * 7 + j * 13 + ((i * j) % 5)) % 11, t = ((i + 0.5) / n) * TAU, f = -1.18 + ((j + 0.5) / m) * 2.5;
    c.face([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], j < 5 ? (q < 6 ? 0x9a6231 : 0x5a4330) : q < 2 ? 0x77543a : q < 6 ? 0x4c443c : 0x5b5349, [Math.cos(t), Math.sin(f), Math.sin(t)]);
  }
  ringBar(3.42, 187.9, 20, 0.07, BLACK); ringBar(3.42, 188.5, 20, 0.05, BLACK);

  // Szyjka i balkon techniczny z barierą.
  c.lathe(U, V, [[1.15, 192.3], [1.05, 192.9], [2.7, 194], [2.85, 194.1]], 20, DARKC);
  c.lathe(U, V, [[1.12, 192.5], [1.12, 192.8]], 20, STEEL);
  c.lathe(U, V, [[2.95, 194.05], [2.95, 194.3], [0.9, 194.32]], 24, BLACK);
  for (const y of [194.9, 195.5, 196]) ringBar(2.88, y, 24, 0.06, 0x3a3835);
  for (let i = 0; i < 48; i++) c.bar(at(2.88, (i / 48) * TAU, 194.3), at(2.88, (i / 48) * TAU, 196), 0.035, 0x3a3835);

  // Złota rura zwężająca się ku górze, kołnierze i kable.
  c.lathe(U, V, [[1.5, 194.3], [1.5, 194.8], [1.24, 195], [1.2, 199], [1.06, 206], [0.98, 209], [0.82, 209.2], [0.72, 216], [0.62, 222.6], [0.42, 222.8], [0.42, 224.2]], 18, GOLD);
  for (const [y, r] of [[196.2, 1.42], [201.4, 1.3], [205.8, 1.26], [209.1, 1.12], [213.4, 0.92], [221.2, 0.78]]) c.lathe(U, V, [[r * 0.8, y - 0.12], [r, y - 0.1], [r, y + 0.1], [r * 0.8, y + 0.12]], 18, PALE);
  for (const [t, r] of [[0.5, 1.32], [2.2, 1.3], [4.1, 1.3]]) c.bar(at(r, t, 194.6), at(r * 0.7, t, 215), 0.09, BLACK);

  // Kratowe ekrany z dipolami: dwa niższe piętra, cztery kierunki.
  const grid = (t, y, r, w, h, col, k = 5) => {
    const ox = -Math.sin(t), oz = Math.cos(t), p = (s, yy) => [U + Math.cos(t) * r + ox * s, yy, V + Math.sin(t) * r + oz * s];
    for (let i = 0; i <= k; i++) c.bar(p(-w / 2 + (w * i) / k, y - h / 2), p(-w / 2 + (w * i) / k, y + h / 2), 0.035, col);
    for (let i = 0; i <= 4; i++) c.bar(p(-w / 2, y - h / 2 + (h * i) / 4), p(w / 2, y - h / 2 + (h * i) / 4), 0.035, col);
  };
  const dipole = (t, y, r0, r1) => {
    c.bar(at(r0, t, y), at(r1, t, y), 0.1, STEEL); c.box(...cube(at(r1, t, y), 0.16), GOLD);
    c.bar(at(r1 + 0.05, t, y - 1.05), at(r1 + 0.05, t, y + 1.05), 0.06, 0xd8dcde);
  };
  const cube = ([u, y, v], r) => [u - r, u + r, v - r, v + r, y - r, y + r];
  for (const y of [198.1, 201.8]) for (let i = 0; i < 4; i++) {
    const t = (i / 4) * TAU + 0.3; grid(t, y, 2.15, 2.4, 2.9, STEEL); dipole(t, y, 1.1, 3.4);
    for (const s of [-0.8, 0.8]) c.bar(at(1.15, t, y + s * 1.2), at(2.15, t, y + s * 0.6), 0.09, GOLD);
  }
  // Złota rama kratowa wokół rury i trzy piętra dipoli.
  const frame = [0, 1, 2, 3].map((i) => (i / 4) * TAU + 0.3 + Math.PI / 4);
  for (const t of frame) c.bar(at(1.85, t, 203.9), at(1.6, t, 214.2), 0.14, GOLD);
  for (const y of [204.4, 207.7, 211, 214.1]) { ringBar(1.72, y, 4, 0.11, GOLD, frame[0]); for (const t of frame) c.bar(at(0.8, t, y - 0.9), at(1.72, t, y), 0.09, GOLD); }
  for (const y of [205.3, 208.7, 212.2]) for (let i = 0; i < 4; i++) { const t = (i / 4) * TAU + 0.3; grid(t, y, 1.75, 1.7, 1.8, STEEL, 3); dipole(t, y, 0.9, 3); }
  // Trzy piętra małych paneli nad ramą.
  for (const y of [215.9, 218.1, 220.2]) for (let i = 0; i < 4; i++) { const t = (i / 4) * TAU + 0.3; grid(t, y, 1.5, 1.2, 1.55, STEEL, 3); for (const s of [-1, 1]) c.bar(at(0.6, t, y), at(1.3, t, y + s * 0.5), 0.12, PALE); }

  // Klatka o ośmiu bokach, a w niej górna kula.
  const K = [[0.95, 222.4], [1.85, 223.7], [1.85, 225.6], [0.95, 227]];
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * TAU, t1 = ((i + 1) / 8) * TAU;
    K.forEach(([r, y], j) => { c.bar(at(r, t, y), at(r, t1, y), 0.11, 0xb98a35); if (!j) return; const [r0, y0] = K[j - 1]; c.bar(at(r0, t, y0), at(r, t, y), 0.11, 0xc79a40); c.bar(at(r0, i % 2 ? t : t1, y0), at(r, i % 2 ? t1 : t, y), 0.08, 0xa8752e); });
  }
  for (const t of frame) c.bar(at(0.62, t, 219.9), at(1.05, t, 222.5), 0.17, PALE);
  c.lathe(U, V, [[0.3, 223.4], [0.75, 223.7], [1.08, 224.5], [1.08, 225.1], [0.75, 225.9], [0.3, 226.2]], 18, 0x4a4238);
  c.lathe(U, V, [[1, 226.9], [0.95, 227.2], [0.55, 227.6], [0.3, 227.9]], 14, 0xa8642c);

  // Pięć pakietów anten w kremowych osłonach i osprzęt na szczycie (237 m).
  c.bar([U, 227.4, V], [U, 235.8, V], 0.34, 0x3c3a37);
  for (let k = 0; k < 5; k++) {
    const y = 228 + k * 1.53, r = k === 2 || k === 3 ? 0.76 : 0.68;
    c.lathe(U, V, [[r * 0.55, y], [r * 0.6, y + 1.38]], 8, 0x55524b);
    for (let i = 0; i < 4; i++) { const t = (i / 4) * TAU, u = Math.cos(t) * r * 0.62, v = Math.sin(t) * r * 0.62, a = Math.abs(Math.cos(t)) > 0.5; c.box(U + u - (a ? 0.24 : 0.3), U + u + (a ? 0.24 : 0.3), V + v - (a ? 0.3 : 0.24), V + v + (a ? 0.3 : 0.24), y + 0.04, y + 1.34, CREAM, { bottom: true }); }
  }
  c.box(U - 0.6, U + 0.6, V - 0.6, V + 0.6, 235.65, 235.8, 0x5a5d5f, { bottom: true });
  for (const [a, b, h] of [[0.42, 0.1, 0.6], [-0.4, 0.3, 0.55], [0.05, -0.45, 0.7]]) c.box(U + a - 0.13, U + a + 0.13, V + b - 0.13, V + b + 0.13, 235.8, 235.8 + h, STEEL);
  c.bar([U, 235.8, V], [U, 237, V], 0.12, 0xc9ced1);
}
