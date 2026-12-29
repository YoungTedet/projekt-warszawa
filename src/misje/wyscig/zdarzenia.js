// Wszystko, co dzieje się na trasie wyścigu, jest wyreżyserowane: kto, kiedy i którędy idzie albo jedzie. Bez three.js, wygląd jest w widok.js.
// Czas zdarzenia liczy się od chwili, gdy dojedzie do niego gracz (0 = jest na miejscu), więc każdy numer rozgrywa się tuż przed nim, niezależnie od tego, jak szybko jedzie.
import { punkt, rzut, wrap, DL } from './trasa.js';
const { hypot, atan2, sin, cos, min, max, abs, sign, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ease = (k) => k * k * (3 - 2 * k);
// k: klatki [czas s, metry wzdłuż trasy od miejsca zdarzenia, metry w prawo od osi]. co: 'czlowiek' | 'auto' | 'szyba' | 'karton' | 'rampa'. ruch: chód, stoi: ruch na postoju.
const os = (ruch, k, o = {}) => ({ co: 'czlowiek', ruch, k, ...o }), auto = (typ, k, o = {}) => ({ co: 'auto', typ, k, ...o });
// Prosto w poprzek trasy stałym tempem; w chwili 0 jest w odległości `teraz` od osi.
const wpoprzek = (v, teraz, ds = 0, od = -7, do_ = 6) => [[od, ds, teraz + v * od], [do_, ds, teraz + v * do_]];
const wycieczka = Array.from({ length: 10 }, (_, i) => os(['walkM', 'tourist', 'walkW', 'walkCup'][i % 4], wpoprzek(1.1, (i < 5 ? 1.75 + (4 - i) * 0.95 : -1.75 - (i - 5) * 0.95), (i % 3 - 1) * 0.35, -8, 9), { ziarno: 0.31 + i * 0.043, przewodnik: i === 0 }));
export const ZDARZENIA = [
  { id: 'golebie', s: 121, golebie: true, omija: 0.2, aktorzy: [os('old', [[-9, 1.5, 3.4], [9, 1.5, 3.4]], { stoi: 'talk', starsza: true, krzyk: ['Moje gołąbki!', 'Barbarzyńcy na kółkach!'] })] },
  { id: 'biegacze', s: 163, omija: -0.9, aktorzy: [os('nJog2', [[-5, 13, -0.5], [-1.1, 3, -0.5], [0, 0, -1.9], [4, -11, -1.9]], { sport: true, ziarno: 0.21, krzyk: ['Lewa wolna, prawa wolna!'] }), os('nJog2', [[-5, 13.5, 0.6], [-1.1, 3.4, 0.6], [0, 0.4, 1.9], [4, -10.5, 1.9]], { sport: true, kobieta: true, ziarno: 0.62, krzyk: ['Zepsułeś mi tempo!'] })] },
  { id: 'wycieczka', s: 265, omija: 0, aktorzy: wycieczka, krzyk: ['Proszę państwa, a to są hulajnogi.', 'Trzymamy się razem!', 'Nagrałeś to? Nagrałeś?'] },
  { id: 'szyba', s: 303, omija: -2.6, aktorzy: [{ co: 'szyba', k: wpoprzek(0.95, 0.5) }, os('walkBag', wpoprzek(0.95, 2.05), { robotnik: true, krzyk: ['UWAGA, SZYBA!', 'To była ostatnia taka szyba!'] }), os('walkBag', wpoprzek(0.95, -1.05), { robotnik: true, ziarno: 0.71, krzyk: ['Nieee! Trzecia dzisiaj!'] })] },
  { id: 'kurier', s: 440, omija: 1.9, aktorzy: [os('walkBag', [[-6, 1, -4.4], [0, 0, -0.35], [4, 0, 2.4]], { ziarno: 0.44, krzyk: ['Moje paczki!', 'Uszkodzone przez hulajnogę, wpisuję!'] }), ...[0, 1, 2, 3].map((i) => ({ co: 'karton', k: [[-6, 0.95, -4.05], [0, -0.05, 0], [4, -0.05, 2.75]], h: 0.95 + i * 0.29, w: 0.44 - i * 0.05, stos: 'kurier' }))] },
  { id: 'rampa', s: 524, omija: 2.7, aktorzy: [{ co: 'rampa', k: [[-9, 0, 0], [9, 0, 0]], L: 3.4, w: 2.3, h: 0.72 }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ co: 'karton', k: [[-9, 4.1 + (i % 3) * 0.55, i < 3 ? -0.5 : 0.5], [9, 4.1 + (i % 3) * 0.55, i < 3 ? -0.5 : 0.5]], h: 0.24, w: 0.48 })), os('idle', [[-9, 4, -2.9], [9, 4, -2.9]], { stoi: 'clap', ziarno: 0.2, krzyk: ['Leeeci!', 'Dawaj na rampę!'] }), os('idle', [[-9, 6, -3.1], [9, 6, -3.1]], { stoi: 'photo', ziarno: 0.56, kobieta: true, krzyk: ['Mam to na filmie!'] })] },
  { id: 'zdjecie', s: 606, omija: -1.7, aktorzy: [os('walkPhone', [[-7, 0, 3.3], [-3, 0, 3.0], [-0.4, 0, 0.7], [6, 0, 0.7]], { tylem: true, stoi: 'photo', kobieta: true, ziarno: 0.37, krzyk: ['Jeszcze krok do tyłu i... aaa!'] }), os('idle', [[-9, 0.4, 5.6], [9, 0.4, 5.6]], { stoi: 'hip', ziarno: 0.83, krzyk: ['Za tobą! ZA TOBĄ!'] })] },
  { id: 'cofa', s: 700, omija: 1.9, aktorzy: [auto('hatchback', [[-6, 0, -8.6], [-2.6, 0, -8.4], [-0.5, 0, -2.5], [7, 0, -2.5]], { tylem: true, klakson: 0 })] },
  { id: 'dostawczak', s: 775, omija: 2.2, aktorzy: [auto('van', [[-6, 62, -2.2], [0, 1, -2.0], [5, -46, -2.2]], { swiatla: true, klakson: -2.2 })] },
  { id: 'taksowka', s: 872, omija: 2.4, aktorzy: [auto('taxi', [[-7, -34, 0.2], [-2.2, -3, 0.2], [-0.8, 1.6, 0], [2.2, 2.2, 0], [9, 40, 0]], { klakson: 0.4 })] },
  { id: 'kartony', s: 962, omija: -2.0, aktorzy: [...Array.from({ length: 9 }, (_, i) => ({ co: 'karton', k: [[-9, (i % 2) * 0.3, -0.2 + (i % 3) * 0.62], [9, (i % 2) * 0.3, -0.2 + (i % 3) * 0.62]], h: 0.26 + Math.floor(i / 3) * 0.5, w: 0.5 })), os('idle', [[-9, 1.2, -3.4], [9, 1.2, -3.4]], { stoi: 'gape', ziarno: 0.66, krzyk: ['Ja to dopiero ułożyłem!'] })] },
  { id: 'rura', s: 1091, omija: 1.3, aktorzy: [os('walkBag', [[-6, 0, -5.8], [0, 0, -0.9], [2, 0, -0.9], [7, 0, -4]], { robotnik: true, ziarno: 0.52, krzyk: ['Tu się buduje, a nie jeździ!'] }), os('shoo', [[-9, 8, 2.1], [9, 8, 2.1]], { robotnik: true, stoi: 'shoo', ziarno: 0.77, krzyk: ['Kask! Gdzie kask?!', 'Wypad z budowy!'] })] },
  // `kat`: ulica biegnie skosem do trasy, więc klatki są w jej osiach: [czas, metry wzdłuż ulicy, metry w prawo od jej środka].
  { id: 'ulica', s: 1176, kat: 168, omija: 0, aktorzy: [auto('suv', [[-4, -34, 1.5], [-0.9, 4.5, 1.5], [1.6, 34, 1.5]], { klakson: -1.4 }), auto('hatchback', [[-4, 34, -1.7], [-1.2, 10.8, -1.7], [-0.4, 8.8, -1.7], [2.2, 8.8, -1.7], [6, -34, -1.7]], { klakson: -0.8, swiatla: true })] },
  { id: 'meta', s: 1234, omija: 0, aktorzy: [[-3.6, 1], [-3.2, -1.4], [3.1, 0.4], [3.4, -2.2], [-3.4, 3.4], [3.3, 3]].map(([off, ds], i) => os('idle', [[-9, ds, off], [9, ds, off]], { stoi: ['clap', 'shout', 'clap', 'photo', 'shout', 'clap'][i], ziarno: 0.12 + i * 0.137, twardy: true, krzyk: ['Dawaj, Oskar!', 'OSKAR! OSKAR!', 'Cisnij!'] })) },
];
export const OMIJA = [...ZDARZENIA.map((z) => ({ s: z.s, off: z.omija })), { s: 353, off: -1.2 }, { s: 402, off: 1.4 }, { s: 1058, off: -1.7 }].sort((a, b) => a.s - b.s); // trzy ostatnie: stały mebel, róg wieży i słupek na samej osi
const WCZESNIEJ = 7; // s: tyle przed dojazdem gracza zaczyna się numer
// Pozycja aktora w chwili t.
export function wChwili(k, t) { let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const a = k[i], b = k[min(k.length - 1, i + 1)], u = clamp((t - a[0]) / max(0.01, b[0] - a[0])); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }

