// Teksty turniejów S.K.A.T.E. Litery: O Oskar, L Bolo, pozostałe to litera zawodnika. Bez three.js.
const q = (kto, tekst, o = {}) => ({ kto, tekst, ...o });
export const ZAPISY = q('L', 'Turnieje? Dwunastu skaterów, jedna drabinka, przegrany idzie do domu.');
export const ZASADY = [
  q('L', 'Dwanaście osób. Czterech najlepszych w tabeli ma wolny los, reszta gra od pierwszej rundy.'),
  q('L', 'Na początku gra się szybkie S.K.A., trzy litery. Finał jest zawsze do pełnego S.K.A.T.E., a w poważnych turniejach półfinał też.'),
  q('L', 'Zaczyna ten, kto jest niżej rozstawiony. Przegrywasz raz i koniec. Zejście z deski to walkower.'),
];
export const ZA_NISKO = (od, brak) => q('L', `Tu wpuszczam od ${od}. Brakuje ci ${brak}. Pograj na spotach albo zrób coś na mieście.`);
export const NAJPIERW = (nazwa) => q('L', `Najpierw wygraj ${nazwa}. Kolejność jest po to, żeby nikt nie płakał.`);
export const JEDZIEMY = (spot) => q('L', `Zapisany. Gramy tu: ${spot}. Wszyscy już tam są.`);
export const ZNOWU_TU = q('L', 'Ty masz turniej w toku. Ludzie stoją i czekają.');
export const WYCOFAL = q('L', 'Wycofany. Zapisuję, że bolała cię noga.');
export const NARAZIE = q('O', 'Na razie odpuszczam.');
export const WITA = {
  zosia: 'To mój pierwszy turniej. Mama myśli, że jestem na korepetycjach.', radek: 'Tu jest ochrona? Nie? To dziwnie się czuję.', kulka: 'Weszły dwa pączki przed startem. Dla równowagi.', dany: 'Oskar! Turniej! Mam nowe sznurówki specjalnie na dziś!', domino: 'Jak ja ruszę, wszyscy się przewracają. Stąd ksywa.', gustaw: 'Zimno dziś. Zagrajmy szybko.',
  majka: 'Mam o tobie całą stronę. Dwustronnie.', igla: 'Precyzja, Oskar. Reszta to hałas.', bolo: 'Prowadzę tabelę i w niej gram. Konfliktu interesów nie widzę.', pola: 'Pociąg mam za godzinę. Zdążę.', andrzej: 'Jeżdżę tu od osiemdziesiątego dziewiątego. Zaczynaj, młody.',
  kuba: 'Ksywa Zawias. Nie pytaj, wyjdzie w trakcie.', inga: 'Z Bródna jechałam półtorej godziny. Nie po to, żeby przegrać.', eryk: 'U nas na Tarchominie wszyscy jeżdżą na tailu.', leon: 'Ta deska kosztowała tysiąc dwieście. Czuć różnicę.', eliza: 'Spokojnie. Ja się nie denerwuję nigdy.', szymek: 'Skaczę ze wszystkiego. Lekarz mówi, że to widać.',
  toska: 'W Łodzi mamy takie murki w każdej bramie.', kapi: 'W Gdańsku wieje. Tu to jest hala.', zyga: 'Pierona, ładne macie te schody. Szkoda by było nie skoczyć.', smok: 'W Krakowie to by było po dwudziestej drugiej zakazane.', nela: 'Policzyłam. Wygrywam z tobą w sześciu literach na dziesięć.',
};
const odp = (kto, doc, szac) => ({ wybor: [
  { ...q('O', doc), skrot: `„${doc}” (zagra ostrzej i częściej spadnie)`, wynik: 'docinki' }, { ...q('O', szac), skrot: `„${szac}” (zagra ostrożnie i łatwiejsze triki)`, wynik: 'szacunek' }, { ...q('O', 'Gramy.'), skrot: '„Gramy.” (zagra po swojemu)', wynik: 'luz' },
] });
const PARY = [['Zadzwoń po podwózkę, zaraz kończysz.', 'Dobrze, że to ty. Będzie ładny mecz.'], ['Drabinka się pomyliła, miałem mieć rywala.', 'Widziałem, jak jeździsz. Szacun.'], ['Trzymaj litery, przydadzą ci się do nauki czytania.', 'Niech wygra lepszy. Nawet jak to nie ja.'], ['Pakuj deskę, szkoda czasu.', 'Bez spiny, wszyscy tu dla zabawy.']];
export const PRZED = (id, litera, runda) => [q(litera, WITA[id]), odp(litera, ...PARY[runda])];
export const PRZEGRAL = ['Dobra, twój mecz. Idę kibicować przeciwko tobie.', 'No i po mnie. Powodzenia dalej.', 'To przez wiatr. I przez ciebie.', 'Szacun. Wygraj to chociaż, żeby nie było wstyd.'];
export const WYGRAL = ['Dzięki za mecz. Następny proszę.', 'Dobrze jeździsz. Dziś nie dość dobrze.', 'Litery możesz zatrzymać na pamiątkę.', 'Nie przejmuj się. Mnie też się kiedyś zdarzyło. Podobno.'];
export const WALKOWER = 'Zszedłeś z deski. W drabince to się nazywa walkower.';
export const MISTRZ = { trzepak: 'Wygrałeś całość. Ludzie na trzepaku będą o tym opowiadać do kolacji.', srodmiescie: 'Puchar twój. Pucharu nie ma, ale jest twój.', beton: 'Betonowa Liga padła. Beton stoi dalej, ale z szacunkiem.', syrenka: 'Złota Syrenka. Miecz odbierz sobie sam nad Wisłą.', mistrz: 'Mistrz Warszawy. Od jutra każdy na spocie będzie chciał z tobą zagrać. Współczuję.' };
export const RADOSC = q('O', 'Dwanaście osób, jedna deska. Dobry dzień.');
export const wszystkie = () => [ZAPISY, ...ZASADY, ZA_NISKO(980, 40), NAJPIERW('Trzepak Open'), JEDZIEMY('murek'), ZNOWU_TU, WYCOFAL, NARAZIE, RADOSC, ...Object.keys(WITA).flatMap((id, i) => PRZED(id, 'X', i % 4)), ...[...PRZEGRAL, ...WYGRAL, WALKOWER, ...Object.values(MISTRZ)].map((t) => q('X', t))];
