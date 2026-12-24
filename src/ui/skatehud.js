import './skate.css';

// Wskaźniki deskorolki: podpowiedź, bieżąca linia, wybicie, łapanie deski, balans, wynik i podgląd gałki. Nie zna fizyki ani urządzeń.
export function createSkateHud(root, { onToggle }) {
  const el = document.createElement('div');
  el.className = 'skate'; el.hidden = true;
  el.innerHTML = `
    <div class="score"><b>0</b><span></span></div>
    <div class="card"><div class="draw"></div><div><h2></h2><p></p><small></small><small class="done"></small></div></div>
    <div class="call" aria-live="polite"><strong></strong><em></em></div>
    <div class="live"><span></span><b></b></div>
    <div class="meter pop"><i class="zone"></i><i class="fill"></i><label></label></div>
    <div class="meter flip"><i class="zone"></i><i class="mark"></i><label></label></div>
    <div class="meter bal"><i class="zone"></i><i class="mark"></i><label></label></div>
    <div class="stick" hidden><i></i></div>`;
  root.append(el);
  const toast = document.createElement('div'); toast.className = 'toast'; toast.hidden = true; toast.setAttribute('role', 'status'); root.append(toast);
  const foot = document.createElement('div'); foot.className = 'footboard'; foot.hidden = true; foot.append(document.createElement('b'), document.createElement('span')); root.append(foot);
  const btn = document.createElement('button'); btn.className = 'board'; btn.textContent = 'Deskorolka (B)'; btn.title = 'Wejdź na deskę lub zejdź (B)';
  btn.addEventListener('click', () => { btn.blur(); onToggle(); }); root.querySelector('.modes').prepend(btn);
  const $ = (q) => el.querySelector(q), pop = $('.pop'), flip = $('.flip'), bal = $('.bal'), live = $('.live'), stick = $('.stick'), dot = $('.stick i'); let timer, toastT, lastLive = '';
  const show = (m, on) => { if (m.classList.contains('on') !== on) m.classList.toggle('on', on); }, text = (n, t) => { if (n.textContent !== t) n.textContent = t; };
  return {
    toggle(on, fell = false) { el.hidden = !on && !fell; el.classList.toggle('afoot', !on); if (on) foot.hidden = true; root.classList.toggle('skating', on); btn.classList.toggle('active', on); btn.textContent = on ? 'Zejdź z deski (B)' : 'Deskorolka (B)'; },
    // Pieszo: podpowiedź przy zostawionej desce; null chowa
    foot(t, sub = '') { if (foot.hidden !== !t) foot.hidden = !t; if (t) { text(foot.firstChild, t); text(foot.lastChild, sub); } },
    call(t, sub = '', kind = '') { const c = $('.call'); c.className = `call show ${kind}`; text($('.call strong'), t); text($('.call em'), sub); clearTimeout(timer); timer = setTimeout(() => c.classList.remove('show'), kind === 'bail' ? 3200 : 2100); },
    toast(t) { toast.textContent = t; toast.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { toast.hidden = true; }, 3800); },
    score(n, best, combo) { text($('.score b'), n.toLocaleString('pl-PL')); text($('.score span'), `${combo > 1 ? `Seria ×${combo}. ` : ''}Rekord ${best.toLocaleString('pl-PL')}`); },
    progress(n, all) { text($('.card .done'), `Triki: ${n} z ${all}`); },
    card(title, body, svg = '', foot = '') { text($('.card h2'), title); text($('.card p'), body); text($('.card small'), foot); $('.card .draw').innerHTML = svg; },
    // Bieżąca linia; open = linia już policzona, ale można ją jeszcze przedłużyć manualem albo revertem
    live(names, points, mult, open) { const k = names.length ? `${names.join(' + ')}|${mult > 1 ? `×${mult.toFixed(2).replace('.', ',')}  ` : ''}${Math.round(points / 10) * 10}` : ''; if (k === lastLive && live.classList.contains('open') === open) return; lastLive = k; const [a, b] = k.split('|'); text(live.firstChild, a); text(live.lastChild, b ?? ''); live.classList.toggle('on', !!k); live.classList.toggle('open', open); },
    stick(x, y, crouch) { if (stick.hidden !== (x === null)) stick.hidden = x === null; if (x === null) return; dot.style.transform = `translate(${(x * 27).toFixed(1)}px, ${(-y * 27).toFixed(1)}px)`; show(stick, crouch); },
    // charge: 0…1 skali, flipT: 0…1 (1 = deska wróciła pod stopy), bal: −1…1; null chowa wskaźnik
    meters({ charge, zone, chargeName, flipT, flipZone, flipName, balance, balanceKeys }) {
      show(pop, charge != null); show(flip, flipT != null); show(bal, balance != null);
      if (charge != null) { text(pop.lastElementChild, chargeName); pop.style.setProperty('--v', charge); pop.style.setProperty('--a', zone[0]); pop.style.setProperty('--b', zone[1]); pop.classList.toggle('hit', charge >= zone[0] && charge <= zone[1]); }
      if (flipT != null) { flip.style.setProperty('--v', flipT); flip.style.setProperty('--a', 1 - flipZone); flip.style.setProperty('--b', 1); flip.classList.toggle('hit', flipT > 1 - flipZone); text(flip.lastElementChild, flipName); }
      if (balance != null) { text(bal.lastElementChild, `Balans: ${balanceKeys}`); bal.style.setProperty('--v', balance / 2 + 0.5); bal.classList.toggle('hit', Math.abs(balance) < 0.45); bal.classList.toggle('warn', Math.abs(balance) > 0.72); }
    },
  };
}
