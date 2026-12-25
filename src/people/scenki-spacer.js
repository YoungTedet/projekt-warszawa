// Spacer streamera po tych samych odcinkach chodników, po których chodzą piesi (sim.walkers): bez ulic, dołów i zagrodzonych przejść, w promieniu `zasieg` od miejsca scenki. Bez three.js, sprawdza to scripts/scenki-test.mjs.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LEAD = 1.2;

export class Spacer {
  constructor(W, S) { this.W = W; this.S = S; this.e = null; this.s = 0; this.off = 0; this.pauza = 0; this.do = 20; let q = 9973; this.rand = () => (q = (q * 16807) % 2147483647) / 2147483647; this.p = {}; this.gosc = { id: -1, spot: true, host: this, live: true, gap: 0, x: 1e6, y: 0, z: 1e6, v: 0, ang: 0, r: 0.32, go: false, straszy: null }; }
  dobry(e) { if (e.crossing || e.low || e.up || e.length < 1.5) return false; const m = e.point(e.length / 2, 0, this.p); return Math.hypot(m.x - this.S.x, m.z - this.S.z) < this.S.trasa.zasieg; }
  // Pierwszy odcinek: długi i blisko miejsca scenki. Wolne pasy liczą się po trochu, więc przez kilka klatek odpowiedź brzmi „jeszcze nie”.
  gotowy() {
    const W = this.W; if (this.e && this.e.room && !this.e.shut) return true;
    this.l ??= W.edges.filter((e) => e.length > 9 && this.dobry(e)).map((e) => { const m = e.point(e.length / 2, 0, this.p); return [Math.hypot(m.x - this.S.x, m.z - this.S.z) - Math.min(30, e.length) * 0.5, e]; }).sort((a, b) => a[0] - b[0]).slice(0, 12).map((v) => v[1]);
    const e = this.l[0]; if (!e) return false; if (e.shut || (e.room && W.lane(e, e.length / 2, 0) === null)) { this.l.shift(); return false; } W.want(e); if (!e.room) return false; this.e = e; this.s = e.length / 2; this.off = W.lane(e, this.s, 0); return true;
  }
  gdzie() { const q = this.e.point(this.s, this.off, this.p); return [q.x, q.z]; }
  wejdz(a) { const q = this.e.point(this.s, this.off, this.p); a.x = q.x; a.z = q.z; a.ang = q.ang; a.v = 0; a.krok = 0; this.pauza = 0; const F = this.W.fright; if (F && !F.goscie.includes(this.gosc)) F.goscie.push(this.gosc); this.zglos(a); }
  zejdz() { const F = this.W.fright; if (F) F.goscie = F.goscie.filter((g) => g !== this.gosc); this.gosc.x = this.gosc.z = 1e6; }
  zglos(a) { Object.assign(this.gosc, { x: a.x, y: a.y ?? 0, z: a.z, v: a.v, ang: a.ang }); }
  // Następny odcinek: raczej prosto, w zasięgu; bez wyjścia zawraca tym samym chodnikiem.
  dalej() {
    const e = this.e, W = this.W, l = []; for (const n of e.next) { if (n === e.twin || !this.dobry(n)) continue; W.want(n); if (n.shut || !n.room) continue; l.push([Math.exp(-Math.abs(wrap(n.headIn - e.headOut)) * 1.2) * Math.min(20, n.length), n]); }
    let r = this.rand() * l.reduce((q, v) => q + v[0], 0); for (const [w, n] of l) if ((r -= w) <= 0) return n; return e.twin ?? null;
  }
  // Czy ktoś stoi albo idzie tuż przed nim: odległość do najbliższego w pasie 0,55 m.
  przed(a, C) { const c = Math.cos(a.ang), s = Math.sin(a.ang); let u0 = 9; const G = this.W.fright?.at ?? (C?.ready ? C : null); for (const p of [...this.W.people, G]) { if (!p || p.live === false || p.trip?.state === 'inside' || Math.abs((p.y || 0) - (a.y || 0)) > 2.5) continue; const x = p.x - a.x, z = p.z - a.z; if (Math.abs(x) > 3 || Math.abs(z) > 3) continue; const u = x * c + z * s; if (u > 0 && u < 3 && Math.abs(z * c - x * s) < 0.55 + (p.gap || 0) / 2) u0 = Math.min(u0, u); } return u0; }
  krok(a, dt, C) {
    const T = this.S.trasa, W = this.W; dt = Math.min(dt, 0.1); let e = this.e; if ((this.do -= dt) < 0) { const f = (q) => q[0] + this.rand() * (q[1] - q[0]); this.pauza = f(T.postoj); this.do = this.pauza + f(T.co); } this.pauza -= dt;
    if (this.s > e.length - 0.05) { const n = this.dalej(); if (!n) { a.v = 0; this.zglos(a); return; } W.want(n); if (n === e.twin && !n.room) { a.v = Math.max(0, a.v - 2 * dt); this.zglos(a); return; } this.off = n === e.twin ? -this.off : this.off; this.e = e = n; this.s = 0.05; }
    const lim = W.wide(e), chce = W.lane(e, this.s + 0.75, clamp(0.35 * lim, 0, 0.9)); if (chce !== null) this.off += clamp(chce - this.off, -0.5 * dt, 0.5 * dt);
    // Idzie do punktu wysuniętego przed siebie, więc na zakrętach skręca łukiem; punkt czeka, gdy on stoi.
    const q = e.point(this.s, this.off, this.p), dx = q.x - a.x, dz = q.z - a.z, L = Math.hypot(dx, dz), kat = L > 0.05 ? wrap(Math.atan2(dz, dx) - a.ang) : 0, u = this.przed(a, C), cel = this.pauza > 0 ? 0 : T.tempo * clamp((u - 0.75) / 0.9, 0, 1) * clamp(Math.cos(kat) * 1.4, 0, 1) * clamp(L / 0.5, 0, 1);
    a.v += clamp(cel - a.v, -2.6 * dt, 1.4 * dt); if (this.pauza <= 0) { a.ang += clamp(kat, -1.9 * dt, 1.9 * dt); if (L < LEAD) this.s = Math.min(e.length, this.s + Math.min(LEAD - L, 2 * dt)); } a.x += Math.cos(a.ang) * a.v * dt; a.z += Math.sin(a.ang) * a.v * dt; a.y = W.ground?.height(a.x, a.z) ?? 0; this.zglos(a);
  }
}

