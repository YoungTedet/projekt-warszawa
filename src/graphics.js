// Ustawienia grafiki: jedyne źródło wartości, zestawów i powiadomień o zmianie. Bez three.js i DOM, więc działa też w testach.
// Na scenę przenosi je graphics-apply.js, ekran buduje ui/graphics-menu.js, a tryb automatyczny prowadzi quality.js.
const KEY = 'warszawa3d.grafika';

// v: wartości od najlżejszej do najcięższej, name: ich nazwy. cost: wpływ na płynność według pomiaru (README, „Grafika”).
// own: opcja osobista, nie należy do zestawów, więc jej zmiana nie przełącza na „Własne”.
export const OPTIONS = [
  { id: 'res', group: 'Obraz', label: 'Rozdzielczość', sub: 'Ile pikseli liczy karta, w stosunku do rozdzielczości ekranu.', cost: 'duży', v: [0.5, 0.6, 0.75, 0.85, 1], name: ['50%', '60%', '75%', '85%', '100%'] },
  { id: 'aa', group: 'Obraz', label: 'Wygładzanie krawędzi', sub: 'Usuwa ząbki na krawędziach budynków, przewodów i liści.', cost: 'średni', v: [0, 2, 4], name: ['wyłączone', '2×', '4×'] },
  { id: 'shadows', group: 'Światło', label: 'Cienie', sub: 'Ostrość cieni słońca. Nocą bez znaczenia.', cost: 'średni', v: [0, 1, 2, 3, 4], name: ['wyłączone', 'niskie', 'średnie', 'wysokie', 'ultra'] },
  { id: 'range', group: 'Światło', label: 'Zasięg cieni', sub: 'Jak daleko od Ciebie budynki i drzewa rzucają cień.', cost: 'mały', v: [200, 320, 500], name: ['200 m', '320 m', '500 m'] },
  { id: 'ao', group: 'Światło', label: 'Cieniowanie zakamarków', sub: 'Miękkie zacienienie pod autami, we wnękach i przy ścianach.', cost: 'średni', v: [0, 1, 2], name: ['wyłączone', 'oszczędne', 'pełne'] },
  { id: 'glass', group: 'Światło', label: 'Szyby', sub: 'Odbicia w oknach i kałużach oraz pokoje za szybą.', cost: 'mały', v: [0, 1, 2], name: ['samo niebo', 'niebo i pokoje', 'pełne odbicia'] },
  { id: 'bloom', group: 'Światło', label: 'Poświata', sub: 'Rozjaśnia okolice lamp, okien i słońca.', cost: 'średni', v: [0, 1], name: ['wyłączona', 'włączona'] },
  { id: 'shafts', group: 'Światło', label: 'Smugi światła', sub: 'Promienie słońca między budynkami i drzewami, gdy patrzysz w stronę słońca.', cost: 'mały', v: [0, 1], name: ['wyłączone', 'włączone'] },
  { id: 'tex', group: 'Szczegóły', label: 'Tekstury', sub: 'Zdjęciowe faktury nawierzchni, ścian i kory oraz ich wypukłość.', cost: 'mały', v: [0, 1, 2], name: ['proste wzory', 'płaskie', 'pełne'] },
  { id: 'models', group: 'Szczegóły', label: 'Modele przedmiotów', sub: 'Zaokrąglone, dokładne parasole, ławki, znaki i rowery blisko Ciebie. Dalej stoją proste.', cost: 'mały', v: [0, 1, 2], name: ['proste', 'dokładne z bliska', 'dokładne'] },
  { id: 'litter', group: 'Szczegóły', label: 'Drobiazgi na ziemi', sub: 'Piasek przy krawężnikach, chwasty i papierki.', cost: 'mały', v: [0, 1, 2], name: ['wyłączone', 'trochę', 'dużo'] },
  { id: 'skin', group: 'Szczegóły', label: 'Ludzie z bliska', sub: 'Dokładne sylwetki, twarze i ubrania osób, do których podchodzisz. Każda pobiera ok. 0,1 MB.', cost: 'mały', v: [0, 1], name: ['zwykli', 'dokładni'] },
  { id: 'grass', group: 'Szczegóły', label: 'Trawa', sub: 'Gęstość kępek na trawnikach wokół Ciebie.', cost: 'mały', v: [0, 0.5, 1, 1.5], name: ['wyłączona', 'rzadka', 'gęsta', 'bardzo gęsta'] },
  { id: 'trees', group: 'Szczegóły', label: 'Drzewa', sub: 'Jak daleko drzewa mają pełne korony.', cost: 'mały', v: [0, 1, 2], name: ['proste', 'średnie', 'pełne'] },
  { id: 'detail', group: 'Szczegóły', label: 'Zasięg szczegółów', sub: 'Z jakiej odległości widać balkony, szyldy, ławki i dokładne auta. Od tego zależy też dokładność modeli szybkich aut.', cost: 'średni', v: [0.5, 0.75, 1, 1.4], name: ['mały', 'średni', 'duży', 'bardzo duży'] },
  { id: 'far', group: 'Szczegóły', label: 'Dalekie tło', sub: 'Miasto za granicą mapy, widoczne głównie z lotu i na końcu ulic.', cost: 'średni', v: [0, 1], name: ['wyłączone', 'włączone'] },
  { id: 'people', group: 'Ruch', label: 'Ludzie', sub: 'Ilu pieszych chodzi po mieście. Nadmiarowi znikają dopiero poza kadrem.', cost: 'mały', v: [0.35, 0.65, 1], name: ['mało', 'średnio', 'dużo'] },
  { id: 'cars', group: 'Ruch', label: 'Auta w ruchu', sub: 'Ile aut jeździ po ulicach. Nadmiarowe odjeżdżają poza kadr.', cost: 'mały', v: [0.25, 0.5, 1], name: ['mało', 'średnio', 'dużo'] },
  { id: 'kolory', group: 'Klimat', label: 'Kolory', sub: 'Gotowe wersje barw całego obrazu, od miękkiej kliszy po kinową taśmę.', own: true, v: [0, 9, 4, 6, 7, 8, 10, 2, 1, 3, 5], name: ['bez zmian', 'kontrastowe', 'mocne kino', 'kino cieplejsze', 'kino chłodniejsze', 'kino jaśniejsze', 'turkus i pomarańcz', 'kino wypłowiałe', 'ciepła klisza', 'naturalne', 'Kodak 2383'] },
  { id: 'film', group: 'Klimat', label: 'Klisza filmowa', sub: 'Cieplejsze światła, chłodniejsze cienie i lekkie ziarno, jak na taśmie.', own: true, v: [0, 1], name: ['wyłączona', 'włączona'] },
  { id: 'fov', group: 'Ekran', label: 'Pole widzenia', sub: 'Większy kąt pokazuje więcej po bokach. Na desce dochodzi jeszcze efekt prędkości.', own: true, v: [55, 60, 65, 70, 75, 80, 85, 90, 95], name: (v) => `${v}°` },
  { id: 'limit', group: 'Ekran', label: 'Limit klatek', sub: 'Niższy limit mniej grzeje komputer i oszczędza baterię.', own: true, v: [30, 60, 120, 0], name: ['30', '60', '120', 'bez limitu'] },
  { id: 'counter', group: 'Ekran', label: 'Licznik klatek', sub: 'Klatki na sekundę i czas klatki w rogu ekranu.', own: true, v: [0, 1], name: ['ukryty', 'widoczny'] },
];
export const BY_ID = Object.fromEntries(OPTIONS.map((o) => [o.id, o]));
export const nameOf = (id, v) => { const o = BY_ID[id]; return typeof o.name === 'function' ? o.name(v) : o.name[o.v.indexOf(v)] ?? String(v); };

