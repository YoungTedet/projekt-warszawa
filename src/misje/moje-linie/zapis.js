// Zapis własnego przejazdu na desce i jego odtwarzanie. Bez three.js i bez DOM, sprawdza go scripts/moje-linie-test.mjs.
// Zapisujemy stan fizyki deski (src/skate/skater.js) klatka po klatce, a nie klawisze: przejazd wychodzi co do centymetra tak samo, choćby na trasie stanął człowiek, a w zwolnionym tempie da się go płynnie dopełnić między klatkami.
// Nowe pole fizyki, z którego korzysta postać (rider.js) albo dźwięk (board.js), dopisz do LICZBY, STANY albo ZLOZONE; brak wykryje test.
export const LICZBY = ['x', 'y', 'z', 'dir', 'v', 'vy', 'lean', 'wind', 'body', 'spin', 'pitch', 'tilt', 'slide', 'wob', 'impact', 'drga', 'manT', 'grabT', 'charge', 'pushT', 'lead', 'sincePush', 'pushV', 'revT', 'bal', 'balV', 'exitGoal', 'airT', 'landT', 'popY', 'peak', 'deep', 'climb', 'sink', 'land0', 'lip', 'zostalo'];
export const STANY = ['state', 'switched', 'goofy', 'nollie', 'gest', 'grabId', 'grabbing', 'mongo', 'lateF', 'lateB', 'charging', 'popped', 'ramped', 'exitSlide', 'braking', 'trawa', 'onStuds', 'more'];
export const ZLOZONE = ['flip', 'grind', 'man', 'rev', 'left', 'lock', 'leap', 'flips'];
export const PRZERWA = 5, PRZED = 2.6, PO = 1.8, MIN_TRIKI = 2, NAJDLUZEJ = 120; // s: tyle najwyżej mija między trikami jednej linii; ile jazdy zostaje przed pierwszym i po ostatnim triku; od ilu trików przejazd zapisuje się sam; s: pamięć przejazdu
const GESTO = 1 / 80, SKOK = 2.5, { PI, abs, hypot, sin, cos, atan2, max, min } = Math, wrap = (a) => atan2(sin(a), cos(a)), K = LICZBY.length;
const prosty = (v) => v === null || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string';
const plaski = (q) => { const o = {}; for (const k in q) if (prosty(q[k])) o[k] = q[k]; return o; };

