import './hud.css';

const KEYS = [['W A S D', 'chodzenie'], ['mysz', 'rozglądanie się'], ['Shift', 'bieg'], ['F', 'lot i lądowanie'], ['Spacja', 'skok'], ['Spacja / Q', 'w górę / w dół w locie'], ['B', 'deskorolka'], ['N', 'pora dnia'], ['M', 'dźwięk'], ['P', 'telefon: radio, aparat'], ['1–8', 'szybkie przejście'], ['Enter', 'menu, grafika, sterowanie'], ['H', 'ta pomoc']];

// Warstwa HTML. Nie zna three.js ani fizyki, tylko zgłasza akcje przez podane funkcje.
export function createHud({ places, onPlace, onTime, onFly, onGraphics, onStart }) {
  const root = document.createElement('div');
  root.id = 'hud';
  root.innerHTML = `
    <nav class="places" aria-label="Szybkie przejście"></nav>
    <div class="modes"><button class="time" title="Zmień porę dnia (N)"></button><button class="fly" title="Włącz lub wyłącz lot (F)"></button><button class="gfx" title="Jakość obrazu, płynność, pole widzenia">Grafika</button></div>
    <div class="where"><div class="sign" aria-live="polite"></div><div class="map"><canvas width="380" height="380"></canvas><span>N</span></div></div>
    <section class="help"><h1>Centrum Warszawy</h1><dl>${KEYS.map(([k, t]) => `<dt>${k}</dt><dd>${t}</dd>`).join('')}</dl><button class="start">Zacznij chodzić</button><p>Esc uwalnia kursor.</p></section>`;
  document.body.append(root);
  const $ = (s) => root.querySelector(s);
  const click = (el, fn) => el.addEventListener('click', () => { el.blur(); fn(); });
  const setPlaces = (list) => {
    $('.places').innerHTML = list.map((p, i) => `<button data-i="${i}"><kbd>${i + 1}</kbd>${p.name}</button>`).join('');
    root.querySelectorAll('.places button').forEach((b) => click(b, () => onPlace(Number(b.dataset.i))));
  };
  setPlaces(places);
  click($('.time'), onTime); click($('.fly'), onFly); click($('.gfx'), onGraphics); click($('.start'), onStart);
  const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  return {
    root, setPlaces, canvas: $('canvas'),
    help: (open) => root.classList.toggle('helping', open ?? !root.classList.contains('helping')),
    setTime: (label) => set($('.time'), label),
    setMode: (flying, y, board) => set($('.fly'), board ? 'Na desce' : flying ? `Lot, ${Math.round(y)} m` : 'Pieszo'),
    setStreet: (name) => { set($('.sign'), name); $('.sign').hidden = !name; },
  };
}
