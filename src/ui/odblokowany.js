import './odblokowany.css';
// Karta „Spot odblokowany”: kłódka się otwiera, a potem widać nazwę miejsca. Kilka naraz idzie po kolei. Woła ją Scena.odblokuj().
const TRWA = 4400, ZEJSCIE = 380, kolejka = []; let trwa = false;
export function spotOdblokowany(root, nazwa, opis = '', naglowek = 'Spot odblokowany') { kolejka.push([root, nazwa, opis, naglowek]); if (!trwa) nastepna(); }
function nastepna() {
  const q = kolejka.shift(); if (!q) { trwa = false; return; } trwa = true; const [root, nazwa, opis, naglowek] = q, el = document.createElement('div'); el.className = 'odblokowany'; el.setAttribute('role', 'status');
  el.innerHTML = `<div class="klodka">${Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36}deg"></i>`).join('')}<svg viewBox="0 0 48 48"><path class="palak" d="M15.500 23V16.500a8.500 8.500 0 0 1 17 0V23" fill="none" stroke="#fff" stroke-width="4.200" stroke-linecap="round"/><rect x="11" y="21.500" width="26" height="19" rx="5.500" fill="#fff"/><circle class="oczko" cx="24" cy="30" r="2.600"/><path class="oczko" d="M23 31h2l.8 5h-3.600z"/></svg></div><div class="tresc"><small></small><b></b><span></span></div>`;
  el.querySelector('small').textContent = naglowek; el.querySelector('b').textContent = nazwa; el.querySelector('span').textContent = opis; root.append(el); setTimeout(() => { el.classList.add('koniec'); setTimeout(() => { el.remove(); nastepna(); }, ZEJSCIE); }, TRWA);
}