// Rozdzielczość ma dwie wartości: dla ekranów gęstych (Retina) i zwykłych, na których 50% byłoby nieczytelne.
const SETS = {
  niska: { res: [0.5, 0.75], aa: 0, shadows: 1, range: 200, ao: 0, glass: 0, bloom: 0, shafts: 0, tex: 0, models: 0, litter: 0, skin: 1, grass: 0.5, trees: 0, detail: 0.5, far: 1, people: 0.35, cars: 0.25 },
  srednia: { res: [0.6, 0.85], aa: 2, shadows: 2, range: 320, ao: 1, glass: 1, bloom: 1, shafts: 0, tex: 1, models: 1, litter: 1, skin: 1, grass: 1, trees: 1, detail: 0.75, far: 1, people: 0.65, cars: 0.5 },
  wysoka: { res: [0.75, 1], aa: 4, shadows: 3, range: 320, ao: 2, glass: 2, bloom: 1, shafts: 1, tex: 2, models: 2, litter: 2, skin: 1, grass: 1, trees: 2, detail: 1, far: 1, people: 1, cars: 1 },
  ultra: { res: [1, 1], aa: 4, shadows: 4, range: 500, ao: 2, glass: 2, bloom: 1, shafts: 1, tex: 2, models: 2, litter: 2, skin: 1, grass: 1.5, trees: 2, detail: 1.4, far: 1, people: 1, cars: 1 },
};
const OWN = { kolory: 9, film: 0, fov: 70, limit: 0, counter: 0 };
export const PRESETS = [
  { id: 'auto', name: 'Automatyczna', sub: 'Sama obniża i podnosi jakość, żeby gra szła płynnie.' },
  { id: 'niska', name: 'Niska', sub: 'Dla słabszych komputerów i pracy na baterii.' }, { id: 'srednia', name: 'Średnia', sub: 'Dobry obraz przy wyraźnie mniejszym obciążeniu.' },
  { id: 'wysoka', name: 'Wysoka', sub: 'Pełny wygląd miasta.' }, { id: 'ultra', name: 'Ultra', sub: 'Pełna rozdzielczość i największe zasięgi. Dla mocnych kart.' },
];
// Szczeble trybu automatycznego: najpierw maleje rozdzielczość, potem zmienia się cały zestaw.
export const LADDER = [['niska', 0.5], ['niska', null], ['srednia', 0.5], ['srednia', null], ['wysoka', 0.6], ['wysoka', null]];

