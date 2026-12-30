import './turniej.css';
// Drabinka turnieju S.K.A.T.E.: cztery kolumny rund, przy przegranym litery, Oskar wyróżniony. Nie zna zasad ani three.js; dane podaje src/misje/turniej/turniej.js.
const SLOWO = 'SKATE', E = (n, k, t) => { const e = document.createElement(n); if (k) e.className = k; if (t !== undefined) e.textContent = t; return e; };
export class EkranTurnieju {
  constructor(root) { const el = (this.el = E('div', 'turniej')); el.hidden = true; el.setAttribute('role', 'img'); root.prepend(el); }
  // d: { tytul, opis, rundy: [nazwy], mecze: [[{ kto: [{ nr, imie, ja } | null, …], w: 0 | 1 | null, l: [a, b], teraz }]] } albo null
  pokaz(d) {
    this.el.hidden = !d; if (!d) return; const siatka = E('div', 'siatka');
    d.mecze.forEach((R, r) => { const kol = E('section'); kol.append(E('h4', '', d.rundy[r])); const m = E('div', 'mecze'); for (const q of R) { const e = E('div', `mecz${q.teraz ? ' teraz' : ''}${q.nowy ? ' nowy' : ''}${q.kto.some((k) => k?.ja) ? ' moj' : ''}`); q.kto.forEach((k, i) => { const w = E('p', `${k?.ja ? 'ja ' : ''}${q.w === null ? '' : q.w === i ? 'wygral' : 'odpadl'}`); w.append(E('i', '', k?.nr ?? ''), E('b', '', k?.imie ?? '…'), E('s', '', q.w === null ? '' : SLOWO.slice(0, q.l[i]))); e.append(w); }); m.append(e); } kol.append(m); siatka.append(kol); });
    const g = E('header'); g.append(E('h3', '', d.tytul), E('span', '', d.opis)); this.el.replaceChildren(g, siatka); this.el.setAttribute('aria-label', `${d.tytul}. ${d.opis}`);
  }
}
