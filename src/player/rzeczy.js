// Rzeczy, które da się ruszyć: hulajnogi przewracają się od uderzenia (i pociągają sąsiednie), a ławki i drewniane płyty można złapać, przenieść i odstawić.
// Bez three.js, działa też w Node (rzeczy-test.mjs). Rysuje je src/world/rzeczy.js.
import { PROP, readProps, propSolid, propEdges } from '../data/props.js';
import { PLYTY, PLYTA } from '../data/plyty.js';
import { inPolygon } from '../geo/polygon.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), klucz = (p) => `${p.type},${p.x},${p.z}`;
export const LEZY = 1.4, ILE = 5; // kąt leżącej hulajnogi (opiera się na kierownicy); najwięcej płyt jedna na drugiej
const G = 12.8, RAZ = 1.3; // 3g/2L dla kolumny 1,15 m; prędkość kątowa przy lekkim trąceniu
const PORZADEK = { czas: 150, daleko: 70 }; // po tylu sekundach i z takiej odległości ktoś stawia hulajnogi z powrotem
export const CHWYT = { siega: 1.15, przed: 0.42, wolniej: { ławka: 0.55, płyta: 0.75 } }; // zasięg rąk od krawędzi, odstęp od ciała, ile zostaje z prędkości chodu

const rogi = (r, x = r.x, z = r.z, a = r.a, m = 0) => { const c = Math.cos(a), s = Math.sin(a), l = r.len / 2 + m, w = r.w / 2 + m; return [[-l, -w], [l, -w], [l, w], [-l, w]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]); };
// Odległość punktu od prostokąta rzeczy (0 w środku) i najbliższy jego punkt.
function odRzeczy(r, x, z) { const c = Math.cos(r.a), s = Math.sin(r.a), dx = x - r.x, dz = z - r.z, u = dx * c + dz * s, v = dz * c - dx * s, U = Math.max(-r.len / 2, Math.min(r.len / 2, u)), V = Math.max(-r.w / 2, Math.min(r.w / 2, v)); return { d: Math.hypot(u - U, v - V), x: r.x + U * c - V * s, z: r.z + U * s + V * c }; }

export class Rzeczy {
  // edges: deska (Skater), która zna krawędzie do ślizgu i przyjmuje nowe; on(co, rzecz, dane): zdarzenia dla dźwięku
  constructor(city, world, { edges = null, on = () => {} } = {}) {
    Object.assign(this, { world, edges, on, list: [], ruch: new Set(), trzyma: null, cel: null, walkers: null, idlers: null, t: 0 }); const bryly = new Map(world.solids.filter((s) => s.rzecz).map((s) => [klucz(s.rzecz), s]));
    for (const t of Object.values(city.tiles)) for (const p of readProps(t.props)) {
      const s = bryly.get(klucz(p)); if (!s || s.y1 > p.h + 0.01 || p.len === 2.4) continue; /* meble peronów i ławka miejscówki zostają */ const typ = p.type === PROP.SCOOTER ? 'hulajnoga' : 'ławka'; this.list.push({ typ, type: p.type, x: p.x, z: p.z, y: 0, a: p.a, len: p.len, w: p.w, h: p.h, solid: s, dom: [p.x, p.z, p.a], stan: 'stoi', kat: 0, om: 0, vx: 0, vz: 0, va: 0, od: 0, ver: 0 });
    }
    PLYTY.forEach(([x, z, a], i) => this.list.push({ typ: 'płyta', x, z, y: 0, a: (a * Math.PI) / 180, len: PLYTA.len, w: PLYTA.w, h: PLYTA.h, solid: null, dom: [x, z, (a * Math.PI) / 180], stan: 'stoi', kat: 0, om: 0, vx: 0, vz: 0, va: 0, od: 0, ver: 0, nr: i }));
    for (const r of this.list) if (r.typ === 'płyta') this.poloz(r);
    this.plyty = this.list.filter((r) => r.typ === 'płyta'); this.hulajnogi = this.list.filter((r) => r.typ === 'hulajnoga'); this.chwytne = this.list.filter((r) => r.typ !== 'hulajnoga');
  }

