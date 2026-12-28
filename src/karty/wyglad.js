import './partia-nowa.css';
// Dwa wyglądy partii i okna wyzwania: pikselowy jak ze starej konsoli i nowoczesny (partia-nowa.css). Wybór zostaje w przeglądarce.
export const WYGLADY = { piksele: 'Piksele', nowy: 'Nowoczesny' }, KLUCZ = 'warszawa3d.wyglad-partii';
export function wyglad() { try { const w = localStorage.getItem(KLUCZ); return WYGLADY[w] ? w : 'piksele'; } catch { return 'piksele'; } }
export function zapiszWyglad(w) { try { localStorage.setItem(KLUCZ, w); } catch { /* bez zapisu wybór trwa do odświeżenia */ } }
// Ustawia klasę i jednostkę --p. W pikselach to cała liczba pikseli ekranu, więc krawędzie są ostre (na Retinie i w małym oknie także połówki), w nowoczesnym dowolna. Zwraca --p.
export function ustawWyglad(el, w = wyglad()) {
  const x = Math.min(innerHeight / 450, innerWidth / 620), s = (globalThis.devicePixelRatio || 1) >= 2 || x < 2 ? 2 : 1, p = Math.max(1, w === 'nowy' ? x : Math.floor(x * s + 0.2) / s);
  el.classList.toggle('pk-nowa', w === 'nowy'); el.style.setProperty('--p', `${p}px`); return p;
}
