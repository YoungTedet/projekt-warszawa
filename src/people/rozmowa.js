// Ruch rozmówców: gesty mówiącego, słuchanie, spojrzenia, usta i wyraz twarzy. Kto mówi, ustala dźwięk (`a.talk` z lektor.js):
// a.talk = { mate, says, open, mood, trzyma, podaje }: na kogo patrzy, czy mówi, rozwarcie ust 0–1 z głośności nagrania (bez niego usta idą sylabami), nastrój kwestii, co ma w dłoni przez całą rozmowę ('phone', 'cup'… z SLOT) i czy właśnie coś podaje.
// Nastroje: 'krzyk', 'wstyd', 'smiech'; każdy inny to spokój. Nastrój dotyczy bieżącej kwestii i mają go wszyscy z obsady.
import { CLIPS, rowOf } from './human.js';
import { jest } from './nagrania.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hash = (s, k) => { const v = Math.sin(s * 91.7 + k * 47.3) * 43758.5453; return v - Math.floor(v); };
export const SAYS = { krzyk: 'shout', wstyd: 'shame', smiech: 'laugh' }, REST = ['listen', 'crossed', 'idle', 'hip', 'wait'], SEAT = ['sit', 'sitLegs'];
// Siedzący i leżący na ziemi zostają w swojej pozie: mówią ustami, głową i wzrokiem, a ręce dokłada warstwa gestów (idlers.js). Dawniej wstawali do każdej kwestii.
export const NA_ZIEMI = /^(lotus|lean|hug|lie\w*)$/;
// Rzecz w dłoni podczas rozmowy: telefon przed sobą albo picie; podanie z ręki do ręki trwa PODANIE s, a rzecz zmienia właściciela w ZMIANA tego czasu (jak w zachowania.js).
const PODANIE = 4, ZMIANA = 0.47, WPLYW = 0.45, poza = (co, sits) => (co === 'phone' ? (sits ? 'sitPhone' : 'phone') : sits ? 'sitDrink' : 'drink');
// Co osoba ma teraz mieć w prawej dłoni z powodu rozmowy; null = nic. Pokazuje i chowa to People.update() (crowd.js), gdy ręka jest już w górze.
export function wDloni(a, t) { const P = a.play, D = P?.daj, co = a.talk?.trzyma; if (D) return (t - D.t0) / PODANIE < ZMIANA === D.daje ? D.co : null; return co && P && P.to === poza(co, /^sit/.test(P.to)) && (P.from === P.to || P.k > 0.45) ? co : null; }
// Mówiący nie macha rękami bez przerwy: ponad połowa kwestii z gestami, reszta ze spokojnymi rękami, nigdy dwa razy pod rząd tak samo i najwyżej trzy gestykulowane z rzędu.
export function tell(P, u, v) { const calm = P.row >= 3 || (P.tell === 'talk' ? u > 0.55 : u > 0.8); if (!calm) { P.row = (P.row ?? 0) + 1; P.tell = 'talk'; return; } const l = ['listen', 'crossed', 'hip', 'idle'].filter((c) => c !== P.tell && c !== P.quiet); P.row = 0; P.tell = P.quiet = l[Math.floor(v * l.length)]; }

// Nagrane odpowiedniki ruchów rozmowy (Anderson Rohr). Każda kwestia losuje inne nagranie, a dopóki nie jest wczytane, zostaje ruch rysowany.
const NAGRANE = { talk: ['aTalk1', 'aTalk2', 'aTalk3', 'aTalk4', 'aTalk5', 'aTalk6'], laugh: ['aLaugh', null], sitTalk: ['aSitTalk1', 'aSitTalk2'] };
export function nagrany(P, c, u) { const l = NAGRANE[c]; if (!l) return c; const k = `${c}${P.told}`; if (P.klucz !== k) { P.klucz = k; const w = l.filter((q) => q === null || q !== P.nagr); P.nagr = w[Math.floor(u * w.length)] ?? null; } return P.nagr && jest(P.nagr) ? P.nagr : c; }

// Spojrzenie: głowa dochodzi do celu, a za dużym skrętem idzie kawałek tułowia. `want` w radianach, w lewo dodatnio.
export function gaze(a, want, nod, dt, body = 0.3) { const k = Math.min(1, dt * 4.5), y = clamp(want, -1.15, 1.15); a.twist += (y * body - a.twist) * k * 0.7; a.turn += (y - a.twist - a.turn) * k; a.nod += (nod - a.nod) * k; (a.patrzy ??= [0, 0])[0] = y; a.patrzy[1] = nod; }