  // ---------- hulajnogi ----------
  // Gracz jedzie albo biegnie przez hulajnogi: trącona przestaje być ścianą, zanim w nią uderzy. Zwraca, ile ich potrącił.
  przejazd(x, z, y, vx, vz, r = 0.3, dt = 1 / 60) {
    const v = Math.hypot(vx, vz); if (v < 1.2 || y > 1 || y < -0.3) return 0; let n = 0; const X = x + vx * dt * 2.2, Z = z + vz * dt * 2.2;
    for (const h of this.hulajnogi) if (h.stan === 'stoi' && Math.abs(h.x - x) < 2 && Math.abs(h.z - z) < 2 && Math.min(odRzeczy(h, x, z).d, odRzeczy(h, X, Z).d) < r + 0.06 && (h.x - x) * vx + (h.z - z) * vz > -0.4 * v) { this.tracona(h, vx, vz); n++; }
    return n;
  }
  tracona(h, vx, vz, k = 1) {
    if (h.stan !== 'stoi') return; const v = Math.hypot(vx, vz), nx = -Math.sin(h.a), nz = Math.cos(h.a), bok = vx * nx + vz * nz, wzdluz = vx * Math.cos(h.a) + vz * Math.sin(h.a), s = Math.abs(bok) > 0.15 * v ? Math.sign(bok) : (h.x * 7.3 + h.z * 3.1) % 1 > 0.5 ? 1 : -1; // uderzona od przodu kładzie się na nóżkę albo na drugą stronę
    Object.assign(h, { stan: 'pada', strona: s, kat: 0.02, om: RAZ + 0.55 * Math.min(8, Math.abs(bok)) + 0.12 * Math.min(8, Math.abs(wzdluz)), vx: vx * 0.42 * k, vz: vz * 0.42 * k, va: Math.sign(wzdluz * s || 1) * Math.min(3, 0.35 * Math.abs(wzdluz)), od: this.t, dalej: false, ver: h.ver + 1 }); h.solid.off = true; this.ruch.add(h); this.on('trącona', h, { v });
  }
  step(dt, me = null) {
    this.t += dt;
    for (const h of this.ruch) {
      if (h.stan === 'pada') {
        h.om += G * Math.sin(Math.min(1.5, h.kat + 0.05)) * dt; h.kat += h.om * dt; const lezy = h.kat >= LEZY; h.ver++;
        if (!h.dalej && h.kat > 0.45) { // kierownica sięga sąsiedniej
          h.dalej = true; const nx = -Math.sin(h.a) * h.strona, nz = Math.cos(h.a) * h.strona;
          for (const o of this.hulajnogi) if (o.stan === 'stoi' && o !== h) { const dx = o.x - h.x, dz = o.z - h.z, w = dx * nx + dz * nz, u = Math.abs(dx * nz - dz * nx); if (w > 0.1 && w < 1.15 && u < 0.6) this.tracona(o, nx * 2.2, nz * 2.2, 0.3); }
        }
        if (lezy) { const z = h.om; h.kat = LEZY; h.om = -z * 0.2; this.on('upadła', h, { v: Math.min(1, z / 7) }); if (z < 1.6) { h.om = 0; h.stan = 'ślizg'; } }
      }
      const leci = Math.hypot(h.vx, h.vz); if (leci > 0 || h.va) { // sunie po chodniku, dopóki nie wytraci pędu
        const X = h.x + h.vx * dt, Z = h.z + h.vz * dt; if (this.world.hits(X, Z, h.y, 0.22, 0.3, 0, 0.1)) { h.vx *= -0.2; h.vz *= -0.2; } else { h.x = X; h.z = Z; if (h.poza) h.y = Math.max(h.y - 4 * dt, this.world.floor(X, Z, h.y, 0.3)); /* zostawiona na schodach zsuwa się w dół */ }
        const tarcie = Math.max(0, 1 - ((h.kat > 1 ? 5.5 : 2) * dt) / Math.max(leci, 0.01)); h.vx *= tarcie; h.vz *= tarcie; h.a += h.va * dt; h.va *= Math.exp(-dt * 3); if (Math.abs(h.va) < 0.02) h.va = 0; h.ver++;
      }
      if (h.stan === 'ślizg' && Math.hypot(h.vx, h.vz) < 0.02 && !h.va) { h.vx = h.vz = 0; h.stan = 'leży'; h.od = this.t; h.lezaca = null; this.on('leży', h); }
      if (h.stan === 'stoi' && h.poza && this.t - h.od > PORZADEK.czas * 4 && Math.hypot((me?.x ?? h.x) - h.x, (me?.z ?? h.z) - h.z) > PORZADEK.daleko && !this.widac?.(h.x, h.z)) this.wstan(h); // obsługa wypożyczalni odwozi ją na miejsce
      if (h.stan === 'leży') {
        const d = me ? Math.hypot(me.x - h.x, me.z - h.z) : 0;
        if (!h.lezaca && d > 1.7) { const nx = -Math.sin(h.a) * h.strona * 0.5, nz = Math.cos(h.a) * h.strona * 0.5, r = { x: h.x + nx, z: h.z + nz, a: h.a, len: 1, w: 0.9 }; h.lezaca = { id: 'mebel', y0: h.y || 0, y1: (h.y || 0) + 0.2, rings: [rogi(r)] }; this.world.add(h.lezaca); } // można ją przeskoczyć
        if (this.t - h.od > PORZADEK.czas && d > PORZADEK.daleko && !(this.widac?.(h.x, h.z))) this.wstan(h);
      }
    }
  }
  // Wypożyczona hulajnoga (src/player/najem.js): znika z chodnika, a po zejściu stoi tam, gdzie ją zostawiono, i znowu da się ją przewrócić.
  najblizsza(x, z, y = 0, r = 1.5) { let best = null, top = r; for (const h of this.hulajnogi) { if ((h.stan !== 'stoi' && h.stan !== 'leży') || Math.abs(h.x - x) > r + 1 || Math.abs(h.z - z) > r + 1 || Math.abs((h.y || 0) - y) > 0.6) continue; const d = odRzeczy(h, x, z).d; if (d < top) { top = d; best = h; } } return best; }
  wypozycz(h) { h.wlasna ??= h.solid; h.solid.off = true; if (h.lezaca) h.lezaca.off = true; h.lezaca = null; this.ruch.delete(h); Object.assign(h, { stan: 'jedzie', kat: 0, om: 0, vx: 0, vz: 0, va: 0, ver: h.ver + 1 }); }
  zostaw(h, x, z, y, a) { const s = { id: 'mebel', y0: y, y1: y + h.h, rings: [rogi(h, x, z, a)] }; this.world.add(s); Object.assign(h, { x, z, y, a, solid: s, stan: 'stoi', poza: true, od: this.t, ver: h.ver + 1 }); this.ruch.add(h); }
  wstan(h) { if (h.lezaca) h.lezaca.off = true; h.lezaca = null; if (h.poza) { h.solid.off = true; h.solid = h.wlasna; h.poza = h.oplacona = false; h.y = 0; } [h.x, h.z, h.a] = h.dom; Object.assign(h, { stan: 'stoi', kat: 0, om: 0, vx: 0, vz: 0, va: 0, ver: h.ver + 1 }); h.solid.off = false; this.ruch.delete(h); this.on('stoi', h); }

