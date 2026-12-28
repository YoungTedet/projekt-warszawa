// Zasady „Protestu o nic” bez three.js i bez DOM: tematy, transparent z trzema hasłami, zapał, skandowanie i to, kto dołącza, a kto się obraża.
// Pomysł: każdy przechodzień ma jedną sprawę i jedną stronę. Konkretne hasło porywa swoich i odstrasza przeciwników, a ogólnik godzi obie strony, ale nikogo nie rozpala. Żeby zebrać tłum, trzeba powoli zmieniać sensowny protest w protest o nic.
export const TEMATY = [
  { id: 'golebie', co: 'gołębie', h: ['WIĘCEJ GOŁĘBI', 'DOŚĆ GOŁĘBI', 'GOŁĘBIE: TAK, ALE NIE'], mruczy: [['Ten gołąb patrzył na mnie jak na człowieka.', 'Zabrałam okruszki, a nie ma komu dać.', 'Kiedyś gołąb był na każdym parapecie.'], ['Trzeci raz w tym tygodniu na marynarkę.', 'Zabrał mi pół bułki. Z ręki.', 'Parapet myję częściej niż zęby.']] },
  { id: 'hulajnogi', co: 'hulajnogi', h: ['WOLNOŚĆ DLA HULAJNÓG', 'HULAJNOGI DO WISŁY', 'HULAJNOGI, ALE Z SZACUNKIEM'], mruczy: [['Trzy minuty i jestem w pracy. Piechotą? Nigdy.', 'Znowu strefa zakazu. Pchałem ją jak wózek.', 'Najlepsze osiem złotych w moim życiu.'], ['Leżała w poprzek. Jak zwłoki.', 'Przejechał mi po bucie i jeszcze zadzwonił.', 'Dwóch na jednej, a jeden z kebabem.']] },
  { id: 'kawa', co: 'cenę kawy', h: ['KAWA PO 5 ZŁOTYCH', 'KAWA PO 40 ZŁOTYCH', 'KAWA W CENIE KAWY'], mruczy: [['Dwadzieścia osiem złotych. Za ciepłe mleko.', 'Za tę latte miałem kiedyś obiad.', 'Kawę piję w domu, bo mam kredyt.'], ['Tania kawa ściąga ludzi, a ja lubię mieć stolik.', 'Poniżej trzydziestu złotych to jest lura.', 'Ziarno z tego kraju, w którym jest ładnie, musi kosztować.']] },
  { id: 'poniedzialek', co: 'poniedziałki', h: ['ZAKAZ PONIEDZIAŁKÓW', 'PONIEDZIAŁEK CODZIENNIE', 'TYDZIEŃ MUSI MIEĆ DNI'], mruczy: [['Jest wtorek, a ja jeszcze nie doszłam do siebie.', 'Budzik ma prawo, ja nie mam siły.', 'Weekend trwał chyba czterdzieści minut.'], ['W weekend nikt nie odpisuje na maile. Skandal.', 'Najlepiej odpoczywam na statusie projektu.', 'Nowy tydzień, nowy ja. Szkoda, że tylko raz.']] },
  { id: 'cisza', co: 'hałas', h: ['CISZA W CENTRUM', 'GŁOŚNIEJ W CENTRUM', 'CISZA, ALE GŁOŚNA'], mruczy: [['Słyszę własne myśli tylko w windzie.', 'Sąsiad wierci. Od dwa tysiące dziewiętnastego.', 'Tramwaj to jest moje radio, niestety.'], ['Za cicho tu. Człowiek zaczyna myśleć.', 'Na wsi nie zasnąłem. Świerszcz to nie tramwaj.', 'Bez klaksonów to żadna stolica.']] },
  { id: 'schody', co: 'schody', h: ['SCHODY TYLKO W DÓŁ', 'SCHODY TYLKO POD GÓRĘ', 'SCHODY W OBIE STRONY'], mruczy: [['Ruchome stoją. Znowu wchodziłam jak na Giewont.', 'Czwarte piętro, bez windy, z ziemniakami.', 'Kolano mówi, że starczy na dziś.'], ['Robię pośladki. Zjeżdżanie to strata czasu.', 'Sto pięter dziennie, zegarek mnie chwali.', 'Kto zjeżdża, ten się cofa. W rozwoju.']] },
];
export const ILE = { min: 30, przejscie: 12, sloty: 3 }; // osób pod Pałacem, osób do zatrzymania Marszałkowskiej, haseł na transparencie
export const RYTM = { takt: 2.4, uderzen: 4, idealnie: 0.17, dobrze: 0.36 }; // s: jeden okrzyk trwa takt, wybijają go cztery uderzenia bębna, a trafić trzeba w pierwsze
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), hash = (s, k) => { const v = Math.sin(s * 9173.31 + k * 127.1) * 43758.5453; return v - Math.floor(v); };
// W jednej rozgrywce miasto żyje czterema sprawami z sześciu.
export const wylosujTematy = (los = Math.random, n = 4) => TEMATY.map((_, i) => [los(), i]).sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1]);
// Sprawa przechodnia wynika z jego ziarna, więc ta sama osoba zawsze mówi to samo.
export const opinia = (ziarno, tematy) => ({ t: tematy[Math.floor(hash(ziarno, 3) * tematy.length) % tematy.length], s: +(hash(ziarno, 7) > 0.5), nr: Math.floor(hash(ziarno, 11) * 3) % 3 });
export const mruczy = (o) => TEMATY[o.t].mruczy[o.s][o.nr];
export const haslo = (h) => TEMATY[h.t].h[h.s];
export const OGOLNIK = 2;

