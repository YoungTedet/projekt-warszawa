// ORCA: wzajemne omijanie się pieszych. Każdy sąsiad to półpłaszczyzna prędkości, przy których przez `tau` sekund na pewno się nie zderzą, a program liniowy wybiera z nich prędkość najbliższą zamierzonej.
// Przeniesione z biblioteki RVO2 (Agent.cpp; J. van den Berg, S. J. Guy, J. Snape, M. C. Lin, D. Manocha, University of North Carolina at Chapel Hill), licencja Apache 2.0: https://github.com/snape/RVO2
// Zmiany: JavaScript, zwarta tablica zamiast obiektów, udział w ustępowaniu (`share`: 0,5 = po połowie, 1 = tylko ja) i osobno twarde ograniczenia (ściana, krawężnik).
const EPS = 1e-5, MAX = 24, P = [new Float64Array(MAX * 4), new Float64Array(MAX * 4)]; // linia: punkt x, z i kierunek x, z; dozwolona jest strona po lewej
export const orca = {
  n: 0, hard: 0, x: 0, z: 0,
  begin() { this.n = this.hard = 0; },
  // Twarde ograniczenie: prędkość wzdłuż (nx, nz) najwyżej `max`. Dodawać przed sąsiadami.
  limit(nx, nz, max) { const L = P[0], i = this.n++ * 4; this.hard++; L[i] = nx * max; L[i + 1] = nz * max; L[i + 2] = -nz; L[i + 3] = nx; },
  // Sąsiad: położenie względne, moja i jego prędkość, suma promieni.
  other(rx, rz, vx, vz, ox, oz, R, tau, dt, share) {
    if (this.n >= MAX) return; const q = rx * rx + rz * rz, R2 = R * R, dx = vx - ox, dz = vz - oz; let ux, uz, lx, lz;
    if (q > R2) {
      const k = 1 / tau, wx = dx - rx * k, wz = dz - rz * k, w2 = wx * wx + wz * wz, dot = wx * rx + wz * rz;
      if (dot < 0 && dot * dot > R2 * w2) { const w = Math.sqrt(w2) || 1e-9, a = wx / w, b = wz / w; lx = b; lz = -a; ux = (R * k - w) * a; uz = (R * k - w) * b; }
      else { const leg = Math.sqrt(q - R2); if (rx * wz - rz * wx > 0) { lx = (rx * leg - rz * R) / q; lz = (rx * R + rz * leg) / q; } else { lx = -(rx * leg + rz * R) / q; lz = -(-rx * R + rz * leg) / q; } const d = dx * lx + dz * lz; ux = d * lx - dx; uz = d * lz - dz; }
    } else { const k = 1 / dt, wx = dx - rx * k, wz = dz - rz * k, w = Math.hypot(wx, wz) || 1e-9, a = wx / w, b = wz / w; lx = b; lz = -a; ux = (R * k - w) * a; uz = (R * k - w) * b; }
    const L = P[0], i = this.n++ * 4; L[i] = vx + share * ux; L[i + 1] = vz + share * uz; L[i + 2] = lx; L[i + 3] = lz;
  },
  // Wynik w `x`, `z`: prędkość najbliższa (px, pz), nie większa niż `max`.
  solve(px, pz, max) { const i = this.lp2(P[0], this.n, max, px, pz, false); if (i < this.n) this.lp3(i, max); },
  lp1(L, k, r, px, pz, dir) {
    const i = k * 4, x = L[i], z = L[i + 1], dx = L[i + 2], dz = L[i + 3], dot = x * dx + z * dz, disc = dot * dot + r * r - x * x - z * z; if (disc < 0) return false; const s = Math.sqrt(disc); let a = -dot - s, b = -dot + s;
    for (let j = 0; j < i; j += 4) { const den = dx * L[j + 3] - dz * L[j + 2], num = L[j + 2] * (z - L[j + 1]) - L[j + 3] * (x - L[j]); if (Math.abs(den) <= EPS) { if (num < 0) return false; continue; } const t = num / den; if (den >= 0) b = Math.min(b, t); else a = Math.max(a, t); if (a > b) return false; }
    const t = dir ? (px * dx + pz * dz > 0 ? b : a) : Math.max(a, Math.min(b, dx * (px - x) + dz * (pz - z))); this.x = x + t * dx; this.z = z + t * dz; return true;
  },
  lp2(L, n, r, px, pz, dir) {
    const q = px * px + pz * pz, k = dir ? r : q > r * r ? r / Math.sqrt(q) : 1; this.x = px * k; this.z = pz * k;
    for (let i = 0; i < n; i++) { const j = i * 4; if (L[j + 2] * (L[j + 1] - this.z) - L[j + 3] * (L[j] - this.x) > 0) { const x = this.x, z = this.z; if (!this.lp1(L, i, r, px, pz, dir)) { this.x = x; this.z = z; return i; } } } return n;
  },
  // Za ciasno na wszystkich naraz: prędkość, która najmniej narusza ograniczenia od ludzi, a twardych nie rusza.
  lp3(from, r) {
    const L = P[0], M = P[1], H = this.hard; let dist = 0;
    for (let i = from; i < this.n; i++) {
      const a = i * 4, x = L[a], z = L[a + 1], dx = L[a + 2], dz = L[a + 3]; if (dx * (z - this.z) - dz * (x - this.x) <= dist) continue; let m = 0; for (; m < H * 4; m++) M[m] = L[m]; m = H;
      for (let j = H; j < i; j++) { const b = j * 4, det = dx * L[b + 3] - dz * L[b + 2]; let qx, qz; if (Math.abs(det) <= EPS) { if (dx * L[b + 2] + dz * L[b + 3] > 0) continue; qx = (x + L[b]) / 2; qz = (z + L[b + 1]) / 2; } else { const t = (L[b + 2] * (z - L[b + 1]) - L[b + 3] * (x - L[b])) / det; qx = x + t * dx; qz = z + t * dz; } const ex = L[b + 2] - dx, ez = L[b + 3] - dz, e = Math.hypot(ex, ez) || 1e-9, c = m++ * 4; M[c] = qx; M[c + 1] = qz; M[c + 2] = ex / e; M[c + 3] = ez / e; }
      const X = this.x, Z = this.z; if (this.lp2(M, m, r, -dz, dx, true) < m) { this.x = X; this.z = Z; } dist = dx * (z - this.z) - dz * (x - this.x);
    }
  },
};