export function gdzie(Z, k, t) { const [a, b] = wChwili(k, t); if (Z.kat === undefined) return punkt(Z.s + a, b); const p = punkt(Z.s), r = (Z.kat * PI) / 180; return { x: p.x + cos(r) * a - sin(r) * b, z: p.z + sin(r) * a + cos(r) * b, ang: r }; }
let los = 7; const rnd = () => (los = (los * 16807) % 2147483647) / 2147483647;
export class Rezyser {
  // wolne(x, z) → czy da się tam stać; zdarza(co, dane): krzyk, klakson, szyba, karton, styk, golebie
  constructor({ wolne = () => true, zdarza = () => {} } = {}) {
    this.zdarza = zdarza; this.zd = ZDARZENIA.map((d) => { const z = { ...d, t: -99, gra: false, po: false }; z.l = d.aktorzy.map((a, i) => ({ ...a, z, i, live: false, x: 1e6, z_: 1e6 })); return z; }); this.wolne = wolne; this.tlo(); this.aktorzy = [...this.zd.flatMap((z) => z.l), ...this.przechodnie]; this.zeruj();
  }
  // Statyści w tle: idą brzegiem trasy, każdy ma swój odcinek; ruszają, gdy gracz jest 90 m przed nimi.
  tlo() {
    los = 77; this.przechodnie = []; const RUCH = ['walkM', 'walkW', 'stroll', 'walkPhone', 'walkCup', 'heels', 'pocketOne', 'loose', 'walkBag', 'walkCall', 'straps', 'old'];
    for (let s = 112; s < DL - 60; s += 6.5) {
      const q = punkt(s), str = rnd() < 0.5 ? -1 : 1, m = str < 0 ? q.l : q.r, off = str * (3.1 + rnd() * 2.6), kier = rnd() < 0.62 ? -1 : 1, v = 1.05 + rnd() * 0.4, zi = rnd(), ruch = RUCH[Math.floor(rnd() * RUCH.length)]; if ((s > 672 && s < 940) || m < abs(off) + 0.5) continue;
      if (ZDARZENIA.some((z) => s > z.s - 14 && s < z.s + 14)) continue; let ok = true; for (let d = -9; d <= 9; d += 1) { const p = punkt(s + d * kier, off); if (!this.wolne(p.x, p.z)) { ok = false; break; } } if (!ok) continue;
      this.przechodnie.push({ co: 'czlowiek', tlo: true, ruch, s, off, kier, v: ruch === 'old' ? 0.75 : v, ziarno: zi, live: false, x: 1e6, z_: 1e6, krzyk: ['Ej!', 'Wolniej!', 'Wariaci!', 'Po chodniku?!', 'Dzwonię po kogoś!', 'Uważaj!'] });
    }
  }
  zeruj() { for (const z of this.zd) { z.t = -99; z.gra = z.po = false; } for (const a of this.aktorzy) Object.assign(a, { live: false, x: 1e6, z_: 1e6, y: 0, ang: 0, v: 0, skok: null, lec: null, rozbita: false, styk: false, tau: 0, krzyknal: false, klak: false, robi: null }); }
  krok(dt, G, R = null) {
    for (const Z of this.zd) {
      const d = Z.s - G.s, eta = d > 0 ? d / max(G.v, 7) : d / 9; if (!Z.gra) { if (Z.po || d < -5 || eta > WCZESNIEJ) continue; Z.gra = true; Z.t = -eta; if (Z.golebie) this.zdarza('golebie', Z); }
      Z.t = Z.t < 0 ? min(0.02, Z.t + dt * clamp(1 + (-eta - Z.t) * 1.4, d > 3 && Z.t > -0.35 ? 0 : 0.35, 2)) : Z.t + dt; if (Z.t > 9 && d < -40) { Z.gra = false; Z.po = true; for (const a of Z.l) a.live = false; continue; }
      for (const a of Z.l) { const q = gdzie(Z, a.k, Z.t), px = a.x, pz = a.z_, byl = a.live; a.t = Z.t; this.postaw(a, q, dt, byl ? px : q.x, byl ? pz : q.z, G, R); if (a.co === 'auto' && a.klakson !== undefined && !a.klak && Z.t > a.klakson) { a.klak = true; this.zdarza('klakson', a); } }
    }
    for (const a of this.przechodnie) { const d = a.s - G.s; if (!a.live && !(d > 20 && d < 92)) continue; if (a.live && d < -45) { a.live = false; continue; } if (!a.live) a.tau = 0; a.tau = min(9 / a.v, a.tau + dt); const q = punkt(a.s + a.kier * a.v * (a.tau - 4), a.off); this.postaw(a, q, dt, a.live ? a.x : q.x, a.live ? a.z_ : q.z, G, R); }
  }
  postaw(a, q, dt, px, pz, G, R) {
    if (a.lec) return this.lot(a, dt); if (a.rozbita) return; const pierwszy = !a.live; a.live = true; let x = q.x, z = q.z;
    if (a.co === 'czlowiek') {
      // Ucieka w ostatniej chwili: gdy ktoś jedzie prosto na niego.
      if (!a.skok && !a.twardy) for (const J of R ? [G, R] : [G]) { const c = cos(J.tor), s = sin(J.tor), u = (x - J.x) * c + (z - J.z) * s, w = -(x - J.x) * s + (z - J.z) * c; if (J.v > 4 && u > -0.2 && u < J.v * 0.5 + 0.5 && abs(w) < 0.95) { const k = sign(w || 1); let ux = -s * k, uz = c * k; if (!this.wolne(x + ux * 1.3, z + uz * 1.3)) { ux = -ux; uz = -uz; } a.skok = { t: 0, ux, uz, ile: 1.5 - min(0.6, abs(w) * 0.6) }; this.krzyk(a); break; } }
      if (a.skok) { a.skok.t += dt; const k = ease(clamp(a.skok.t / 0.42)) * a.skok.ile; x += a.skok.ux * k; z += a.skok.uz * k; }
    }
    const dx = x - px, dz = z - pz, v = dt > 0 && !pierwszy ? hypot(dx, dz) / dt : 0; a.x = x; a.z_ = z; a.v = min(v, 25);
    let ang = v > 0.25 ? atan2(dz, dx) + (a.tylem ? PI : 0) : a.co === 'czlowiek' ? (a.skok || a.stoi ? atan2(G.z - z, G.x - x) : a.ang) : a.ang; if (pierwszy) { const kk = a.k, p2 = kk ? gdzie(a.z, kk, a.t + 0.4) : punkt(a.s + a.kier, a.off); a.ang = hypot(p2.x - x, p2.z - z) > 0.05 ? atan2(p2.z - z, p2.x - x) + (a.tylem ? PI : 0) : q.ang; if (a.co === 'rampa' || a.co === 'karton') a.ang = q.ang; } else if (a.co === 'szyba') a.ang = q.ang + PI / 2; else if (a.co === 'rampa' || a.co === 'karton') a.ang = q.ang; else a.ang += wrap(ang - a.ang) * (1 - Math.exp(-dt * (a.co === 'auto' ? 9 : 10)));
    if (a.co === 'karton') a.y = a.h; a.hamuje = a.co === 'auto' && v < (a.bylo ?? 0) - 0.02; a.bylo = v;
  }
  lot(a, dt) { const L = a.lec; L.vy -= 9.8 * dt; a.x += L.vx * dt; a.z_ += L.vz * dt; a.y = max(a.w * 0.4, a.y + L.vy * dt); if (a.y <= a.w * 0.4 + 0.001) { L.vy = abs(L.vy) > 1 ? abs(L.vy) * 0.35 : 0; L.vx *= 0.75; L.vz *= 0.75; L.w *= 0.6; } L.r += L.w * dt; }
  krzyk(a) { if (a.krzyknal) return; a.krzyknal = true; const l = a.krzyk ?? a.z?.krzyk; if (l?.length) this.zdarza('krzyk', { a, tekst: l[Math.floor(Math.random() * l.length)] }); }
  // Zderzenia hulajnogi gracza z rzeczami na trasie. J: Jazda. Zwraca, w co wjechał: 'auto' przewraca, reszta zwalnia.
  zderz(J) {
    if (J.lezy) return null; let co = null; const c = cos(J.tor), s = sin(J.tor);
    for (const a of this.aktorzy) {
      if (!a.live) continue; const dx = a.x - J.x, dz = a.z_ - J.z; if (abs(dx) > 5 || abs(dz) > 5) continue; const d = hypot(dx, dz);
      if (a.co === 'czlowiek') { const w = abs(-dx * s + dz * c), u = dx * c + dz * s; if (d < 0.55 && J.y < 1.2) { if (!a.styk) { a.styk = true; J.v *= 0.72; J.chybo = min(0.9, J.chybo + 0.22); J.tracony(-dx / (d || 1), -dz / (d || 1), 1.6); this.krzyk(a); this.zdarza('potracil', a); co = 'czlowiek'; } } else if (!a.styk && abs(u) < 0.4 && w < 1.35 && J.v > 7) { a.styk = true; this.zdarza('styk', a); } }
      else if (a.co === 'auto') { const L = a.dl ?? 2.2, W = 0.95, ca = cos(a.ang), sa = sin(a.ang), u = -dx * ca - dz * sa, w = dx * sa - dz * ca, ex = max(0, abs(u) - L), ez = max(0, abs(w) - W), e = hypot(ex, ez); if (e < 0.34 && J.y < 1.3) { const bokiem = abs(u) - L < abs(w) - W, k = bokiem ? sign(w) : sign(u), nx = bokiem ? -sa * k : ca * k, nz = bokiem ? ca * k : sa * k, wbija = max(0, -(c * J.v * nx + s * J.v * nz)) + max(0, a.v * (cos(a.ang) * nx + sin(a.ang) * nz)); J.x += nx * (0.36 - e); J.z += nz * (0.36 - e); if (wbija > 3.6) { if (J.wywroc('auto')) this.zdarza('auto', a); } else J.v *= 0.97; co = 'auto'; } else if (!a.styk && e < 1.15 && J.v > 7) { a.styk = true; this.zdarza('styk', a); } }
      else if (a.co === 'szyba' && !a.rozbita) { const ca = cos(a.ang), sa = sin(a.ang), u = dx * ca + dz * sa, w = -dx * sa + dz * ca; if (abs(u) < 1.35 && abs(w) < 0.32 && J.y < 1.6) { a.rozbita = true; J.v *= 0.86; J.chybo = min(0.85, J.chybo + 0.25); this.zdarza('szyba', a); for (const b of a.z.l) if (b.co === 'czlowiek') this.krzyk(b); co = 'szyba'; } }
      else if (a.co === 'karton' && !a.lec) { if (d < a.w * 0.6 + 0.36 && abs(a.y - J.y - 0.7) < 0.95) { this.wybij(a, J); J.v *= 0.965; this.zdarza('karton', a); co = 'karton'; if (a.stos) for (const b of a.z.l) { if (b.stos === a.stos && !b.lec) this.wybij(b, J); if (b.co === 'czlowiek') this.krzyk(b); } else for (const b of a.z.l) if (b.co === 'karton' && !b.lec && hypot(b.x - a.x, b.z_ - a.z_) < 0.35) this.wybij(b, J, 0.5); } }
    } return co;
  }
  wybij(a, J, k = 1) { a.lec = { vx: cos(J.tor) * J.v * 0.75 * k + (Math.random() - 0.5) * 3, vz: sin(J.tor) * J.v * 0.75 * k + (Math.random() - 0.5) * 3, vy: 1.5 + Math.random() * 3, r: 0, w: (Math.random() - 0.5) * 18 }; }
  rampy() { return this.aktorzy.filter((a) => a.co === 'rampa' && a.live).map((a) => ({ x: a.x, z: a.z_, ang: a.ang, L: a.L, w: a.w, h: a.h })); }
}
