// Pięć szerokich stopni między górnym placem przed Pałacem a placem Centralnym. Sama geometria, bez three.js.
// Górny plac zostaje na y = 0 razem z Pałacem, a niższa część zaczyna się 0,65 m pod nim i podnosi ku Marszałkowskiej o 1,2% (mniej niż próg w skate/zbocze.js, więc deska sama nie rusza). Dzięki temu Pałac, teatry i ulice nie zmieniają wysokości.
// Położenie stopni z OSM i zdjęć, wysokość stopnia 13 cm przyjęta. Fizyka liczy wszystko od gruntu, wysokość dodaje karta (geo/wzgorze.js).
const A = (70 * Math.PI) / 180, C = Math.cos(A), S = Math.sin(A), X = 151.6, Z = -48.2; // osie trybuny (TRIBUNE w landmarks/muzeum-sztuki.js): u na południe, v do Pałacu
export const naOsie = (x, z) => [(x - X) * C + (z - Z) * S, (z - Z) * C - (x - X) * S];
export const zOsi = (u, v) => [X + u * C - v * S, Z + u * S + v * C];
export const STOPNIE = { n: 5, h: 0.13, d: 0.6, v0: 57.9, v1: 60.9, u0: -51, u1: 52, pelne: [-34, 35], dal: 2.8 }; // v0 dół, v1 góra; poza `pelne` stopnie maleją do zera na końcach; dal = gdzie niższa część dochodzi do zera
export const SPADEK = STOPNIE.n * STOPNIE.h;
const w01 = (t) => Math.max(0, Math.min(1, t));
export const przyKoncu = (u) => { const { u0, u1, pelne: [a, b] } = STOPNIE; return w01(u < a ? (u - u0) / (a - u0) : u > b ? (u1 - u) / (u1 - b) : 1); };
export const wysokoscOsi = (u, v) => { const { v0, v1, dal } = STOPNIE, g = przyKoncu(u); return v >= v1 || v <= dal ? 0 : -SPADEK * (v > v0 ? g * ((v1 - v) / (v1 - v0)) : Math.min(g, (v - dal) / (v0 - dal))); };
export const wysokoscPlacu = (x, z) => wysokoscOsi(...naOsie(x, z));
// Grunt jest pochylnią przez wewnętrzne krawędzie stopni. Pieszy idzie po stopniach (`stopien`), a deska jest dłuższa niż stopień i sunie po ich noskach (`noski`, tylko w obrazie: jako bryła była dla gry rampą i psuła triki).
const przy = (x, z) => x > 74 && x < 118 && z > -82 && z < 26;
export function stopien(x, z) { if (!przy(x, z)) return 0; const { v0, v1, d, h } = STOPNIE, [u, v] = naOsie(x, z); return v <= v0 || v >= v1 ? 0 : h * przyKoncu(u) * (1 - (((v - v0) / d) % 1)); }
export function noski(x, z) { if (!przy(x, z)) return 0; const { v0, v1, d, h } = STOPNIE, [u, v] = naOsie(x, z); return h * przyKoncu(u) * w01(Math.min((v - v0 + 0.3) / 0.3, (v1 - v) / d)); }
