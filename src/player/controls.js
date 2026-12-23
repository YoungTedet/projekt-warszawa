// Klawiatura i mysz → wejście dla Movera. Osobno, żeby fizyka nie znała DOM.
export class Controls {
  constructor(dom, { onAction = () => {} } = {}) {
    this.keys = new Set(); this.yaw = 0; this.pitch = 0; this.dom = dom; this.locked = false; this.drag = false; this.lastLook = 0;
    const look = (e) => {
      if (!this.locked && !this.drag) return;
      if (Math.abs(e.movementX) > 300 || Math.abs(e.movementY) > 300) return; // skoki przy łapaniu kursora
      if (e.movementX || e.movementY) this.lastLook = performance.now();
      this.yaw -= e.movementX * 0.0022;
      this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch - e.movementY * 0.0022));
    };
    dom.addEventListener('click', () => this.lock());
    dom.addEventListener('mousedown', () => { this.drag = true; });
    addEventListener('mouseup', () => { this.drag = false; });
    addEventListener('mousemove', look);
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === dom; onAction('lock', this.locked); });
    addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
      if (!e.repeat) onAction('key', e.code);
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }
  lock() { if (!this.locked) this.dom.requestPointerLock?.()?.catch?.(() => {}); }
  input() {
    const k = (...c) => (c.some((x) => this.keys.has(x)) ? 1 : 0);
    return {
      fwd: k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'), side: k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'),
      up: k('Space', 'KeyE') - k('KeyQ', 'KeyC'), fast: !!k('ShiftLeft', 'ShiftRight'),
    };
  }
}
