// Zaplecze hotelu: plan w kratkach, strażnicy, wzrok, hałas i kryjówki. Bez three.js; ten sam opis czytają kolizje, rysunek (wnetrze/zaplecze.js) i test. Gotowe silniki skradania (np. three-pathfinding, Yuka) znają tylko siatki nawigacji i ruch, a tu wystarcza szukanie drogi po kratkach.
const { min, max, abs, hypot, floor, round, cos, sin, atan2, PI } = Math, clamp = (v, a, b) => min(b, max(a, v)), kat = (a) => atan2(sin(a), cos(a));
export const BOK = 1.25, MAPA = [
  '####################',
  '#MMM#CCCCCCCCCCCCCC#',
  '#MMMDCCCCCCCCCCCCCC#',
  '#MMM#CC##d####d##CC#',
  '#####CC#PPPP#KKK#CC#',
  '#SSSdCC#PPPP#KKK#CC#',
  '#SSS#CC#PPPPdKKK#CC#',
  '#####CC#PPPP#KKKdCC#',
  '#BBB#CC##d#######CC#',
  '#BBBdCCCCCCCCCCCCCC#',
  '#BBB#CCCCCCCCCCCCCC#',
  '##########E#########'];
export const X = (c) => (c - 10) * BOK, Z = (r) => (r - 11) * BOK, KOL = (x) => round(x / BOK + 10), WIE = (z) => round(z / BOK + 11), pole = (c, r) => MAPA[r]?.[c] ?? '#', wolne = (x, z) => pole(KOL(x), WIE(z)) !== '#';
// Rzeczy na drodze: [rodzaj, x, z, szerokość (x), głębokość (z), wysokość, obrót]. Poniżej 1,25 m zasłaniają tylko kucającego.
export const MEBLE = [
  ['kosze', -2.6, -1.05, 1.5, 0.7, 1.05, 0], ['skrzynki', 3.6, -2.72, 1.3, 0.62, 1.0, 0], ['wozek', 7.6, -1.0, 1.1, 0.6, 1.1, 0], ['krzesla', 10.2, -5.0, 0.62, 1.5, 1.15, 0], ['kosze', 8.55, -8.4, 0.7, 1.5, 1.05, 1], ['skrzynki', 6.2, -12.75, 1.5, 0.6, 1.0, 0], ['wozek', 1.6, -10.98, 1.1, 0.6, 1.1, 0], ['kosze', -2.9, -12.78, 1.5, 0.6, 1.05, 0], ['skrzynki', -6.55, -4.9, 0.55, 1.4, 1.0, 1],
  ['regal', -2.8, -7.2, 0.55, 2.4, 2.1, 1], ['stol', 0.05, -6.9, 1.25, 0.95, 0.92, 0], ['regal', 1.55, -8.4, 0.55, 1.6, 2.1, 1], ['kuchnia', 6.55, -7.0, 0.62, 2.9, 0.95, 1], ['wyspa', 3.8, -6.6, 0.8, 1.7, 0.95, 1], ['lodowki', 3.5, -8.95, 0.7, 0.75, 2.0, 0],
  ['szafki', -11.6, -6.9, 0.5, 2.3, 1.9, 1], ['lawka', -10.2, -6.6, 0.4, 1.5, 0.46, 1], ['biurko', -11.5, -2.5, 0.7, 1.6, 0.78, 1], ['kanapa', -9.7, -4.0, 1.9, 0.75, 0.8, 0],
  ['wciagarka', -9.75, -9.95, 1.5, 0.95, 1.25, 0], ['warsztat', -11.5, -11.55, 0.65, 1.7, 0.92, 1], ['szafaM', -11.6, -9.75, 0.52, 0.62, 1.95, 1]];
export const SZAFA_X = -9.95, SZAFA_Z = -13.125; // środek szafy sterowniczej na północnej ścianie maszynowni
// Kryjówki: skąd się wchodzi, gdzie jest głowa i w którą stronę patrzy.
export const KRYJOWKI_Z = [
  { id: 'szafka', n: 'szafka', x: -10.95, z: -7.6, w: [-11.5, 1.55, -7.6], ang: PI / 2 }, { id: 'pranie', n: 'kosz z praniem', x: -1.7, z: -5.15, w: [-2.55, 0.95, -5.0], ang: PI / 2 }, { id: 'spizarnia', n: 'za lodówką', x: 4.35, z: -8.85, w: [4.3, 1.1, -9.15], ang: PI }, { id: 'kosz2', n: 'kosz z praniem', x: 8.95, z: -9.5, w: [8.55, 0.95, -9.1], ang: PI / 2 }];
