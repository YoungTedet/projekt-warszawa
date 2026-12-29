// Rysuje kartę Warszawomony jako HTML: karta() cała, mala() do listy i na stół, tyl() rewers. Wygląd w karta.css, wszystkie wymiary w procentach szerokości karty.
import { KARTY, KLASY } from './dane.js';
import { OPISY, SLABOSC } from './opisy.js';
export const OBRAZEK = (id) => `${import.meta.env?.BASE_URL ?? '/'}img/karty/${id}.webp`;
export const RZ = ['Zwykła', 'Rzadka', 'Epicka', 'Legendarna'];
export const GLIF = {
  B: 'M12 1l1 5h1.6v4H17v4h4v8H3v-8h4v-4h2.400V6H11z',
  M: 'M12 1.500a7.5 7.5 0 0 0-7.5 7.500c0 5.4 7.5 13.5 7.5 13.500s7.5-8.1 7.5-13.500A7.5 7.5 0 0 0 12 1.500zm0 4.700a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.600z',
  T: 'M12 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM2.5 22c.4-5.6 4-8.5 9.5-8.500s9.1 2.9 9.5 8.500z',
  R: 'M7 3.500h10a3 3 0 0 1 3 3V17a2.5 2.5 0 0 1-2.5 2.500l1.7 2.500h-2.700l-1.7-2.500H9.200L7.5 22H4.800l1.7-2.500A2.5 2.5 0 0 1 4 17V6.500a3 3 0 0 1 3-3zM6.5 7v5h11V7zm1.3 7.300a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm8.4 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM9 1h6v1.600H9z',
  S: 'M4 2h1.500v6H7V2h1.500v6H10V2h1.500v7.500c0 1.7-1 2.7-2.3 3.100V22H6.300v-9.400C5 12.2 4 11.2 4 9.500zM14.5 22V2c4 1 5.5 5 5.5 11h-2.600v9z',
  Z: 'M12 22.500c-1.6-3.5-1.8-6.5-1.5-9.600C6 12.6 2.5 9 1.5 2.500c5 .2 8.7 2 10.5 5.7 1.8-3.7 5.5-5.5 10.5-5.7-1 6.5-4.5 10.1-9 10.4.3 3.1.1 6.1-1.5 9.600z',
};
const WZORY = { // delikatny deseń pola, inny dla każdej klasy
  B: [28, 36, "<path d='M6 6h7v11H6zM17 6h7v11h-7zM6 23h7v11H6zM17 23h7v11h-7z' fill='#6b4a16' opacity='.13'/>"],
  M: [88, 88, "<g fill='none' stroke='#fff' stroke-width='5' opacity='.36'><path d='M0 24h50l38 30M20 0v88M66 0v36L30 88'/></g><circle cx='66' cy='36' r='6' fill='#0f5a3a' opacity='.22'/>"],
  T: [14, 14, "<circle cx='3.5' cy='3.5' r='2.3' fill='#9c2f0b' opacity='.17'/><circle cx='10.5' cy='10.5' r='2.3' fill='#9c2f0b' opacity='.17'/>"],
  R: [120, 48, "<g stroke-linecap='round' stroke-width='3' opacity='.34'><path d='M6 8h60M84 20h30M20 32h84M4 43h28' stroke='#fff'/></g>"],
  S: [36, 36, "<path d='M0 0h18v18H0zM18 18h18v18H18z' fill='#fff' opacity='.3'/>"],
  Z: [36, 36, "<path d='M0 0a18 18 0 0 0 36 0M-18 18a18 18 0 0 0 36 0M18 18a18 18 0 0 0 36 0' fill='none' stroke='#0c5566' stroke-width='1.6' opacity='.3'/>"],
};
const OY = { palac: 0, varso: 12, zlota44: 40, rotunda: 78, tarasy: 45, dworzec: 82, domy: 70, blok: 40, schodki: 70, patelnia: 50, chmielna: 60, zbawix: 55, mordor: 50, palma: 12, marsz: 30, sloik: 70, m2: 15, tram: 25, nocny: 78, hulaj: 72, kebab: 40, panska: 50, matcha: 40, zapiek: 45, wuzetka: 50, paczek: 50, hotdog: 60, syrenka: 45, bazyl: 12, kaczka: 72, sokol: 30, kot: 10, golab: 55, dzik: 50, oskar: 45 };
export const ikona = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg>`;
const GWIAZDA = 'M12 1.500l3.1 6.9 7.4.8-5.5 5 1.6 7.300L12 17.700l-6.6 3.800L7 14.200l-5.5-5 7.4-.8z';
export const ZNAK_R = [ikona('M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z'), ikona('M12 1l9 11-9 11-9-11z'), ikona(GWIAZDA), ikona(GWIAZDA).repeat(3)];
export const pora = p => `<span class="w-pora w-p${p}">` + [
  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.6"/><path stroke-width="2.2" stroke-linecap="round" d="M12 1.800v2.600M12 19.600v2.600M1.8 12h2.600M19.6 12h2.600M4.8 4.800l1.8 1.800M17.4 17.400l1.8 1.800M19.2 4.800l-1.8 1.800M6.6 17.400l-1.8 1.8"/></svg>',
  '<svg viewBox="0 0 24 24"><path stroke="none" d="M6 16a6 6 0 0 1 12 0z"/><path stroke-width="2.2" stroke-linecap="round" d="M2 19.500h20M12 4v2.800M3.8 8.600l2 1.800M20.2 8.600l-2 1.8"/></svg>',
  '<svg viewBox="0 0 24 24"><path stroke="none" d="M20.5 14.800A9 9 0 1 1 9.6 3.200a7.2 7.2 0 0 0 10.9 11.600z"/></svg>'][p] + '</span>';
const wzor = t => { const [w, h, s] = WZORY[t]; return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${s}</svg>`).replace(/'/g, '%27')}")`; };
const kiedy = p => p.length === 3 ? 'O każdej porze' : p.length === 2 ? 'Złota godzina i noc' : { 0: 'W dzień', 1: 'O złotej godzinie', 2: 'W nocy' }[p[0]];
export const IDY = Object.keys(KARTY);
export function karta(id) {
  const k = KARTY[id], o = OPISY[id], F = '<div class="w-folia"></div>';
  const fn = Math.min(6.4, 55 / (k.n.length * .44)).toFixed(2);
  return `<div class="w-karta w-k${k.t} w-r${k.r}" data-id="${id}" style='--wz:${wzor(k.t)};--fn:${fn}cqw;--oy:${OY[id] ?? 22}%'>
<div class="w-ram">${k.r > 2 ? F : ''}</div><div class="w-pole">${k.r > 1 ? F : ''}</div>
<div class="w-tresc"><div class="w-kgora"><div class="w-naz"><span class="w-krz">${RZ[k.r]}, ${KLASY[k.t]}</span><b>${k.n}</b></div><div class="w-sila"><i>siła</i><b>${k.s}</b></div><div class="w-zn">${ikona(GLIF[k.t])}</div></div>
<div class="w-okno"><img src="${OBRAZEK(id)}" alt="${k.n}" loading="lazy" draggable="false">${k.r ? F : ''}</div><div class="w-fakt">${o.f}</div>
<div class="w-srodek"><div class="w-dz"><h4><span>Działanie</span>${o.a}</h4><p>${k.o}</p></div>
<div class="w-kpor">${k.p.map(pora).join('')}<b>${kiedy(k.p)}</b><strong>+2</strong></div></div>
<div class="w-kdol"><div><small>Słabość</small>${o.sl || SLABOSC[k.t]}</div><div><small>Powiązania</small>${o.lu}</div><div class="w-kosz"><small>Koszt</small><b>${k.c}</b></div></div>
<div class="w-zd">${o.z}</div><div class="w-nr"><span>Warszawomony, seria 1</span><span>${IDY.indexOf(id) + 1}/${IDY.length} ${ZNAK_R[k.r]}</span></div></div></div>`;
}
// Krótkie nazwy na małą kartę na stole.
export const KROTKO = { palac: 'Pałac', tarasy: 'Tarasy', dworzec: 'Centralny', domy: 'Domy', blok: 'Blok', schodki: 'Schodki', chmielna: 'Chmielna', zbawix: 'Zbawix', mordor: 'Mordor', palma: 'Palma', marsz: 'Rozkopana', burrito: 'Burrito', influ: 'Influ', dewel: 'Deweloper', cwaniak: 'Cwaniak', prezydent: 'Prezydent', mietek: 'Mietek', zul: 'Żul', babcia: 'Babcia', kibic: 'Kibic', protest: 'Protest', tinderowa: 'Tinder', sciana: 'Ściana', oskar: 'Oskar', kukirin: 'Kukirin', m2: 'Metro M2', tram: 'Tramwaj', zolt: 'Zolt', wlowo: 'Wlowo', nocny: 'Nocny', hulaj: 'Hulajnoga', kebab: 'Kebab', panska: 'Skórka', matcha: 'Matcha', zapiek: 'Zapiekanka', paczek: 'Pączek', hotdog: 'Hot dog', kaczka: 'Kaczka', sokol: 'Sokół', kot: 'Kot', golab: 'Gołąb', dzik: 'Dzik' };
const kolko = (v, s) => `<div class="w-ms${v > s ? ' w-plus' : v < s ? ' w-minus' : ''}">${v}</div>`;
// Mała karta: obrazek, krótka nazwa i siła, z `koszt` także moneta.
export function mala(id, { sila = KARTY[id].s, koszt = false } = {}) {
  const k = KARTY[id], n = KROTKO[id] || k.n;
  return `<div class="w-mala w-k${k.t} w-r${k.r}" style="--oy:${OY[id] ?? 22}%;--fm:${Math.min(17, 82 / (n.length * .46)).toFixed(1)}cqw"><div class="w-mr">${k.r > 2 ? '<div class="w-folia"></div>' : ''}</div><div class="w-mp"><img src="${OBRAZEK(id)}" alt=""><div class="w-mn">${n}</div></div>${koszt ? `<div class="w-kosz"><b>${k.c}</b></div>` : ''}${kolko(sila, k.s)}</div>`;
}
let tylNr = 0;
export function tyl() {
  const u = 't' + tylNr++, C = 315, D = 440, pr = [], zeb = [];
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, b = a + Math.PI / 24, p = x => `${(C + Math.cos(x) * 620).toFixed(1)} ${(D + Math.sin(x) * 620).toFixed(1)}`; pr.push(`M${C} ${D}L${p(a)}L${p(b)}z`); }
  for (let i = 0; i < 12; i++) { const g = i % 3 ? 7 : 12; zeb.push(`<rect x="${-g / 2}" y="-168" width="${g}" height="${i % 3 ? 24 : 34}" rx="2" transform="translate(${C} ${D}) rotate(${i * 30})"/>`); }
  const wyc = (a, b) => { const q = x => `${(C + Math.sin(x) * 176).toFixed(1)} ${(D - Math.cos(x) * 176).toFixed(1)}`, r = Math.PI / 180; return `M${C} ${D}L${q(a * r)}A176 176 0 0 1 ${q(b * r)}z`; };
  const nap = `<text x="${C}" y="176" text-anchor="middle" textLength="500" lengthAdjust="spacingAndGlyphs" font-family="'Titan One',Cabin,sans-serif" font-size="80" fill="#ffd21f" stroke="#16244f" stroke-width="16" stroke-linejoin="round" paint-order="stroke">Warszawomony</text>`;
  return `<div class="w-tyl"><svg viewBox="0 0 630 880" role="img" aria-label="Tył karty Warszawomony"><defs><radialGradient id="${u}a" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#ff5a3c"/><stop offset=".6" stop-color="#d81e2a"/><stop offset="1" stop-color="#8f0f22"/></radialGradient><clipPath id="${u}c"><rect x="34" y="34" width="562" height="812" rx="20"/></clipPath><radialGradient id="${u}s" cx=".36" cy=".3" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient></defs>
<rect width="630" height="880" rx="30" fill="#16244f"/><rect x="12" y="12" width="606" height="856" rx="24" fill="none" stroke="#3d57a6" stroke-width="3"/>
<g clip-path="url(#${u}c)"><rect x="34" y="34" width="562" height="812" fill="url(#${u}a)"/><path d="${pr.join('')}" fill="#fff" opacity=".1"/></g>
<rect x="34" y="34" width="562" height="812" rx="20" fill="none" stroke="#ffd21f" stroke-width="5"/>
<circle cx="${C}" cy="${D + 12}" r="212" fill="#000" opacity=".25"/><circle cx="${C}" cy="${D}" r="210" fill="#16244f"/><circle cx="${C}" cy="${D}" r="198" fill="#ffd21f"/><circle cx="${C}" cy="${D}" r="182" fill="#16244f"/>
<path d="${wyc(-60, 60)}" fill="#ffd84a"/><path d="${wyc(60, 180)}" fill="#f4742a"/><path d="${wyc(180, 300)}" fill="#2f3a8f"/>
<g stroke="#16244f" stroke-width="8"><path d="M${C} ${D}L${(C + 152.4).toFixed(1)} ${D - 88}M${C} ${D}V${D + 176}M${C} ${D}L${(C - 152.4).toFixed(1)} ${D - 88}"/></g>
<g transform="translate(${C} ${D - 104})"><circle r="21" fill="#fff6c4"/><g stroke="#fff6c4" stroke-width="7" stroke-linecap="round"><path d="M-35 0h-8M35 0h8M0 -34v-5M0 34v7M-25 25l-5 5M25 25l5 5M-25 -25l-4 -4M25 -25l4 -4"/></g></g>
<g transform="translate(${C + 88} ${D + 52})"><path d="M-30 12a30 30 0 0 1 60 0z" fill="#ffe2a8"/><path d="M-42 24h84" stroke="#ffe2a8" stroke-width="7" stroke-linecap="round"/></g>
<path transform="translate(${C - 88} ${D + 50})" d="M27 14A32 32 0 1 1 -10 -30A25 25 0 0 0 27 14z" fill="#e8ebff"/>
<g fill="#16244f">${zeb.join('')}</g><circle cx="${C}" cy="${D}" r="182" fill="url(#${u}s)"/>
<circle cx="${C}" cy="${D}" r="46" fill="#ffd21f" stroke="#16244f" stroke-width="9"/><g transform="translate(${C - 27} ${D - 28}) scale(2.250)" fill="#16244f"><path d="${GLIF.B}"/></g>
${nap}<g transform="rotate(180 ${C} ${D})">${nap}</g></svg></div>`;
}
