// Budowa teatru na placu Centralnym z bliska: plansze i osprzęt parkanu.
// Parkan stoi i zderza się według SITE i hoarding() z muzeum-sztuki.js; tu dochodzi tylko to, co na nim wisi, najwyżej 9 cm od osi.
// Wszystko jest wymyślone, także firma Pion i Spółka. Nadruki: druk-miasta.js.
import { mat } from '../../world/przedmioty.js';
import { SITE, hoarding, HOARD_H } from '../muzeum-sztuki.js';
import { Zestaw, klocek, deska, krazek, rura, M, X, Y, Z } from './druk-miasta.js';

const { PI } = Math, CZARNA = mat('lakier', '#17181a'), BETON = mat('beton', '#a39d92'), DREWNO = mat('drewno', '#b58a52');
// Barwa tła plansz, ta sama co w atlasie: z daleka zostaje sam parkan z plac-centralny.js.
export const TLO = [0x2a1c63, 0x1c2050, 0x17122f, 0xf0b52c, 0xf2ecdf, 0x2b8f7f];
export const plansza = (j) => (j % 7 === 4 ? -1 : (j - Math.floor((j + 2) / 7)) % 6); // −1: przęsło z tablicami budowy

const los = (i) => { const q = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return q - Math.floor(q); };
// Blaszana tablica na czterech wkrętach: środek (x, y), z = lico ściany.
const tablica = (G, d, x, y, w, h, pole, z) => { G.push(klocek(w + 0.03, h + 0.03, 0.01, x, y, z + 0.005, M.jasna, 0.003, 1)); d.add([x, y, z + 0.0105], X, Y, w, h, pole); for (const s of [-1, 1]) for (const t of [-1, 1]) G.push(krazek(0.008, 0.005, x + s * (w / 2 - 0.02), y + t * (h / 2 - 0.02), z + 0.0105, M.ocynk, 'z', 6)); };

export function parkan() {
  const S = new Zestaw(); let j = 0;
  SITE.forEach((a, i) => {
    const kind = hoarding(i), H = HOARD_H[kind], b = SITE[(i + 1) % SITE.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / (kind === 'k' ? 2.5 : 2))), D = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], L = l / n, kat = (Math.atan2(-D[1], -D[0]) * 180) / PI;
    if (kind === 'n' && (i > 4 && i < 17)) return; // tam wisi graffiti
    for (let k = 0; k < n; k++) S.dodaj(a[0] + D[0] * (k + 0.5) * L, a[1] + D[1] * (k + 0.5) * L, kat, (G, d) => {
      if (kind === 'n') { if (k === n >> 1) tablica(G, d, 0, 1.45, 0.86, 0.57, 'teren', 0.083); return; }
      if (kind === 'c') { // niski płot: rurowy pochwyt, słupki na stopach, biało-czerwona taśma i ostrzeżenia
        G.push(rura([[-L / 2, H + 0.02, 0], [L / 2, H + 0.02, 0]], 0.028, M.ciemny), klocek(0.07, H, 0.05, L / 2, H / 2, 0.055, M.ciemny, 0.008, 1), klocek(0.22, 0.05, 0.16, L / 2, 0.025, 0.01, BETON, 0.012, 1), deska(L, 0.03, 0.012, 0, 0.74, 0.076, M.ocynk));
        for (const y of [0.2, 0.62]) G.push(krazek(0.012, 0.008, L / 2, y, 0.08, M.ocynk, 'z', 6));
        const m = Math.round(L / 0.5); for (let q = 0; q < m; q++) d.add([-L / 2 + ((q + 0.5) * L) / m, 0.86, 0.0715], X, Y, L / m, 0.14, 'pasy');
        d.add([0, 0.36, 0.0722], X, Y, L, 0.62, 'brud'); if (k % 5 === 2) tablica(G, d, 0, 0.48, 0.96, 0.27, 'ostroznie', 0.071); else if (k % 9 === 4) d.add([0.3, 0.5, 0.0718], X, Y, 0.3, 0.2, 'naklejka'); if (k % 3 === 0) d.add([0, 0.5, 0.072], X, Y, 1.4, 0.4, 'rysy');
        return;
      }
      const w = plansza(j), z = 0.071;
      if (w >= 0) d.add([0, 1.18, z], X, Y, L - 0.02, 2.2, `parkan${w}`); else { tablica(G, d, -0.5, 1.36, 1.16, 0.91, 'info', z); tablica(G, d, 0.66, 1.52, 0.86, 0.57, 'teren', z); tablica(G, d, 0.66, 1.0, 0.86, 0.29, 'kask', z); }
      d.add([0, 0.42, z + 0.001], X, Y, L, 0.78, 'brud'); if (los(j) > 0.45) d.add([(los(j + 9) - 0.5) * 0.9, 0.7 + los(j + 5), z + 0.0012], X, Y, 1.5, 0.45, 'rysy');
      // Listwa na styku płyt z wkrętami, okapnik, cokół z deski; od środka budowy rygle i zastrzał na betonowym bloku.
      G.push(klocek(0.07, H - 0.04, 0.012, L / 2, H / 2, 0.077, M.ocynk, 0.004, 1), klocek(L, 0.045, 0.176, 0, H + 0.012, 0, M.ocynk, 0.01, 1), klocek(L, 0.13, 0.014, 0, 0.066, 0.078, mat('drewno', '#6d5338'), 0.004, 1));
      for (const y of [0.3, 0.85, 1.45, 2.05]) G.push(krazek(0.012, 0.006, L / 2, y, 0.083, M.jasna, 'z', 6));
      for (const y of [0.45, 1.85]) G.push(deska(L, 0.07, 0.05, 0, y, -0.1, DREWNO));
      G.push(rura([[L / 2, 1.8, -0.19], [L / 2, 0.3, -1.05]], 0.026, M.ocynk, 0, 6), klocek(0.42, 0.32, 0.62, L / 2, 0.16, -1.12, BETON, 0.03, 1));
      if (j % 4 === 0) { G.push(klocek(0.09, 0.1, 0.07, L / 2, H + 0.08, 0, CZARNA, 0.012, 1), krazek(0.062, 0.045, L / 2, H + 0.17, 0.035, mat('plastik', '#d9760f'), 'z', 16), krazek(0.062, 0.045, L / 2, H + 0.17, -0.035, mat('plastik', '#d9760f'), '-z', 16), klocek(0.02, 0.13, 0.07, L / 2, H + 0.17, 0, CZARNA, 0.006, 1)); d.add([L / 2, H + 0.17, 0.082], X, Y, 0.16, 0.16, 'blask', 1.2); }
      j++;
    });
  });
  return S.siatki('parkan budowy', 120, 260);
}