export class Graphics {
  constructor({ store = globalThis.localStorage, dpr = () => globalThis.devicePixelRatio || 1 } = {}) {
    this.dpr = dpr; this.hooks = new Set(); this.rung = LADDER.length - 1; this.preset = 'auto'; this.custom = {}; this.own = { ...OWN }; this.store = store; this.load(); this.now = this.values();
  }
  // Każde pole sprawdzamy osobno: uszkodzony albo stary zapis daje wartości domyślne tylko tam, gdzie jest zły.
  load() {
    let s = null; try { s = JSON.parse(this.store.getItem(KEY)); } catch { /* brak dostępu albo zły zapis */ }
    if (!s || typeof s !== 'object') return;
    const good = (o, v) => o.v.includes(v), set = s.set && typeof s.set === 'object' ? s.set : {}, own = s.own && typeof s.own === 'object' ? s.own : {};
    for (const o of OPTIONS) if (o.own) { if (good(o, own[o.id])) this.own[o.id] = own[o.id]; } else if (good(o, set[o.id])) this.custom[o.id] = set[o.id];
    if (s.preset === 'wlasne' || PRESETS.some((p) => p.id === s.preset)) this.preset = s.preset;
  }
  save() { try { this.store.setItem(KEY, JSON.stringify({ preset: this.preset, set: this.preset === 'wlasne' ? this.custom : undefined, own: this.own })); } catch { /* jw. */ } }
  set_(id) { const s = SETS[id], { res, ...rest } = s; return { res: res[this.dpr() >= 1.5 ? 0 : 1], ...rest }; }
  values() {
    if (this.preset === 'wlasne') return { ...this.set_('wysoka'), ...this.custom, ...this.own };
    if (this.preset !== 'auto') return { ...this.set_(this.preset), ...this.own };
    const [id, res] = LADDER[this.rung], q = this.set_(id); if (res) q.res = Math.min(q.res, this.dpr() >= 1.5 ? res : res + 0.25); return { ...q, ...this.own };
  }
  get(id) { return this.now[id]; }
  get auto() { return this.preset === 'auto'; }
  // Nazwa zestawu do pokazania na ekranie, w trybie automatycznym z bieżącym szczeblem.
  get title() { const n = PRESETS.find((p) => p.id === this.preset)?.name ?? 'Własne'; return this.auto ? `${n} (${PRESETS.find((p) => p.id === LADDER[this.rung][0]).name.toLowerCase()})` : n; }
  // fn(wartości, zmienione identyfikatory); zwraca funkcję wypisującą.
  on(fn) { this.hooks.add(fn); return () => this.hooks.delete(fn); }
  emit() { const was = this.now, now = (this.now = this.values()), diff = OPTIONS.map((o) => o.id).filter((k) => was[k] !== now[k]); for (const fn of this.hooks) fn(now, diff); }
  use(preset) { if (preset !== 'wlasne' && !PRESETS.some((p) => p.id === preset)) return; if (preset === 'wlasne') this.keep(); this.preset = preset; if (preset === 'auto') this.rung = LADDER.length - 1; this.save(); this.emit(); }
  keep() { for (const o of OPTIONS) if (!o.own) this.custom[o.id] = this.now[o.id]; }
  set(id, v) {
    const o = BY_ID[id]; if (!o || !o.v.includes(v) || this.now[id] === v) return;
    if (o.own) this.own[id] = v; else { if (this.preset !== 'wlasne') this.keep(); this.custom[id] = v; this.preset = 'wlasne'; }
    this.save(); this.emit();
  }
  // Sąsiednia wartość; na końcach zawija, żeby jeden klawisz lub klik obszedł wszystkie.
  cycle(id, d) { const L = BY_ID[id].v; this.set(id, L[(L.indexOf(this.now[id]) + d + L.length) % L.length]); }
  // Szczebel trybu automatycznego (quality.js). Nie zapisujemy go, bo zależy od chwili.
  step(rung) { if (!this.auto) return false; const r = Math.max(0, Math.min(LADDER.length - 1, rung)); if (r === this.rung) return false; this.rung = r; this.emit(); return true; }
  reset() { this.preset = 'auto'; this.custom = {}; this.own = { ...OWN }; this.rung = LADDER.length - 1; this.save(); this.emit(); }
}
