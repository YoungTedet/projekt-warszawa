// Cegiełki opisu spotów (spoty.js i spoty40/*.js); bez three.js. Osie spotu: u wzdłuż jazdy, v w poprzek (na prawo od kierunku u), metry.
// Cegiełki. tor: jedna gładka powierzchnia z profilu [[u, wysokość], …]; klocek: bryła z krawędziami; rura: [u, v, wysokość] → [u, v, wysokość]; model: przedmiot z public/modele/spoty.dat.
export const tor = (p, v0, v1, look = 'deski', o = {}) => ({ t: 'tor', p, v0, v1, look, ...o });
export const klocek = (u0, u1, v0, v1, h, look = 'beton', o = {}) => ({ t: 'klocek', u0, u1, v0, v1, h, look, ...o });
export const rura = (a, b, o = {}) => ({ t: 'rura', a, b, r: 0.03, ...o });
export const model = (key, u, v, rot = 0, o = {}) => ({ t: 'model', key, u, v, rot, y: 0, k: 1, ...o });
export const plyta = (u0, u1, v0, v1) => ({ t: 'plyta', u0, u1, v0, v1 }); // sklejka na trawie: deska po niej jedzie
export const rzecz = (co, u, v, rot = 0, o = {}) => ({ t: 'rzecz', co, u, v, rot, ...o }); // drobiazgi: pachołek, worek, karton, walizka, reflektor…
export const zapora = (u, v, rot = 0, len = 2) => rzecz('zapora', u, v, rot, { len });
export const tasma = (...p) => ({ t: 'tasma', p });
export const rzad = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();
export const pacholki = (...p) => p.map(([u, v]) => rzecz('pacholek', u, v));
// Ćwiartka koła jako profil: od (u, 0) do (u + r·…, h).
export const cwiartka = (u, h, r, dir = 1) => rzad(9, (i) => { const y = (h * i) / 8, x = Math.sqrt(Math.max(0, r * r - (r - y) ** 2)); return [[u + dir * x, y]]; }).sort((a, b) => a[0] - b[0]);

// Własny przedmiot: rysuje go funkcja `co` z decor/spoty40/*.js, w osiach części (środek w u, v; obrót `rot` w stopniach; podniesienie `y`).
// bryly: [u0, u1, v0, v1, wysokość, dół = 0, stopień schodów = false] – ściany i podesty do kolizji; linie: [[u, v, h], [u, v, h2]] – krawędzie do ślizgu;
// pola: { u0, u1, v0, v1, h, f(u, v) } – powierzchnia do jazdy o dowolnym kształcie (miska, łuk, stożek); f podaje wysokość nad ziemią, h to jej najwyższy punkt.
export const wlasny = (co, u, v, rot = 0, o = {}) => ({ t: 'wlasny', co, u, v, rot, y: 0, bryly: [], linie: [], pola: [], ...o });
