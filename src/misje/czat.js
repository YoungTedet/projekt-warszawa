// Czat widzów na streamie Tentaciona X: kto pisze, co i kiedy, oraz ilu ludzi patrzy. Bez przeglądarki i three.js, więc sprawdza to scripts/szachy-test.mjs. Rysują go ekran misji (src/ui/misja.js) i telefon obok niego (stream.js).
// Czat reaguje na to, co już się stało na planszy, i nigdy nie podpowiada ruchów. Widzowie i ich nazwy są zmyśleni.
const KTO = ['goniec_z_woli', 'pani_halinka', 'mat_w_dwoch', 'pionek_na_e4', 'bielany_gm', 'nocny_autobus', 'wieza_mokotow', 'zupa_dnia', 'typ_z_bemowa', 'krolowka77', 'ala_ma_konia', 'roszada_pl', 'stary_od_kuby', 'ogorek_mod', 'szach_i_mak', 'tylko_patrze'];
const BARWY = ['#ff8a80', '#ffd180', '#ffe57f', '#b9f6ca', '#84ffff', '#82b1ff', '#d0a8ff', '#ff9ed2'];
export const TEKSTY = {
  zwykle: ['siema', 'co tam za ławka', 'pierwszy raz tu jestem, o co chodzi', 'pozdro z Bemowa', 'kto gra białymi?', 'jaki ładny gołąb', 'jest plan na dziś?', 'oglądam w pracy', 'Pałac w tle robi robotę', 'moja babcia też to ogląda', 'zimno wam?', 'ile już siedzisz na tym kamieniu', 'co to za stukanie w tle', 'gramy, gramy', 'andrzej pozdrów'],
  gosc: ['kto to', 'skejt na czacie', 'fajna deska', 'NIE WSTAWAJ', 'daj mu pograć', 'on w ogóle umie w szachy?', 'zmieńcie się miejscami', 'ma dobre buty', 'gość odcinka'],
  glosowanie: ['12', '9 ruchów', 'w cztery', '30, będzie się męczył', 'skejt wygra, zapiszcie', '15', 'głosuję na gołębia'],
  start: ['zaczynamy', 'cicho, grają', 'powodzenia skejt', 'stawiam na iks', 'popcorn jest'],
  wygrywa: ['spokojna głowa', 'czysto', 'gg?', 'skejt walcz', 'to już boli'], przegrywa: ['oj', 'jaki to był plan?', 'spokojnie, mówił, że to plan', 'skejt gotuje', 'on się poci'],
  bije: ['mniam', 'jedna mniej', 'darmowe'], traci: ['oddał xd', 'gambit?', 'to był gambit', 'mówił, że widzi', 'auć'], tracihetmana: ['HETMAN', 'KLIP KLIP KLIP', 'gdzie jest hetman', 'mam klipa', 'ban warty tego', 'królowa polowała i nie wróciła', 'o nie'],
  bladO: ['ojej', 'skejt co ty', 'widzieliśmy'], bladT: ['warszawski gambit', 'nie piszcie, że podstawił', 'PODSTAWIŁ', 'to dla nas, tak?'], przegapil: ['ćśśś', 'nic nie mówimy', 'udajemy, że nic'],
  szach: ['szach', 'SZACH', 'szach szach', 'król ma dość'], szachOskara: ['szach na iksie', 'uciekaj', 'król na spacer'], cofa: ['cofa xd', 'a można tak?', 'zapisane', 'cofnij mi też poniedziałek'], dlugo: ['zamarzł?', 'to zdjęcie?', 'zdążyłem zrobić obiad', 'laguje mi czy on myśli'],
  szybko: ['ON NIE PATRZY', 'tempo', 'na czuja', 'to się źle skończy'], zly: ['wyciszył nas', 'cicho, liczy', 'tryb poważny', 'uu'], spokoj: ['wrócił', 'już dobrze'],
  oszustwo: ['ZAMIENIŁ FIGURY', 'EJ ON OSZUKUJE', 'patrz na planszę!!', 'iks odwróć się', 'to stało inaczej', 'mam to na klipie', 'sędzia!', 'OSZUST', 'andrzej zrób coś'], naciska: ['NIE DAJ SIĘ', 'on cię zagaduje', 'zapytaj o skoczka', 'policz figury', 'iks myśl'], zapomnial: ['zapomniał xd', 'nie wierzę', 'to było minutę temu', 'dobry jest'], zlapal: ['ZŁAPANY', 'zemsta', 'uu', 'teraz ty, iks'], odwet: ['nic nie widzieliśmy', 'jeden zero', 'sprawiedliwość', 'cicho, skejt patrzy'],
  toast: ['zdrówko', 'ja mam wodę', 'na zdrowie', 'tylko z głową'], piwo: ['czemu goniec pije', 'on gra do góry nogami?', 'jest nas dwa czaty', 'szachy to jest czucie'],
  onWygral: ['GG', 'gg', 'mówił', 'skejt dobra walka', 'rewanż!'], onPrzegral: ['LAG', 'to był lag', 'MAT???', 'skejt GG', 'mam klipa', 'na żywo lag, klasyk', 'murek dla skejtów'], remis: ['remis??', 'to się liczy?', 'dogrywka'], deska: ['TELEFON', 'uwaga', 'co to było', 'skejt przeleciał'], pa: ['pa skejt', 'wróci', 'partia stoi'],
};
const ILE = { oszustwo: 7, naciska: 3, zapomnial: 3, zlapal: 4, odwet: 4, tracihetmana: 6, onPrzegral: 7, onWygral: 5, glosowanie: 5, gosc: 4, toast: 4, start: 4, bladT: 3, deska: 3 }, WIDZOW = { oszustwo: 260, tracihetmana: 220, onPrzegral: 400, bladT: 60, gosc: 40, glosowanie: 90, toast: 70, dlugo: -45, pa: -80 };
export const NAJWYZEJ = 24; // tyle ostatnich wiadomości pamięta

