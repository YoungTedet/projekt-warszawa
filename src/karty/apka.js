import './karta.css';
import './apka.css';
import { KARTY, KLASY, TALIE } from './dane.js';
import { karta, mala, tyl, ikona, pora, GLIF, ZNAK_R, RZ, IDY } from './rysuj.js';
import { Kolekcja, ZASADY, NAZWY, CENY, ocena, powiazane, koszt } from './kolekcja.js';
import { portfel as wspolny, zl } from '../gracz/portfel.js';
// Aplikacja „Twoja Talia” w telefonie (src/ui/telefon.js): album kart z brakami, cała karta z folią, otwieranie paczek i składanie własnych talii.
// Ekrany: talia (karty albo talie; pusta kolekcja = wybór pierwszej talii), talia-karta, talia-sklad, talia-wzor, talia-paczka, talia-sklep (paczki i pojedyncze karty za pieniądze z portfela).
// Wiersz ma to samo co w telefonie (klasa, html, zrob, zmien) oraz `klucz`: dopóki klucze się nie zmieniają, podmieniana jest tylko treść przycisków, więc animacje nie zaczynają się od nowa.
const WIELE = { B: 'Budynki', M: 'Miejsca', T: 'Typy', R: 'W ruchu', S: 'Szama', Z: 'Stwory' }, KOLEJ = ['Album', 'Koszt', 'Siła', 'Rzadkość'], RZ_MN = ['Zwykłe', 'Rzadkie', 'Epickie', 'Legendarne'], FOLIA = ['#c9ced6', '#5fb4ff', '#c98bff', '#ffd21f'];
const odmien = (n, a, b, c) => `${n} ${n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c}`, esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TYL = tyl(), IK = {
  plus: ikona('M10.5 4h3v6.5H20v3h-6.5V20h-3v-6.5H4v-3h6.5z'), minus: ikona('M4 10.5h16v3H4z'), gwiazda: ikona('M12 2l3 6.6 7.200.8-5.400 4.800 1.500 7.100L12 17.700l-6.300 3.600 1.500-7.100L1.800 9.400 9 8.600z'), kosz: ikona('M9 3h6l1 2h4v2H4V5h4zM6 8.500h12l-.900 11a1.600 1.600 0 0 1-1.600 1.500h-7a1.600 1.600 0 0 1-1.600-1.500z'),
  rozdzka: ikona('M4 17.500L14.500 7l2.500 2.500L6.500 20zM17 2l.900 2.600L20.500 5.500l-2.600.900L17 9l-.900-2.600-2.600-.900 2.600-.900zM6 3l.700 1.800L8.500 5.500l-1.800.700L6 8l-.700-1.800L3.500 5.500l1.800-.700zM19.500 12l.700 1.800 1.800.700-1.800.700-.700 1.800-.700-1.800-1.800-.700 1.800-.700z'), ptak: ikona('M4 12.500l2.200-2.200 3.900 3.900 7.700-7.700L20 8.700 10.100 18.600z'), wszystko: ikona('M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'), klodka: ikona('M7 10V7.500a5 5 0 0 1 10 0V10h1.500v11h-13V10zm2.500 0h5V7.500a2.500 2.500 0 0 0-5 0z'),
};
const strzalki = '<i class="wt-str" data-d="-1">‹</i><i class="wt-str wt-p" data-d="1">›</i>', wachlarz = (l) => `<div class="wt-wachlarz">${l.map((id) => `<div>${mala(id)}</div>`).join('')}</div>`, najlepsze = (k, n = 4) => [...k].sort((a, b) => KARTY[b].r - KARTY[a].r || KARTY[b].c - KARTY[a].c).slice(0, n);
const wybor = (opcje, k) => `<i class="wt-wybor" style="--n:${opcje.length};--k:${k}">${opcje.map((o, i) => `<u data-d="${i - k}"${i === k ? ' class="on"' : ''}>${o}</u>`).join('')}</i>`;
const PAKA = `<div class="wt-torba"><div class="wt-pol wt-g"><div class="wt-folia-p">${TYL}</div></div><div class="wt-pol wt-d"><div class="wt-folia-p">${TYL}</div></div></div>`;

