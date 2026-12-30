// Klawiatura, mysz i pad → wejście dla Movera. Osobno, żeby fizyka nie znała DOM.
import { Pad, B } from './gamepad.js';

export class Controls {
  constructor(dom, { onAction = () => {} } = {}) {
    this.keys = new Set(); this.yaw = 0; this.pitch = 0; this.dom = dom; this.locked = false; this.drag = false; this.lewy = false; /* przytrzymany lewy przycisk myszy */ this.lastLook = 0;
    this.onAction = onAction; this.pad = new Pad(); this.menu = null; this.telefon = null; this.scena = null; /* rozmowa albo partia szachów (src/misje): dostaje klawisze i mysz zamiast gry */ this.film = null; /* filmowanie na desce: telefon jest zajęty nagrywaniem */ this.partia = null; /* partia kart (src/karty/partia.js): dopóki trwa, wszystkie klawisze i pad należą do niej */ this.steal = false; this.mouse = [0, 0]; this.sens = 1; this.padT = performance.now(); // menu i steal ustawia sesja deski: steal = mysz steruje stopami, a nie widokiem
    const look = (e) => {
      if (this.scena) { this.scena.wskaznik('ruch', e.clientX, e.clientY, ...(this.locked && Math.abs(e.movementX) < 300 && Math.abs(e.movementY) < 300 ? [e.movementX, e.movementY] : [])); return; }
      if (!this.locked && !this.drag) return;
      if (Math.abs(e.movementX) > 300 || Math.abs(e.movementY) > 300) return; // skoki przy łapaniu kursora
      if (e.movementX || e.movementY) this.lastLook = performance.now();
      if (this.steal) { this.mouse[0] += e.movementX; this.mouse[1] += e.movementY; return; }
      this.yaw -= e.movementX * 0.0022;
      this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch - e.movementY * 0.0022));
    };
    dom.addEventListener('click', () => { if (!this.partia?.on && !this.wyzwanie?.zajete) this.lock(); });
    dom.addEventListener('mousedown', (e) => { if (this.scena) { if (e.button === 0) this.scena.wskaznik('dol', e.clientX, e.clientY); return; } this.drag = true; if (e.button === 0) this.lewy = true; });
    addEventListener('mouseup', (e) => { if (this.scena && e.button === 0) this.scena.wskaznik('gora', e.clientX, e.clientY); this.drag = false; if (e.button === 0) this.lewy = false; });
    addEventListener('mousemove', look);
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === dom; onAction('lock', this.locked); });
    addEventListener('keydown', (e) => {
      if (this.telefon?.talia.pisze && this.telefon.klawisz(e)) { e.preventDefault(); this.keys.delete(e.code); return; } // nazwa talii: polskie litery wpisuje się z Altem
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (this.partia?.klawisz(e)) { e.preventDefault(); this.keys.delete(e.code); return; }
      if (this.scena) { e.preventDefault(); this.scena.klawisz(e); return; }
      if (this.menu?.open) { if (/^(Arrow|Space|Tab|Enter)/.test(e.code)) e.preventDefault(); this.menu.key(e.code, { repeat: e.repeat, shift: e.shiftKey }); return; }
      if (this.wyzwanie?.klawisz(e)) { e.preventDefault(); this.keys.delete(e.code); return; } // wybór rywala przy stole karciarzy
      if (!this.film && this.telefon?.klawisz(e)) { e.preventDefault(); this.keys.delete(e.code); return; }
      if (e.code === 'Enter' && this.menu && !e.repeat && !/^(BUTTON|SUMMARY)$/.test(document.activeElement?.tagName)) { this.menu.show(); return; }
      if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
      if (!e.repeat) onAction('key', e.code);
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); this.scena?.puszczony?.(e.code); });
    addEventListener('blur', () => { this.keys.clear(); this.scena?.trzymane?.clear(); this.lewy = false; });
  }
  lock() { if (!this.locked && (!this.scena || this.scena.chodzi)) this.dom.requestPointerLock?.()?.catch?.(() => {}); }
  takeMouse() { const m = this.mouse; this.mouse = [0, 0]; return m; }
  // Pad pieszo i w locie: lewa gałka chodzi, prawa rozgląda, A biega, X skacze, spusty w locie unoszą i opuszczają.
  foot() {
    const now = performance.now(), dt = Math.min(0.1, (now - this.padT) / 1000); let p = this.pad.poll(); this.padT = now; if (!p) return null;
    if (this.menu?.open) { this.menu.pad(p, now, B); return null; }
    if (p.hit(B.MENU) || p.hit(B.VIEW)) { this.menu?.show(); return null; }
    if (this.wyzwanie?.otwarte) { this.wyzwanie.pad(p, now, this.pad.kind); return null; }
    p = this.telefon?.pad(p, now) ?? p;
    if (p.hit(B.Y)) { this.onAction('key', 'KeyB'); return null; } if (p.hit(B.B)) this.onAction('key', 'KeyE'); if (p.hit(B.RB)) this.onAction('key', 'KeyQ'); /* łapanie i obracanie ławek */ if (p.hit(B.UP)) this.onAction('key', 'KeyR'); // powrót do znacznika na desce
    if (p.any && !this.padUsed) { this.padUsed = true; this.onAction('key', 'KeyW'); } // chowa pomoc startową tak samo jak pierwszy krok z klawiatury
    if (p.rx || p.ry) { const k = (v) => v * (0.35 + 0.65 * Math.abs(v)); this.yaw -= k(p.rx) * 2.9 * dt; this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch + k(p.ry) * 1.9 * dt)); this.lastLook = now; }
    return { fwd: p.ly, side: p.lx, up: p.value(B.RT) - p.value(B.LT), jump: p.on(B.X), fast: p.on(B.A) || p.on(B.L3) };
  }
  input() {
    const przyStole = this.partia?.on, p = przyStole ? null : this.foot(); if (this.menu?.open || przyStole) return { fwd: 0, side: 0, up: 0, fast: false, jump: false };
    const k = (...c) => (c.some((x) => this.keys.has(x)) ? 1 : 0);
    return {
      fwd: k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') || p?.fwd || 0, side: k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') || p?.side || 0,
      up: k('Space', 'KeyE') - k('KeyQ', 'KeyC') || p?.up || 0, fast: !!k('ShiftLeft', 'ShiftRight') || !!p?.fast, jump: !!k('Space') || !!p?.jump,
    };
  }
}
