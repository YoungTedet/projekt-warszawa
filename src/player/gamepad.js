// Pad w układzie standardowym Gamepad API (Xbox, PlayStation, Nintendo i podobne). Bez DOM: listę padów podaje `get`, więc działa też w testach.
export const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
// Nazwy tych samych miejsc na różnych padach.
const NAMES = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Widok', 'Menu', 'lewa gałka (klik)', 'prawa gałka (klik)'],
  ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3'],
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'lewa gałka (klik)', 'prawa gałka (klik)'],
};
export const kindOf = (id = '') => (/xbox|xinput|045e/i.test(id) ? 'xbox' : /nintendo|switch|joy-?con|pro controller|057e/i.test(id) ? 'nintendo' : /054c|playstation|dual ?(shock|sense)|^wireless controller/i.test(id) ? 'ps' : 'xbox');
export const nameOf = (kind, i) => NAMES[kind]?.[i] ?? NAMES.xbox[i];
// Martwa strefa liczona od środka, a za nią pełny zakres, żeby gałka nie skakała na jej granicy.
export function deadZone(x, y, inner = 0.16, outer = 0.94) { const r = Math.hypot(x, y); if (!(r > inner)) return [0, 0]; const k = Math.min(1, (r - inner) / (outer - inner)) / r; return [x * k, y * k]; }

export class Pad {
  constructor(get = () => globalThis.navigator?.getGamepads?.() ?? []) { this.get = get; this.index = null; this.was = []; this.kind = 'xbox'; this.rumbleOn = true; this.onChange = () => {}; this.odd = false; this.lastHum = -9; }
  // Jeden odczyt na klatkę. Zwraca null, gdy pada nie ma. y w górę dodatnie.
  poll() {
    let list; try { list = [...this.get()].filter((g) => g?.connected); } catch { list = []; }
    const std = list.filter((g) => g.mapping === 'standard'), busy = (g) => g.buttons.some((b) => b.value > 0.5);
    let g = std.find((q) => q.index === this.index); const other = std.find((q) => q !== g && busy(q)); if (!g || (other && !busy(g))) g = other ?? g ?? std[0]; // kilka padów: rządzi ten, na którym ktoś coś naciska
    if (!std.length && list.length && !this.odd) { this.odd = true; this.onChange('nieznany', list[0].id); } if (!list.length) this.odd = false;
    if (!g) { if (this.index !== null) { this.index = null; this.was = []; this.raw = null; this.onChange('odłączony'); } return null; }
    if (g.index !== this.index || g.id !== this.id) { this.index = g.index; this.id = g.id; this.kind = kindOf(g.id); this.was = g.buttons.map((b) => b.value > 0.4); this.onChange('podłączony', this.kind); }
    this.raw = g; const now = g.buttons.map((b) => b.value > 0.4), was = this.was; this.was = now;
    const ax = (i) => (Number.isFinite(g.axes[i]) ? g.axes[i] : 0), L = deadZone(ax(0), -ax(1)), R = deadZone(ax(2), -ax(3), 0.12, 0.92);
    return { kind: this.kind, lx: L[0], ly: L[1], rx: R[0], ry: R[1], on: (i) => !!now[i], hit: (i) => !!now[i] && !was[i], value: (i) => g.buttons[i]?.value ?? 0, any: now.some(Boolean) || Math.hypot(...L) > 0.3 || Math.hypot(...R) > 0.3 };
  }
  rumble(strong, weak, ms) { const a = this.raw?.vibrationActuator; if (!this.rumbleOn || !a?.playEffect) return; try { a.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) })?.catch?.(() => {}); } catch { /* pad bez wibracji */ } }
}
