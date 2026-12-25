// Nowe postacie (?postacie=nowe): które modele Microsoft Rocketbox są w public/postacie i kto może tak wyglądać. Bez three.js, bo czyta to też scripts/postacie.mjs.
// w kobieta, wiek od–do jak w roles.js, shade jak w wardrobe.js (0 jasna, 2 czarnoskóra), kraj = wysokość dolnego brzegu góry ubrania w m, gora i dol = czy wolno przebarwić, nogi = gołe nogi (tam przebarwianie omija odcień skóry).
// Kolejność ustala numery w siatki.bin: po zmianie listy uruchom scripts/postacie.mjs.
export const MODELE = [
  { id: 'k01', plik: 'Female_Adult_01', w: true, wiek: [0.24, 0.5], shade: 0, kraj: 0.93, gora: true, dol: true },
  { id: 'k02', plik: 'Female_Adult_02', w: true, wiek: [0.45, 0.8], shade: 0, kraj: 0.93, gora: true, dol: true, nogi: true },
  { id: 'k08', plik: 'Female_Adult_08', w: true, wiek: [0.2, 0.45], shade: 0, kraj: 0.93, gora: true, dol: true },
  { id: 'k13', plik: 'Female_Adult_13', w: true, wiek: [0.3, 0.6], shade: 0, kraj: 0.93, gora: true, dol: true },
  { id: 'k17', plik: 'Female_Adult_17', w: true, wiek: [0.2, 0.45], shade: 0, kraj: 0.93, gora: true, dol: true },
  { id: 'ks2', plik: 'Sports_Female_02', w: true, wiek: [0.2, 0.45], shade: 0, kraj: 0.93, gora: true, dol: true },
  { id: 'kb2', plik: 'Business_Female_02', w: true, wiek: [0.5, 1], shade: 0, kraj: 0.88, gora: false, dol: true },
  { id: 'm01', plik: 'Male_Adult_01', w: false, wiek: [0.2, 0.45], shade: 0, kraj: 0.93, gora: true, dol: false, nogi: true },
  { id: 'm06', plik: 'Male_Adult_06', w: false, wiek: [0.24, 0.5], shade: 0, kraj: 0.93, gora: true, dol: true },
  { id: 'm08', plik: 'Male_Adult_08', w: false, wiek: [0.24, 0.5], shade: 0, kraj: 0.93, gora: true, dol: true },
  { id: 'm11', plik: 'Male_Adult_11', w: false, wiek: [0.24, 0.55], shade: 0, kraj: 0.93, gora: true, dol: true },
  { id: 'm14', plik: 'Male_Adult_14', w: false, wiek: [0.5, 0.8], shade: 0, kraj: 0.97, gora: true, dol: true },
  { id: 'mb7', plik: 'Business_Male_07', w: false, wiek: [0.7, 1], shade: 0, kraj: 0.97, gora: true, dol: true },
  { id: 'm12', plik: 'Male_Adult_12', w: false, wiek: [0.2, 0.7], shade: 2, kraj: 0.93, gora: false, dol: true },
];
// Kształty twarzy złożone z kształtów źródła: 0 otwarte „a”, 1 okrągłe „o, u”, 2 szerokie „e, i”, 3 zwarte „p, b, m”, 4 uśmiech, 5 kąciki w dół, 6 brwi w górę, 7 brwi ściągnięte, 8 powieki.
export const KSZTALTY = [
  { aa: 1, jawopen: 0.12 }, { o: 0.75, u: 0.35 }, { e: 0.7, i: 0.3 }, { pp: 1 },
  { mouthsmileleft: 1.15, mouthsmileright: 1.15, cheeksquintleft: 0.7, cheeksquintright: 0.7, eyesquintleft: 0.3, eyesquintright: 0.3 },
  { mouthfrownleft: 0.7, mouthfrownright: 0.7, mouthpressleft: 0.2, mouthpressright: 0.2, nosesneerleft: 0.2, nosesneerright: 0.2 },
  { browinnerup: 0.8, browouterupleft: 0.7, browouterupright: 0.7, eyewideleft: 0.4, eyewideright: 0.4 },
  { browdownleft: 0.95, browdownright: 0.95, nosesneerleft: 0.3, nosesneerright: 0.3, eyesquintleft: 0.3, eyesquintright: 0.3 },
  { eyeblinkleft: 1, eyeblinkright: 1 },
];
// Pierwsza grupa na patelni (?postacie=patelnia): miejsce z OSOBY w patelnia-scena.js → model. Wiek i płeć osoby zostają, wybrane są lżejsze ubrania.
export const NA_PATELNI = { mowca: 'mb7', nagrywa: 'm01', tlum3: 'm11', tlum4: 'k13', tlum7: 'k08', tlum8: 'm14', flaga2: 'k17', przechodzien: 'm08' };
