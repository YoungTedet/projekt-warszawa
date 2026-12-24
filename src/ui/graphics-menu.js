import { OPTIONS, PRESETS, nameOf } from '../graphics.js';

// Zakładka „Grafika” w menu gry: zestaw na górze, pod nim pojedyncze opcje w grupach. Panel stoi z boku, żeby od razu było widać zmianę.
const COST = { mały: 1, średni: 2, duży: 3 };
const meter = (c) => `<span class="cost" title="Wpływ na płynność: ${c}"><i></i><i class="${COST[c] > 1 ? '' : 'off'}"></i><i class="${COST[c] > 2 ? '' : 'off'}"></i>wpływ ${c}</span>`;
export function graphicsTab(graphics, { pixels }) {
  return { name: 'Grafika', side: true, items: () => {
    const P = PRESETS.findIndex((p) => p.id === graphics.preset), p = PRESETS[P]; let group = '';
    return [
      { label: 'Jakość', sub: p?.sub ?? 'Twoje ustawienia. Wybierz zestaw, żeby je zastąpić.', value: graphics.title, adjust: (d) => graphics.use(PRESETS[P < 0 ? (d > 0 ? 0 : PRESETS.length - 1) : (P + d + PRESETS.length) % PRESETS.length].id) },
      ...OPTIONS.map((o) => { const v = graphics.get(o.id), head = o.group !== group ? (group = o.group) : ''; return { head, label: `${o.label}${o.cost ? meter(o.cost) : ''}`, sub: o.sub, value: o.id === 'res' ? `${pixels()} (${nameOf(o.id, v)})` : nameOf(o.id, v), adjust: (d) => graphics.cycle(o.id, d) }; }),
      { head: 'Od nowa', label: 'Przywróć domyślne', sub: 'Tryb automatyczny i początkowe ustawienia ekranu.', act: () => { graphics.reset(); return true; } },
    ];
  } };
}
// Licznik klatek w rogu: średnia z ostatniego pół sekundy.
export function frameCounter(root) {
  const el = document.createElement('div'); el.className = 'fps'; el.hidden = true; root.append(el); let n = 0, sum = 0, t0 = 0;
  return { show(on) { el.hidden = !on; }, tick(ms, now, title) { if (el.hidden) return; if (ms > 1000) { n = sum = 0; t0 = now; return; } n++; // powrót karty z tła to nie klatka
    sum += ms; if (now - t0 < 500) return; const mid = sum / n; t0 = now; n = sum = 0; el.innerHTML = `${Math.round(1000 / Math.max(mid, 0.1))} kl./s, ${mid.toFixed(1).replace('.', ',')} ms<span>, ${title}</span>`; } };
}
