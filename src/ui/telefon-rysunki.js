// Rysunki telefonu w SVG: tapeta z panoramą Śródmieścia o zachodzie i ikony. Własne, bez cudzych znaków.
const okna = (x, y, w, h, kol, n, m) => { let s = ''; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i * 7 + j * 5 + n) % 3) s += `<rect x="${(x + (i + 0.3) * (w / n)).toFixed(1)}" y="${(y + (j + 0.3) * (h / m)).toFixed(1)}" width="${(w / n * 0.45).toFixed(1)}" height="${(h / m * 0.42).toFixed(1)}" fill="${kol}"/>`; return s; };
export const TAPETA = `<svg viewBox="0 0 320 640" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
<linearGradient id="tn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f4a78"/><stop offset=".42" stop-color="#d9785a"/><stop offset=".68" stop-color="#ffc46b"/></linearGradient>
<linearGradient id="tp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5b3047"/><stop offset=".62" stop-color="#7c3f4b"/><stop offset="1" stop-color="#d07a55"/></linearGradient></defs>
<rect width="320" height="640" fill="url(#tn)"/><circle cx="238" cy="404" r="38" fill="#fff0c2"/>
<path d="M0 214q60-22 118-6t120-14 82 8v16q-60-14-110 2t-108 0-102 6zM40 292q70-14 130 0t150-8v10q-80 12-146 4T40 300z" fill="#fff" opacity=".22"/>
<path d="M0 470V404h26v-22h30v40h18v-64l22-10v74h20V640H0zM320 470v-56h-22v-44l-26-12v62h-18v-28h-24v78z" fill="#b5605a"/>
<g fill="url(#tp)"><path d="M158 250h4v42h-4zM154 292h12l4 26h-20zM144 318h32v40h-32zM138 358h44v150h-44zM112 430h96v80h-96zM88 470h144v60H88z"/><path d="M140 352l4-10 4 10zM172 352l4-10 4 10zM114 424l4-12 4 12zM198 424l4-12 4 12zM90 464l4-12 4 12zM222 464l4-12 4 12z"/></g>
<circle cx="160" cy="338" r="9" fill="#ffe9b0"/><path d="M160 332v6l4 3" stroke="#5b3047" stroke-width="1.6" fill="none"/>${okna(141, 366, 38, 130, '#ffcf7d', 5, 13)}${okna(114, 438, 20, 66, '#ffcf7d', 3, 7)}${okna(186, 438, 20, 66, '#ffcf7d', 3, 7)}
<path d="M0 500h52v-26h44v40h30v16h70v-22h40v-30h48v34h36v128H0z" fill="#3a2038"/>${okna(4, 510, 46, 60, '#f7a65a', 6, 6)}${okna(56, 482, 36, 84, '#f7a65a', 5, 8)}${okna(240, 486, 40, 84, '#f7a65a', 5, 8)}
<path d="M0 578h320v62H0z" fill="#24142a"/><path d="M0 556q160 12 320-2" stroke="#24142a" stroke-width="1.4" fill="none"/>
<g><rect x="34" y="572" width="132" height="30" rx="5" fill="#e8b53a"/><rect x="34" y="590" width="132" height="12" fill="#c43f35"/><path d="M42 577h20v12H42zM66 577h20v12H66zM90 577h20v12H90zM114 577h20v12h-20zM138 577h22v12h-22z" fill="#fff3cf"/><path d="M96 572l8-14 8 0" stroke="#24142a" stroke-width="2" fill="none"/></g>
<path d="M0 606h320v3H0z" fill="#6b4257"/></svg>`;
const app = (tlo, srodek) => `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15" fill="${tlo}"/>${srodek}</svg>`, mala = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
export const IKONY = {
  radio: app('#f2592a', '<path d="M18 24L45 12" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><rect x="11" y="23" width="42" height="28" rx="6" fill="#fff"/><circle cx="24" cy="37" r="8.5" fill="#f2592a"/><circle cx="24" cy="37" r="3.4" fill="#fff"/><path d="M38 31h10M38 37h10" stroke="#f2592a" stroke-width="3" stroke-linecap="round"/><circle cx="43" cy="44" r="2.6" fill="#1d2430"/>'),
  aparat: app('#dfe4ea', '<path d="M22 19l4-6h12l4 6h7a5 5 0 0 1 5 5v22a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5V24a5 5 0 0 1 5-5z" fill="#1d2430"/><circle cx="32" cy="34" r="12" fill="#f7f5f0"/><circle cx="32" cy="34" r="8.6" fill="#12377e"/><circle cx="29" cy="31" r="2.6" fill="#a9c6ff"/><circle cx="48" cy="25" r="2.2" fill="#f2c230"/>'),
  graj: mala('M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.500z'), pauza: mala('M6 4h4.500v16H6zM13.500 4H18v16h-4.500z'), dalej: mala('M5 5.200v13.600a1 1 0 0 0 1.600.8L15 13v6h3V5h-3v6L6.600 4.400A1 1 0 0 0 5 5.200z'),
  zasieg: '<svg viewBox="0 0 46 14" aria-hidden="true"><path d="M1 10h3v3H1zM6 7.500h3V13H6zM11 4.500h3V13h-3zM16 1h3v12h-3z" fill="currentColor"/><rect x="25" y="2" width="17" height="10" rx="3" fill="none" stroke="currentColor"/><rect x="27" y="4" width="10" height="6" rx="1.500" fill="currentColor"/><path d="M43.500 5v4" stroke="currentColor" stroke-width="1.500"/></svg>',
};