export class Protest {
  constructor(los = Math.random) { this.los = los; this.tematy = wylosujTematy(los); this.transparent = []; this.ludzie = []; this.zapal = 45; this.nuda = {}; this.ostatnie = null; this.rekord = 0; this.odplyw = 0; this.dobosz = false; this.chorazy = false; this.t = 0; }
  get ile() { return this.ludzie.reduce((a, q) => a + q.ile, 0); }
  klucz(h) { return `${h.t}.${h.s}`; }
  hasloO(t) { return this.transparent.findIndex((h) => h.t === t); }
  // Co dane hasło znaczy dla osoby z opinią `o`: 1 swoje, 0,5 ogólnik w jej sprawie, −1 przeciwne, 0 inna sprawa.
  zgoda(h, o) { return h.t !== o.t ? 0 : h.s === OGOLNIK ? 0.5 : h.s === o.s ? 1 : -1; }
  // Jak dopisać żądanie osoby: 'jest', 'dopisz', 'sprzeczne' (na transparencie jest odwrotność) albo 'pelny'.
  propozycja(o) { const i = this.hasloO(o.t); if (i >= 0) return this.zgoda(this.transparent[i], o) > 0 ? 'jest' : 'sprzeczne'; return this.transparent.length < ILE.sloty ? 'dopisz' : 'pelny'; }
  // Zmiany na transparencie zwracają listę osób, które przez nie odchodzą.
  dopisz(h, i = this.transparent.length) { const stare = this.transparent[i]; this.transparent[i] = { t: h.t, s: h.s }; return stare ? this.odejda(stare, stare.t === h.t ? 0.9 : 0.35) : []; }
  polacz(t) { const i = this.hasloO(t); if (i < 0) return []; this.transparent[i] = { t, s: OGOLNIK }; this.zapal = clamp(this.zapal - 6, 0, 100); return []; }
  odejda(h, czesc) { const l = this.ludzie.filter((q) => this.zgoda(h, q.o) === 1 && this.los() < czesc); return this.usun(l); }
  usun(l) { const S = new Set(l); this.ludzie = this.ludzie.filter((q) => !S.has(q)); return l; }
  dolacz(kto, o, ile = 1) { const q = { kto, o, ile }; this.ludzie.push(q); this.rekord = Math.max(this.rekord, this.ile); return q; }
  // Jak równo z bębnem: 1 idealnie, 0,6 dobrze, 0 obok. `faza` = sekundy od początku taktu.
  rowno(faza) { const d = Math.min(faza, RYTM.takt - faza), k = this.dobosz ? 1.45 : 1; return d <= RYTM.idealnie * k ? 1 : d <= RYTM.dobrze * k ? 0.6 : 0; }
  zasieg(q) { return 5 + 4 * q + Math.min(6, this.ile * 0.12); } // m: im większy tłum, tym dalej go słychać
  // Okrzyk z miejsca `i`. blisko: [{ kto, o, d, ile }], zwraca kto dołącza, kto się obraża i jak zmienił się zapał.
  krzyk(i, q, blisko) {
    const h = this.transparent[i]; if (!h) return null; const k = this.klucz(h), nudzi = this.nuda[k] ?? 0, ogolnik = h.s === OGOLNIK, R = this.zasieg(q), dolacza = [], obraza = [], swiezo = 1 / (1 + nudzi * 0.75);
    for (const p of blisko) { if (p.d > R || !q) continue; const z = this.zgoda(h, p.o); if (z === 1) dolacza.push(p); else if (z === 0.5) (this.los() < 0.75 ? dolacza : []).push(p); else if (z === -1) obraza.push(p); else if (this.los() < clamp(this.ile / 250, 0, 0.12) * q) dolacza.push(p); /* z ciekawości: skoro tyle osób idzie, to pewnie po coś */ }
    const zmiana = !q ? -2 : (ogolnik ? 4 : 11) * (0.45 + 0.55 * q) * swiezo + Math.min(6, dolacza.length * 1.2) - obraza.length * 1.5; this.zapal = clamp(this.zapal + zmiana, 0, 100); for (const j in this.nuda) if (j !== k) this.nuda[j] = Math.max(0, this.nuda[j] - 1); this.nuda[k] = nudzi + 1; this.ostatnie = k;
    return { h, q, R, dolacza, obraza, zmiana, nudne: nudzi >= 3 };
  }
  // „Kto nie skacze”: przy pełnym zapale porywa wszystkich wokół, także przeciwników.
  get skok() { return this.zapal >= 90; }
  skacz(blisko, R = 13) { if (!this.skok) return null; this.zapal = 45; this.nuda = {}; return blisko.filter((p) => p.d < R); }
  // Mija czas: zapał opada, a gdy jest niski, ogon pochodu się wykrusza. Zwraca osoby, które właśnie odchodzą.
  tik(dt) {
    this.t += dt; this.zapal = clamp(this.zapal - dt * (0.55 + Math.min(1.1, this.ile * 0.022)), 0, 100); const prog = this.chorazy ? 10 : 20; if (this.zapal >= prog || this.ludzie.length < 3) { this.odplyw = 0; return []; }
    this.odplyw += dt * (0.14 + 0.32 * (1 - this.zapal / prog)); if (this.odplyw < 1) return []; this.odplyw -= 1; return this.usun([this.ludzie.at(-1)]);
  }
}
