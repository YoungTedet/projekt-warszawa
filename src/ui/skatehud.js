import './skate.css';
import { GOALS, HOWTO } from '../skate/tricks.js';

const KEYS = [['W', 'odpychanie'], ['S', 'hamowanie, z A lub D: powerslide'], ['A D', 'skręt, a w locie obrót'], ['Spacja', 'przytrzymaj i puść: ollie'], ['J', 'kickflip, J ponownie: złap deskę'], ['K', 'heelflip'], ['L', 'shove-it'], ['U', 'varial kickflip'], ['O', '360 flip'], ['G', 'przytrzymaj w locie: grab, puść przed ziemią'], ['E lub I', 'ślizg po krawędzi; W lub S w locie zmienia rodzaj'], ['Q', 'manual, balans W i S (z W: nose manual)'], ['R', 'wróć na start'], ['T', 'ustaw tu start'], ['B', 'zejdź z deski']];

// Wskaźniki deskorolki: wybicie, łapanie deski, balans, wynik i lista trików.
export function createSkateHud(root, { onToggle }) {
  const el = document.createElement('div');
  el.className = 'skate'; el.hidden = true;
  el.innerHTML = `
    <div class="score"><b>0</b><span></span></div>
    <div class="call" aria-live="polite"><strong></strong><em></em></div>
    <div class="meter pop"><i class="zone"></i><i class="fill"></i><label>Puść w polu</label></div>
    <div class="meter flip"><i class="zone"></i><i class="mark"></i><label></label></div>
    <div class="meter bal"><i class="zone"></i><i class="mark"></i><label>Balans: A D</label></div>
    <div class="goals"><h2>Następny trik</h2><p class="next"><b></b><span></span></p><details class="all"><summary></summary><ul>${GOALS.map(([id, n]) => `<li data-id="${id}">${n}</li>`).join('')}</ul></details><details><summary>Sterowanie</summary><dl>${KEYS.map(([k, t]) => `<dt>${k}</dt><dd>${t}</dd>`).join('')}</dl></details></div>`;
  root.append(el);
  const btn = document.createElement('button'); btn.className = 'board'; btn.textContent = 'Deskorolka (B)'; btn.title = 'Wejdź na deskę lub zejdź (B)';
  btn.addEventListener('click', () => { btn.blur(); onToggle(); }); root.querySelector('.modes').prepend(btn);
  const $ = (q) => el.querySelector(q), pop = $('.pop'), flip = $('.flip'), bal = $('.bal'); let timer;
  const show = (m, on) => { if (m.classList.contains('on') !== on) m.classList.toggle('on', on); };
  return {
    toggle(on) { el.hidden = !on; root.classList.toggle('skating', on); btn.classList.toggle('active', on); btn.textContent = on ? 'Zejdź z deski (B)' : 'Deskorolka (B)'; },
    call(text, sub = '', kind = '') { const c = $('.call'); c.className = `call show ${kind}`; $('.call strong').textContent = text; $('.call em').textContent = sub; clearTimeout(timer); timer = setTimeout(() => c.classList.remove('show'), 2300); },
    score(n, best, combo) { $('.score b').textContent = n.toLocaleString('pl-PL'); $('.score span').textContent = `${combo > 1 ? `Seria ×${combo}. ` : ''}Rekord ${best.toLocaleString('pl-PL')}`; },
    done(set) {
      const next = GOALS.find(([id]) => !set.has(id)); $('.next b').textContent = next ? next[1] : 'Wszystkie zaliczone'; $('.next span').textContent = next ? HOWTO[next[0]] : 'Teraz łącz je w długie linie.';
      $('.all summary').textContent = `Triki: ${GOALS.filter(([id]) => set.has(id)).length} z ${GOALS.length}`;
      el.querySelectorAll('.goals li').forEach((li) => li.classList.toggle('ok', set.has(li.dataset.id))); },
    // charge: 0…1 skali, flipT: 0…1 (1 = deska wróciła pod stopy), bal: −1…1; null chowa wskaźnik
    meters({ charge, zone, flipT, flipZone, flipName, balance, balanceKeys }) {
      show(pop, charge != null); show(flip, flipT != null); show(bal, balance != null);
      if (charge != null) { pop.style.setProperty('--v', charge); pop.style.setProperty('--a', zone[0]); pop.style.setProperty('--b', zone[1]); pop.classList.toggle('hit', charge >= zone[0] && charge <= zone[1]); }
      if (flipT != null) { flip.style.setProperty('--v', flipT); flip.style.setProperty('--a', 1 - flipZone); flip.style.setProperty('--b', 1); flip.classList.toggle('hit', flipT > 1 - flipZone); flip.lastElementChild.textContent = flipName; }
      if (balance != null) { bal.lastElementChild.textContent = `Balans: ${balanceKeys}`; bal.style.setProperty('--v', balance / 2 + 0.5); bal.classList.toggle('hit', Math.abs(balance) < 0.45); bal.classList.toggle('warn', Math.abs(balance) > 0.72); }
    },
  };
}
