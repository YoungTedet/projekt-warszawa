import { zamek } from '../obszar.js';
import './hud.css';

const KEYS = [['W A S D', 'chodzenie'], ['mysz', 'rozglądanie się'], ['Shift', 'bieg'], ['F', 'lot i lądowanie'], ['Spacja', 'skok'], ['Spacja / Q', 'w górę / w dół w locie'], ['B', 'deskorolka'], ['N', 'pora dnia'], ['E', 'złap lub odstaw ławkę albo płytę, Q obraca'], ['M', 'dźwięk'], ['P', 'telefon: mapy, radio, aparat'], ['Enter', 'menu, grafika, sterowanie'], ['H', 'ta pomoc']];

// Warstwa HTML. Nie zna three.js ani fizyki, tylko zgłasza akcje przez podane funkcje.
export function createHud({ onTime, onFly, onGraphics, onStart }) {
  const root = document.createElement('div');
  root.id = 'hud';
  root.innerHTML = `
    <div class="modes"><button class="time" title="Zmień porę dnia (N)"></button><button class="fly" title="Włącz lub wyłącz lot (F)"></button><button class="gfx" title="Jakość obrazu, płynność, pole widzenia">Grafika</button></div>
    <div class="map"><canvas></canvas><div class="sign" aria-live="polite" hidden></div></div>
    <section class="help"><h1>${zamek ? 'Zamek i Stare Miasto' : 'Centrum Warszawy'}</h1><dl>${KEYS.map(([k, t]) => `<dt>${k}</dt><dd>${t}</dd>`).join('')}</dl><button class="start">Zacznij chodzić</button><p>Esc uwalnia kursor.</p></section>`;
  const lap = document.createElement('div'); lap.className = 'chwyt'; lap.hidden = true; lap.append(document.createElement('b'), document.createElement('span')); root.append(lap);
  document.body.append(root);
  const $ = (s) => root.querySelector(s);
  const click = (el, fn) => el.addEventListener('click', () => { el.blur(); fn(); });
  click($('.time'), onTime); click($('.fly'), onFly); click($('.gfx'), onGraphics); click($('.start'), onStart);
  const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  return {
    root, canvas: $('.map canvas'),
    help: (open) => root.classList.toggle('helping', open ?? !root.classList.contains('helping')),
    chwyt(t, sub = '', gora = false) { lap.classList.toggle('gora', gora); /* na hulajnodze dół ekranu zajmuje licznik */ if (lap.hidden !== !t) lap.hidden = !t; if (t) { set(lap.firstChild, t); set(lap.lastChild, sub); } }, // co można złapać; null chowa
    setTime: (label) => set($('.time'), label),
    setMode: (flying, y, board) => set($('.fly'), board ? 'Na desce' : flying ? `Lot, ${Math.round(y)} m` : 'Pieszo'),
    setStreet: (name) => { set($('.sign'), name); $('.sign').hidden = !name; },
  };
}
