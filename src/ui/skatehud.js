import './skate.css';
import { podpowiedz } from './hud.js';

// Wskaźniki deskorolki: podpowiedź, bieżąca linia, wybicie, łapanie deski, balans, wynik i podgląd gałki. Nie zna fizyki ani urządzeń.
export function createSkateHud(root) {
  const el = document.createElement('div');
  el.className = 'skate'; el.hidden = true;
  el.innerHTML = `
    <div class="lewa"><div class="wyspa" role="status"><div class="g">0</div><div class="d"><span></span><b></b></div></div>
    <div class="card"><div class="draw"></div><div><h2></h2><p></p><small></small><small class="done"></small></div></div></div><div class="kropla"></div>
    <div class="call" aria-live="polite"><strong></strong><em></em></div>
    <div class="meter pop"><i class="zone"></i><i class="fill"></i><label></label></div>
    <div class="meter flip"><i class="zone"></i><i class="mark"></i><label></label></div>
    <div class="meter bal"><i class="zone"></i><i class="mark"></i><label></label></div>
    <div class="stick" hidden><i></i></div>`;
  root.append(el);
  const toast = document.createElement('div'); toast.className = 'toast'; toast.hidden = true; toast.setAttribute('role', 'status'); root.append(toast);
  const foot = document.createElement('div'); foot.className = 'footboard'; foot.hidden = true; foot.append(document.createElement('b'), document.createElement('span')); root.append(foot);
  const $ = (q) => el.querySelector(q), pop = $('.pop'), flip = $('.flip'), bal = $('.bal'), stick = $('.stick'), dot = $('.stick i'); let timer, toastT;
  // Wyspa: suma, a przy triku nazwa i punkty; mnożnik albo seria odrywa się od niej jako druga kropla. W: co jest na ekranie, licz: suma dobija do nowej wartości.
  const wyspa = $('.wyspa'), dr = $('.kropla'), kartaEl = $('.card'), W = { suma: 0, cel: 0, seria: 1, stan: '', do: 0, klucz: '', kr: '' }, liczba = (n) => Math.round(n).toLocaleString('pl-PL', { useGrouping: 'always' });
  const stan = (s, nazwa, pkt) => { if (nazwa !== undefined) { text($('.wyspa .d span'), nazwa); text($('.wyspa .d b'), pkt); } if (s !== W.stan) { W.stan = s; wyspa.className = `wyspa ${s}`; el.classList.toggle('szeroka', !!s); } };
  const mala = (t) => { if (t === W.kr) return; W.kr = t; if (t) text(dr, t); show(dr, !!t); };
  const licz = (t = performance.now()) => { const r = W.cel - W.suma, dt = Math.min(0.1, Math.max(0, t - (W.t ?? t)) / 1000); W.t = t; if (Math.abs(r) < 5) W.suma = W.cel; else W.suma += r * (1 - Math.exp(-dt * 6.6)); text($('.wyspa .g'), liczba(W.suma)); if (W.suma !== W.cel) requestAnimationFrame(licz); else { W.leci = false; W.t = null; } };
  let kartaT;
  const show = (m, on) => { if (m.classList.contains('on') !== on) m.classList.toggle('on', on); }, text = (n, t) => { if (n.textContent !== t) n.textContent = t; };
  return {
    toggle(on, fell = false) { el.hidden = !on && !fell; el.classList.toggle('afoot', !on); if (on) foot.hidden = true; root.classList.toggle('skating', on); },
    // Pieszo: podpowiedź przy zostawionej desce; null chowa
    foot(t, sub = '') { if (foot.hidden !== !t) foot.hidden = !t; if (t) { podpowiedz(foot.firstChild, t); text(foot.lastChild, sub); } },
    call(t, sub = '', kind = '') { const c = $('.call'); c.className = `call show ${kind}`; text($('.call strong'), t); text($('.call em'), sub); clearTimeout(timer); timer = setTimeout(() => c.classList.remove('show'), kind === 'bail' ? 3200 : 2100); },
    toast(t) { toast.textContent = t; toast.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { toast.hidden = true; }, 3800); },
    score(n, best, combo) { W.cel = n; W.seria = combo; if (n < W.suma) W.suma = n; if (!W.leci) { W.leci = true; licz(); } },
    // Linia policzona: nazwa lądowania i punkty na zielono przez chwilę.
    bank(nazwa, punkty) { stan('bank', nazwa, `+${liczba(punkty)}`); W.do = performance.now() + 2600; },
    gleba(punkty) { mala(''); if (punkty > 0) { stan('bail', 'Gleba, trik przepadł', `−${liczba(punkty)}`); W.do = performance.now() + 2600; } else { stan(''); W.do = 0; } },
    progress(n, all) { text($('.card .done'), `Triki: ${n} z ${all}`); },
    // chwila: karta z podpowiedzią znika sama po kilku sekundach (lekcje i wyzwania zostają)
    card(title, body, svg = '', foot = '', chwila = false) { text($('.card h2'), title); text($('.card p'), body); text($('.card small'), foot); $('.card .draw').innerHTML = svg;  const k = `${title}|${body}`; if (k !== this.bylaKarta || !chwila) { this.bylaKarta = k; clearTimeout(kartaT); show(kartaEl, true); if (chwila) kartaT = setTimeout(() => show(kartaEl, false), 9000); } },
    // Bieżąca linia; open = linia już policzona, ale można ją jeszcze przedłużyć manualem albo revertem. Dłuższa linia pokazuje dwa ostatnie triki.
    live(names, points, mult, open) {
      const now = performance.now(), trwa = names.length && !open; if (trwa) { const l = names.length > 2 ? ['…', ...names.slice(-2)] : names, p = `+${liczba(Math.round(points / 10) * 10)}`, k = `${l.join()}|${p}`; if (k !== W.klucz || W.stan !== 'live') { W.klucz = k; stan('live', l.join(' + ').replace('… + ', '… '), points >= 10 ? p : ''); } W.do = 0; } else if (now > W.do && W.stan) { W.klucz = ''; stan(''); }
      if (W.stan !== 'bail') mala(trwa && mult > 1 ? `×${mult.toFixed(2).replace('.', ',').replace(/0$/, '')}` : W.seria > 1 ? `×${W.seria}` : '');
    },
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
