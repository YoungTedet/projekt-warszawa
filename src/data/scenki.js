// Scenki: rozmowy, które są częścią zdarzenia. Tu same dane i ruch psów, bez three.js; rysuje je people/scenki-widok.js, a sprawdza scripts/scenki-test.mjs.
// Miejsce: x, z, ang; układ sceny ma oś q w przód (kierunek ang) i p w bok. Akty są przypięte do numerów kwestii rozmowy (od zera): akt trwa do początku następnego.
// Bez nagrań scenka żyje bez słów (akty z `cicho`). `zastepcza` = nagrana rozmowa tylko do podglądu ?scenka=<id>, zanim powstaną właściwe nagrania.
import { BREEDS, sizeOf, wrap } from '../people/dog-rig.js';

const rasa = (id) => BREEDS.findIndex((b) => b.id === id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const SCENKI = [{
  id: 'psy', nazwa: 'Dwóch gości z psami', rozmowa: '184', zastepcza: '47', x: 189, z: 60, y: 0, ang: Math.PI, promien: 3, noc: true, kwestii: 30,
  czasy: [1.72, 1.96, 2.53, 2.57, 2.04, 1.98, 1.14, 2.81, 1.8, 2.25, 2.36, 3.84, 5.31, 2.02, 1.73, 3.57, 1.3, 2.07, 2.85, 3.15, 1.8, 3.1, 4.91, 2.13, 2.51, 1.11, 1.15, 4.09, 1.99, 1.79], // s: kwestia razem z przerwą przed nią; dla testu ruchu, w grze liczy się nagranie
  osoby: [
    { kto: 'Pan z labradorem', q: 0, p: -1.25, patrz: [0.7, -0.1], ziarno: 0.417, opt: { woman: false, age: 0.55, fit: 'jeans', with: ['cap'], without: ['tote', 'bag', 'sun', 'phones', 'pack'] }, wyjscie: [[-1.5, -3.5], [-2.2, -9]] },
    { kto: 'Pan z jamnikiem', q: 0, p: 1.25, patrz: [0.7, 0.1], ziarno: 0.733, opt: { woman: false, age: 0.5, fit: 'shirt', with: ['glasses'], without: ['tote', 'bag', 'sun', 'phones', 'pack', 'cap'] }, wyjscie: [[-1.5, 3.5], [-2.2, 9]] },
  ],
  psy: [{ pan: 0, rasa: rasa('labrador'), siersc: 0, ziarno: 0.213, smycz: 3.6 }, { pan: 1, rasa: rasa('jamnik'), siersc: 0, ziarno: 0.587, smycz: 3.6 }],
  srodek: [0.95, 0],
  cicho: [['nosy', 6], ['krag', 9], ['wacha', 7], ['siad', 9], ['kragW', 8], ['wacha2', 6], ['oplot', 8], ['zaplatane', 5], ['odplot', 8]],
  akty: [[0, 'nosy'], [3, 'krag'], [7, 'wacha'], [10, 'siad'], [13, 'patrzy'], [15, 'kragW'], [19, 'oplot'], [22, 'zaplatane'], [26, 'odplot'], [29, 'odejscie']],
  // Gesty osób: [od kwestii, do kwestii, osoba, ruch, wzrok]; wzrok: 'psy', 'on' (rozmówca), 'nogi'.
  gesty: [[7, 8, 1, 'laugh', 'psy'], [13, 14, 1, 'fist', 'on'], [16, 17, 0, null, 'on'], [17, 18, 1, null, 'on'], [22, 24, 0, null, 'nogi'], [23, 24, 1, null, 'nogi'], [25, 26, 1, 'nogaP', 'nogi'], [26, 27, 1, 'nogaL', 'nogi'], [28, 30, 0, null, 'on'], [28, 30, 1, null, 'on']],
}, {
  // Oś q = kierunek jazdy. Dziadek stoi tyłem do nadjeżdżającego i odskakuje w bok (p dodatnie), wprost do wnuczki.
  id: 'kukiriniarz', nazwa: 'Kukiriniarz prawie wjeżdża w dziadka', rozmowa: '204', zastepcza: '47', x: 152, z: 224, y: 0, ang: 2.88, noc: true, kwestii: 17,
  czasy: [2.26, 1.41, 3.48, 2.99, 3.86, 1.29, 1.91, 3.71, 1.69, 2.56, 4.16, 0.98, 2.16, 2.36, 1.61, 1.98, 3.65],
  osoby: [
    { kto: 'Chłopak', jedzie: true, ziarno: 0.317, opt: { woman: false, age: 0.24, fit: 'jeans', style: 'buzz', hair: '#4a2f1c', bag: '#1d1e22', with: ['hood', 'cross'], without: ['tote', 'backpack', 'cap', 'hat', 'sun', 'phones', 'glasses', 'watch'] } },
    { kto: 'Dziadek', q: 0, p: 0.5, kat: 0.12, skok: 'heartR', ziarno: 0.871, opt: { woman: false, age: 0.93, fit: 'shirt', with: ['glasses'], without: ['tote', 'cross', 'backpack', 'phones', 'sun'] } },
    { kto: 'Wnuczka', q: 0.62, p: 1.62, kat: -2.2, lapie: true, ziarno: 0.529, opt: { woman: true, age: 0.3, fit: 'jeans', style: 'tail', without: ['tote', 'phones', 'sun', 'backpack'] } },
  ],
  jazda: { od: -30, do: 40, v: 6.6, tor: -0.22, szer: 1.5, okrzyk: 12.5, najblizej: 5, luka: 14.5, cierpi: 7, rozbieg: 10 }, // m i m/s; okrzyk = odległość przed dziadkiem, od której rusza rozmowa (nagranie potrzebuje chwili na wczytanie), najblizej = później już nie woła, luka = tyle metrów przed dziadkiem czeka na wolny tor, cierpi = po tylu sekundach czekania zadowala się mniejszą prędkością
  akty: [[0, 'przejazd'], [2, 'po']],
  gesty: [[2, 3, 1, 'gape', 'jazda'], [4, 5, 1, 'temple', 'on'], [6, 7, 1, 'gape', 'on'], [7, 8, 2, 'shrug', 'on'], [8, 9, 1, 'shrug', 'on'], [10, 11, 1, 'fist', 'jazda'], [14, 15, 1, 'shoo', 'jazda'], [15, 16, 2, 'shame', 'on'], [16, 17, 1, 'laugh', 'on']],
}];

export const naSwiat = (S, q, p) => { const c = Math.cos(S.ang), s = Math.sin(S.ang); return [S.x + c * q - s * p, S.z + s * q + c * p]; };
// Miejsce przy torze hulajnogi wyłączone z chodzenia: [x, z, promień] (wspólne dla gry i testu).
export const tor = (S) => { const T = [[0.3, 1.1, 1.3]]; for (let q = S.jazda.od - 1; q < 6; q += 1) T.push([q, S.jazda.tor, q > -S.jazda.luka - 2 ? 0.95 : 0.75]); return T; };
export const slupki = (S) => tor(S).map(([q, p, r]) => [...naSwiat(S, q, p), r]);
export const aktDla = (S, nr) => { let a = S.akty[0][1]; for (const [od, co] of S.akty) if (nr >= od) a = co; return a; };
export const gest = (S, nr, kto) => S.gesty.find(([a, b, k]) => k === kto && nr >= a && nr < b) ?? null;

// Odległość osi dwóch psów (od zadu do pyska), liczona z pięciu punktów na każdym.
const V = [0, 0]; export function oddziel(a, b) { let best = 1e9; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const s = -a.size.tail * 0.8 + ((a.size.tail * 0.8 + a.size.nose * 0.9) * i) / 4, t = -b.size.tail * 0.8 + ((b.size.tail * 0.8 + b.size.nose * 0.9) * j) / 4, x = a.x + Math.cos(a.ang) * s - b.x - Math.cos(b.ang) * t, z = a.z + Math.sin(a.ang) * s - b.z - Math.sin(b.ang) * t, d = Math.hypot(x, z); if (d < best) { best = d; V[0] = x; V[1] = z; } } return best; }