export const KRYJOWKI_M = [{ id: 'szafaM', n: 'szafa na ubrania', x: -11.0, z: -9.8, w: [-11.27, 1.56, -9.78], c: [-9.95, 1.35, -13.0] }, { id: 'wciagarka', n: 'za wciągarką', x: -8.75, z: -9.72, w: [-8.72, 1.0, -9.62], c: [-9.95, 1.4, -13.0] }, { id: 'warsztat', n: 'pod stołem', x: -10.9, z: -11.5, w: [-11.35, 0.55, -11.35], c: [-9.95, 1.35, -13.0] }];
export const RADIO = [-11.35, -3.0], PUNKTY = { start: [0, -1.4, 0], klucz: [4.65, -6.4], maszynownia: [-8.7, -11.25, PI / 2] };
// Obchody: [kolumna, wiersz, ile sekund postoju, kierunek patrzenia].
export const OBCHOD = { K1: [[6, 9, 2.2, 0], [18, 9, 1.4], [18, 2, 2.4, PI / 2], [6, 2, 2.6, 0]], K2: [[9, 2, 1.6], [9, 5, 2.2, 0], [9, 9, 1.2], [14, 9, 1], [17, 7, 1], [14, 6, 3.2, 0], [14, 2, 1]] };
export const T = { widok: 7.6, pol: 0.56, blisko: 1.4, kuc: 0.5, chod: 0.95, szuka: 1.55, krok: { kuca: 0.7, idzie: 3.4, biegnie: 8.5 }, puszka: 9.5 };

export function wzrok(ax, az, bx, bz, nisko = false) { const L = hypot(bx - ax, bz - az), n = Math.ceil(L / 0.12); for (let i = 1; i < n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; if (!wolne(x, z)) return false; for (const [, mx, mz, w, d, h] of MEBLE) if ((h > 1.3 || nisko) && abs(x - mx) < w / 2 && abs(z - mz) < d / 2) return false; } return true; }
const zajete = new Set(); for (let r = 0; r < MAPA.length; r++) for (let c = 0; c < 20; c++) { const p = pole(c, r); if (p === '#' || p === 'E') continue; for (const [, mx, mz, w, d] of MEBLE) if (abs(X(c) - mx) < w / 2 + 0.2 && abs(Z(r) - mz) < d / 2 + 0.2) zajete.add(r * 20 + c); }
export const chodzone = (c, r) => pole(c, r) !== '#' && pole(c, r) !== 'E' && !zajete.has(r * 20 + c);
// Najkrótsza droga po kratkach, wygładzona: zwraca punkty [x, z].
export function droga(ax, az, bx, bz) {
  const bl = (x, z, tylko) => { let b = null, d = 9; for (let r = 0; r < 12; r++) for (let c = 0; c < 20; c++) if (tylko ? tylko.has(r * 20 + c) : chodzone(c, r)) { const e = hypot(X(c) - x, Z(r) - z); if (e < d) { d = e; b = r * 20 + c; } } return b; }, a = bl(ax, az), od = new Map([[a, -1]]), k = [a]; for (let i = 0; i < k.length; i++) { const p = k[i], c = p % 20, r = (p - c) / 20; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (r + dr) * 20 + c + dc; if (!od.has(q) && chodzone(c + dc, r + dr)) { od.set(q, p); k.push(q); } } }
  const b = bl(bx, bz, od); if (b === null) return null; const o = []; for (let p = b; p !== -1; p = od.get(p)) o.unshift([X(p % 20), Z(floor(p / 20))]); const w = []; let i = 0; while (i < o.length - 1) { let j = min(o.length - 1, i + 12); while (j > i + 1 && !prosto(o[i], o[j])) j--; w.push(o[j]); i = j; } return w.length ? w : [o[0]];
}
const prosto = (a, b) => { const L = hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; for (const s of [-0.3, 0, 0.3]) if (!wzrok(a[0] + nx * s, a[1] + nz * s, b[0] + nx * s, b[1] + nz * s, true)) return false; return true; };
export const dlugosc = (ax, az, bx, bz) => { const d = droga(ax, az, bx, bz); if (!d) return 99; let s = 0, x = ax, z = az; for (const [p, q] of d) { s += hypot(p - x, q - z); x = p; z = q; } return s; };