export class Czat {
  constructor({ los = Math.random } = {}) { this.los = los; this.l = []; this.widzow = 1080 + Math.floor(los() * 90); this.kolejka = []; this.t = 1; this.nr = 0; this.nastroj = 'zwykle'; this.bylo = []; for (let i = 0; i < 5; i++) this.pisz('zwykle'); }
  // Kilka osób reaguje na to samo, każda chwilę po poprzedniej. Nowe zdarzenie wypiera niedopisane reakcje na stare.
  zdarz(co) { if (!TEKSTY[co]) return; let t = 0.5; this.kolejka = Array.from({ length: ILE[co] ?? 2 }, () => ({ co, t: (t += 0.25 + this.los() * 0.7) })); this.widzow = Math.max(300, this.widzow + (WIDZOW[co] ?? 8)); }
  // Tło rozmowy, gdy nic się nie dzieje: 'zwykle', 'gosc', 'wygrywa', 'przegrywa', 'piwo'.
  tlo(co) { this.nastroj = TEKSTY[co] ? co : 'zwykle'; }
  // Zwraca true, gdy przybyła wiadomość.
  krok(dt) {
    let nowe = false; for (const q of this.kolejka) if ((q.t -= dt) <= 0) { this.pisz(q.co); nowe = true; } if (nowe) this.kolejka = this.kolejka.filter((q) => q.t > 0);
    if ((this.t -= dt) <= 0) { this.t = 2.2 + this.los() * 3.6; this.widzow = Math.max(300, this.widzow + Math.round((this.los() - 0.46) * 14)); if (!this.kolejka.length) { this.pisz(this.los() < 0.45 ? this.nastroj : 'zwykle'); nowe = true; } } return nowe;
  }
  pisz(co) {
    const L = TEKSTY[co], swieze = L.filter((t) => !this.bylo.includes(t)), wolne = swieze.length ? swieze : L, tekst = wolne[Math.floor(this.los() * wolne.length)]; this.bylo.push(tekst); if (this.bylo.length > 14) this.bylo.shift();
    let k; do k = Math.floor(this.los() * KTO.length); while (KTO[k] === this.l.at(-1)?.kto); this.l.push({ nr: this.nr++, kto: KTO[k], barwa: BARWY[k % BARWY.length], tekst }); if (this.l.length > NAJWYZEJ) this.l.shift();
  }
}
export const ilu = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