// Przechodzień na tej samej trasie: idzie po śladzie prowadzącego (punkty co 0,25 m, więc nigdzie nie skraca), podchodzi do niego na rozmowę, a potem wraca tą samą drogą. Tryby: `idzie`, `blisko`, `rozmowa`, `wraca`.
export const ODSTEP = { idzie: 9, blisko: 5, rozmowa: 1.9 };
export class Towarzysz {
  constructor(P) { this.P = P; this.slad = []; this.gosc = { ...P.gosc, id: -2 }; this.u = 0; }
  wejdz(b) {
    const P = this.P, e = P.e, W = P.W, q = {}; this.slad.length = 0; let d = 0; for (let u = Math.max(0.2, P.s - ODSTEP.idzie); ; u += 0.25) { const v = Math.min(u, P.s); e.point(v, W.lane(e, v, P.off) ?? P.off, q); const l = this.slad.at(-1); if (l) d += Math.hypot(q.x - l.x, q.z - l.z); this.slad.push({ x: q.x, z: q.z, d }); if (v >= P.s) break; }
    this.u = 0; const k = this.slad[0], n = this.slad[1] ?? k; Object.assign(b, { x: k.x, z: k.z, y: W.ground?.height(k.x, k.z) ?? 0, ang: Math.atan2(n.z - k.z, n.x - k.x), v: 0, krok: 0, cel: null, mix: 0 }); const F = W.fright; if (F && !F.goscie.includes(this.gosc)) F.goscie.push(this.gosc); this.zglos(b);
  }
  zejdz() { const F = this.P.W.fright; if (F) F.goscie = F.goscie.filter((g) => g !== this.gosc); this.gosc.x = this.gosc.z = 1e6; }
  zglos(b) { Object.assign(this.gosc, { x: b.x, y: b.y ?? 0, z: b.z, v: b.v, ang: b.ang }); }
  // Punkt śladu w odległości u od jego początku.
  punkt(u) { const l = this.slad; let i = 1; while (i < l.length - 1 && l[i].d < u) i++; const a = l[i - 1], b = l[i] ?? a, k = clamp((u - a.d) / (b.d - a.d || 1), 0, 1); return [a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k]; }
  krok(b, dt, C, tryb, a) {
    dt = Math.min(dt, 0.1); const l = this.slad, k = l.at(-1), D = Math.hypot(a.x - k.x, a.z - k.z); if (D > 0.25) l.push({ x: a.x, z: a.z, d: k.d + D }); while (l.length > 2 && l[1].d < Math.min(this.u, l.at(-1).d) - 45) l.shift();
    const kon = l.at(-1).d, wraca = tryb === 'wraca', w = wraca ? -1 : 1, brak = w * ((wraca ? l[0].d : kon - ODSTEP[tryb]) - this.u); // brak: ile drogi zostało; ujemny = stoi bliżej, niż trzeba, i nie cofa się
    const [x1, z1] = this.punkt(clamp(this.u + w * 0.5, l[0].d, kon)), rusza = brak > (b.v > 0.05 ? 0.05 : 0.5), kat = rusza ? wrap(Math.atan2(z1 - b.z, x1 - b.x) - b.ang) : tryb === 'rozmowa' ? wrap(Math.atan2(a.z - b.z, a.x - b.x) - b.ang) : 0;
    b.ang += clamp(kat, -2.6 * dt, 2.6 * dt); const wolno = clamp((this.P.przed(b, C) - 0.7) / 0.9, 0, 1), cel = rusza ? (wraca ? 1.2 : tryb === 'idzie' ? 1.25 : 1.6) * clamp(brak / 0.8, 0.2, 1) * clamp(Math.cos(kat) * 1.4, 0, 1) * wolno : 0;
    b.v = Math.max(0, b.v + clamp(cel - b.v, -2.8 * dt, 1.6 * dt)); this.u = clamp(this.u + w * b.v * dt, l[0].d, kon); [b.x, b.z] = this.punkt(this.u); b.y = this.P.W.ground?.height(b.x, b.z) ?? 0; this.zglos(b);
  }
}
