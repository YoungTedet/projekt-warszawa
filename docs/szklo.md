# Szkło interfejsu (Liquid Glass)

Panele rozmów, podpowiedzi i punkty za jazdę są ze szkła liczonego przez kartę graficzną (życzenie Tadeusza z 29.12.2026).

- `src/ui/szklo.js`: lista `PANELE` i odczyt ich położenia z HTML-a co klatkę. `src/ui/szklo.css`: ta sama lista bez zwykłego tła.
- `src/szklo-glsl.js`: shader. `panele()` w `src/post.js` rozmywa obraz tylko pod panelami i rysuje każdą grupę jako jeden prostokąt.
- Środek szkła sam ciemnieje na jasnym tle, więc biały napis jest czytelny. Sąsiednie panele stapiają się jak krople.
- Gdy nie ma etapu końcowego obrazu albo gra coś nagrywa, klasa `szklane` znika i wraca zwykłe ciemne tło.

## Skąd wzór

| Źródło | Licencja | Co z niego jest |
|---|---|---|
| [liquid-glass-studio](https://github.com/iyinchao/liquid-glass-studio), Copyright (c) 2024 Charles Yin | MIT | wzór na załamanie przy brzegu, rozszczepienie barw, odblask i stapianie kształtów |

Pełny tekst licencji MIT: <https://github.com/iyinchao/liquid-glass-studio/blob/main/LICENSE>.
Nie wzięte: gotowce na `backdrop-filter` z filtrem SVG (shuding/liquid-glass, hyalite), bo Safari ich nie pokazuje, oraz liquidGL i ybouane/liquidglass, bo ich licencja jest niejasna.
