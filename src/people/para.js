// Para: każda osoba idzie sama do swojego miejsca obok drugiej. Bez three.js, bo liczy to też tester (scripts/pary-test.mjs).
// Symulacja (walkers.js) prowadzi punkt pośrodku. Dawniej obie postacie były do niego przyklejone na sztywno, więc przy skręcie albo zawracaniu jedna sunęła po ziemi tyłem.
// `szyk` to kierunek, w poprzek którego stoją: skręca najwyżej tak szybko, jak zdąży przejść osoba po zewnętrznej, a przy zawracaniu odwraca się naraz ze stronami, czyli nikt nie zmienia miejsca.
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ZWROT = 1.75; // o tyle musi się różnić kierunek marszu od szyku, żeby para zamieniła strony, zamiast się obracać

export function szyk(p, dt, sztywno = false) {
  const d = wrap(p.ang - p.szyk); if (sztywno) { p.szyk = p.ang; return; }
  if (!p.razem && Math.abs(d) > ZWROT) { p.szyk = wrap(p.szyk + Math.PI); p.prawa = !p.prawa; p.tyl = -p.tyl; return szyk(p, dt); }
  const lim = p.razem ? 4 : (0.85 * p.v + 0.10) / Math.max(0.16, p.wide / 2); p.szyk = wrap(p.szyk + clamp(d, -lim * dt, lim * dt));
}
// Trzymający się za ręce i dorosły z dzieckiem skręcają jak na zawiasie: im szybciej idą, tym szybciej może skręcać środek, a osoba po wewnętrznej się nie cofa.
export const zawias = (p, spin) => { const lim = (p.v + 0.12) / Math.max(0.16, p.wide / 2); return clamp(spin, -lim, lim); };

// Miejsce osoby w parze: k = 1 lider, −1 towarzysz; `back` = odstęp gęsiego, dzielony po równo. Wynik w `o`.
export function miejsce(p, k, half, back, x, z, o) {
  const C = Math.cos(p.szyk), S = Math.sin(p.szyk), h = k * half * (p.prawa ? 1 : -1), b = k * p.tyl * back * 0.5; o[0] = x + S * h + C * b; o[1] = z - C * h + S * b; return o;
}

// Osoba dochodzi na swoje miejsce własnym krokiem: nigdy tyłem, w bok tylko trochę. `v` i `ang` = marsz pary; `kat` = dokąd patrzy cała para. Stan: b.qx, b.qz, b.kat, b.wroc.
const BLISKO = 0.07, DALEKO = 0.26, SKOK = 1.7;
export function dojdz(b, x, z, v, ang, kat, dt) {
  const ex = x - (b.qx ?? 1e9), ez = z - (b.qz ?? 1e9), err = Math.hypot(ex, ez); if (!(err < SKOK)) { b.qx = x; b.qz = z; b.kat = kat; b.wroc = false; b.obrot = 0; return; }
  if (!(dt > 0)) return; let cel = kat, u = 0, w = 0;
  if (v > 0.06) { const C = Math.cos(ang), S = Math.sin(ang), along = ex * C + ez * S, lat = ez * C - ex * S, side = 0.10 + 0.30 * v; b.wroc = false; u = clamp(v + 4 * along, 0, 1.5 * v + 0.2); w = clamp(4 * lat, -side, side); const prosto = Math.max(0, Math.cos(wrap(ang - b.kat))); b.qx += (C * u * prosto - S * w) * dt; b.qz += (S * u * prosto + C * w) * dt; }
  else { b.wroc = err > (b.wroc ? BLISKO : DALEKO); if (b.wroc) { cel = Math.atan2(ez, ex); const k = Math.max(0, Math.cos(wrap(cel - b.kat))), s = Math.min(0.75, 0.2 + 1.6 * err) * k * k; b.qx += (ex / err) * Math.min(err, s * dt); b.qz += (ez / err) * Math.min(err, s * dt); } }
  const d = wrap(cel - b.kat), r = clamp(d * 9, -3.4, 3.4), k = Math.abs(r * dt) > Math.abs(d) ? d : r * dt; b.kat = wrap(b.kat + k); b.obrot = k / dt;
}
