import './menu.css';
// Menu obsługiwane padem, klawiaturą i myszą. tabs: [{ name, items() | html(), side }], pozycja: { label, sub, value, act(), adjust(kierunek), on, head }.
// side: panel z boku i bez przyciemnienia, żeby było widać scenę; head: nagłówek nad pozycją.
export function createMenu(root, { tabs, onOpen = () => {}, onClose = () => {} }) {
  const el = document.createElement('div'); el.className = 'menu'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Menu');
  el.innerHTML = `<div class="panel"><nav></nav><div class="list"></div><footer></footer></div>`; root.append(el);
  const nav = el.querySelector('nav'), list = el.querySelector('.list'), foot = el.querySelector('footer'); let tab = 0, row = 0, items = [], back = null;
  const draw = () => {
    nav.innerHTML = tabs.map((t, i) => `<button data-t="${i}" class="${i === tab ? 'on' : ''}">${t.name}</button>`).join(''); const T = tabs[tab]; items = T.items?.() ?? []; el.classList.toggle('side', !!T.side); row = Math.max(0, Math.min(items.length - 1, row));
    list.innerHTML = (T.html?.() ?? '') + items.map((q, i) => `${q.head ? `<h3>${q.head}</h3>` : ''}<button class="row ${i === row ? 'sel' : ''} ${q.on ? 'ok' : ''}" data-i="${i}"><span><b>${q.label}</b>${q.sub ? `<small>${q.sub}</small>` : ''}</span>${q.value !== undefined ? (q.adjust ? `<i><u data-d="-1">‹</u>${q.value}<u data-d="1">›</u></i>` : `<i>${q.value}</i>`) : ''}</button>`).join('');
    foot.textContent = hint(); const S = list.querySelector('.sel'); if (!row) list.scrollTop = T.html ? list.scrollTop : 0; S?.scrollIntoView({ block: 'nearest' });
  };
  let hint = () => '';
  const act = (i, d = 1) => { const q = items[i]; if (!q) return; row = i; if (q.act) { if (q.act() !== true) return M.close(); } else q.adjust?.(d); draw(); };
  el.addEventListener('click', (e) => { const t = e.target.closest('[data-t]'), r = e.target.closest('[data-i]'); if (t) M.tab(Number(t.dataset.t)); else if (r) act(Number(r.dataset.i), Number(e.target.closest('[data-d]')?.dataset.d ?? 1)); else if (e.target === el) M.close(); });
  const M = {
    get open() { return !el.hidden; }, setHint(f) { hint = f; },
    show(i = tab) { if (typeof i === 'string') i = Math.max(0, tabs.findIndex((t) => t.name === i)); if (el.hidden) { el.hidden = false; onOpen(); } M.tab(i); }, close() { if (el.hidden) return; el.hidden = true; document.activeElement?.blur?.(); onClose(); }, toggle() { M.open ? M.close() : M.show(); }, redraw() { if (M.open) draw(); },
    tab(i) { tab = (i + tabs.length) % tabs.length; row = 0; list.scrollTop = 0; draw(); },
    move(d) { if (items.length) { row = (row + d + items.length) % items.length; draw(); } if (!items.length || tabs[tab].html) list.scrollTop += d * 60; },
    side(d) { const q = items[row]; if (q?.adjust) { q.adjust(d); draw(); } else M.tab(tab + d); }, enter() { act(row); }, next(d) { M.tab(tab + d); },
    key(c) { if (c === 'Escape') M.close(); else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') items.length ? M.enter() : M.close(); else if (c === 'ArrowUp' || c === 'KeyW') M.move(-1); else if (c === 'ArrowDown' || c === 'KeyS') M.move(1); else if (c === 'ArrowLeft' || c === 'KeyA') M.side(-1); else if (c === 'ArrowRight' || c === 'KeyD') M.side(1); else if (c === 'Tab') M.next(1); },
    // Pad: krzyżak lub gałka wybiera, zderzaki zmieniają zakładki. Zwraca true, dopóki menu jest otwarte.
    pad(p, now, B) { const y = p.hit(B.UP) ? -1 : p.hit(B.DOWN) ? 1 : 0, x = p.hit(B.LEFT) ? -1 : p.hit(B.RIGHT) ? 1 : 0, sy = Math.abs(p.ly) > 0.6 ? -Math.sign(p.ly) : 0, sx = !sy && Math.abs(p.lx) > 0.6 ? Math.sign(p.lx) : 0;
      if (!sy && !sx) back = 0; const rep = (sy || sx) && now > (back || 0); if (rep) back = now + (back ? 130 : 320); if (y || (rep && sy)) M.move(y || sy); else if (x || (rep && sx)) M.side(x || sx);
      if (Math.abs(p.ry) > 0.3) list.scrollTop -= p.ry * 14; if (p.hit(B.LB)) M.next(-1); if (p.hit(B.RB)) M.next(1); if (p.hit(B.A)) items.length ? M.enter() : M.close(); else if (p.hit(B.B) || p.hit(B.MENU)) M.close(); },
  };
  return M;
}