// Nagrywa cały czas, gdy gracz jedzie, i sam rozpoznaje linię: kilka trików bez gleby i bez długiej przerwy.
export class Rejestrator {
  constructor(naLinie = () => {}) { this.naLinie = naLinie; this.krawedzie = new WeakMap(); this.numery = new WeakMap(); this.ile = 0; this.ostatni = null; this.nowy(); }
  nowy() { this.t = 0; this.p = []; this.ev = []; this.triki = []; this.trik = null; this.nr = 0; /* od którego triku liczy się jeszcze niezapisana linia */ this.stan = null; }
  // Krawędź bez funkcji i wspólna dla wszystkich klatek ślizgu, żeby zapis był mały.
  krawedz(e) { let k = this.krawedzie.get(e); if (!k) this.krawedzie.set(e, (k = plaski(e))); return k; }
  // Postać poznaje nowy ślizg po tym, że obiekt jest inny, więc zapis pamięta, które klatki mówią o tym samym.
  numer(q) { let n = this.numery.get(q); if (!n) this.numery.set(q, (n = ++this.ile)); return n; }
  zloz(s) { let o = null; for (const k of ZLOZONE) if (s[k]) { if (k === 'flips' && !s.flips.length) continue; const q = k === 'flips' ? { length: s.flips.length } : plaski(s[k]); q.nr = this.numer(s[k]); if (s[k].e) q.e = this.krawedz(s[k].e); (o ??= {})[k] = q; } return o; }
  // Zdarzenie fizyki; przychodzi w trakcie kroku, czyli tuż przed klatką, do której należy.
  zdarzenie(typ, d = {}) {
    if (typ === 'bail') return this.przerwij(); if (typ === 'wrocil') return this.zejscie(); if (!this.p.length) return; this.ev.push({ t: this.t, typ, d: plaski(d) });
    if (typ === 'link') { this.trik ??= this.triki.pop() ?? null; this.nr = min(this.nr, this.triki.length); } // manual albo revert przedłuża poprzedni trik
    else if (typ === 'pop' || typ === 'grind' || typ === 'manual') this.trik ??= { nazwa: '', od: this.t, do: this.t };
    else if (typ === 'land' && d.names?.length) { const T = this.trik ?? { od: max(0, this.t - 0.6) }; this.triki.push({ nazwa: d.names.join(', '), od: T.od, do: this.t }); this.trik = null; }
  }
  krok(s, dt) {
    if (s.state === 'bail' || s.state === 'off') return this.przerwij(); const b = this.p.at(-1); if (b && hypot(b.n[0] - s.x, b.n[2] - s.z) > SKOK + abs(s.v) * dt) this.zejscie(); // przeskok w inne miejsce
    this.t += dt; if (this.p.length && this.t - this.p.at(-1).t < GESTO) return;
    const n = new Float32Array(K); for (let i = 0; i < K - 1; i++) n[i] = s[LICZBY[i]] ?? 0; n[K - 1] = s.grind ? s.slideLeft() : 9;
    let st = this.stan; if (!st || STANY.some((k) => (s[k] ?? null) !== st[k])) st = this.stan = Object.fromEntries(STANY.map((k) => [k, s[k] ?? null])); this.p.push({ t: this.t, n, st, o: this.zloz(s) });
    if (this.trik && s.state === 'roll' && !s.man && !s.rev && this.t - this.trik.od > 0.4 && s.landT > 0.8) this.trik = null; // wybicie, z którego nic nie wyszło
    if (this.triki.length > this.nr && !this.trik && this.t - this.triki.at(-1).do > PRZERWA) this.zamknij(); if (this.t - this.p[0].t > NAJDLUZEJ) this.przytnij(NAJDLUZEJ - 20);
  }
  // Zostaje tylko ostatnie `s` sekund.
  przytnij(s) { const od = this.t - s; this.p = this.p.filter((q) => q.t >= od); this.ev = this.ev.filter((q) => q.t >= od); const ile = this.triki.length; this.triki = this.triki.filter((q) => q.od >= od); this.nr = max(0, this.nr - ile + this.triki.length); }
  // Koniec linii: udana zapisuje się sama, a jazda leci dalej.
  zamknij() { const T = this.triki.slice(this.nr); this.nr = this.triki.length; if (T.length < MIN_TRIKI || T.every((q) => q.nazwa === 'Ollie')) return false; for (const q of T) q.jest = true; this.naLinie(this.wytnij(T[0].od - PRZED, T.at(-1).do + PO, T)); return true; }
  // Zejście z deski, powrót do znacznika albo gleba. Po glebie linia nie zapisuje się sama, ale przejazd sprzed niej zostaje w `ostatni`.
  przerwij() { this.ostatni = this.calosc() ?? this.ostatni; this.nowy(); }
  zejscie() { if (this.triki.length > this.nr) this.zamknij(); this.przerwij(); }
  // `komplet` = wszystkie triki są już w zapisanych liniach, więc nie ma czego dopisywać.
  calosc() { const a = this.p[0], b = this.p.at(-1); if (!a || b.t - a.t < 3) return null; return Object.assign(this.wytnij(max(a.t, b.t - 60), b.t, this.triki), { komplet: this.triki.length > 0 && this.triki.every((q) => q.jest) }); }
  wytnij(od, do_, triki) {
    const p = this.p.filter((q) => q.t >= od && q.t <= do_), t0 = p[0].t, N = p.length, n = new Float32Array(N * K), t = new Float32Array(N), st = [], o = new Array(N).fill(null); let byl = null;
    p.forEach((q, i) => { n.set(q.n, i * K); t[i] = q.t - t0; o[i] = q.o; if (q.st !== byl) { st.push([i, q.st]); byl = q.st; } });
    return { wersja: 1, kol: [...LICZBY], t, n, st, o, czas: t[N - 1], ev: this.ev.filter((q) => q.t > t0 && q.t <= p[N - 1].t).map((q) => ({ ...q, t: q.t - t0 })), triki: triki.filter((q) => q.do > t0 && q.od < p[N - 1].t).map((q) => ({ nazwa: q.nazwa, od: max(0, q.od - t0), do: q.do - t0 })) };
  }
}