// Usta i mimika; People.update() woła to dla każdej postaci z `talk`, także sprzedawcy, którego ruchem steruje kto inny. Zwraca false, gdy twarz wróciła do spoczynku.
export function mouth(a, dt, t) {
  const T = a.talk, m = T?.mood, says = !!T?.says; let o = 0; if (says) { const s = (a.shift ?? 0) * 9; o = T.open ?? clamp(Math.abs(Math.sin(t * 12.5 + s)) * (0.62 + 0.38 * Math.sin(t * 4.3 + s)) * clamp(1.6 + 2.4 * Math.sin(t * 1.9 + s), 0, 1), 0, 1); if (!(o >= 0)) o = 0; o = Math.min(1, o * (m === 'krzyk' ? 1.15 : m === 'wstyd' ? 0.55 : 0.8)); }
  const smile = !T ? 0 : m === 'smiech' ? 1 : m === 'krzyk' ? (says ? -0.7 : -0.15) : m === 'wstyd' ? (says ? 0.25 : 0.45) : 0.1, brow = !T ? 0 : m === 'krzyk' ? (says ? -1 : 0.7) : m === 'wstyd' ? (says ? 0.8 : 0.2) : m === 'smiech' ? 0.4 : says ? 0.35 * Math.sin(t * 1.3 + (a.shift ?? 0)) : 0;
  a.open = (a.open ?? 0) + (o - (a.open ?? 0)) * Math.min(1, dt * (o > (a.open ?? 0) ? 30 : 18)); const k = Math.min(1, dt * 5); a.smile = (a.smile ?? 0) + (smile - (a.smile ?? 0)) * k; a.brow = (a.brow ?? 0) + (brow - (a.brow ?? 0)) * k;
  if (T || a.open > 0.01 || Math.abs(a.smile) > 0.01 || Math.abs(a.brow) > 0.01) return true; a.open = a.smile = a.brow = 0; return false;
}

// Płynna zmiana ruchu: najwyżej dwa naraz, więc nowy czeka, aż poprzednie przejście się skończy albo zawróci.
function blend(a, P, want, dt, t) {
  if (P.to !== want) { if (P.to === P.from) { P.to = want; P.k = 0; } else if (P.from === want) { P.from = P.to; P.to = want; P.k = 1 - P.k; } }
  if (P.to !== P.from) { P.k += dt * (P.to === want ? 2.6 : 5); if (P.k >= 1) { P.from = P.to; P.k = 0; } }
  const row = (c) => rowOf(c, t / (CLIPS[c].dur * P.rate) + a.shift); a.rowA = row(P.from); a.rowB = P.to === P.from ? a.rowA : row(P.to); a.mix = P.to === P.from ? 0 : P.k * P.k * (3 - 2 * P.k); a.clip = P.to;
}