  // ---------- ławki i płyty ----------
  // Czego dosięga gracz: najbliższa rzecz przed nim. Zwraca { r, zajeta } albo null.
  siega(x, z, y, yaw) {
    if (Math.abs(y) > 0.3) return null; const fx = -Math.sin(yaw), fz = -Math.cos(yaw); let best = null, top = 1e9;
    for (const r of this.chwytne) { if (Math.abs(r.x - x) > 3.2 || Math.abs(r.z - z) > 3.2) continue; const q = odRzeczy(r, x, z), dx = q.x - x, dz = q.z - z, przed = q.d < 0.2 ? 1 : (dx * fx + dz * fz) / q.d; if (q.d > CHWYT.siega || przed < 0.35) continue; const w = q.d - przed * 0.3 - (r.y || 0); if (w < top) { top = w; best = r; } }
    return best && { r: best, zajeta: best.typ === 'ławka' && this.ktosSiedzi(best) };
  }
  // Ktoś na niej siedzi albo właśnie do niej idzie.
  ktosSiedzi(r) {
    const blisko = (q) => odRzeczy(r, q.x, q.z).d < 0.75; for (const s of this.walkers?.seats ?? []) if (s.who?.goal?.seat === s && blisko(s)) return true;
    return !!this.idlers?.some((s) => /^sit/.test(s.clip ?? '') && Math.abs((s.y || 0)) < 0.6 && blisko(s));
  }
  wez(r, me) {
    if (this.trzyma || !r) return false; if (r.solid) r.solid.off = true; this.bezKrawedzi(r); const rel = Math.round(wrap(r.a + me.yaw) / (Math.PI / 2)); // ustawia się równo z graczem: w poprzek albo wzdłuż
    r.siedzenia = []; if (this.walkers?.seats) { const S = this.walkers.seats; for (let i = S.length - 1; i >= 0; i--) if (r.typ === 'ławka' && odRzeczy(r, S[i].x, S[i].z).d < 0.6) { const [s] = S.splice(i, 1), dx = s.x - r.x, dz = s.z - r.z, c = Math.cos(r.a), q = Math.sin(r.a); r.siedzenia.push([dx * c + dz * q, dz * c - dx * q, s.a - r.a, s]); } }
    this.trzyma = r; Object.assign(r, { stan: 'niesie', obrot: rel, luka: 0, sunie: 0, ver: r.ver + 1 }); this.on('wzięta', r); this.nies(1 / 60, me); return true;
  }
  obroc() { const r = this.trzyma; if (r) { r.obrot += 1; this.on('obrót', r); } }
  wolne(r, x, z, a) { // czy stojąc tak, nie wejdzie w ścianę, słup ani inny mebel
    const y = r.typ === 'płyta' ? 0.5 : 0, h = r.typ === 'płyta' ? 0.5 : 0.45, R = rogi(r, x, z, a), B = this.world.box; for (let i = 0; i < 4; i++) { const [ax, az] = R[i], [bx, bz] = R[(i + 1) % 4], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.35); for (let k = 0; k < n; k++) { const X = ax + ((bx - ax) * k) / n, Z = az + ((bz - az) * k) / n; if (X < B.minX || X > B.maxX || Z < B.minZ || Z > B.maxZ || this.world.hits(X, Z, y, 0.05, h, 0, 0.06) || !(this.world.floor(X, Z, 0.05, 0.1) > -0.1)) return false; } }
    return !this.world.hits(x, z, y, 0.05, h, 0, 0.06);
  }
  // Rzecz idzie przed graczem; gdy zawadza o ścianę, zostaje w ostatnim dobrym miejscu, a z dalszej odległości wypada z rąk.
  nies(dt, me) {
    const r = this.trzyma; if (!r) return; const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), a = -me.yaw + r.obrot * (Math.PI / 2), pol = Math.abs(Math.cos(wrap(a + me.yaw + Math.PI / 2))) * (r.len / 2) + Math.abs(Math.sin(wrap(a + me.yaw + Math.PI / 2))) * (r.w / 2), d = CHWYT.przed + pol + (r.typ === 'płyta' ? 0.05 : 0), X = me.x + fx * d, Z = me.z + fz * d;
    const k = 1 - Math.exp(-dt * 14), da = wrap(a - r.a), x = r.x + (X - r.x) * k, z = r.z + (Z - r.z) * k, A = r.a + da * k, ox = r.x, oz = r.z; if (this.wolne(r, x, z, A)) Object.assign(r, { x, z, a: A }); else if (this.wolne(r, r.x, r.z, A)) r.a = A; else if (this.wolne(r, x, z, r.a)) Object.assign(r, { x, z });
    const v = Math.hypot(r.x - ox, r.z - oz) / Math.max(dt, 1e-3); r.sunie = v; r.ver++; r.luka = Math.hypot(X - r.x, Z - r.z); if (r.luka > 1.5 || Math.abs(me.y) > 0.5) this.odstaw();
  }
  odstaw() {
    const r = this.trzyma; if (!r) return null; this.trzyma = null; r.stan = 'stoi'; r.sunie = 0; r.ver++;
    if (r.typ === 'płyta') this.poloz(r); else {
      const p = { type: r.type, x: r.x, z: r.z, a: r.a, len: r.len, w: r.w, h: r.h }; r.solid = propSolid(p); r.solid.rzecz = p; this.world.add(r.solid); if (this.edges) { r.krawedzie = propEdges(p); for (const e of r.krawedzie) this.edges.krawedz(e); }
      for (const [u, v, da, s] of r.siedzenia ?? []) { const c = Math.cos(r.a), q = Math.sin(r.a); this.walkers.seats.push(Object.assign(s, { x: r.x + u * c - v * q, z: r.z + u * q + v * c, a: r.a + da, who: null })); } r.siedzenia = [];
    }
    r.ruszona = true; this.on('odstawiona', r); return r;
  }
  // Płyta kładzie się na tym, co pod nią: kolejne leżą jedna na drugiej.
  poloz(r) { let y = 0; for (const q of this.plyty ?? this.list) if (q !== r && q.typ === 'płyta' && q.stan === 'stoi' && (inPolygon(r.x, r.z, [rogi(q)]) || Math.hypot(q.x - r.x, q.z - r.z) < 0.7)) y = Math.max(y, q.y + q.h); r.y = Math.min(y, ILE * r.h); }
  bezKrawedzi(r) { if (!this.edges) return; for (const e of r.krawedzie ?? (r.typ === 'ławka' ? propEdges({ type: r.type, x: r.x, z: r.z, a: r.a, len: r.len, w: r.w, h: r.h }) : [])) this.edges.bezKrawedzi(e); r.krawedzie = null; }

  // Czy w punkcie leży drewniana płyta. `m` = zapas na szparę między sąsiednimi.
  naPlycie(x, z, m = 0.12) { for (const r of this.plyty) if (r.stan === 'stoi' && Math.abs(r.x - x) < 1.6 && Math.abs(r.z - z) < 1.6 && odRzeczy(r, x, z).d <= m) return r; return null; }
  // Przeszkody dla pieszych, których nie było przy budowie miasta: przestawione ławki i leżące hulajnogi.
  zawady() { const out = []; for (const r of this.list) if (r.typ === 'ławka' ? r.ruszona && r.stan === 'stoi' : r.stan === 'leży') out.push(r); return out; }
}