export class Talia {
  constructor(telefon, { dzwiek = () => {}, magazyn = globalThis.localStorage, portfel = wspolny } = {}) {
    Object.assign(this, { T: telefon, dzwiek, portfel, K: new Kolekcja(magazyn), strona: 0, stan: 0, klasa: '', kolej: 0, tylkoTalia: 0, stos: [], pamiec: {}, lista: IDY, id: null, tal: null, wzor: null, p: null, pisze: false, pewne: 0, mysz: null, byly: [], guziki: [] });
    telefon.el.addEventListener('pointerover', (e) => { const b = e.target.closest?.('.wt-do'); if (b && e.pointerType === 'mouse') this.opisek(telefon.wiersze[b.dataset.i]?.klucz); });
    telefon.el.addEventListener('pointermove', (e) => { const d = e.target.closest?.('.wt-duza'); if (!d) { this.mysz = null; return; } const q = d.getBoundingClientRect(); this.mysz = [(e.clientX - q.left) / q.width, (e.clientY - q.top) / q.height]; });
  }
  moj(ekran) { return ekran.startsWith('talia'); }
  get ruszaj() { return this.T.ruszaj; }
  // ---------- pulpit ----------
  widget() {
    const K = this.K, n = K.mam.size, N = IDY.length, l = K.pusta ? ['zul', 'palac', 'oskar'] : najlepsze(K.talia(K.glowna)?.k.length ? K.talia(K.glowna).k : [...K.mam], 3);
    return `<span class="wt-wt"><strong>Twoja Talia</strong><small>${K.pusta ? 'Wybierz pierwszą talię' : `${n} z ${N} kart`}</small><em style="--p:${(n / N).toFixed(3)}"></em></span>${wachlarz(l)}${K.paczki && n && n < N ? `<b class="wt-licznik">${K.paczki}</b>` : ''}`;
  }
  // ---------- przejścia ----------
  idz(ekran, bok = 1) { const T = this.T; if (T.ekran === 'pulpit') this.stos = []; else { this.pamiec[T.ekran] = [T.wiersz, T.tresc.scrollTop]; this.stos.push(T.ekran); } this.pewne = 0; T.idz(ekran, bok); }
  wroc() {
    const T = this.T; if (this.pisze) { this.pisze = false; T.rysuj(); return true; } if (!T.ekran.startsWith('talia-')) return false; if (T.ekran === 'talia-paczka' && this.otwiera) return true;
    const e = this.stos.pop() ?? 'talia', [w, s] = this.pamiec[e] ?? [0, 0]; this.bezWejscia = true; T.idz(e, -1); this.bezWejscia = false; T.wiersz = Math.min(w, T.wiersze.length - 1); T.rysuj(); T.tresc.scrollTop = s; return true;
  }
  pokazKarte(id, lista, b) {
    const mini = b?.querySelector('.w-mala') ?? null, z = mini?.getBoundingClientRect(); this.id = id; if (lista) this.lista = lista; this.dzwiek('karta'); if (this.T.ekran === 'talia-karta') { this.kierunek = 1; this.T.wiersz = 0; this.T.rysuj(true); this.T.tresc.scrollTop = 0; } else this.idz('talia-karta', 0);
    this.K.obejrzana(id); const s = this.T.tresc.querySelector('.wt-scena'); if (!z || !s || !this.ruszaj || this.kierunek) return; const q = s.getBoundingClientRect(), k = z.width / q.width;
    s.animate([{ transform: `translate(${z.left + z.width / 2 - q.left - q.width / 2}px, ${z.top + z.height / 2 - q.top - q.height / 2}px) scale(${k})` }, { transform: 'none' }], { duration: 520, easing: this.T.zywa });
  }
  // ---------- wiersze ekranów ----------
  wiersze(ekran) { return { 'talia-karta': () => this.wKarta(), 'talia-sklad': () => this.wSklad(), 'talia-wzor': () => this.wWzor(), 'talia-paczka': () => this.wPaczka(), 'talia-sklep': () => this.wSklep() }[ekran]?.() ?? (this.K.pusta ? this.wStart() : this.wGlowny()); }
  wStart() { return Object.entries(TALIE).map(([id, t]) => ({ klucz: `s${id}`, klasa: 'wt-start', html: `${wachlarz(najlepsze(t.k))}<b>${t.n}</b><small>${t.o}</small><span>${odmien(t.k.length, 'karta', 'karty', 'kart')}</span>`, zrob: () => this.zacznij(id) })); }
  zacznij(id) { if (!this.K.start(id)) return; this.dzwiek('legendarna'); this.T.wiersz = 0; this.T.rysuj(true); this.T.tresc.scrollTop = 0; this.konfetti(34); this.dymek(`Masz ${odmien(this.K.mam.size, 'kartę', 'karty', 'kart')} i ${odmien(this.K.paczki, 'paczkę', 'paczki', 'paczek')} do otwarcia`); }
  segment(klucz, nazwa, opcje, k, ustaw) { const n = opcje.length, zmien = (d) => { const j = Math.max(0, Math.min(n - 1, k + d)); if (j !== k) { this.dzwiek('klik'); ustaw(j); } }; return { klucz, klasa: 'wt-zakladki', nazwa, html: wybor(opcje, k), zmien, zrob: () => { if (this.T.przez !== 'mysz') { this.dzwiek('klik'); ustaw((k + 1) % n); } } }; }
  chipy() { return [['', IK.wszystko, 'Wszystkie klasy'], ...Object.keys(WIELE).map((k) => [k, ikona(GLIF[k]), WIELE[k]])].map(([k, i, n], j) => ({ klucz: `c${k}`, klasa: `wt-chip w-k${k || '0'}${this.klasa === k ? ' on' : ''}`, nazwa: n, przed: j ? '' : '<div class="wt-chipy">', po: j === 6 ? '</div>' : '', html: i, zrob: () => { this.dzwiek('klik'); this.klasa = this.klasa === k ? '' : k; } })); }
  uloz(l) { const k = this.kolej; return k ? [...l].sort((a, b) => (k === 1 ? KARTY[a].c - KARTY[b].c : k === 2 ? KARTY[b].s - KARTY[a].s : KARTY[b].r - KARTY[a].r)) : l; }
  wKolejnosci() { return { klucz: 'kolej', klasa: 'wt-kolej', nazwa: 'Kolejność kart', html: `<span>Kolejność</span><b>${KOLEJ[this.kolej]}</b>${strzalki}`, zmien: (d) => { this.dzwiek('klik'); this.kolej = (this.kolej + d + KOLEJ.length) % KOLEJ.length; } }; }
  wGlowny() {
    const K = this.K, W = []; if (K.paczki && K.doKupienia().length) W.push({ klucz: 'paczki', klasa: 'wt-baner', html: `<i class="wt-mpaka">${TYL}</i><span><b>${odmien(K.paczki, 'paczka', 'paczki', 'paczek')} do otwarcia</b><small>W każdej cztery nowe karty</small></span><i class="wt-dalej">›</i>`, zrob: () => { this.p = null; this.idz('talia-paczka'); } });
    W.push({ klucz: 'sklep', klasa: 'wt-baner wt-sklep', html: `<i class="wt-moneta">zł</i><span><b>Sklep z kartami</b><small>Masz ${zl(this.portfel.stan)}</small></span><i class="wt-dalej">›</i>`, zrob: () => { this.dzwiek('klik'); this.idz('talia-sklep'); } });
    W.push(this.segment('strona', 'Karty albo talie', ['Karty', 'Talie'], this.strona, (j) => { this.strona = j; })); return this.strona ? [...W, ...this.wTalie()] : [...W, ...this.wKarty()];
  }
  wKarty() {
    const K = this.K, br = K.doKupienia().length, W = [this.segment('stan', 'Które karty', ['Wszystkie', `Mam ${K.mam.size}`, `Brakuje ${br}`], this.stan, (j) => { this.stan = j; }), ...this.chipy(), this.wKolejnosci()];
    const l = this.uloz(IDY.filter((id) => (!this.klasa || KARTY[id].t === this.klasa) && (!this.stan || K.mam.has(id) === (this.stan === 1)))); let byla = null; if (!l.length) W.at(-1).po = `<p class="nota wt-pusto">${this.stan === 2 ? 'Masz już wszystkie karty z tej grupy.' : 'Nie masz jeszcze żadnej karty z tej grupy.'}</p>`;
    for (const id of l) { const t = KARTY[id].t, mam = K.mam.has(id), klasa = IDY.filter((x) => KARTY[x].t === t), h = !this.kolej && t !== byla; byla = t; W.push({ klucz: id, klasa: `wt-k${mam ? '' : ' wt-brak'}`, nazwa: `${KARTY[id].n}${mam ? '' : ', brakuje'}`, przed: h ? `<h3 class="wt-h w-k${t}">${ikona(GLIF[t])}${WIELE[t]}<small>${klasa.filter((x) => K.mam.has(x)).length} z ${klasa.length}</small></h3>` : '', html: `${mala(id)}${mam ? '' : `<em class="wt-klodka">${IK.klodka}</em>`}${K.nowe.has(id) ? '<em class="wt-nowa">Nowa</em>' : ''}`, zrob: () => this.pokazKarte(id, l, this.guziki[this.T.wiersz]) }); }
    return W;
  }
  wTalie() {
    const K = this.K, W = K.talie.map((t) => { const o = ocena(t.k), g = t.id === K.glowna; return { klucz: `${t.id}`, klasa: `wt-talia${g ? ' wt-glowna' : ''}`, html: `${wachlarz(najlepsze(t.k))}<span><b>${esc(t.nazwa)}</b><small>${odmien(o.ile, 'karta', 'karty', 'kart')}, ${odmien(o.koszt, 'punkt', 'punkty', 'punktów')}</small><small class="${o.dobra ? 'wt-ok' : 'wt-zle'}">${o.zaDrogo ? `Za drogo o ${o.zaDrogo}` : o.brakuje ? `Dołóż jeszcze ${o.brakuje} pkt` : g ? 'Grasz tą talią' : 'Gotowa do gry'}</small></span>${g ? `<em class="wt-gw">${IK.gwiazda}</em>` : ''}`, zrob: () => this.doSkladu(t) }; });
    if (K.talie.length < ZASADY.maxTalii) W.push({ klucz: 'nowa', klasa: 'wt-nowa-t', html: `${IK.plus}<span>Złóż nową talię</span>`, zrob: () => { this.dzwiek('karta'); this.doSkladu(K.nowaTalia()); } });
    Object.entries(TALIE).forEach(([id, t], i) => { const n = t.k.filter((x) => K.mam.has(x)).length; W.push({ klucz: `w${id}`, klasa: 'wt-wzor', przed: i ? '' : '<h3>Talie startowe</h3><p class="nota wt-nota">Zbierz wszystkie karty z talii, a dodasz ją do swoich jednym przyciskiem.</p>', html: `<span><b>${t.n}</b><small>${n === t.k.length ? 'Masz komplet' : `${n} z ${t.k.length} kart`}</small></span><em style="--p:${(n / t.k.length).toFixed(3)}"></em>`, zrob: () => { this.wzor = id; this.idz('talia-wzor'); } }); }); return W;
  }
  wWzor() {
    const K = this.K, t = TALIE[this.wzor], n = t.k.filter((x) => K.mam.has(x)).length, W = n === t.k.length ? [{ klucz: 'wez', klasa: 'wt-akcja', html: `${IK.plus}<span>Dodaj do moich talii</span>`, zrob: () => { const x = K.nowaTalia(t.n, t.k); if (!x) return this.dymek('Masz już dwadzieścia talii'); this.dzwiek('gotowa'); this.wroc(); this.dymek(`Talia „${t.n}” jest Twoja`); } }] : [];
    for (const id of t.k) { const mam = K.mam.has(id); W.push({ klucz: id, klasa: `wt-k${mam ? '' : ' wt-brak'}`, nazwa: KARTY[id].n, html: `${mala(id, { koszt: true })}${mam ? '' : `<em class="wt-klodka">${IK.klodka}</em>`}`, zrob: () => this.pokazKarte(id, t.k, this.guziki[this.T.wiersz]) }); } return W;
  }
  wKarta() {
    const K = this.K, id = this.id, mam = K.mam.has(id), t = K.talia(this.tal) ?? K.talia(K.glowna), w = t?.k.includes(id), W = [{ klucz: 'duza', klasa: `wt-duza w-r${KARTY[id].r}${mam ? '' : ' wt-brak'}`, nazwa: KARTY[id].n, html: `<div class="wt-scena"><div class="wt-obrot">${karta(id)}<div class="wt-spod">${TYL}</div></div></div>${strzalki}`, zmien: (d) => { const l = this.lista, i = l.indexOf(id); this.id = l[(i + d + l.length) % l.length]; this.kierunek = d; this.dzwiek('karta'); this.K.obejrzana(this.id); }, zrob: () => this.obroc() }];
    if (!mam) W[0].po = `<p class="wt-info">${IK.klodka}<span>Tej karty jeszcze nie masz. ${KARTY[id].zMisji ? `Dostaniesz ją za misję „${KARTY[id].zMisji}”.` : K.paczki ? 'Może czeka w paczce.' : 'Trafisz na nią w paczkach.'}</span></p>`; else if (t) W.push({ klucz: 'wloz', klasa: `wt-akcja${w ? ' wt-w' : ''}`, html: `${w ? IK.minus : IK.plus}<span>${w ? 'Wyjmij z talii' : 'Dodaj do talii'} „${esc(t.nazwa)}”<small>${this.punkty(t)}</small></span>`, zrob: () => { this.dzwiek(K.przelacz(t, id) === 'dodana' ? 'wez' : 'odloz'); } });
    powiazane(id).forEach((x, i) => W.push({ klucz: `p${x}`, klasa: `wt-k${K.mam.has(x) ? '' : ' wt-brak'}`, nazwa: KARTY[x].n, przed: i ? '' : '<h3>Działa razem z</h3>', html: `${mala(x)}${K.mam.has(x) ? '' : `<em class="wt-klodka">${IK.klodka}</em>`}`, zrob: () => { if (!this.lista.includes(x)) this.lista = IDY; this.pokazKarte(x, null, null); } })); return W;
  }
  punkty(t) { const o = ocena(t.k); return `${o.koszt} z ${ZASADY.budzet} punktów${o.zaDrogo ? `, za drogo o ${o.zaDrogo}` : ''}`; }
  doSkladu(t) { if (!t) return this.dymek('Masz już dwadzieścia talii'); this.tal = t.id; this.klasa = ''; this.tylkoTalia = 0; this.dzwiek('klik'); this.idz('talia-sklad'); }
  wSklad() {
    const K = this.K, t = K.talia(this.tal) ?? K.talie[0], g = t.id === K.glowna, zostalo = ZASADY.budzet - koszt(t.k), nazwy = [...new Set([t.nazwa, ...NAZWY])];
    const W = [{ klucz: 'nazwa', klasa: `wt-nazwa${this.pisze ? ' wt-pisze' : ''}`, nazwa: 'Nazwa talii', html: `<small>Nazwa talii</small><b>${esc(this.pisze ? this.tekst : t.nazwa)}</b>${this.pisze ? '' : strzalki}`, zmien: (d) => { const i = NAZWY.indexOf(t.nazwa); this.dzwiek('klik'); K.nazwij(t, i < 0 ? nazwy.at(d > 0 ? 1 : -1) : NAZWY[(i + d + NAZWY.length) % NAZWY.length]); }, zrob: () => { if (this.T.przez === 'pad') return W[0].zmien(1); if (this.pisze) return this.zapiszNazwe(); this.pisze = true; this.tekst = t.nazwa; } },
      { klucz: 'uzup', klasa: 'wt-guz', kolumny: 3, przed: '<div class="wt-trzy">', html: `${IK.rozdzka}<span>Uzupełnij</span>`, zrob: () => { const l = K.uzupelnij(t); this.dzwiek(l.length ? 'wez' : 'odloz'); this.dymek(l.length ? `Dołożone: ${odmien(l.length, 'karta', 'karty', 'kart')}` : 'Nic więcej się nie zmieści'); } },
      { klucz: 'glowna', klasa: `wt-guz${g ? ' on' : ''}`, html: `${IK.gwiazda}<span>${g ? 'Grasz tą' : 'Graj tą'}</span>`, zrob: () => { K.ustawGlowna(t.id); this.dzwiek('gotowa'); } },
      { klucz: 'usun', klasa: `wt-guz wt-zly${this.pewne ? ' wt-pewne' : ''}`, po: '</div>', html: `${IK.kosz}<span>${this.pewne ? 'Na pewno?' : 'Usuń'}</span>`, zrob: () => { if (!this.pewne) { this.pewne = 1; return; } this.dzwiek('odloz'); const n = t.nazwa; this.pewne = 0; this.wroc(); K.usunTalie(t.id); this.tal = null; this.T.wiersz = 0; this.T.rysuj(true); this.dymek(`Talia „${n}” usunięta`); } },
      this.segment('ktore', 'Które karty', [`Moje karty ${K.mam.size}`, `W talii ${t.k.length}`], this.tylkoTalia, (j) => { this.tylkoTalia = j; }), ...this.chipy(), this.wKolejnosci()];
    const l = this.uloz(IDY.filter((id) => K.mam.has(id) && (!this.klasa || KARTY[id].t === this.klasa) && (!this.tylkoTalia || t.k.includes(id)))); if (!l.length) W.at(-1).po = `<p class="nota wt-pusto">${this.tylkoTalia ? 'W tej grupie talia nie ma jeszcze żadnej karty.' : 'Nie masz jeszcze żadnej karty z tej grupy.'}</p>`;
    for (const id of l) { const w = t.k.includes(id); W.push({ klucz: id, klasa: `wt-k wt-do${w ? ' wt-w' : KARTY[id].c > zostalo ? ' wt-drogo' : ''}`, nazwa: `${KARTY[id].n}, koszt ${KARTY[id].c}${w ? ', w talii' : ''}`, html: `${mala(id, { koszt: true })}<em class="wt-ptak">${IK.ptak}</em>`, zrob: () => this.przeloz(t, id) }); } return W;
  }
  przeloz(t, id) {
    const byla = ocena(t.k), b = this.guziki[this.T.wiersz], w = this.K.przelacz(t, id) === 'dodana', o = ocena(t.k); if (w) this.lec(b); this.dzwiek(w ? 'wez' : 'odloz'); if (o.dobra && !byla.dobra) { this.dzwiek('gotowa'); this.konfetti(22); this.dymek('Talia gotowa do gry'); } else if (o.zaDrogo && !byla.zaDrogo) this.dymek(`Za drogo o ${o.zaDrogo}. Wyjmij coś albo wymień na tańsze.`);
  }
  // ---------- sklep ----------
  wSklep() {
    const K = this.K, P = this.portfel, br = K.doKupienia().length, W = [], cena = (n) => `<em class="wt-cena${P.stac(n) ? '' : ' wt-nie'}">${zl(n)}</em>`;
    if (br) W.push({ klucz: 'kup', klasa: 'wt-baner', nazwa: `Paczka kart, ${zl(CENY.paczka)}`, html: `<i class="wt-mpaka">${TYL}</i><span><b>Paczka kart</b><small>Cztery nowe, w tym choć jedna lepsza</small></span>${cena(CENY.paczka)}`, zrob: () => { if (!this.zaplac(CENY.paczka, 'Paczka kart')) return; K.dodajPaczki(1); this.p = null; this.idz('talia-paczka'); } });
    K.wSklepie().forEach((id, i) => { const c = CENY.karta[KARTY[id].r]; W.push({ klucz: id, klasa: 'wt-k', nazwa: `${KARTY[id].n}, ${zl(c)}`, przed: i ? '' : '<h3>Dzisiaj na sztuki</h3>', html: `${mala(id)}${cena(c)}`, zrob: () => this.kupKarte(id, c) }); });
    if (K.paczki && br) W.push({ klucz: 'otworz', klasa: 'wt-akcja', html: `<span>Otwórz paczkę<small>${odmien(K.paczki, 'paczka czeka', 'paczki czekają', 'paczek czeka')}</small></span>`, zrob: () => { this.p = null; this.idz('talia-paczka'); } });
    const l = P.historia.slice(0, 8); if (W.length) W.at(-1).po = this.rachunek(l); else W.push({ klucz: 'album', klasa: 'wt-akcja', html: '<span>Masz już wszystkie karty</span>', zrob: () => this.wroc(), po: this.rachunek(l) }); return W;
  }
  rachunek(l) { return l.length ? `<h3>Ostatnio</h3><ul class="wt-rachunek">${l.map((h) => `<li><span>${esc(h.za)}</span><b class="${h.ile > 0 ? 'wt-ok' : ''}">${h.ile > 0 ? '+' : '−'}${zl(h.ile)}</b></li>`).join('')}</ul>` : ''; }
  zaplac(ile, za) { if (this.portfel.wydaj(ile, za)) { this.dzwiek('gotowa'); return true; } this.dzwiek('odloz'); this.dymek(`Brakuje Ci ${zl(ile - this.portfel.stan)}. Zarobisz na partiach pod Pałacem i na wyzwaniach na desce.`); return false; }
  kupKarte(id, c) { if (this.pewne !== id) { this.pewne = id; this.dymek(this.portfel.stac(c) ? `${KARTY[id].n} za ${zl(c)}. Wybierz jeszcze raz, żeby kupić.` : `Brakuje Ci ${zl(c - this.portfel.stan)} na tę kartę.`); return; } this.pewne = 0; if (!this.zaplac(c, KARTY[id].n)) return; this.K.dodaj(id); this.pokazKarte(id, IDY, this.guziki[this.T.wiersz]); this.konfetti(24); this.dymek(`${KARTY[id].n}: karta jest Twoja`); }
  wPaczka() {
    const p = (this.p ??= { faza: 'paczka', karty: [], odkryte: new Set() }); if (p.faza === 'paczka') return [{ klucz: 'paka', klasa: 'wt-paka', nazwa: 'Otwórz paczkę', html: PAKA, zrob: () => this.rozerwij() }];
    const wsz = p.odkryte.size === p.karty.length, W = p.karty.map((id) => ({ klucz: `o${id}`, klasa: `wt-los w-r${KARTY[id].r}${p.odkryte.has(id) ? ' on' : ''}`, nazwa: p.odkryte.has(id) ? KARTY[id].n : 'Zakryta karta', html: `<div class="wt-flip"><div class="wt-awers">${mala(id)}</div><div class="wt-spod">${TYL}</div></div><small>${RZ[KARTY[id].r]}</small>`, zrob: () => (p.odkryte.has(id) ? this.pokazKarte(id, p.karty, this.guziki[this.T.wiersz]) : this.odkryj(id)) }));
    W.push(!wsz ? { klucz: 'dalej', klasa: 'wt-akcja', html: '<span>Odkryj wszystkie</span>', zrob: () => this.odkryjReszte() } : this.K.paczki && this.K.doKupienia().length ? { klucz: 'dalej', klasa: 'wt-akcja', html: `<span>Następna paczka<small>${this.K.paczki === 1 ? 'Została jedna' : `Zostały ${this.K.paczki}`}</small></span>`, zrob: () => { this.p = null; this.dzwiek('klik'); this.T.wiersz = 0; } } : { klucz: 'dalej', klasa: 'wt-akcja', html: '<span>Do albumu</span>', zrob: () => { this.p = null; this.stos = []; this.pamiec = {}; this.strona = 0; this.wroc(); } }); return W;
  }
  async rozerwij() {
    if (this.otwiera) return; const l = this.K.otworz(); if (!l.length) return this.dymek('Masz już wszystkie karty'); this.otwiera = true; const T = this.T, s = T.tresc.querySelector('.wt-torba'), kon = (a) => Promise.race([a.finished.catch(() => {}), new Promise((r) => setTimeout(r, a.effect.getTiming().duration + 300))]); /* licznik paczek nie może być w kluczu wiersza, bo ekran złożyłby się od nowa w środku rozrywania; limit czasu, bo ruch elementu wyjętego z ekranu może się nie skończyć */
    if (s && this.ruszaj) {
      this.dzwiek('szelest'); await kon(s.animate([0, -5, 6, -7, 8, -6, 0].map((a, i) => ({ transform: `rotate(${a}deg) scale(${1 + i * 0.012})` })), { duration: 520, easing: 'ease-in-out' })); this.dzwiek('rozdarcie'); s.parentElement.classList.add('wt-blysk');
      s.querySelector('.wt-g').animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(40px, -190px) rotate(24deg)', opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'forwards' }); await kon(s.querySelector('.wt-d').animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(26px) scale(1.04)', opacity: 1, offset: 0.35 }, { transform: 'translateY(240px) scale(.9)', opacity: 0 }], { duration: 640, easing: 'ease-in', fill: 'forwards' }));
    }
    this.p = { faza: 'karty', karty: l, odkryte: new Set() }; this.otwiera = false; T.wiersz = 0; if (T.ekran === 'talia-paczka') T.rysuj(true);
  }
  odkryj(id) { const p = this.p; if (!p || p.odkryte.has(id)) return; p.odkryte.add(id); const r = KARTY[id].r; this.dzwiek(['karta', 'rzadka', 'epicka', 'legendarna'][r]); if (r > 1) this.konfetti(r > 2 ? 40 : 18, this.guziki[p.karty.indexOf(id)]); }
  async odkryjReszte() { const p = this.p; for (const id of p.karty) { if (p !== this.p || this.T.ekran !== 'talia-paczka') return; if (p.odkryte.has(id)) continue; this.odkryj(id); this.T.rysuj(); await new Promise((r) => setTimeout(r, this.ruszaj ? 260 : 0)); } }
  // ---------- część ekranu bez wyboru ----------
  // html stałe dla ekranu; `tekst` i `miara` wpisuje się osobno, żeby paski i liczby mogły płynnie iść do nowej wartości.
  gora(ekran) {
    const K = this.K, h = (n, d = '') => `<h2 class="wt-tytul"><button data-w="1" aria-label="Wróć">‹</button><span data-z="tytul">${n}</span>${d}</h2>`;
    if (ekran === 'talia-karta') return { html: h('', '<small data-z="nr"></small>'), tekst: { tytul: KLASY[KARTY[this.id].t], nr: `${IDY.indexOf(this.id) + 1} z ${IDY.length}` } };
    if (ekran === 'talia-paczka') return { html: h(''), tekst: { tytul: this.p?.faza === 'karty' ? 'Nowe karty' : 'Otwórz paczkę' } };
    if (ekran === 'talia-sklep') return { html: `${h('Sklep')}<p class="wt-portfel"><span>Masz</span><b data-z="stan"></b></p>`, tekst: { stan: zl(this.portfel.stan) } };
    if (ekran === 'talia-wzor') { const t = TALIE[this.wzor], n = t.k.filter((x) => K.mam.has(x)).length; return { html: `${h('')}<p class="wt-opis" data-z="opis"></p>`, tekst: { tytul: t.n, opis: `${t.o} ${n === t.k.length ? 'Masz komplet.' : `Brakuje Ci ${odmien(t.k.length - n, 'karty', 'kart', 'kart')}.`}` } }; }
    if (ekran === 'talia-sklad') { const t = K.talia(this.tal) ?? K.talie[0], o = ocena(t.k); return { html: `${h('Składanie talii')}<div class="wt-pasek"><p><b data-z="koszt"></b> z ${ZASADY.budzet} punktów<span data-z="ile"></span></p><div class="wt-miara"><em></em><i></i></div><p class="wt-rada"><span data-z="rada"></span><span class="wt-pory">${[0, 1, 2].map((i) => `${pora(i)}<b data-z="pora${i}"></b>`).join('')}</span></p></div>`, stan: { '.wt-pasek': o.zaDrogo ? 'zle' : o.dobra ? 'ok' : '' }, miara: { '.wt-miara': Math.min(1, o.koszt / ZASADY.budzet) }, tekst: { koszt: o.koszt, ile: odmien(o.ile, 'karta', 'karty', 'kart'), rada: o.zaDrogo ? `Za drogo o ${o.zaDrogo}` : o.brakuje ? `Dołóż jeszcze ${o.brakuje} pkt` : `Około ${o.naPartie} kart na partię`, pora0: o.pory[0], pora1: o.pory[1], pora2: o.pory[2] } }; }
    if (K.pusta) return { html: `${h('Twoja Talia')}<p class="wt-opis">Wybierz pierwszą talię. Dostaniesz do niej ${odmien(ZASADY.paczekNaStart, 'paczkę', 'paczki', 'paczek')} z nowymi kartami.</p>` };
    const wiersze = RZ_MN.map((n, r) => { const l = IDY.filter((id) => KARTY[id].r === r); return [n, r, l.filter((id) => K.mam.has(id)).length, l.length]; }), tekst = { mam: K.mam.size }, miara = { '.wt-kolo': K.mam.size / IDY.length }; for (const [, r, a, b] of wiersze) { tekst[`r${r}`] = `${a}/${b}`; miara[`.wt-r${r}`] = a / b; }
    return { html: `${h('Twoja Talia')}<div class="wt-stan"><div class="wt-kolo"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="43"/><circle cx="50" cy="50" r="43" pathLength="1"/></svg><b data-z="mam"></b><small>z ${IDY.length}</small></div><div class="wt-rz">${wiersze.map(([n, r]) => `<p class="wt-r${r}" style="--f:${FOLIA[r]}"><i>${ZNAK_R[r]}</i><span>${n}</span><b data-z="r${r}"></b><em></em></p>`).join('')}</div></div>`, tekst, miara };
  }
  // ---------- rysowanie ----------
  // Zwraca true, gdy treść powstała od nowa (telefon przewija ją wtedy bez płynnego ruchu).
  wstaw(W) {
    const T = this.T, t = T.tresc, e = T.ekran, g = this.gora(e), klucz = `${e}|${this.K.pusta}|${W.map((w) => w.klucz).join()}`, nowa = T.bylo !== klucz, ten = t.dataset.ekran === e, top = t.scrollTop;
    if (nowa) {
      t.innerHTML = `${g.html}<div class="lista wt-lista">${W.map((w, i) => `${w.przed ?? ''}<button data-i="${i}" class="${w.klasa}"${w.nazwa ? ` aria-label="${esc(w.nazwa)}"` : ''}>${w.html}</button>${w.po ?? ''}`).join('')}</div>`; T.bylo = klucz; t.dataset.ekran = e; t.scrollTop = ten ? top : 0; this.guziki = [...t.querySelectorAll('[data-i]')];
    } else W.forEach((w, i) => { const [k, h] = this.byly[i], b = this.guziki[i]; if (k !== w.klasa) b.className = w.klasa; if (h !== w.html) b.innerHTML = w.html; if (w.nazwa) b.setAttribute('aria-label', w.nazwa); });
    if (e !== 'talia-sklad' || T.przez !== 'mysz') this.opisek(W[T.wiersz]?.klucz); this.byly = W.map((w) => [w.klasa, w.html]); this.wartosci(g, nowa && !ten && !this.bezWejscia); if (nowa && !this.bezWejscia) this.wejscie(ten);
    if (this.kierunek) { const d = this.kierunek, s = t.querySelector('.wt-scena'); this.kierunek = 0; if (s && this.ruszaj) s.animate([{ transform: `perspective(900px) translateX(${d * 90}px) rotateY(${d * 48}deg) scale(.9)`, opacity: 0 }, { transform: 'perspective(900px) translateX(0) rotateY(0deg) scale(1)', opacity: 1 }], { duration: 420, easing: T.lagodna }); } return nowa;
  }
  wartosci(g, odZera) {
    const t = this.T.tresc; for (const [k, v] of Object.entries(g.stan ?? {})) { const el = t.querySelector(k); if (el) el.dataset.stan = v; }
    for (const [k, v] of Object.entries(g.tekst ?? {})) { const el = t.querySelector(`[data-z="${k}"]`), s = String(v); if (!el || el.textContent === s) continue; const byl = el.textContent; el.textContent = s; if (byl && !odZera && this.ruszaj && /^\d/.test(s)) el.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }); }
    const m = Object.entries(g.miara ?? {}), wpisz = () => { for (const [k, v] of m) t.querySelector(k)?.style.setProperty('--p', v.toFixed(4)); }; if (odZera && this.ruszaj && m.length) { for (const [k] of m) t.querySelector(k)?.style.setProperty('--p', 0); void t.offsetHeight; requestAnimationFrame(wpisz); } else wpisz();
  }
  // Karty wchodzą jedna za drugą, ale tylko te, które widać.
  wejscie(ten) { if (!this.ruszaj) return; const t = this.T.tresc, od = t.scrollTop, H = t.clientHeight; let n = 0; const paczka = this.T.ekran === 'talia-paczka'; for (const b of this.guziki) { const y = b.offsetTop; if (y + b.offsetHeight < od || y > od + H || !/wt-(k|talia|start|wzor|nowa-t|los|paka)\b/.test(b.className)) continue; b.animate(paczka ? [{ transform: 'translateY(120px) scale(.3) rotate(-20deg)', opacity: 0 }, { transform: 'none', opacity: 1 }] : [{ transform: 'translateY(22px) scale(.92)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: paczka ? 560 : 380, delay: (ten ? 0 : 90) + n++ * (paczka ? 90 : 24), easing: paczka ? this.T.zywa : this.T.lagodna, fill: 'backwards' }); } }
  obroc() { const o = this.T.tresc.querySelector('.wt-obrot'); if (!o) return; this.dzwiek('karta'); this.tylem = !o.classList.contains('wt-tylem'); o.classList.toggle('wt-tylem', this.tylem); }
  // Kopia karty leci do paska z punktami.
  lec(b) { const cel = this.T.tresc.querySelector('.wt-pasek'), m = b?.querySelector('.w-mala'); if (!cel || !m || !this.ruszaj) return; const E = this.T.szyba.getBoundingClientRect(), a = m.getBoundingClientRect(), c = cel.getBoundingClientRect(), d = document.createElement('div'); d.className = 'wt-lot'; d.style.cssText = `left:${a.left - E.left}px;top:${a.top - E.top}px;width:${a.width}px`; d.append(m.cloneNode(true)); this.T.apka.append(d); const dx = c.left + 40 - a.left - a.width / 2, dy = c.top + 24 - a.top - a.height / 2; d.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * 0.4}px, ${dy * 0.55 - 30}px) scale(.8) rotate(-10deg)`, opacity: 1, offset: 0.5 }, { transform: `translate(${dx}px, ${dy}px) scale(.18) rotate(-24deg)`, opacity: 0.2 }], { duration: 460, easing: 'cubic-bezier(.4, 0, .5, 1)' }).onfinish = () => d.remove(); }
  konfetti(n, przy = null) {
    if (!this.ruszaj) return; const E = this.T.szyba.getBoundingClientRect(), q = przy?.getBoundingClientRect(), x = q ? q.left + q.width / 2 - E.left : E.width / 2, y = q ? q.top + q.height / 2 - E.top : 210, d = document.createElement('div'); d.className = 'wt-konfetti'; this.T.apka.append(d);
    for (let i = 0; i < n; i++) { const k = document.createElement('i'), a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 150; k.style.cssText = `left:${x}px;top:${y}px;background:${['#ffd21f', '#e5232d', '#fff', '#57b089', '#8e86de', '#3fb0c4'][i % 6]}`; d.append(k); k.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r - 60}px) rotate(${Math.random() * 500}deg)`, opacity: 1, offset: 0.45, easing: 'ease-in' }, { transform: `translate(${Math.cos(a) * r * 1.25}px, ${Math.sin(a) * r + 190}px) rotate(${Math.random() * 900}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 700, easing: 'cubic-bezier(.1, .7, .4, 1)', fill: 'forwards' }); } setTimeout(() => d.remove(), 1900);
  }
  dymek(s) { const a = this.T.apka; a.querySelector('.wt-dymek')?.remove(); const d = document.createElement('p'); d.className = 'wt-dymek'; d.textContent = s; a.append(d); clearTimeout(this.dymT); this.dymT = setTimeout(() => d.remove(), 2600); }
  // ---------- wejście ----------
  // Sąsiad na ekranie w danym kierunku: siatki mają nagłówki i niepełne rzędy, więc liczy się położenie, a nie numer.
  sasiad(x, y, nowy) {
    const G = this.guziki, i = this.T.wiersz, a = G[i]?.getBoundingClientRect(); if (!a) return 0; this.pewne = 0; let naj = i, ile = Infinity; const sx = a.left + a.width / 2;
    G.forEach((b, j) => { if (j === i) return; const q = b.getBoundingClientRect(), wPoprzek = x ? Math.min(a.bottom, q.bottom) - Math.max(a.top, q.top) > 6 : true, d = x ? (x > 0 ? q.left - a.right : a.left - q.right) : y > 0 ? q.top - a.bottom : a.top - q.bottom; if (!wPoprzek || d < -4) return; const w = x ? d : Math.round(d / 12) * 1000 + Math.abs(q.left + q.width / 2 - sx); if (w < ile) { ile = w; naj = j; } });
    if (naj === i && y && nowy) naj = y > 0 ? 0 : G.length - 1; if (naj !== i) this.dzwiek('krok'); return naj;
  }
  zapiszNazwe() { const t = this.K.talia(this.tal); if (t) this.K.nazwij(t, this.tekst); this.pisze = false; this.dzwiek('klik'); }
  // Wpisywanie nazwy z klawiatury; true = klawisz nie trafia do gry ani do telefonu.
  klawisz(e) {
    if (!this.pisze || !this.T.otwarty || this.T.ekran !== 'talia-sklad') { this.pisze = false; return false; } if (e.metaKey || (e.ctrlKey && !e.getModifierState?.('AltGraph'))) return false; if (e.key === 'Enter') this.zapiszNazwe(); else if (e.key === 'Escape') this.pisze = false; else if (e.key === 'Backspace') this.tekst = this.tekst.slice(0, -1); else if (e.key.length === 1 && this.tekst.length < 24) this.tekst += e.key; else if (!/^(Shift|Alt|Dead|CapsLock)/.test(e.key)) return !/^F\d/.test(e.key); e.preventDefault?.(); this.T.rysuj(); return true;
  }
  odGory() { return this.T.ekran === 'talia-sklad' ? 92 : 0; }
  odDolu() { return this.T.ekran === 'talia-sklad' ? 70 : 0; }
  // Pasek na dole składania talii: co robi wskazana karta.
  opisek(id = null) {
    const o = (this.op ??= this.T.apka.appendChild(Object.assign(document.createElement('p'), { className: 'wt-opisek' }))), k = this.T.ekran === 'talia-sklad' && KARTY[id]; o.classList.toggle('on', !!k); if (k && this.opId !== id) { this.opId = id; o.innerHTML = `<b>${k.n}</b>${k.o}`; }
  }
  // Duża karta lekko się kołysze, a folia idzie za myszą albo za ruchem karty.
  klatka(now) {
    if (this.T.ekran !== 'talia-karta' || !this.ruszaj || now < (this.nast ?? 0)) return; this.nast = now + 33; const s = this.T.tresc.querySelector('.wt-obrot'), k = s?.firstElementChild; if (!k) return; const t = now / 1000, m = this.mysz ?? [0.5 + 0.32 * Math.sin(t * 0.9), 0.42 + 0.26 * Math.cos(t * 0.7)], P = (this.poz ??= [0.5, 0.4]); P[0] += (m[0] - P[0]) * 0.16; P[1] += (m[1] - P[1]) * 0.16;
    s.style.setProperty('--ry', `${((P[0] - 0.5) * 22).toFixed(2)}deg`); s.style.setProperty('--rx', `${((0.5 - P[1]) * 16).toFixed(2)}deg`); if (KARTY[this.id].r && (this.nrF = (this.nrF ?? 0) + 1) % (this.mysz ? 2 : 4) === 0) { /* ruch folii maluje całą kartę od nowa: 30 razy na sekundę zabierał grze ok. 15 ms na klatkę */ k.style.setProperty('--mx', `${(P[0] * 100).toFixed(1)}%`); k.style.setProperty('--my', `${(P[1] * 100).toFixed(1)}%`); }
  }
}