export class Skradanie {
  constructor({ czujni = 1, latwiej = 0 } = {}) { this.czujni = czujni * (1 - min(0.35, latwiej * 0.12)); this.t = 0; this.S = Object.entries(OBCHOD).map(([id, tr], i) => ({ id, tr, i: i ? 6 : 3, x: X(tr[i ? 5 : 2][0]), z: Z(tr[i ? 5 : 2][1]), ang: 0, v: 0, stan: 'obchod', stoi: i ? 3 : 0, podejrz: 0, sciezka: null, cel: null, widzi: false })); this.ukryty = null; this.zlapal = null; this.puszki = 2; this.radio = 0; this.wpadki = 0; this.maks = 0; }
  // Ściany i meble: gracz ma promień r.
  static wypchnij(x, z, r = 0.27, ost = null) { for (let n = 0; n < 2; n++) { const c = KOL(x), w = WIE(z); for (let j = w - 1; j <= w + 1; j++) for (let i = c - 1; i <= c + 1; i++) if (pole(i, j) === '#' || (pole(i, j) === 'E') || (pole(i, j) === 'D' && ost)) [x, z] = pchnij(x, z, r, X(i) - BOK / 2, X(i) + BOK / 2, Z(j) - BOK / 2, Z(j) + BOK / 2); for (const [, mx, mz, a, d] of MEBLE) [x, z] = pchnij(x, z, r, mx - a / 2, mx + a / 2, mz - d / 2, mz + d / 2); } return [x, z]; }
  halas(x, z, promien, co = 'krok') { let kto = null; for (const s of this.S) { if (s.stan === 'radio' && co === 'krok') continue; const d = dlugosc(s.x, s.z, x, z); if (d > promien * (co === 'krok' ? this.czujni : 1)) continue; if (co === 'krok') { s.podejrz = max(s.podejrz, min(0.5, s.podejrz + 0.22 * (1 - d / promien) + 0.06)); if (s.podejrz < 0.3) continue; } else s.podejrz = max(s.podejrz, 0.3); s.stan = co === 'radio' ? 'radio' : 'idzie'; s.stoi = co === 'radio' ? 0.4 : 0.7; s.cel = [x, z]; s.sciezka = droga(s.x, s.z, x, z); kto ??= s; } return kto; }
  rzuc(x, z, yaw) { if (this.puszki <= 0) return null; this.puszki--; const dx = -sin(yaw), dz = -cos(yaw); let d = 0; while (d < 7.5 && wolne(x + dx * (d + 0.3), z + dz * (d + 0.3))) d += 0.15; const p = [x + dx * d, z + dz * d]; return { p, d, kto: null }; }
  wlaczRadio() { if (this.radio > 0) return false; this.radio = 16; this.halas(...RADIO, 60, 'radio'); return true; }
  // g: { x, z, kuca, biegnie, v, ukryty }. Zwraca zdarzenia: hej, idzie, spokoj, zlapal.
  krok(dt, g) {
    const E = []; this.t += dt; this.radio = max(0, this.radio - dt); if (g.v > 0.4 && !g.ukryty) { this.dr = (this.dr ?? 0) + g.v * dt; if (this.dr > 0.8) { this.dr = 0; this.halas(g.x, g.z, g.kuca ? T.krok.kuca : g.biegnie ? T.krok.biegnie : T.krok.idzie); } }
    for (const s of this.S) {
      const dx = g.x - s.x, dz = g.z - s.z, d = hypot(dx, dz), a = abs(kat(atan2(-dx, -dz) - s.ang)), zas = T.widok * (g.kuca ? 0.72 : 1) * this.czujni, by = s.podejrz; s.widzi = !g.ukryty && ((d < zas && a < T.pol + (d < 2.6 ? 0.45 : 0)) || (d < T.blisko * 0.6)) && wzrok(s.x, s.z, g.x, g.z, g.kuca);
      if (s.widzi) { s.podejrz += dt * min(s.podejrz < 0.5 ? 9 : 0.55, (0.2 + 1.7 * (1 - d / max(zas, d)) ** 1.3) * (g.kuca ? T.kuc : 1) * (s.stan === 'obchod' ? 1 : 1.35) * this.czujni); s.ost = [g.x, g.z]; s.pamiec = 2.5; } else { s.pamiec = max(0, (s.pamiec ?? 0) - dt); if (!s.pamiec) s.podejrz -= dt * (s.stan === 'obchod' ? 0.22 : 0.07); } s.podejrz = clamp(s.podejrz, 0, 1);
      if (s.podejrz >= 0.5 && by < 0.5) { E.push({ co: 'hej', id: s.id }); s.stan = 'idzie'; s.stoi = 0.8; s.cel = [g.x, g.z]; s.sciezka = droga(s.x, s.z, g.x, g.z); }
      if (s.podejrz >= 0.5 && s.widzi && (s.ponow = (s.ponow ?? 0) - dt) < 0) { s.ponow = 0.5; s.cel = [g.x, g.z]; s.sciezka = droga(s.x, s.z, g.x, g.z); if (s.stan !== 'idzie') s.stan = 'idzie'; }
      if ((s.podejrz >= 1 && s.widzi && d < 5.5) || (s.podejrz > 0.5 && s.widzi && d < 0.95) || (g.ukryty && s.pamiec > 1.2 && s.podejrz > 0.6 && d < 1.7)) { this.zlapal = s.id; E.push({ co: 'zlapal', id: s.id }); return E; }
      let cel = null, v = T.chod; s.v = 0; if (s.stoi > 0) { s.stoi -= dt; const k = s.stan === 'idzie' && s.cel ? atan2(-(s.cel[0] - s.x), -(s.cel[1] - s.z)) : s.stan === 'obchod' ? s.patrz : s.stan === 'szuka' ? s.baza + sin(this.t * 1.5) * 1.3 : null; if (k !== null && k !== undefined) s.ang += clamp(kat(k - s.ang), -dt * 3.2, dt * 3.2); if (s.stan === 'szuka' && s.stoi <= 0) { s.stan = 'obchod'; s.sciezka = null; E.push({ co: 'spokoj', id: s.id }); } if (s.stan === 'przy radiu' && s.stoi <= 0) { s.stan = 'obchod'; s.sciezka = null; } continue; }
      if (s.stan === 'obchod') { if (!s.sciezka) { const q = s.tr[s.i]; s.sciezka = droga(s.x, s.z, X(q[0]), Z(q[1])) ?? []; } } else v = s.stan === 'radio' ? 1.7 : T.szuka;
      cel = s.sciezka?.[0]; if (!cel) { if (s.stan === 'obchod') { const q = s.tr[s.i]; s.stoi = q[2]; s.patrz = q[3] ?? s.ang; s.i = (s.i + 1) % s.tr.length; s.sciezka = null; } else if (s.stan === 'radio') { s.stan = 'przy radiu'; s.stoi = max(3, this.radio * 0.6); this.radio = min(this.radio, 1); s.podejrz = 0; E.push({ co: 'radio', id: s.id }); } else { s.stan = 'szuka'; s.stoi = 4.2; s.baza = s.ang; E.push({ co: 'szuka', id: s.id }); } continue; }
      const ex = cel[0] - s.x, ez = cel[1] - s.z, e = hypot(ex, ez), r = kat(atan2(-ex, -ez) - s.ang); s.ang += clamp(r, -dt * 4.2, dt * 4.2); if (abs(r) < 0.9 || e < 0.3) { const k = min(e, v * dt); s.x += (ex / (e || 1)) * k; s.z += (ez / (e || 1)) * k; s.v = v; } if (e < 0.12) s.sciezka.shift();
    }
    this.maks = max(...this.S.map((s) => s.podejrz)); return E;
  }
  // Po złapaniu: strażnicy wracają na początek obchodu.
  odNowa() { const p = this.puszki; Object.assign(this, new Skradanie({ czujni: this.czujni }), { puszki: max(1, p), wpadki: this.wpadki, czujni: this.czujni }); }
}
function pchnij(x, z, r, a, c, d, e) { const nx = clamp(x, a, c), nz = clamp(z, d, e), dx = x - nx, dz = z - nz, L = hypot(dx, dz); if (L >= r) return [x, z]; if (L > 1e-6) return [nx + (dx / L) * r, nz + (dz / L) * r]; const m = [[x - a, -1, 0], [c - x, 1, 0], [z - d, 0, -1], [e - z, 0, 1]].sort((p, q) => p[0] - q[0])[0]; return [x + (m[0] + r) * m[1], z + (m[0] + r) * m[2]]; }

