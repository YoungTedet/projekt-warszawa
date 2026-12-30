// Ocena filmowania: czy obiekt jest w kadrze, jak duży, jak blisko środka, czy ręka jest spokojna i czy nic go nie zasłania. Bez three.js i bez DOM; wspólna dla wszystkich zadań z filmowaniem.
// Kadr z martwą strefą w środku (pełna ocena, dopóki obiekt się w niej mieści) i miękką aż do brzegu: pomysł z Composera w Unity Cinemachine, kod własny.
const { sin, cos, max, min, abs, hypot, round, exp } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), wrap = (a) => Math.atan2(sin(a), cos(a));
export const ASPEKT = 4 / 3, TAN = 0.466, OKO = 0.6, WZROST = 1.78; // proporcje filmu; tangens połowy kąta w pionie, liczony ze środka obrazu przy zbliżeniu 1×; siła rybiego oka; m: skater na desce
// Styl: jaką część wysokości kadru ma zajmować postać i jak daleko trzyma się kamerzysta (m).
export const STYLE = { blisko: { nazwa: 'z bliska', od: 0.5, do: 0.86, dystans: 2.7 }, szeroko: { nazwa: 'szeroko', od: 0.3, do: 0.52, dystans: 4.2 },
  nogi: { nazwa: 'same nogi', od: 0.3, do: 0.95, dystans: 2.7, h: 1, srodek: 0.45, zoom: 1.4 }, zdaleka: { nazwa: 'z daleka', od: 0.36, do: 0.7, dystans: 7.5 } }; // h: jak wysoki kawałek postaci ma być w kadrze (bez tego cała), srodek: na jaką wysokość celuje kamera (m), zoom: zbliżenie na początku; z daleka trzeba użyć zbliżenia
export const TRIK_OK = 0.45, WIDAC_OK = 0.75; // od tej średniej oceny i tej części czasu w kadrze trik jest nagrany

