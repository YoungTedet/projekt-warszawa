import { zamek } from '../obszar.js';
import './hud.css';

const KEYS = [['W A S D', 'chodzenie'], ['mysz', 'rozglądanie się'], ['Shift', 'bieg'], ['F', 'lot i lądowanie'], ['Spacja', 'skok'], ['Spacja / Q', 'w górę / w dół w locie'], ['B', 'deskorolka'], ['N', 'pora dnia'], ['E', 'złap lub odstaw ławkę albo płytę, Q obraca'], ['M', 'dźwięk'], ['P', 'telefon: mapy, radio, aparat'], ['Enter', 'menu, grafika, sterowanie'], ['H', 'ta pomoc']];

// „E: zagadaj” → klawisz w ramce i napis. Przebudowuje tylko przy zmianie.
export function podpowiedz(el, t) { if (el.dataset.t === t) return; el.dataset.t = t; const i = t.indexOf(': '), k = document.createElement('kbd'); k.textContent = t.slice(0, i); el.replaceChildren(...(i > 0 ? [k, t.slice(i + 2)] : [t])); }
// Gdzie i jak duża była ostatnio podpowiedź: z tego miejsca wypływa karta rozmowy (misja.js).
export const kropla = { r: null, t: -1e9 };
const duza = (t) => t.replace(/^([^:]{1,14}: )(.)/, (_, k, a) => k + a.toUpperCase());
// Warstwa HTML. Nie zna three.js ani fizyki, tylko zgłasza akcje przez podane funkcje.
export function createHud({ onStart }) {
  const root = document.createElement('div');
  root.id = 'hud';
  root.innerHTML = `
    <div class="map"><canvas></canvas><div class="sign" aria-live="polite" hidden></div></div>
    <section class="help"><h1>${zamek ? 'Zamek i Stare Miasto' : 'Centrum Warszawy'}</h1><dl>${KEYS.map(([k, t]) => `<dt>${k}</dt><dd>${t}</dd>`).join('')}</dl><button class="start">Zacznij chodzić</button><p>Esc uwalnia kursor.</p></section>`;
  const lap = document.createElement('div'); lap.className = 'chwyt'; lap.hidden = true; lap.innerHTML = '<div class="tresc"><b></b><span></span></div>'; root.append(lap); const [lapB, lapS] = lap.firstChild.children;
  // Jedna kropla: z daleka samo imię przy postaci, z bliska „E: Zagadaj”, a dla rzeczy ta sama podpowiedź na dole ekranu.
  const P = { t: '', sub: '', gora: false, os: null, klucz: '' };
  function ulozKrople() {
    const { t, sub, gora, os } = P, imie = !t && os, przy = !!os && (imie || sub === os.imie), widac = !!t || !!imie; if (lap.hidden === widac) { if (!widac) { kropla.r = lap.getBoundingClientRect(); kropla.t = performance.now(); } lap.hidden = !widac; } if (!widac) { P.klucz = ''; return; }
    const klucz = `${t}|${imie ? os.imie : sub}|${gora}|${przy}`; if (klucz !== P.klucz) {
      P.klucz = klucz; lap.classList.toggle('gora', gora); lap.classList.toggle('przy', przy); lap.classList.toggle('imie', !!imie); podpowiedz(lapB, imie ? os.imie : gora ? t : duza(t)); set(lapS, imie ? '' : sub); lap.classList.toggle('sama', !lapS.textContent); lap.style.width = `${lap.firstChild.offsetWidth}px`; if (!przy) lap.style.transform = '';
    }
    if (przy) { const w = lap.firstChild.offsetWidth, x = Math.max(12, Math.min(innerWidth - w - 12, os.x)), y = Math.max(40, Math.min(innerHeight - 60, os.y)); lap.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateY(-50%)`; }
  }
  document.body.append(root);
  const $ = (s) => root.querySelector(s);
  const click = (el, fn) => el.addEventListener('click', () => { el.blur(); fn(); });
  click($('.start'), onStart);
  const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  return {
    root, canvas: $('.map canvas'),
    help: (open) => root.classList.toggle('helping', open ?? !root.classList.contains('helping')),
    chwyt(t, sub = '', gora = false) { P.t = t ?? ''; P.sub = sub; P.gora = gora; ulozKrople(); }, // co można zrobić; null chowa. gora: na hulajnodze dół ekranu zajmuje licznik
    postac(os) { if (!os && !P.os) return; P.os = os; ulozKrople(); }, // { imie, x, y }: najbliższa osoba do zagadania i miejsce obok jej głowy na ekranie
    setStreet: (name) => { set($('.sign'), name); $('.sign').hidden = !name; },
  };
}
