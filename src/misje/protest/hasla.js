// Zasady protestu bez three.js i bez DOM: grupy ludzi i ich postulaty, rosnący transparent, spójność, kłótnie i to, kto dołącza, a kto odchodzi.
// Pomysł (Tadeusz, 29.12.2026): protest jest przeciwko zakazowi sprzedaży alkoholu, ale przychodzi za mało ludzi. Każdy dopisany postulat przyciąga kolejną grupę, a gdy postulaty za bardzo się od siebie różnią, ludzie się kłócą i odchodzą.
// Grupa: kto, h (postulat), mruczy (pomruki, z których widać, czego ktoś chce), chce (mówi wprost).
export const TEMATY = [
  { id: 'zakaz', kto: 'przeciwnicy zakazu', h: 'PRECZ Z ZAKAZEM ALKOHOLU', mruczy: ['Lodówka zamknięta na kłódkę. W sklepie.', 'Imieniny Marka, a na stole kompot.', 'Pani w kasie pokazała mi kartkę „nie ma i nie będzie”.'], chce: 'Zakaz. Przyszłam po wino do makaronu, wyszłam z makaronem.' },
  { id: 'malpka', kto: 'studenci', h: 'MAŁPKA TO NIE ZBRODNIA', mruczy: ['Sesja na trzeźwo. Tego nie było w regulaminie.', 'Akademik ucichł. Słychać, jak ktoś się uczy.', 'Świętowaliśmy obronę sokiem z marchwi.'], chce: 'Małpka jest mała. Jak coś jest takie małe, to nie może być zakazane.' },
  { id: 'sklep', kto: 'sprzedawcy', h: 'MONOPOLOWY TO TEŻ KULTURA', mruczy: ['Trzydzieści lat za ladą, a teraz sprzedaję gumę.', 'Klient przyszedł się przytulić. Do półki.', 'Neon „24h” świeci, a ja nie wiem po co.'], chce: 'Mam monopolowy. Teraz mam pokój z półkami. Oddajcie ludziom monopolowy!' },
  { id: 'lawki', kto: 'ławkowicze', h: 'WIĘCEJ ŁAWEK', mruczy: ['Kilometr i ani jednej ławki. Siadłam na donicy.', 'Kolano prosi, a tu nie ma gdzie.', 'Na tej ławce jest pół ławki.'], chce: 'Ławki. Chcę usiąść. Z panem też bym chętnie siadła, ale nie ma na czym.' },
  { id: 'kebab', kto: 'głodni', h: 'KEBAB ZA DYCHĘ', mruczy: ['Trzydzieści dwa złote. Za bułkę z ambicjami.', 'Pamiętam kebab po dziewięć. Pamiętam wszystko.', 'Wziąłem mały. Był bardzo mały.'], chce: 'Kebab ma kosztować dychę. Jak w dzieciństwie. Z ostrym.' },
  { id: 'wedkarze', kto: 'wędkarze', h: 'WISŁA DLA WĘDKARZY', mruczy: ['Brała całą noc. Hulajnoga.', 'Taki sum, a na haczyku kierownica.', 'Cisza, świt, robaki. Komu to przeszkadza?'], chce: 'Wędkuję od świtu. Złowiłem dwie hulajnogi i kask. Wisła jest dla ryb i dla mnie.' },
  { id: 'golebie', kto: 'przyjaciele gołębi', h: 'PRAWO GŁOSU DLA GOŁĘBI', mruczy: ['Mam okruszki i nie zawaham się ich użyć.', 'Ten szary to Ryszard. Ma swoje zdanie.', 'Kiwają głową, bo się zgadzają.'], chce: 'Gołębi jest tu więcej niż wyborców. A kto je pyta o zdanie? Nikt.' },
  { id: 'poniedzialek', kto: 'zmęczeni', h: 'ZAKAZ PONIEDZIAŁKÓW', mruczy: ['Budzik ma prawo, ja nie mam siły.', 'Weekend trwał chyba czterdzieści minut.', 'Znowu się zaczyna. Tydzień.'], chce: 'Jak już czegoś zakazywać, to poniedziałków. Alkoholu też bym wtedy nie potrzebował.' },
  { id: 'hulajnogi', kto: 'hulajnogiści', h: 'HULAJNOGI BEZ LIMITU', mruczy: ['Dwadzieścia na godzinę. Wyprzedził mnie wózek.', 'Znowu strefa zakazu. Pchałem ją jak taczkę.', 'Trzy minuty i jestem w pracy. Piechotą? Nigdy.'], chce: 'Moja hulajnoga jedzie dwadzieścia. A mogłaby sto. Boję się, ale chcę.' },
  { id: 'cisza', kto: 'mamy z wózkami', h: 'CISZA PO 20:00', mruczy: ['Zasnęło. Kto teraz tupnie, ten żałuje.', 'Znam wszystkie kołysanki. Wszystkie nie działają.', 'Pod oknem znowu śpiewali. Na głosy.'], chce: 'Cisza po dwudziestej. Dziecko śpi czterdzieści minut na dobę i to są moje minuty.' },
  { id: 'biegacze', kto: 'biegacze', h: 'ZAKAZ SIEDZENIA', mruczy: ['Tętno sto sześćdziesiąt i żadnego podziwu.', 'Dziesięć kilometrów przed śniadaniem. Mówię każdemu.', 'Siedzenie to nowe palenie.'], chce: 'Zakaz siedzenia! Całe miasto siedzi! Ja stoję tylko dlatego, że pan pyta.' },
  { id: 'parapety', kto: 'właściciele parapetów', h: 'PRECZ Z GOŁĘBIAMI', mruczy: ['Trzeci raz w tym tygodniu na marynarkę.', 'Parapet myję częściej niż zęby.', 'Patrzył mi w oczy i to zrobił.'], chce: 'Gołębie won z mojego parapetu. One wiedzą, który to jest.' },
  { id: 'nadgodziny', kto: 'pracusie', h: 'WIĘCEJ NADGODZIN', mruczy: ['W weekend nikt nie odpisuje na maile. Skandal.', 'Najlepiej odpoczywam na statusie projektu.', 'Wyszedłem o siedemnastej. Czuję pustkę.'], chce: 'Za mało pracujemy. Ja teraz też pracuję. To jest spotkanie, prawda?' },
  { id: 'za', kto: 'zwolennicy zakazu', h: 'ZAKAZ JEST SUPER', mruczy: ['Wreszcie porządek. Aż się chce przejść.', 'Kefir. Człowiekowi wystarczy kefir.', 'Ja jestem za, ale ładnie idziecie.'], chce: 'Ja jestem za zakazem. Ale lubię pochody. Mogę iść i się nie zgadzać?' },
];
export const NR = Object.fromEntries(TEMATY.map((t, i) => [t.id, i])), ZAKAZ = NR.zakaz, CISZA = NR.cisza;
// Kto się z kim gryzie: [grupa, grupa, jak mocno (1 trochę, 2 bardzo), hasło, które ich godzi].
const SPORY = [['zakaz', 'za', 2, 'ZAKAZ ZAKAZÓW, ALE Z UMIAREM'], ['zakaz', 'cisza', 2, 'PIWO, ALE SZEPTEM'], ['zakaz', 'nadgodziny', 1, 'PIWO W GODZINACH PRACY'], ['malpka', 'cisza', 1, 'MAŁPKA TEŻ CHCE SPAĆ'], ['malpka', 'za', 1, 'MAŁPKA, ALE Z KEFIREM'], ['sklep', 'biegacze', 1, 'DO MONOPOLOWEGO TYLKO BIEGIEM'], ['sklep', 'za', 1, 'MONOPOLOWY Z SAMYMI CHIPSAMI'], ['lawki', 'biegacze', 2, 'ŁAWKI NA KÓŁKACH'], ['kebab', 'biegacze', 1, 'KEBAB NA MECIE'], ['kebab', 'golebie', 1, 'GOŁĄB TEŻ CHCE FRYTKĘ'], ['wedkarze', 'hulajnogi', 2, 'HULAJNOGA TO NIE RYBA'], ['golebie', 'parapety', 2, 'GOŁĘBIE W KAPCIACH'], ['golebie', 'cisza', 1, 'GRUCHAĆ TYLKO W DZIEŃ'], ['poniedzialek', 'nadgodziny', 2, 'PONIEDZIAŁEK, ALE W PIĄTEK'], ['hulajnogi', 'cisza', 2, 'HULAJNOGI NA PALCACH'], ['hulajnogi', 'biegacze', 1, 'KTO OSTATNI, TEN HULAJNOGA'], ['lawki', 'nadgodziny', 1, 'ŁAWKI Z GNIAZDKIEM']];
const para = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`), GRYZIE = new Map(SPORY.map(([a, b, w, most]) => [para(NR[a], NR[b]), { w, most }]));
export const gryzie = (a, b) => GRYZIE.get(para(a, b)) ?? null;
export const NORMALNIE = 'ŻEBY BYŁO NORMALNIE';
export const ILE = { min: 30, przejscie: 12, max: 8 }; // osób pod Pałacem, osób do zatrzymania Marszałkowskiej, postulatów na transparencie
export const ZGODNIE = 60, KLOTLIWIE = 55; // spójność: od tej urzędnik bierze protest poważnie; poniżej tej ludzie odchodzą
export const RYTM = { takt: 2.4, uderzen: 4, idealnie: 0.17, dobrze: 0.36 }; // s: jeden okrzyk trwa takt, wybijają go cztery uderzenia bębna, a trafić trzeba w pierwsze
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), hash = (s, k) => { const v = Math.sin(s * 9173.31 + k * 127.1) * 43758.5453; return v - Math.floor(v); }, STALE = ['zakaz', 'malpka', 'sklep', 'cisza', 'lawki'].map((q) => NR[q]);
// W jednej rozgrywce chodzi po mieście dziesięć grup z czternastu; pięć jest zawsze.
export const wylosujTematy = (los = Math.random, n = 10) => [...STALE, ...TEMATY.map((_, i) => [los(), i]).filter((q) => !STALE.includes(q[1])).sort((a, b) => a[0] - b[0]).slice(0, n - STALE.length).map((q) => q[1])];
// Grupa przechodnia wynika z jego ziarna, więc ta sama osoba zawsze mówi to samo.
export const opinia = (ziarno, tematy) => ({ t: tematy[Math.floor(hash(ziarno, 3) * tematy.length) % tematy.length], nr: Math.floor(hash(ziarno, 11) * 3) % 3 });
export const mruczy = (o) => TEMATY[o.t].mruczy[o.nr];

export class Protest {
  // ton: jak napisany jest główny postulat. 'grzecznie' łagodzi spory o zakaz, 'ostro' mocniej rozpala, 'dziwnie' ściąga ciekawskich.
  constructor(los = Math.random) { this.los = los; this.tematy = wylosujTematy(los); this.postulaty = [{ t: [ZAKAZ], h: TEMATY[ZAKAZ].h }]; this.ludzie = []; this.zapal = 45; this.spojnosc = 100; this.nuda = {}; this.rekord = 0; this.odplyw = 0; this.naplyw = 0; this.t = 0; this.zgodni = new Set(); this.spokoj = new Map(); this.normalnie = false; this.ton = null; this.dobosz = this.lagodzi = this.werbuje = false; }
  get ile() { return this.ludzie.reduce((a, q) => a + q.ile, 0); }
  grupa(p) { return this.ludzie.reduce((a, q) => a + (p.t.includes(q.o.t) ? q.ile : 0), 0); }
  postulatO(t) { return this.postulaty.findIndex((p) => p.t.includes(t)); }
  // Najmocniejszy spór między dwoma postulatami albo grupami: { w, most } albo null.
  spor(A, B) { let naj = null; for (const a of A.t) for (const b of B.t) { const g = gryzie(a, b); if (!g || this.zgodni.has(para(a, b))) continue; const w = g.w - (this.ton === 'grzecznie' && (a === ZAKAZ || b === ZAKAZ) ? 1 : 0); if (w > 0 && w > (naj?.w ?? 0)) naj = { w, most: g.most }; } return naj; }
  spory(l = this.postulaty) { const s = []; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const q = this.spor(l[i], l[j]); if (q) s.push({ ...q, a: l[i], b: l[j] }); } return s; }
  // Spójność, do której dąży pochód: spór waży tym więcej, im liczniejsze są obie strony, a bardzo długi transparent sam z siebie jest niejasny.
  dokad(l = this.postulaty) { return clamp(100 - this.spory(l).reduce((a, s) => a + s.w * (9 + 9 * Math.min(1, Math.min(this.grupa(s.a), this.grupa(s.b)) / 5)), 0) - Math.max(0, l.length - 4) * 3, 0, 100); }
  // Co da dopisanie grupy: { gryzie: [postulaty], spojnosc }.
  skutki(t) { const n = { t: [t], h: TEMATY[t].h }; return { gryzie: this.postulaty.filter((p) => this.spor(p, n)), spojnosc: this.dokad([...this.postulaty, n]) }; }
  propozycja(o) { return this.postulatO(o.t) >= 0 ? 'jest' : this.postulaty.length < ILE.max ? 'dopisz' : 'pelny'; }
  dopisz(t) { if (this.postulatO(t) >= 0 || this.postulaty.length >= ILE.max) return null; const p = { t: [t], h: TEMATY[t].h }; this.postulaty.push(p); this.zapal = clamp(this.zapal + 5, 0, 100); return p; }
  // Skreślenie: cała grupa odchodzi. Głównego postulatu skreślić się nie da.
  skresl(p) { const i = this.postulaty.indexOf(p); if (i < 0 || p.t.includes(ZAKAZ)) return []; this.postulaty.splice(i, 1); return this.usun(this.ludzie.filter((q) => p.t.includes(q.o.t))); }
  // Jedno hasło zamiast dwóch: nikt się już nie kłóci, ale i nikogo to tak nie rozpala.
  // Godzi najwyżej dwie grupy: hasła, które już kogoś godzi, nie da się łączyć dalej.
  daSie(s) { return s.a.t.length + s.b.t.length <= 2; }
  polacz(a, b, most) { const i = this.postulaty.indexOf(a), j = this.postulaty.indexOf(b); if (i < 0 || j < 0) return null; for (const x of a.t) for (const y of b.t) this.zgodni.add(para(x, y)); const p = { t: [...a.t, ...b.t], h: most }; this.postulaty[min(i, j)] = p; this.postulaty.splice(max(i, j), 1); this.zapal = clamp(this.zapal - 8, 0, 100); return p; }
  // „Żeby było normalnie”: raz na marsz godzi wszystkich, którzy teraz są na transparencie.
  pogodzWszystkich() { if (this.normalnie) return false; this.normalnie = true; const t = this.postulaty.flatMap((p) => p.t); for (const a of t) for (const b of t) if (a !== b) this.zgodni.add(para(a, b)); this.zapal = clamp(this.zapal - 30, 0, 100); return true; }
  usun(l) { const S = new Set(l); this.ludzie = this.ludzie.filter((q) => !S.has(q)); return l; }
  dolacz(kto, o, ile = 1) { const q = { kto, o, ile }; this.ludzie.push(q); this.rekord = Math.max(this.rekord, this.ile); return q; }

  // Kłótnia wybucha między dwoma postulatami, gdy obie strony już idą. Zwraca spór albo null; o tym samym kłócą się znowu po przerwie.
  klotnia() { return this.spory().filter((s) => this.grupa(s.a) && this.grupa(s.b) && (this.spokoj.get(this.klucz(s)) ?? -1) < this.t).sort((p, q) => q.w - p.w)[0] ?? null; }
  klucz(s) { return `${s.a.h}|${s.b.h}`; }
  // Kogo się wyprasza: mniejszą stronę, ale nigdy tych od zakazu.
  slabsza(s) { return s.a.t.includes(ZAKAZ) ? s.b : s.b.t.includes(ZAKAZ) ? s.a : this.grupa(s.a) < this.grupa(s.b) ? s.a : s.b; }
  // Nikt nie zareagował: słabsza strona się obraża i odchodzi całą grupą, a gdy Leszek łagodzi, to jej połowa.
  rozlam(s) { this.spokoj.set(this.klucz(s), this.t + 24); const p = this.slabsza(s), l = this.ludzie.filter((q) => p.t.includes(q.o.t)); return this.usun(l.slice(0, Math.ceil(l.length * (this.lagodzi ? 0.5 : 1)))); }

  // Jak równo z bębnem: 1 idealnie, 0,6 dobrze, 0 obok. `faza` = sekundy od początku taktu.
  rowno(faza) { const d = Math.min(faza, RYTM.takt - faza), k = this.dobosz ? 1.45 : 1; return d <= RYTM.idealnie * k ? 1 : d <= RYTM.dobrze * k ? 0.6 : 0; }
  zasieg(q) { return 6 + 4 * q + Math.min(6, this.ile * 0.12); } // m: im większy tłum, tym dalej go słychać
  // Ciekawscy: im więcej postulatów, tym więcej osób idzie zobaczyć, co to w ogóle jest.
  get ciekawi() { return clamp(0.012 * this.postulaty.length * (this.ton === 'dziwnie' ? 2 : 1), 0, 0.2); }
  // Okrzyk. blisko: [{ kto, o, d, ile }], zwraca kto dołącza, kto się obraża i jak zmienił się zapał.
  krzyk(p, q, blisko) {
    const nudzi = this.nuda[p.h] ?? 0, zlozony = p.t.length > 1, R = this.zasieg(q), dolacza = [], obraza = [], swiezo = 1 / (1 + nudzi * 0.75);
    if (q) for (const k of blisko) { if (k.d > R) continue; if (p.t.includes(k.o.t)) { if (!zlozony || this.los() < 0.6) dolacza.push(k); } else if ((this.spor(p, { t: [k.o.t] })?.w ?? 0) > 1) { if (this.los() < 0.4) obraza.push(k); } else if (this.los() < this.ciekawi * q) dolacza.push(k); }
    const zmiana = !q ? -2 : (zlozony ? 5 : 11) * (this.ton === 'ostro' && p.t.includes(ZAKAZ) ? 1.6 : 1) * (0.45 + 0.55 * q) * swiezo + Math.min(6, dolacza.length * 1.2) - obraza.length; this.zapal = clamp(this.zapal + zmiana, 0, 100); for (const j in this.nuda) if (j !== p.h) this.nuda[j] = Math.max(0, this.nuda[j] - 1); this.nuda[p.h] = nudzi + 1;
    return { p, q, R, dolacza, obraza, zmiana, nudne: nudzi >= 3 };
  }
  // „Kto nie skacze”: przy pełnym zapale porywa sześć najbliższych osób, kimkolwiek są, i na chwilę ucisza kłótnie.
  get skok() { return this.zapal >= 90; }
  skacz(blisko, R = 13, ile = 6) { if (!this.skok) return null; this.zapal = 35; this.nuda = {}; for (const s of this.spory()) this.spokoj.set(this.klucz(s), this.t + 25); this.spojnosc = Math.min(100, this.spojnosc + 15); return blisko.filter((p) => p.d < R).slice(0, ile); }
  // Ciekawscy: idą, choć nikt nie dopisał ich sprawy, więc nic ich nie trzyma.
  get obcy() { return this.ludzie.filter((q) => this.postulatO(q.o.t) < 0); }
  // Mija czas: zapał opada, spójność idzie tam, dokąd prowadzą ją postulaty, a skłóceni się wykruszają. Zwraca osoby, które właśnie odchodzą.
  tik(dt) {
    this.t += dt; this.zapal = clamp(this.zapal - dt * (0.55 + Math.min(1.1, this.ile * 0.022)), 0, 100); const cel = this.dokad(); this.spojnosc += clamp(cel - this.spojnosc, -5 * dt, 7 * dt); this.nudzaSie = (this.nudzaSie ?? 0) + (dt * this.obcy.length) / 45; if (this.nudzaSie >= 1) { this.nudzaSie -= 1; const q = this.obcy[0]; if (q) return this.usun([q]); } if (this.spojnosc >= KLOTLIWIE || this.ludzie.length < 3) { this.odplyw = 0; return []; }
    this.odplyw += dt * (0.12 + 0.5 * (1 - this.spojnosc / KLOTLIWIE)) * (this.lagodzi ? 0.55 : 1); if (this.odplyw < 1) return []; this.odplyw -= 1; const t = new Set(this.spory().flatMap((s) => this.slabsza(s).t)), l = this.ludzie.filter((q) => t.has(q.o.t)); return this.usun([l.at(-1) ?? this.ludzie.at(-1)]);
  }
  // Sam transparent też woła: im więcej postulatów, tym częściej ktoś ze swoich dołącza bez okrzyku. Bez zapału nikt go nie zauważa.
  magnes(dt, blisko) { if (this.zapal < 25) return []; this.naplyw += dt * 0.05 * this.postulaty.length * (0.3 + 0.7 * this.spojnosc / 100); if (this.naplyw < 1) return []; const q = blisko.find((p) => p.d < 17 && this.postulatO(p.o.t) >= 0); if (!q) { this.naplyw = 1; return []; } this.naplyw -= 1; return [q]; }
  // Pomysł z tłumu: grupa, której nie ma na transparencie, najchętniej taka, która jest w pobliżu.
  pomysl(blisko) { if (this.postulaty.length >= ILE.max) return null; const l = this.tematy.filter((t) => this.postulatO(t) < 0).map((t) => ({ t, n: blisko.reduce((a, p) => a + (p.o.t === t ? p.ile : 0), 0) })); if (!l.length) return null; const w = l.map((q) => 1 + q.n * 1.5); let r = this.los() * w.reduce((a, b) => a + b, 0); return l.find((_, i) => (r -= w[i]) <= 0) ?? l[0]; }
}
const { min, max } = Math;