// Ustawia zapisany stan na desce `s` w dowolnej chwili; między klatkami dopełnia ruch, więc działa też w zwolnionym tempie.
export class Odtwarzacz {
  constructor(L) { this.L = L; this.K = L.kol.length; this.dir = L.kol.indexOf('dir'); this.i = 0; }
  get czas() { return this.L.czas; }
  klatka(t) { const T = this.L.t; let i = T[this.i] <= t ? this.i : 0; while (i < T.length - 2 && T[i + 1] <= t) i++; return (this.i = i); }
  stan(i) { const l = this.L.st; let a = l[0][1]; for (const [k, q] of l) { if (k > i) break; a = q; } return a; }
  ustaw(s, t) {
    const { L, K } = this, i = this.klatka(t), j = min(i + 1, L.t.length - 1), a = i * K, b = j * K, A = this.stan(i), B = this.stan(j), k = j > i ? min(1, max(0, (t - L.t[i]) / (L.t[j] - L.t[i]))) : 0, obrot = wrap(L.n[b + this.dir] - L.n[a + this.dir]), rowno = A.state === B.state && A.switched === B.switched && abs(obrot) < PI / 3; Object.assign(s, A);
    for (let c = 0; c < K; c++) { const q = L.kol[c], x = L.n[a + c], y = L.n[b + c]; s[q] = c === this.dir ? (rowno ? x + obrot * k : x) : rowno || q === 'x' || q === 'y' || q === 'z' ? x + (y - x) * k : x; }
    const o = L.o[i], p = L.o[j]; for (const z of ZLOZONE) { const q = o?.[z], r = p?.[z]; if (!q) { s[z] = z === 'flips' ? { length: 0 } : null; continue; } const w = { ...q }; if (rowno && r && r.nr === q.nr && r.id === q.id) for (const f in q) if (typeof q[f] === 'number' && typeof r[f] === 'number') w[f] = q[f] + (r[f] - q[f]) * k; s[z] = s[z]?.nr === w.nr ? Object.assign(s[z], w) : w; }
  }
  // Zdarzenia między dwiema chwilami: dźwięki deski.
  zdarzenia(od, do_) { return this.L.ev.filter((q) => q.t > od && q.t <= do_); }
  // Ślad na ziemi co najmniej co `co` metrów: [[x, z], …].
  droga(co = 1.2) {
    const { n, t } = this.L, K = this.K, p = [[n[0], n[2]]]; for (let i = 1; i < t.length; i++) { const x = n[i * K], z = n[i * K + 2], q = p.at(-1); if (hypot(x - q[0], z - q[1]) >= co) p.push([x, z]); }
    if (p.length < 2) p.push([p[0][0] - sin(n[this.dir]) * 4, p[0][1] - cos(n[this.dir]) * 4]); return p; // prawie w miejscu: droga prosto przed deskę
  }
}
// Krótka nazwa: triki po kolei, a gdy jest ich dużo, pierwsze trzy.
export const nazwaLinii = (L, ile = 3) => { const t = L.triki.map((q) => q.nazwa); return !t.length ? 'Przejazd bez trików' : t.length > ile ? `${t.slice(0, ile).join(' → ')} i jeszcze ${t.length - ile}` : t.join(' → '); };
export const trikow = (n) => `${n} ${n === 1 ? 'trik' : n % 10 > 1 && n % 10 < 5 && !(n % 100 > 11 && n % 100 < 15) ? 'triki' : 'trików'}`;