// Jedna klatka osoby stojącej lub siedzącej w rozmowie. `group` = reszta obsady (do rozglądania się przed rozmową i po niej), `rest` = ruch, z którego przychodzi i do którego wraca.
// Działa też bez `a.talk`: wtedy osoba tylko stoi i patrzy po swoich. `still` nie obraca ciała, gdy kierunek prowadzi kto inny; siedzący obraca tylko głowę i tułów.
export function act(a, dt, t, group = null, { rest = null, rate = 0.9 + 0.2 * (((a.shift % 1) + 1) % 1), still = false } = {}) {
  const T = a.talk, id = ((a.shift % 1) + 1) % 1, base = rest ?? a.base ?? 'listen', from = CLIPS[a.clip] && !CLIPS[a.clip].low ? a.clip : base, P = (a.play ??= { from, to: from, k: 0, rate, own: base, next: 0, nods: 0, off: 0, said: null, look: null, until: 0, at: t, n: 0, side: 1, fun: false, go: false });
  const says = !!T?.says, mood = T?.mood, ziemia = NA_ZIEMI.test(base), sits = ziemia || /^sit/.test(base), fixed = ziemia || base === 'call' || base === 'phone', ma = !ziemia && T?.trzyma ? poza(T.trzyma, sits) : null;
  // Nowa kwestia: słuchacz decyduje, czy kiwnie głową, odwróci wzrok albo się zaśmieje.
  const now = T ? `${says}${mood}${T.mate?.row}` : null; if (now !== P.said) { P.said = now; P.at = t; P.n++; const u = hash(id, P.n), v = hash(id, P.n + 40); P.nods = T && !says && mood !== 'krzyk' && u < 0.6 ? t + 0.4 + v : 0; P.off = T && !says && u > (mood === 'krzyk' || mood === 'wstyd' ? 0.45 : 0.82) ? t + 0.3 + v * 0.8 : 0; P.side = v < 0.5 ? 1 : -1; P.fun = !!T && mood === 'smiech' && v < 0.55; if (says) tell(P, hash(id, P.n + 80), hash(id, P.n + 120)); P.told = t; }
  if (says && t - P.told > 6) { P.told = t; tell(P, Math.random(), Math.random()); } // długa kwestia
  if (t > P.next) { P.next = t + (SEAT.includes(base) ? 14 : 7) + (SEAT.includes(base) ? 16 : 9) * Math.random(); P.own = SEAT.includes(base) ? SEAT[P.own === 'sit' ? 1 : 0] : P.own !== base && Math.random() < 0.6 ? base : ((l) => l[Math.floor(Math.random() * l.length)])(REST.filter((c) => c !== P.own)); } // zawsze inny niż przed chwilą
  blend(a, P, nagrany(P, ma ?? (fixed || (!T && !group)) ? ma ?? base : sits ? (says ? 'sitTalk' : base === 'sitTalk' ? 'sit' : SEAT.includes(base) ? P.own : base) : says ? SAYS[mood] ?? P.tell ?? 'talk' : P.fun ? 'laugh' : P.own, hash(id, P.n + (P.told ?? 0))), dt, t);
  // Podanie: ruch jest liczony na 1,15 m między ludźmi i wchodzi na zwykłą pozę, a potem do niej wraca. Kto zaczął, kończy, także gdy głos już zamilkł.
  if (T?.podaje && P.podane !== T.podaje) { P.podane = T.podaje; if (!sits && jest('pGive') && jest('pTake')) P.daj = { ...T.podaje, t0: t }; }
  if (P.daj) { const D = P.daj, s = t - D.t0, c = CLIPS[D.daje ? 'pGive' : 'pTake']; if (s >= PODANIE) P.daj = null; else { a.rowB = a.mix > 0.5 ? a.rowB : a.rowA; a.rowA = c.row + 0.5 + clamp(s / PODANIE, 0, 1) * c.n; const w = clamp(Math.min(s, PODANIE - s) / WPLYW, 0, 1); a.mix = 1 - w * w * (3 - 2 * w); } }
  // Wzrok: słuchacz na mówiącym, mówiący na adresacie, co kilka sekund na kimś innym.
  let to = T?.mate; if (to === a) to = null; if (t > P.until) { P.until = t + (says ? 2 : 3) + Math.random() * 3.5; const l = group?.filter((b) => b && b !== a && b.live) ?? []; P.look = l.length && (!to || (says && Math.random() < 0.35)) ? l[Math.floor(Math.random() * l.length)] : null; } if (P.look?.live && (says || !to)) to = P.look;
  let w = to ? wrap(Math.atan2(to.z - a.z, to.x - a.x) - a.ang) : 0, nod = to ? clamp(((a.tall ?? 1) - (to.tall ?? 1)) * 0.9, -0.2, 0.4) : 0; const s = t - P.at;
  if (still || sits) P.go = false; else if (Math.abs(w) > 0.6) P.go = true; if (P.go) { const v = Math.min(Math.abs(w), dt * 1.1) * Math.sign(w); a.ang += v; w -= v; if (Math.abs(w) < 0.15) P.go = false; }
  if (P.nods && t > P.nods) { const q = (t - P.nods) / 0.9; if (q > 1) P.nods = t + 2.5 + 3 * hash(id, P.n + 9); else nod += 0.42 * Math.max(0, Math.sin(q * Math.PI * 4)) * (1 - q * 0.5); }
  let off = 0; if (P.off && t > P.off) { off = clamp((t - P.off) * 3, 0, 1) * clamp((P.off + 2.2 - t) * 3, 0, 1); if (t > P.off + 2.2) P.off = 0; }
  if (says && mood === 'wstyd') off = Math.max(off, 0.5 + 0.5 * Math.sin(s * 1.1 + 1.2)); gaze(a, -w + off * P.side * 0.85, nod + off * (mood === 'krzyk' ? -0.05 : 0.22), dt, sits ? 0.2 : 0.3);
}