// Dwa psy jednej scenki. Współrzędne sceny (q, p); ludzie = [{ x, z }] też w układzie sceny. krok() posuwa psy o dt w podanym akcie.
export class ParaPsow {
  constructor(S) {
    this.S = S; this.t = 0; this.akt = null; this.M = S.srodek; const [mx, mz] = S.srodek;
    this.psy = S.psy.map((d, i) => ({ breed: d.rasa, coat: BREEDS.slice(0, d.rasa).reduce((n, b) => n + b.coats.length, 0) + d.siersc, seed: d.ziarno, long: d.smycz, size: sizeOf(d.rasa), x: mx, z: mz + (i ? 0.75 : -0.75), y: 0, ang: i ? -Math.PI / 2 : Math.PI / 2, v: 0, turn: 0, act: 'stand', gaze: 0, joy: 0.8, loose: false, luk: 0, kat: 0 }));
  }
  start(akt) { this.akt = akt; this.t = 0; for (const d of this.psy) d.kat = Math.atan2(d.z - this.M[1], d.x - this.M[0]); if (akt === 'oplot') for (const d of this.psy) d.luk = 0; }
  // Cel psa i w tym akcie: { x, z, ang, act, v, look }.
  cel(i, dt, ludzie) {
    const S = this.S, d = this.psy[i], o = this.psy[1 - i], [mx, mz] = this.M, side = i ? 1 : -1, A = this.akt, at = (x, z, ang, act = 'stand', v = 0.9, look = 0) => ({ x, z, ang, act, v, look });
    if (A === 'krag' || A === 'kragW') { const w = A === 'krag' ? 1 : -1, r = 0.68, v = 0.62; if (Math.abs(wrap(d.kat - Math.atan2(d.z - mz, d.x - mx))) < 0.9) d.kat += (w * v * dt) / r; const other = this.psy[0].kat + (i ? Math.PI : 0); if (i) d.kat += clamp(wrap(other - d.kat), -0.5 * dt, 0.5 * dt); return at(mx + Math.cos(d.kat + w * 0.35) * r, mz + Math.sin(d.kat + w * 0.35) * r, d.kat + (w * Math.PI) / 2, 'go', v, w * 0.7); }
    if (A === 'nosy' || A === 'patrzy') { const g = (d.size.nose + o.size.nose + 0.06) / 2; return at(mx, mz + side * (g + (A === 'patrzy' ? 0.12 : 0)), (-side * Math.PI) / 2, 'stand', 0.7, A === 'patrzy' ? wrap(Math.atan2(ludzie[d.pan ?? i].z - d.z, ludzie[d.pan ?? i].x - d.x) - d.ang) : 0.15 * Math.sin(this.t * 2 + i)); }
    if (A === 'wacha' || A === 'wacha2') { const lead = A === 'wacha' ? 1 : 0; if (i === lead) return at(mx + (lead ? 0.38 : 0.34), mz, 0, 'stand', 0.6, 0.6 * Math.sin(this.t * 0.9)); return at(mx + (lead ? 0.38 : 0.34) - o.size.tail - d.size.nose - 0.02, mz, 0, 'sniff', 0.6); }
    if (A === 'siad') { const p = i ? 0.5 : -0.5; return at(mx - 0.1, mz + p, Math.PI + side * 0.5, 'sit', 0.7, wrap(Math.atan2(ludzie[i].z - d.z, ludzie[i].x - d.x) - d.ang)); }
    if (A === 'oplot' || A === 'zaplatane' || A === 'odplot') { // pies obchodzi nogi cudzego pana, więc smycz go owija
      const L = ludzie[1 - i], r = 0.6, a0 = Math.atan2(mz - L.z, mx - L.x), w = i ? -1 : 1, top = 3.9, v = 0.75; d.luk = clamp(d.luk + (A === 'odplot' ? -1 : A === 'oplot' ? 1 : 0.4) * (v / r) * dt * (Math.hypot(L.x + Math.cos(a0 + w * d.luk) * r - d.x, L.z + Math.sin(a0 + w * d.luk) * r - d.z) < 0.55 ? 1 : 0), 0, top); const k = d.luk, dir = A === 'odplot' ? -1 : 1, on = A === 'odplot' ? k > 0.05 : k < top - 0.02, a = a0 + w * (k + (on ? dir * 0.3 : 0));
      return at(L.x + Math.cos(a) * r, L.z + Math.sin(a) * r, a0 + w * k + (dir * w * Math.PI) / 2, on ? 'go' : 'sit', v, on ? 0 : wrap(Math.atan2(L.z - d.z, L.x - d.x) - d.ang));
    }
    const L = ludzie[i], c = Math.cos(L.ang ?? 0), s = Math.sin(L.ang ?? 0), out = i ? -1 : 1; return at(L.x + c * 0.45 - s * 0.55 * out, L.z + s * 0.45 + c * 0.55 * out, L.ang ?? 0, 'go', 1.7);
  }
  krok(dt, akt, ludzie) {
    if (!['oplot', 'zaplatane', 'odplot'].includes(akt) && this.psy.some((d) => d.luk > 0.3)) akt = 'odplot'; // przerwana rozmowa: najpierw psy wracają tą samą drogą, dopiero potem robią co innego
    if (akt !== this.akt) this.start(akt); this.t += dt;
    this.psy.forEach((d, i) => {
      const g = this.cel(i, dt, ludzie), dx = g.x - d.x, dz = g.z - d.z, L = Math.hypot(dx, dz), far = L > (d.v > 0.05 ? 0.05 : 0.14) || g.act === 'go', head = far && L > 0.02 ? Math.atan2(dz, dx) : g.ang, off = wrap(head - d.ang), spin = clamp(off * 4.5, -3.4, 3.4); d.turn += ((Math.abs(off) < 0.03 ? 0 : spin) - d.turn) * Math.min(1, dt * 9);
      const pace = far ? Math.min(g.v, 0.12 + L * 1.7) * clamp(Math.cos(off) * 1.4, 0.12, 1) : 0; d.v += clamp(pace - d.v, -4 * dt, 2.4 * dt); d.ang += d.turn * dt; const m = d.v * dt; d.x += Math.cos(d.ang) * m; d.z += Math.sin(d.ang) * m; d.act = d.v > 0.12 ? (g.act === 'sniff' && L < 0.5 ? 'sniff' : 'go') : Math.abs(off) < 0.5 || g.act === 'stand' ? (g.act === 'go' ? 'stand' : g.act) : 'stand'; d.gaze = clamp(g.look, -1.2, 1.2); d.joy = g.act === 'sit' ? 0.5 : 0.95;
    });
    // Psy nie wchodzą w siebie ani w nogi.
    const [a, b] = this.psy, need = a.size.half + b.size.half + 0.05, gap = oddziel(a, b); if (gap < need && gap > 1e-4) { const m = Math.min(need - gap, 2.2 * dt) / 2 / gap; a.x += V[0] * m; a.z += V[1] * m; b.x -= V[0] * m; b.z -= V[1] * m; }
    for (const d of this.psy) for (const L of ludzie) for (const s of [-0.7 * d.size.tail, 0, 0.75 * d.size.nose]) { const x = d.x + Math.cos(d.ang) * s - L.x, z = d.z + Math.sin(d.ang) * s - L.z, r = Math.hypot(x, z) || 1e-3, q = 0.2 + d.size.half; if (r < q) { const m = Math.min(q - r, 1.4 * dt) / r; d.x += x * m; d.z += z * m; } }
  }
  // Punkt, w którym smycz psa i opiera się o nogi cudzego pana, albo null, gdy leci prosto od ręki.
  zaczep(i, hand, ludzie) { const d = this.psy[i], L = ludzie[1 - i], hx = L.x - hand[0], hz = L.z - hand[1], dx = d.x - hand[0], dz = d.z - hand[1], D = Math.hypot(dx, dz) || 1, t = (hx * dx + hz * dz) / (D * D), w = i ? -1 : 1; if (d.luk < 1.2) return null; const side = (dx * hz - dz * hx) / D, R = 0.17; if (t < 0.05) return null; if (Math.abs(side) > R && Math.sign(side) !== w && d.luk < 3) return null; const nx = -dz / D, nz = dx / D, k = d.luk > 2.4 ? 1 : (d.luk - 1.2) / 1.2; return [L.x + nx * w * R * -k, L.z + nz * w * R * -k]; }
}