// ---------- maszynownia: alarm, konserwator, ustawienia początkowe ----------
// Fazy: praca (gracz przy szafie) → alarm (ile sekund na schowanie) → idzie → resetuje → wychodzi → praca. Od drugiego alarmu Janusz zagląda do zapowiedzianych kryjówek.
export class Obchod {
  constructor({ szybszy = 0 } = {}) { this.n = 0; this.faza = 'praca'; this.szybszy = szybszy; this.sprawdzi = []; this.zapowiedz = []; this.podpatrzyl = 0; }
  get czas() { return max(4.5, [9, 7.5, 6][min(2, this.n - 1)] - this.szybszy); }
  alarm() { if (this.faza !== 'praca') return; this.n++; this.faza = 'alarm'; this.t = this.czas; this.sprawdzi = this.zapowiedz; this.podpatrzyl = 0; }
  // Po wyjściu mówi, gdzie zajrzy następnym razem: raz do jednego miejsca, potem do dwóch.
  zapowie(los = Math.random) { const l = KRYJOWKI_M.map((k) => k.id), ile = min(2, this.n); this.zapowiedz = []; while (this.zapowiedz.length < ile) { const k = l.splice(floor(los() * l.length), 1)[0]; this.zapowiedz.push(k); } return this.zapowiedz; }
  znajdzie(gdzie) { return !gdzie || this.sprawdzi.includes(gdzie); }
}
