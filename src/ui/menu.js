import './menu.css';
import { B, nameOf } from '../player/gamepad.js';
// Menu obsługiwane padem, klawiaturą i myszą. tabs: [{ name, items() | html(), side }], pozycja: { label, sub, value, act(), adjust(kierunek), on, head }.
// side: panel z boku i bez przyciemnienia, żeby było widać scenę; head: nagłówek nad pozycją.
// Podpowiedzi w stopce idą za urządzeniem, którego gracz użył ostatnio w menu (`by`), także gdy pad jest podłączony, ale leży na biurku.
export function createMenu(root, { tabs, onOpen = () => {}, onClose = () => {} }) {
  const el = document.createElement('div'); el.className = 'menu'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Menu');
  el.innerHTML = `<div class="panel"><nav></nav><div class="list"></div><footer></footer></div>`; root.append(el);
  const nav = el.querySelector('nav'), list = el.querySelector('.list'), foot = el.querySelector('footer'); let tab = 0, row = 0, items = [], back = null, by = 'klawiatura', kind = 'xbox', rows = [], top = '';
  const hint = () => {
    const pad = (i) => nameOf(kind, i), adj = !!items[row]?.adjust, go = items.length ? (adj ? 'zmień' : 'zatwierdź') : 'zamknij';
    return by === 'pad' ? `Krzyżak: ${adj ? 'wybór i zmiana' : 'wybór'}, ${pad(B.A)}: ${go}, ${pad(B.B)}: wróć, ${pad(B.LB)} i ${pad(B.RB)}: zakładki`
      : by === 'mysz' ? `${adj ? 'Klik lub ‹ ›: zmień' : 'Klik: wybierz'}, kółko: przewijanie, klik obok okna: wróć` : `Strzałki: ${adj ? 'wybór i zmiana' : 'wybór'}, Enter: ${go}, Esc: wróć, Tab: zakładki`;
  };
  const inner = (q) => `<span><b>${q.label}</b>${q.sub ? `<small>${q.sub}</small>` : ''}</span>${q.value !== undefined ? (q.adjust ? `<i><u data-d="-1">‹</u>${q.value}<u data-d="1">›</u></i>` : `<i>${q.value}</i>`) : ''}`;
  // Podmienia tylko to, co się zmieniło: przyciski zostają te same, więc odświeżenie w tle (tryb automatyczny) nie gubi kliknięcia ani przewinięcia.
  // show: dosuń listę do zaznaczonej pozycji (ruch klawiszami lub padem).
  const draw = (show = false) => {
    const T = tabs[tab]; items = [...(T.items?.() ?? []), ...(T.more ?? []).flatMap((f) => f())]; row = Math.max(0, Math.min(items.length - 1, row)); el.classList.toggle('side', !!T.side); [...nav.children].forEach((b, i) => b.classList.toggle('on', i === tab));
    const html = T.html?.() ?? '', frame = `${tab}|${html}|${items.map((q) => q.head ?? '').join('|')}`;
    if (frame !== top) { top = frame; list.innerHTML = html + items.map((q, i) => `${q.head ? `<h3>${q.head}</h3>` : ''}<button class="row" data-i="${i}"></button>`).join(''); rows = [...list.querySelectorAll('.row')].map((r) => ({ r, was: '' })); }
    items.forEach((q, i) => { const o = rows[i], h = inner(q); if (h !== o.was) o.r.innerHTML = o.was = h; o.r.classList.toggle('sel', i === row); o.r.classList.toggle('ok', !!q.on); });
    foot.textContent = hint(); if (show) { if (!row) list.scrollTop = 0; rows[row]?.r.scrollIntoView({ block: 'nearest' }); }
  };
  nav.innerHTML = tabs.map((t, i) => `<button data-t="${i}">${t.name}</button>`).join('');
  const use = (d) => { if (by === d) return; by = d; if (!el.hidden) foot.textContent = hint(); };
  addEventListener('resize', () => { if (!el.hidden && by !== 'mysz') draw(true); }); // w mniejszym oknie zaznaczona pozycja ma zostać na widoku
  addEventListener('keydown', () => use('klawiatura'), true); addEventListener('pointerdown', () => use('mysz'), true);
  list.addEventListener('pointermove', (e) => { if (!e.movementX && !e.movementY) return; use('mysz'); const i = Number(e.target.closest('[data-i]')?.dataset.i ?? row); if (i !== row) { row = i; draw(); } }); // samo przewinięcie pod nieruchomym kursorem nie zmienia zaznaczenia
  const act = (i, d = 1) => { const q = items[i]; if (!q) return; row = i; if (q.act) { if (q.act() !== true) return M.close(); } else q.adjust?.(d); draw(); };
  el.addEventListener('click', (e) => { const t = e.target.closest('[data-t]'), r = e.target.closest('[data-i]'); if (t) M.tab(Number(t.dataset.t)); else if (r) act(Number(r.dataset.i), Number(e.target.closest('[data-d]')?.dataset.d ?? 1)); else if (e.target === el) M.close(); });
  const M = {
    get open() { return !el.hidden; }, extend(name, items) { const T = tabs.find((t) => t.name === name); (T.more ??= []).push(items); }, // dodatkowe pozycje z innego modułu
    setHint() {},
    show(i = tab) { if (typeof i === 'string') i = Math.max(0, tabs.findIndex((t) => t.name === i)); if (el.hidden) { el.hidden = false; onOpen(); } M.tab(i); }, close() { if (el.hidden) return; el.hidden = true; document.activeElement?.blur?.(); onClose(); }, toggle() { M.open ? M.close() : M.show(); }, redraw() { if (M.open) draw(); },
    tab(i) { tab = (i + tabs.length) % tabs.length; row = 0; list.scrollTop = 0; draw(true); },
    move(d) { if (items.length) { row = (row + d + items.length) % items.length; draw(true); } if (!items.length || tabs[tab].html) list.scrollTop += d * 60; },
    side(d) { const q = items[row]; if (q?.adjust) { q.adjust(d); draw(true); } else M.tab(tab + d); }, enter() { act(row); if (M.open) draw(true); }, next(d) { M.tab(tab + d); },
    key(c, { repeat = false, shift = false } = {}) { if (repeat && !/^(Arrow|Key[WASD])/.test(c)) return; /* przytrzymany Enter, który otworzył menu, niczego w nim nie wybiera */ if (c === 'Escape') M.close(); else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') items.length ? M.enter() : M.close(); else if (c === 'ArrowUp' || c === 'KeyW') M.move(-1); else if (c === 'ArrowDown' || c === 'KeyS') M.move(1); else if (c === 'ArrowLeft' || c === 'KeyA') M.side(-1); else if (c === 'ArrowRight' || c === 'KeyD') M.side(1); else if (c === 'Tab') M.next(shift ? -1 : 1); },
    // Pad: krzyżak lub gałka wybiera, zderzaki zmieniają zakładki. Zwraca true, dopóki menu jest otwarte.
    pad(p, now) { if (p.any) { if (p.kind && p.kind !== kind) { kind = p.kind; by = ''; } use('pad'); } const y = p.hit(B.UP) ? -1 : p.hit(B.DOWN) ? 1 : 0, x = p.hit(B.LEFT) ? -1 : p.hit(B.RIGHT) ? 1 : 0, sy = Math.abs(p.ly) > 0.6 ? -Math.sign(p.ly) : 0, sx = !sy && Math.abs(p.lx) > 0.6 ? Math.sign(p.lx) : 0;
      if (!sy && !sx) back = 0; const rep = (sy || sx) && now > (back || 0); if (rep) back = now + (back ? 130 : 320); if (y || (rep && sy)) M.move(y || sy); else if (x || (rep && sx)) M.side(x || sx);
      if (Math.abs(p.ry) > 0.3) list.scrollTop -= p.ry * 14; if (p.hit(B.LB)) M.next(-1); if (p.hit(B.RB)) M.next(1); if (p.hit(B.A)) items.length ? M.enter() : M.close(); else if (p.hit(B.B) || p.hit(B.MENU)) M.close(); },
  };
  return M;
}