// Przejazd hulajnogi wzdłuż osi sceny: pełna prędkość, ale nikogo nie dotyka: omija bokiem, a gdy nie ma którędy, hamuje. `ludzie` = [{ q, p, vq, vp, r }], r = wymagany odstęp osi od środka osoby, swoj = dziadek ze sceny, przy którym nie zwalnia.
export class Przejazd {
  constructor(J) { this.J = J; this.reset(); }
  reset() { Object.assign(this, { q: this.J.od, p: this.J.tor, v: 0, dp: 0, jedzie: false, koniec: false, stoi: 0, ciasno: 0, do: null }); } // `do` = miejsce, w którym ma się zatrzymać
  // Próba na sucho: czy przy obecnym ruchu ludzi minie dziadka po swoim torze, nie zwalniając poniżej `tempo`.
  proba(ludzie, tempo = 5) {
    const c = (this.kopia ??= new Przejazd(this.J)), L = ludzie.map((o) => ({ ...o })); Object.assign(c, { q: this.q, p: this.p, v: this.v, dp: this.dp, jedzie: true, koniec: false, stoi: 0, ciasno: 0 });
    for (let t = 0; t < 12; t += 0.05) { c.krok(0.05, L); for (const o of L) if (!o.swoj) { o.q += (o.vq || 0) * 0.05; o.p += (o.vp || 0) * 0.05; } if (c.q > 1.2) return true; if (c.q > -5 && c.v < tempo) return false; if (c.q > -4 && Math.abs(c.p - this.J.tor) > 0.35) return false; } return false;
  }
  // Odległość osoby od hulajnogi, czyli odcinka o długości 1,2 m wzdłuż jazdy.
  od(q, p) { return Math.hypot(Math.max(0, Math.abs(q - this.q) - 0.6), p - this.p); }
  krok(dt, ludzie) {
    if (!this.jedzie) return; const J = this.J, L = this.J.do - this.q; if (L <= 0.05) { this.v = 0; this.jedzie = false; this.koniec = true; return; }
    this.stoi = this.v < 0.1 ? this.stoi + dt : 0; if (this.stoi > 3) this.ciasno = 6; this.ciasno -= dt; const M = this.ciasno > 0 ? 0.66 : 1; // zastawiony chodnik: po chwili przeciska się krokiem
    this.wolny = true; /* c = pas, na który chce zjechać; liczy się miejsce, w którym zdąży być przy danej osobie */ const wolne = (c) => { let m = 9, stop = 1e9; for (const o of ludzie) { const d = o.q - this.q; if (d < -1 || d > 14 || (d < 1 && Math.abs(o.p - this.p) > 0.5 && Math.abs(c - this.p) < 0.3)) continue; /* kto jest już obok, nie zagradza drogi */ const t = Math.max(0, d) / Math.max(2, this.v - (o.vq || 0)), w = 1.5 * Math.max(0, t - 0.25), z = Math.abs(o.p + (o.vp || 0) * t - this.p - clamp(c - this.p, -w, w)) - M * (o.r ?? 0.75); m = Math.min(m, z); if (z < 0) stop = Math.min(stop, d); } return [m, stop]; };
    let best = J.tor, top = -1e9, stop = 1e9; for (let c = -J.szer; c <= J.szer + 1e-6; c += 0.25) for (const k of [c, J.tor]) { const [m, st] = wolne(k), sc = Math.min(m, 0.1) * 40 - Math.abs(k - J.tor) - 0.6 * Math.abs(k - this.p); if (sc > top) { top = sc; best = k; stop = st; } }
    const teraz = wolne(this.p)[1]; let bok = clamp((best - this.p) * 2.6, -1.9, 1.9) * clamp(this.v / (M < 1 ? 0.4 : 1.2), M < 1 ? 0.25 : 0, 1);
    for (const o of ludzie) { const d = o.q - this.q, z = o.p - this.p, r = M * (o.r ?? 0.75) + 0.1; if (Math.abs(d) < 1.3 && Math.abs(z) < r) { if (bok * z > 0) bok = 0; bok -= Math.sign(z) * 1.2 * (r - Math.abs(z)) * clamp(this.v, 0, 1); } } // nie skręca w kogoś, kto jest tuż obok, tylko się odsuwa
    this.dp += clamp(bok - this.dp, -7 * dt, 7 * dt); this.wolny = stop > 1e8; let cel = Math.min(J.v, Math.sqrt(Math.max(0, 2 * 2.2 * L))); if (this.do !== null && this.do > this.q - 0.3) cel = Math.min(cel, Math.sqrt(2 * 2.2 * Math.max(0, this.do - this.q))); const near = Math.min(stop, teraz < (this.v * this.v) / 8 + 1.8 ? teraz : 1e9); if (near < 1e8) cel = Math.min(cel, Math.max(stop > 1e8 && near > (M < 1 ? 0.6 : 1.35) ? 0.7 : 0, Math.sqrt(Math.max(0, 2 * 4 * (near - 1.6))))); // gdy obok jest wolno, powoli objeżdża
    for (const o of ludzie) { const d = o.q - this.q, z = Math.abs(o.p - this.p); if (!o.swoj && d > 0 && d < 9 && z < 0.55 * M) cel = Math.min(cel, Math.sqrt(12 * Math.max(0, d - 1.45))); if (!o.swoj && d > -0.2 && d < 2.4 && z < M * (o.r ?? 0.75) + 0.15 && (d > 0.6 || z < 0.5)) cel = Math.min(cel, d < 1.35 && z < 0.55 * M ? 0 : 1.1); }
    if (this.v < 2.5 && this.ciasno <= 0) for (const o of ludzie) { if (o.swoj || o.q < this.q - 0.6 || Math.hypot(o.vq || 0, o.vp || 0) < 0.3) continue; const g = Math.max(0, (o.r ?? 0.85) - 0.85), a = this.od(o.q, o.p) - g, b = this.od(o.q + (o.vq || 0) * 0.4, o.p + (o.vp || 0) * 0.4) - g; if (b < 0.7 && b < a) cel = 0; } // ktoś właśnie na niego wchodzi: staje i go przepuszcza
    this.v += clamp(cel - this.v, -8 * dt, 2.6 * dt); this.v = Math.max(0, this.v); this.q += this.v * dt; this.p += this.dp * dt;
  }
}
// Przebieg zdarzenia z hulajnogą, bez three.js: podjeżdża, na `luka` metrów przed dziadkiem w razie potrzeby staje i czeka na wolny tor, potem się rozpędza, woła i mija dziadka o włos.
// Fazy: czeka → jedzie → rozped → okrzyk → po; `nic` = przejechał spokojnie, bo nie doczekał się przerwy w ruchu. Po J.cierpi sekundach czekania rusza mimo ludzi, a ci odskakują; sam `Przejazd` nadal przed nimi hamuje.
export class Zdarzenie {
  constructor(S) { this.J = S.jazda; this.D = S.osoby[1]; this.P = new Przejazd(S.jazda); this.reset(); }
  reset() { this.P.reset(); this.faza = 'czeka'; this.tf = 0; this.spr = 0; this.czekal = 0; this.mus = false; this.tyl = false; this.cofa = 0; }
  // Kiedy piesi odskakują: od okrzyku, a po długim czekaniu już od ruszenia, bo wtedy rozpędza się mimo ludzi na torze.
  get straszy() { return this.faza === 'okrzyk' || this.faza === 'po' || (this.mus && this.faza === 'rozped'); }
  // `wolno` = scenka może ruszyć (gracz blisko i patrzy, lektor wolny). Zwraca true w chwili okrzyku.
  krok(dt, L, wolno) {
    const P = this.P, J = this.J, dq = this.D.q - P.q; this.tf += dt; if (this.faza === 'czeka' && wolno) { this.faza = 'jedzie'; P.jedzie = true; P.do = this.D.q - J.luka; }
    if (this.faza === 'jedzie' && !this.tyl && dq < J.luka + 5 && (this.spr -= dt) < 0) { this.spr = 0.12; if (P.v < 0.8) this.czekal += 0.12; const c = this.czekal; this.mus = c >= J.cierpi; if (this.mus || P.proba(L, c < J.cierpi * 0.5 ? 5 : 4)) { this.faza = 'rozped'; P.do = null; } }
    this.cofa = 0; if (this.faza === 'rozped' && P.stoi > 4) this.wroc(); // utknął w ludziach: próbuje jeszcze raz
    if (this.faza === 'jedzie' && this.tyl && P.v < 0.1) { this.czekal += dt; if (dq >= J.rozbieg || this.czekal > J.cierpi + 8) this.tyl = false; else { if (!L.some((o) => !o.swoj && o.q < P.q && o.q > P.q - 1.9 && Math.abs(o.p - P.p) < (o.r ?? 0.75))) { this.cofa = 1.1; P.q -= 1.1 * Math.min(dt, 0.05); } P.v = 0; P.do = P.q; return false; } }
    P.krok(Math.min(dt, 0.05), L); if (this.faza !== 'rozped') return false;
    if (dq < J.okrzyk && dq > J.najblizej && P.v > 3.6 && (P.proba(L, 3) || (P.wolny && (this.mus || dq < J.najblizej + 2)))) { this.faza = 'okrzyk'; return true; }
    if (dq <= J.najblizej && dq > J.najblizej - 1) this.wroc(); /* ktoś wszedł w tor: hamuje przed dziadkiem, cofa się i rusza jeszcze raz */ else if (dq < 2.5) this.faza = 'nic'; return false;
  }
  wroc() { const P = this.P; this.faza = 'jedzie'; this.tyl = true; this.czekal = this.J.cierpi; P.do = P.q + Math.max(0.3, (P.v * P.v) / 12);
  }
}