// Rybie oko: gdzie na filmie jest punkt z płaskiego obrazu (odwrotność wzoru z tasma.js).
export function soczewka(x, y, K) { const r = hypot(x * ASPEKT, y) / hypot(ASPEKT, 1); if (!K || r < 1e-6) return [x * (1 + (K ?? 0)), y * (1 + (K ?? 0))]; let d = min(r * (1 + K), Math.cbrt((r * (1 + K)) / K)); for (let i = 0; i < 6; i++) d -= (d * (1 + K * d * d) - r * (1 + K)) / (1 + 3 * K * d * d); return [(x * d) / r, (y * d) / r]; }
// Punkt świata na filmie: −1…1 w poziomie i w pionie, z = metry w głąb. kam: { p: [x, y, z], yaw, pitch, tan, K }; tan to tangens połowy kąta płaskiego obrazu przed soczewką, K jej siła.
export function rzut(kam, [x, y, z]) { const dx = x - kam.p[0], dy = y - kam.p[1], dz = z - kam.p[2], s = sin(kam.yaw), c = cos(kam.yaw), f = -dx * s - dz * c, r = dx * c - dz * s, cp = cos(kam.pitch), sp = sin(kam.pitch), g = f * cp + dy * sp, t = max(0.05, g) * kam.tan; const [X, Y] = soczewka(r / (t * ASPEKT), (dy * cp - f * sp) / t, kam.K); return { x: X, y: Y, z: g }; }
// Jeden obraz: { w: ile postaci widać 0–1, x, y: środek, h: część wysokości kadru }.
export function kadr(kam, o) {
  const a = rzut(kam, [o.x, o.y - 0.05, o.z]), b = rzut(kam, [o.x, o.y + (o.h ?? WZROST), o.z]), m = rzut(kam, [o.x, o.y + (o.h ?? WZROST) * 0.52, o.z]); if (m.z < 0.35) return { w: 0, x: Math.sign(m.x) || 1, y: 0, h: 0, z: m.z };
  const h = abs(b.y - a.y) / 2, gora = min(1, max(a.y, b.y)), dol = max(-1, min(a.y, b.y)), pion = clamp((gora - dol) / max(0.02, 2 * h)), pol = max(0.05, (h * 0.42) / ASPEKT), bok = clamp((1 + pol - abs(m.x)) / (2 * pol)); return { w: clamp(max(pion, min(1, (gora - dol) / 1.7)) * bok), x: m.x, y: m.y, h, z: m.z };
}
export const PETARDA = 0.86; // trik złapany prawie idealnie: osobny napis i więcej wyświetleń
export class Ocena {
  constructor(styl = 'blisko') { this.styl = STYLE[styl]; this.t = 0; this.suma = 0; this.q = 0; this.zywa = 0; this.drzy = 0; this.om = [0, 0]; this.byl = null; this.triki = []; this.trik = null; this.slad = []; this.minus = { daleko: 0, blisko: 0, kadr: 0, trzesie: 0, zaslona: 0 }; this.powod = null; }
  // Klatka nagrania. zaslona: coś stoi między kamerą a skaterem. Zwraca ocenę chwili 0–1.
  klatka(dt, kam, obiekt, zaslona = false) {
    const S = this.styl, k = (this.k = kadr(kam, S.h ? { x: obiekt.x, y: obiekt.y, z: obiekt.z, h: S.h } : obiekt)), M = this.minus;
    // Drżenie: ile prędkość kątowa obrazu odbiega od swojej średniej. Zbliżenie je powiększa, tak jak w prawdziwej kamerze.
    if (this.byl && dt > 0) { const w = [wrap(kam.yaw - this.byl[0]) / dt, (kam.pitch - this.byl[1]) / dt], e = 1 - exp(-dt * 4), b = hypot(w[0] - this.om[0], w[1] - this.om[1]) * ((TAN * (1 + (kam.K ?? 0))) / kam.tan); for (const n of [0, 1]) this.om[n] += (w[n] - this.om[n]) * e; this.drzy += (min(4, b) - this.drzy) * (1 - exp(-dt * 6)); } this.byl = [kam.yaw, kam.pitch];
    const r = max(abs(k.x), abs(k.y) * 0.85), srodek = 1 - clamp((r - 0.2) / 0.7), wielkosc = k.h < S.od ? clamp((k.h - S.od * 0.4) / (S.od * 0.6)) : 1 - clamp((k.h - S.do) / (S.do * 0.9)), spokoj = 1 - clamp((this.drzy - 0.35) / 1.5);
    const q = k.w <= 0 ? 0 : k.w * (0.12 + 0.88 * srodek ** 1.25 * (0.25 + 0.75 * wielkosc) * (0.45 + 0.55 * spokoj)) * (zaslona ? 0.25 : 1); this.q = q; this.zywa += (q - this.zywa) * (1 - exp(-dt * 7)); this.t += dt; this.suma += q * dt;
    const braki = { kadr: k.w < 0.6 ? 1.2 : 1 - srodek, daleko: k.h < S.od ? 1 - wielkosc : 0, blisko: k.h > S.do ? 1 - wielkosc : 0, trzesie: (1 - spokoj) * 0.7, zaslona: zaslona ? 1 : 0 }; let naj = null, ile = 0.35; for (const n in braki) { M[n] += braki[n] * dt; if (braki[n] > ile) { ile = braki[n]; naj = n; } } this.powod = naj;
    const T = this.trik; if (T) { T.t += dt; T.suma += q * dt; if (k.w > 0.6 && !zaslona) T.widac += dt; } const n = Math.floor(this.t * 6); while (this.slad.length <= n) this.slad.push(q); return q;
  }
  zacznijTrik(nazwa) { if (!this.trik) this.trik = { nazwa, od: this.t, t: 0, suma: 0, widac: 0 }; }
  // Kończy trik i mówi, czy jest na filmie: { nazwa, q, ok, od, do }.
  skonczTrik(ladowanie = true) { const T = this.trik; if (!T) return null; this.trik = null; const q = T.t ? T.suma / T.t : 0, w = { nazwa: T.nazwa, q, ok: q >= TRIK_OK && T.widac / max(0.01, T.t) >= WIDAC_OK, petarda: ladowanie && q >= PETARDA, od: T.od, do: this.t, gleba: !ladowanie }; this.triki.push(w); return w; }
  // Podsumowanie ujęcia: ocena 0–100 (triki ważą tyle co cała reszta), nagrane triki i to, co najbardziej popsuło obraz.
  wynik() { const srednia = this.t ? this.suma / this.t : 0, l = this.triki, tr = l.length ? l.reduce((n, q) => n + (q.ok ? 0.35 + 0.65 * q.q : q.q * 0.5), 0) / l.length : srednia, [wada, ile] = Object.entries(this.minus).sort((a, b) => b[1] - a[1])[0]; return { ocena: round(100 * clamp((0.5 * srednia + 0.5 * tr) * 1.08)), triki: l, nagrane: l.filter((q) => q.ok).length, petardy: l.filter((q) => q.petarda).length, czas: this.t, slad: this.slad, wada: ile / max(0.1, this.t) > 0.08 ? wada : null }; }
}
