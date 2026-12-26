// Siadanie przechodnia na ławce i wstawanie. Ruch `sitDown` z clips.js idzie tam i z powrotem, a pomiędzy nimi pętla `sit` od klatki zerowej.
// Po zejściu z ruchu postać stoi SEAT przed miejscem, więc nic nie przeskakuje. Gdy są nagrania (`aSitDown`, `aStandUp`), one prowadzą środek ruchu,
// a `sitDown` tylko łączy je z pozycją siedzącą. Przerwany ruch cofa się tym samym nagraniem. Bez three.js: sprawdza to scripts/siadanie-test.mjs.
import { SEAT } from './clips.js';
import { jest } from './nagrania.js';
import { seatLift } from './siedziska.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), gladko = (k) => k * k * (3 - 2 * k);

// a.sit: k 0 = stoi, 1 = siedzi; f klatka pętli siedzenia; out zejście z pętli; up / down = czy ten ruch idzie z nagrania.
export function siadanie(a, down, c, s, dt, CLIPS) {
  const q = (a.sit ??= { k: 0, f: 0, out: 0, up: false, down: false }), D = CLIPS.sitDown, Z = CLIPS.sit, rest = a.mix > 0.5 ? a.rowB : a.rowA;
  if (q.k >= 1) { q.up = jest('aStandUp'); q.down = false; } else if (q.k <= 0) { q.up = false; q.down = jest('aSitDown'); }
  const N = q.up ? CLIPS.aStandUp : q.down ? CLIPS.aSitDown : null, dur = N ? Math.max(N.dur, 1.4) : D.dur; // nagrane wstawanie jest energiczne, więc idzie trochę wolniej
  if (down || (q.k >= 1 && q.out < 1)) { q.k = Math.min(1, q.k + dt / dur); if (q.k >= 1) { q.f += dt / Z.dur; q.out = down ? Math.max(0, q.out - dt * 2) : Math.min(1, q.out + dt * 3); } } else { q.k -= dt / dur; q.f = 0; if (q.k <= 0) { a.sit = null; return; } }
  if (q.k >= 1) { const o = SEAT * a.tall; a.x -= c * o; a.z -= s * o; a.rowA = Z.row + 0.5 + (q.f % 1) * Z.n; a.rowB = Z.row + 0.5; a.mix = q.out; }
  else if (!N) { a.rowA = D.row + 0.5 + q.k * D.n; a.rowB = rest; a.mix = Math.max(0, 1 - q.k * 7); }
  else { // wstawanie idzie w nagraniu do przodu, gdy k maleje
    const siedzi = clamp(q.up ? (q.k - 0.5) / 0.5 : (q.k - 0.68) / 0.32, 0, 1), stoi = clamp(1 - q.k / (q.up ? 0.2 : 0.42), 0, 1); a.rowA = N.row + 0.5 + (q.up ? 1 - q.k : q.k) * N.n;
    if (siedzi > 0) { a.rowB = D.row + 0.5 + q.k * D.n; a.mix = gladko(siedzi); } else { a.rowB = rest; a.mix = gladko(stoi); }
  }
  a.y += seatLift(a.who) * q.k; a.shifted = q.k >= 1;
}
