import { CLOTH_GLSL, clothThrough } from './tkaniny.js';
import { MALE, TEX_GLSL, MALE_GLSL, texUniforms, maleUniforms } from './textures.js';
import * as THREE from 'three';
import { NOISE } from './noise.js';
import { GLASS_GLSL, bindGlass, glassUniforms } from './glass.js';
import { worldUniforms } from './shared.js';
import { LOOK, ICON } from '../data/shops.js';
import { FOTO_GLSL, TOWAR_ATLAS, fotoUniforms, fotoCrop } from './grafiki.js';
import { SZYLD_GLSL, szyld, szyldUniforms } from './szyldy.js';
import { ZNAK } from '../data/domy-centrum.js';
import { NAKLEJEK, NAPISOW, PLAKAT, PLAKATY_ATLAS, POLE } from '../data/witryny.js';
import { ATLAS, GRID, BRANZE, KARTKI, MARKI, STRIP, shopAds, towarOf } from '../data/grafiki.js';

// Przyziemia handlowe. Otwór lokalu to jeden prostokąt: głębokość ościeża, podziały stolarki, drzwi, wystawę i wnętrze liczy shader,
// a z geometrii są tylko rzeczy, które wystają ze ściany: portal, listwa z nazwą, kaseton, semafor, markiza, lampki.
// Wszystko w kaflu leży w jednej siatce i jednym materiale; kod w aA.w mówi, co rysować.
const CODE = { SOLID: 0, PANE: 1, PLATE: 2, LETTERS: 3, LAMP: 4, STRIPES: 5, FOTO: 6, FLAT: 7, SZYLD: 8 }; // FLAT: szyba cofnięta naprawdę, bez udawanego ościeża; SZYLD: projekt z atlasu szyldów, aB = [siła blasku, 0 płyta | 1 same litery | 2 litery w barwie wierzchołka, światło lamp]
const COLS = 10, CW = 384, CH = 72, GLYPHS = 5, FONT = ['600 40px Georgia, serif', '700 38px "Helvetica Neue", Arial, sans-serif', 'italic 600 41px Georgia, serif', '600 39px "Avenir Next", Futura, sans-serif'];
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUWXYZŁŚŻĆÓ';
export const INSIDE = { SHELF: 0, CAFE: 1, SERVICE: 2, CLOTHES: 3, BAKERY: 4, GIFTS: 5 };

const ICONS = { // rysowane kodem, bez cudzych znaków
  [ICON.TOAD]: (x) => { x.beginPath(); x.ellipse(0, 6, 25, 17, 0, 0, 7); x.arc(-14, -10, 10, 0, 7); x.arc(14, -10, 10, 0, 7); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(-14, -11, 5, 0, 7); x.arc(14, -11, 5, 0, 7); x.fill(); x.lineWidth = 3; x.strokeStyle = '#000'; x.beginPath(); x.arc(0, 2, 13, 0.35, 2.8); x.stroke(); },
  [ICON.CUP]: (x) => { x.beginPath(); x.moveTo(-18, -8); x.lineTo(12, -8); x.lineTo(7, 20); x.lineTo(-13, 20); x.fill(); x.lineWidth = 4; x.strokeStyle = '#fff'; x.beginPath(); x.arc(13, 3, 8, -1.4, 1.6); x.stroke(); x.lineWidth = 3; for (const k of [-10, 3]) { x.beginPath(); x.moveTo(k, -14); x.quadraticCurveTo(k + 6, -19, k, -25); x.stroke(); } },
  [ICON.CROSS]: (x) => { x.fillRect(-7, -21, 14, 42); x.fillRect(-21, -7, 42, 14); },
};
let atlas = null;
// Napisy w masce jednokanałowej, tylko dla nazw bez własnego projektu szyldu; pod nazwami rząd znaków na okrągłe szyldy: ikony i litery.
function makeAtlas(all0) {
  const slot = [], names = []; for (const n of all0) slot.push(szyld(n[0]) ? -1 : names.push(n) - 1);
  const rows = Math.max(1, Math.ceil(names.length / COLS)), glyphs = rows + Math.ceil((ALPHA.length + 4) / (COLS * GLYPHS)), all = glyphs + 4, c = document.createElement('canvas'); c.width = COLS * CW; c.height = all * CH;
  const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.textAlign = 'center'; x.textBaseline = 'middle'; const wide = [];
  names.forEach(([n, look, icon], i) => {
    const X = (i % COLS) * CW, Y = Math.floor(i / COLS) * CH, pad = icon ? 62 : 0; x.fillStyle = '#fff'; x.font = FONT[(i + look) % FONT.length];
    const k = Math.min(1, (CW - 34 - pad) / x.measureText(n).width), w = x.measureText(n).width * k; wide.push(Math.min(1, (w + pad + 26) / CW));
    x.save(); x.translate(X + CW / 2 + pad / 2, Y + CH / 2 + 2); x.scale(k, k); x.fillText(n, 0, 0); x.restore();
    if (icon) { x.save(); x.translate(X + CW / 2 - w / 2 - 8, Y + CH / 2); ICONS[icon](x); x.restore(); }
  });
  const cell = CW / GLYPHS, at = (i, f) => { x.save(); x.translate((i % (COLS * GLYPHS)) * cell + cell / 2, (rows + Math.floor(i / (COLS * GLYPHS))) * CH + CH / 2); x.fillStyle = '#fff'; f(); x.restore(); };
  for (const k of [1, 2, 3]) at(k, () => { x.scale(0.92, 0.92); ICONS[k](x); });
  [...ALPHA].forEach((l, i) => at(i + 4, () => { x.font = FONT[i % 2 ? 0 : 3].replace(/\d\dpx/, '54px'); x.fillText(l, 0, 3); }));
  naklejki(x, glyphs * CH);
  const t = new THREE.CanvasTexture(c); t.format = THREE.RedFormat; t.anisotropy = 8;
  return { t, all, rows, wide: slot.map((i) => wide[i] ?? 1), slot };
}
// Drobny druk na szybach i drzwiach: pas 288 px na dole atlasu napisów, maska jednokanałowa (biel = farba). Miejsca pól zna też shader (NAKL).
// Godziny i napisy są wymyślone, piktogramy kart to zwykłe prostokąty bez znaków firm.
const NAKL = { godz: [0, 4, 200], menu: [800, 1, 200], pchac: [1010, 216, 190, 72], ciagnac: [1010, 144, 190, 72], karty: [1010, 72, 290, 72], ikony: [1010, 0, 290, 72], otwarte: [1310, 180, 330, 108], sale: [1310, 36, 640, 144], praca: [1960, 0, 216, 288] };
const GODZINY = [['pon.–pt.', '8–20', 'sobota', '9–16', 'niedziela', 'nieczynne'], ['pon.–sob.', '10–21', 'niedziela', '11–18', 'handlowa', 'zapraszamy'], ['pon.–czw.', '9–22', 'pt.–sob.', '9–24', 'niedziela', '10–22'], ['pon.–pt.', '7:30–18', 'przerwa', '13–13:30', 'sobota', '8–14']];
function naklejki(x, Y) {
  const bold = '700 {}px "Helvetica Neue", Arial, sans-serif', T = (t, X, y, size, wide, font = bold) => { x.font = font.replace('{}', size); x.fillText(t, X, Y + y, wide); }, fr = (X, y, w, h, l) => { x.lineWidth = l; x.strokeRect(X, Y + y, w, h); };
  x.save(); x.fillStyle = x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  GODZINY.forEach((g, i) => { const X = i * 200 + 100; fr(X - 92, 8, 184, 272, 3); T('GODZINY', X, 38, 27, 168); T('OTWARCIA', X, 66, 24, 168); x.fillRect(X - 76, Y + 84, 152, 2); g.forEach((t, k) => T(t, X, 108 + k * 29, k % 2 ? 29 : 19, 168, k % 2 ? bold : '400 {}px "Helvetica Neue", Arial, sans-serif')); });
  { const X = 900; fr(X - 92, 8, 184, 272, 4); T('Dziś polecamy', X, 38, 25, 168, 'italic 600 {}px Georgia, serif'); ['pomidorowa', '12,–', 'pierogi ruskie', '26,–', 'schabowy', '34,–', 'kompot', '6,–'].forEach((t, k) => T(t, X, 72 + k * 26, k % 2 ? 21 : 22, 168, 'italic 600 {}px Georgia, serif')); }
  for (const [k, t] of [['pchac', 'PCHAĆ'], ['ciagnac', 'CIĄGNĄĆ']]) { const [X, y, w, h] = NAKL[k], top = 288 - y - h; fr(X + 5, top + 8, w - 10, h - 16, 4); T(t, X + w / 2, top + h / 2 + 2, 36, w - 26); }
  { const [X, y, w, h] = NAKL.karty, top = 288 - y - h; for (let i = 0; i < 4; i++) { const u = X + 6 + i * 72; x.fillRect(u, Y + top + 12, 62, 46); x.fillStyle = '#000'; if (i === 0) x.fillRect(u, Y + top + 22, 62, 9); else if (i === 1) { x.beginPath(); x.arc(u + 24, Y + top + 35, 13, 0, 7); x.arc(u + 39, Y + top + 35, 13, 0, 7); x.fill(); } else if (i === 2) { x.fillRect(u + 7, Y + top + 20, 14, 11); x.fillRect(u + 7, Y + top + 42, 46, 5); } else { x.lineWidth = 4; x.strokeStyle = '#000'; for (const r of [7, 14, 21]) { x.beginPath(); x.arc(u + 14, Y + top + 35, r, -0.8, 0.8); x.stroke(); } x.strokeStyle = '#fff'; } x.fillStyle = '#fff'; } }
  { const [X, y, w, h] = NAKL.ikony, top = 288 - y - h, C0 = (i) => [X + 36 + i * 72, Y + top + 36]; x.lineWidth = 5; // zakazy: palenie, lody, pies; kamera
    for (let i = 0; i < 3; i++) { const [cx, cy] = C0(i); x.beginPath(); x.arc(cx, cy, 29, 0, 7); x.stroke(); if (i === 0) { x.fillRect(cx - 18, cy - 4, 30, 8); x.fillRect(cx + 14, cy - 4, 5, 8); } else if (i === 1) { x.beginPath(); x.moveTo(cx - 9, cy); x.lineTo(cx + 9, cy); x.lineTo(cx, cy + 20); x.fill(); x.beginPath(); x.arc(cx, cy - 6, 10, 0, 7); x.fill(); } else { x.fillRect(cx - 14, cy - 5, 24, 11); x.fillRect(cx + 6, cy - 14, 11, 11); x.fillRect(cx - 14, cy + 4, 4, 12); x.fillRect(cx + 5, cy + 4, 4, 12); } x.beginPath(); x.moveTo(cx - 20, cy - 20); x.lineTo(cx + 20, cy + 20); x.stroke(); }
    const [cx, cy] = C0(3); x.fillRect(cx - 24, cy - 14, 34, 22); x.beginPath(); x.moveTo(cx + 10, cy - 3); x.lineTo(cx + 25, cy - 13); x.lineTo(cx + 25, cy + 7); x.fill(); x.fillRect(cx - 12, cy + 8, 6, 14); }
  { const [X, y, w, h] = NAKL.otwarte, top = 288 - y - h; fr(X + 6, top + 6, w - 12, h - 12, 6); T('OTWARTE', X + w / 2, top + h / 2 + 3, 60, w - 40); }
  { const [X, y, w, h] = NAKL.sale, top = 288 - y - h; T('WYPRZEDAŻ', X + w / 2, top + h / 2 + 4, 128, w - 20); }
  { const [X] = NAKL.praca, m = X + 108; fr(X + 4, 4, 208, 280, 3); T('ZATRUDNIĘ', m, 44, 34, 190); ['osobę do', 'pracy w lokalu', 'umowa o pracę', 'zapytaj', 'w środku'].forEach((t, k) => T(t, m, 96 + k * 38, 27, 186, '400 {}px "Helvetica Neue", Arial, sans-serif')); }
  x.restore();
}
const nameUv = (n, i = Math.max(0, atlas.slot[n])) => [(i % COLS) / COLS, 1 - (Math.floor(i / COLS) + 1) / atlas.all, (i % COLS + 1) / COLS, 1 - Math.floor(i / COLS) / atlas.all];
const glyphUv = (g) => { const n = COLS * GLYPHS, r = atlas.rows + Math.floor(g / n); return [(g % n) / n, 1 - (r + 1) / atlas.all, ((g % n) + 1) / n, 1 - r / atlas.all]; };

const SHOP = `
  float sH(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float sL(float d, float h, float w){ return (1. - smoothstep(h - w * 0.5, h + w * 0.5, abs(d))) * min(1., 2. * h / max(w, 1e-4) + 0.1); }
  float sIn(float x, float a, float b, float w){ return smoothstep(a - w * 0.5, a + w * 0.5, x) - smoothstep(b - w * 0.5, b + w * 0.5, x); }
  vec3 sHue(float h){ return h < 0.16 ? vec3(0.44, 0.09, 0.07) : h < 0.30 ? vec3(0.62, 0.42, 0.10) : h < 0.44 ? vec3(0.13, 0.27, 0.13) : h < 0.58 ? vec3(0.10, 0.18, 0.34) : h < 0.80 ? vec3(0.66, 0.62, 0.54) : h < 0.90 ? vec3(0.30, 0.18, 0.10) : vec3(0.06, 0.06, 0.07); }
  // Zmyślony plakat: jednolite tło, wielki kształt i dwa paski „tekstu”.
  vec3 sPoster(vec2 q, float h, float w){ vec3 a = sHue(h), b = sHue(fract(h * 7.3)); if (dot(abs(a - b), vec3(1.)) < 0.25) b = vec3(0.75, 0.72, 0.64); vec2 c = vec2(0.3 + 0.4 * fract(h * 13.), 0.60); float d = fract(h * 5.) < 0.5 ? length((q - c) * vec2(1., 1.4)) - 0.27 : max(abs(q.x - c.x) * 1.2, abs(q.y - c.y)) - 0.20;
    a = mix(a, b, 1. - smoothstep(-w, w, d)); float t = max(sIn(q.y, 0.17, 0.23, w) * step(abs(q.x - 0.5), 0.36), sIn(q.y, 0.09, 0.12, w) * step(abs(q.x - 0.4), 0.26)); return mix(a, vec3(0.80, 0.78, 0.72), t); }
  // Zdjęcie branży z atlasu grafik: st = 0–1 od lewego dołu, m = wymiary plakatu w metrach. gX, gY = pochodne położenia na szybie.
  vec2 gX, gY; float gF1, gF2, gF3, gTw = 31., gDeep = 0., gPl = 0., gWl = -1.; // gWl: numer własnego plakatu lokalu albo −1; gPl: 1 = tu stoi plansza na wystawie; gTw: numer zdjęcia towaru, gDeep: głębokość wnętrza (0 = z ziarna)
  vec3 sFoto(vec2 st, float id, vec2 m){ const vec2 c = vec2(FOTO_CELL); vec2 o = vec2(FOTO_ORG) + vec2(mod(id, FOTO_COLS), -floor(id / FOTO_COLS)) * vec2(FOTO_STEP); return fotoTex(o + st * c, gX * c / m, gY * c / m); }
  vec3 sKartka(vec2 st, float id, vec2 m){ const vec2 c = vec2(KARTKA_CELL); vec2 o = vec2(KARTKA_ORG) + vec2(mod(id, KARTKA_COLS), -floor(id / KARTKA_COLS)) * vec2(KARTKA_STEP); return fotoTex(o + clamp(st, 0., 1.) * c, gX * c / m, gY * c / m); }
  uniform sampler2D tTowarY, tTowarC; uniform float uTowar; // drugi atlas; przed wczytaniem uTowar = 0: ciemne regały, bez ludzi
  // Własny plakat lokalu (scripts/witryny). Pierwsze gLit pól to napisy z folii w jednym kolorze: jasność jest kryciem. Do gKlej idą naklejki: jasność 0 to szyba, a treść zaczyna się od 0,12. Reszta to zwykłe plakaty.
  const float gLit = WITRYNA_LIT, gKlej = WITRYNA_KLEJ; vec4 sWlasny(vec2 st, float id, vec2 m){ const vec2 c = vec2(WITRYNA_CELL), h = vec2(1., 0.5); vec2 uv = vec2(WITRYNA_ORG) + vec2(mod(id, WITRYNA_COLS), -floor(id / WITRYNA_COLS)) * vec2(WITRYNA_STEP) + st * c, dx = gX * c / m, dy = gY * c / m;
    float y = textureGrad(tTowarY, uv, dx, dy).r, a = 1.; vec2 q = uv * h, k = vec2(textureGrad(tTowarC, q + vec2(0., 0.5), dx * h, dy * h).r, textureGrad(tTowarC, q, dx * h, dy * h).r) - 0.50196; if (id < gLit - 0.5) { a = smoothstep(0.08, 0.92, y); y = 0.90; } else if (id < gKlej - 0.5) { a = smoothstep(0.035, 0.095, y); y = clamp((y - 0.12) / 0.88, 0., 1.); }
    vec3 g = clamp(vec3(y + 1.402 * k.y, y - 0.344136 * k.x - 0.714136 * k.y, y + 1.772 * k.x), 0., 1.); return vec4(g * (g * (g * 0.305306011 + 0.682171111) + 0.012522878), a); }
  // Ściana z towarem: zdjęcie z grupy TOWARY, 3,3 × 2,2 m; co drugie powtórzenie jest odbiciem, więc regały łączą się bez szwu.
  vec3 sTowar(vec2 p, float w){ vec3 dim = vec3(0.115, 0.105, 0.092) * (0.8 + 0.4 * sL(fract(p.y / 0.44) - 0.5, 0.04, w * 2.3)); if (uTowar <= 0.) return dim; const vec2 c = vec2(TOWAR_CELL), m = vec2(3.3, 2.2); float u = p.x / m.x, i = floor(u); u -= i; if (mod(i, 2.) > 0.5) u = 1. - u; vec2 o = vec2(TOWAR_ORG) + vec2(mod(gTw, TOWAR_COLS), -floor(gTw / TOWAR_COLS)) * vec2(TOWAR_STEP);
    return mix(dim, fotoKolor(tTowarY, tTowarC, o + vec2(u, clamp(p.y / m.y, 0.004, 0.996)) * c, vec2(w, 0.) * c / m, vec2(0., w) * c / m) * 0.95, uTowar); }
  // Sylwetka ze zdjęcia (grupa SYLWETKI, pole 0,8 × 1,82 m, zielone tło): 0–5 ludzie (0, 1, 5 sprzedawcy), 6–11 manekiny. p.x od osi, p.y od podłogi; w = krycie.
  vec4 sSylwetka(vec2 p, float id, float w){ if (uTowar <= 0.) return vec4(0.); const vec2 c = vec2(SYLW_CELL), m = vec2(0.8, 1.82); vec2 st = p / m + vec2(0.5, 0.); if (st.x < 0.01 || st.x > 0.99 || st.y < 0.005 || st.y > 0.995) return vec4(0.); vec2 o = vec2(SYLW_ORG) + vec2(mod(id, SYLW_COLS), -floor(id / SYLW_COLS)) * vec2(SYLW_STEP);
    vec3 k = fotoKolor(tTowarY, tTowarC, o + st * c, vec2(w, 0.) * c / m, vec2(0., w) * c / m); float e = max(k.r, k.b); return vec4(k.r, min(k.g, e), k.b, uTowar * (1. - smoothstep(0.06, 0.30, k.g - e))); }
  vec3 sGoods(vec2 p, float s, float w){ float row = floor(p.y / 0.40), fy = fract(p.y / 0.40), u = p.x / 0.115 + row * 3.7; float h = sH(vec2(floor(u / 5.) + s * 53., row + s * 91.)), k = clamp(w * 9., 0., 1.); vec3 c = sHue(h) * 1.1;
    float top = 0.12 + 0.45 + 0.30 * fract(h * 7.); vec3 item = mix(c, vec3(0.70), 0.5 * step(0.35, fy) * step(fy, 0.55)); item *= mix(0.55 + 0.45 * smoothstep(0., 0.15, min(fract(u), 1. - fract(u))), 0.85, clamp(w * 12., 0., 1.));
    vec3 r = fy < 0.10 ? vec3(0.52, 0.50, 0.46) : fy < top ? item : vec3(0.10, 0.095, 0.09); return mix(r, vec3(0.30, 0.26, 0.21), k); }
  vec3 sRail(vec2 p, float s, float w){ float u = p.x / 0.075, h = sH(vec2(floor(u / 4.) + s * 17., floor(p.y / 1.15))), y = mod(p.y, 1.15), len = 0.30 + 0.35 * fract(h * 9.); vec3 c = sHue(fract(h * 3.7)) * (0.75 + 0.5 * fract(floor(u) * 0.37)); return y > 1.02 && y < 1.05 ? vec3(0.35) : y < 1.0 && y > 1.0 - len ? mix(c * (0.65 + 0.35 * abs(sin(u * 3.14159))), c * 0.85, clamp(w * 14., 0., 1.)) : vec3(0.50, 0.48, 0.44); }
  uniform float uTime; float gMore = 0.; /* 1: ustawienia wysokie i ultra, wtedy obrazki na bocznych ścianach i ruch w głębi */
  // Wnętrze: ściany prostopadłościanu, potem lada albo stoły w głębi i wystawa tuż za szybą. q punkt na szybie, D kierunek w głąb, on światło w środku.
  vec3 sInside(vec2 q, vec3 D, float W, float H, float kind, float s, float w0, float on, float base){
    bool fo = gTw < 30.5; float Z = gDeep > 0. ? gDeep : 4.2 + 2.4 * fract(s * 7.7), shift = floor(s * 97.) * 0.61, T = H + 0.15, r2 = fract(s * 31.7), r3 = fract(s * 113.3); vec3 a = max(abs(D), vec3(2e-3)), wall = r2 < 0.42 ? vec3(0.62, 0.60, 0.56) : r2 < 0.60 ? vec3(0.42, 0.31, 0.22) : r2 < 0.74 ? vec3(0.16, 0.22, 0.19) : r2 < 0.86 ? vec3(0.13, 0.13, 0.14) : vec3(0.52, 0.42, 0.33), tone = kind == 1. || kind == 4. ? vec3(1.10, 0.86, 0.58) : r3 < 0.5 ? vec3(1.06, 0.96, 0.80) : vec3(0.98, 1.0, 1.02), e = vec3(0.), c;
    float tx = (D.x > 0. ? W - q.x : W + q.x) / a.x, ty = (D.y > 0. ? T - q.y : q.y) / a.y, tz = Z / a.z, t = min(tx, min(ty, tz)); vec3 p = vec3(q, 0.) + D * t; float w = w0 * (1. + t * 0.4) + 0.003;
    if (t == ty) { if (D.y > 0.) { bool dark = kind == 1. || kind == 3.; c = dark ? vec3(0.09) : vec3(0.52); vec2 g = dark || r3 > 0.6 ? vec2(1.1, 1.0) : vec2(2.4, 1.3), f = abs(fract(p.xz / g) - 0.5) * g; float m = dark || r3 > 0.6 ? 1. - smoothstep(0.07, 0.07 + w, length(f)) : sL(f.x, 0.62, w) * sL(f.y, 0.07, w); e = tone * 3.2 * m * on; }
      else { vec2 g = r3 < 0.5 ? vec2(0.16, 1.3) : vec2(0.6); c = (r3 < 0.5 ? vec3(0.32, 0.20, 0.11) : vec3(0.36, 0.35, 0.33)) * (0.85 + 0.3 * mix(0.5, sH(floor(p.xz / g) + s * 9.), 1. - clamp(w * 5., 0., 1.))); } }
    else { vec2 g = t == tz ? p.xy : vec2(p.z + 7., p.y); bool back = t == tz; c = wall;
      if (fo && g.y < 2.3 && (kind == 0. || kind == 3. || kind == 5. || back || (gDeep > 0. && kind != 2.) || (kind == 4. && r2 > 0.5))) c = sTowar(vec2(g.x + shift, g.y - 0.08), w) * (0.75 + 0.25 * smoothstep(0., 0.10, 2.3 - g.y));
      else if (kind == 0.) c = g.y < 2.2 ? sGoods(g, s, w) : wall; else if (kind == 5. || kind == 4.) c = g.y < 2.3 && (back || r2 > 0.5) ? mix(vec3(0.42, 0.30, 0.19), sGoods(g * vec2(0.55, 0.8), s, w), 0.75) : wall; else if (kind == 3.) c = g.y < 2.25 ? sRail(g, s, w) : wall;
      else if (kind == 1. && back) { c = g.y < 1.08 ? vec3(0.24, 0.14, 0.08) * (0.85 + 0.3 * step(0.93, fract(g.x / 0.5))) : g.y < 1.13 ? vec3(0.55, 0.46, 0.35) : g.y < 2.1 && fract(g.y / 0.36) > 0.12 ? mix(wall, sHue(sH(vec2(floor(g.x / 0.09), floor(g.y / 0.36) + s * 9.))), 0.75 * step(fract(g.y / 0.36), 0.72) * (1. - clamp(w * 9., 0., 1.))) : wall; }
      else { vec2 k = vec2(fract(g.x / 1.7 + s) - 0.5, (g.y - 1.65) / 1.7); if (uFoto > 0.5) { float i = floor(g.x / 1.7 + s); vec2 st = k * 1.7 / vec2(-0.66, 0.99) + 0.5; if (back && (i == 0. || i == 1.) && max(abs(st.x - 0.5), abs(st.y - 0.5)) < 0.5) { c = sFoto(st, i < 0.5 ? gF2 : gF1, vec2(0.66, 0.99)); if (i < 0.5 && gWl > -0.5 && uTowar > 0.) { vec4 wl = sWlasny(st, gWl, vec2(0.66, 0.99)); c = mix(vec3(0.80, 0.77, 0.70), wl.rgb, wl.a); } } 
          if (gMore > 0.5 && g.y < 1.02 && r2 > 0.35 && kind != 2.) c = mix(wall * 0.42, vec3(0.20, 0.13, 0.08), step(0.6, r2)) * (1. - 0.30 * sL(fract(g.x / 0.42) * 0.42 - 0.21, 0.006, w)) * (g.y > 0.97 ? 1.5 : 1.);
          if (!back && gMore > 0.5) { float u = g.x / 1.55 + s * 3., n = sH(vec2(floor(u), s * 77.)); vec2 a2 = vec2((fract(u) - 0.5) * 1.55, g.y - 1.62), hs = n < 0.5 ? vec2(0.24, 0.33) : vec2(0.36, 0.24); float e2 = max(abs(a2.x) - hs.x, abs(a2.y) - hs.y); if (n > 0.18 && e2 < 0.) c = mix(c, e2 > -0.03 ? wall * 0.35 : e2 > -0.07 ? wall * 1.08 : mix(sPoster(a2 / hs * 0.5 + 0.5, fract(n * 7.3), w), wall, 0.25), 1. - smoothstep(0.010, 0.030, w)); c *= 0.86 + 0.30 * exp(-2.2 * a2.x * a2.x) * smoothstep(0.8, 2.4, g.y); } } else if (max(abs(k.x) / 0.26, abs(k.y) / 0.24) < 1.) c = sPoster(vec2(k.x / 0.52, k.y / 0.48) + 0.5, sH(vec2(floor(g.x / 1.7 + s), s * 41.)), w); } }
    vec3 L = tone * (1.08 - 0.10 * p.z) * (0.72 + 0.28 * smoothstep(0., 2.2, p.y));
    float tm = (gDeep > 0. ? gDeep * 0.52 : 1.7 + 0.9 * r2) / a.z; if (tm < t) { vec2 g = q + D.xy * tm; float ww = w0 * (1. + tm * 0.4) + 0.004, m = 0.; vec3 k = vec3(0.);
      if (abs(g.x) < W - 0.1) { float i = floor(g.x / 1.5 + r3), u = (fract(g.x / 1.5 + r3) - 0.5) * 1.5, h = sH(vec2(i, s * 71.));
        if ((kind == 0. || kind == 5.) && gDeep == 0.) { m = step(abs(u), 0.55) * step(g.y, 1.32) * step(0.25, h); k = fo ? (g.y > 1.29 || abs(u) > 0.53 ? vec3(0.30, 0.28, 0.25) : sTowar(vec2(g.x + i * 0.7, g.y * 1.1), ww)) : sGoods(vec2(g.x, g.y + 0.02) * 1.15, s + 0.31, ww); }
        else if (kind == 1. && gDeep == 0.) { float leg = max(sL(u, 0.03, ww) * step(g.y, 0.74), sIn(g.y, 0.71, 0.75, ww) * step(abs(u), 0.42)), ch = step(abs(abs(u) - 0.52), 0.16) * step(g.y, 0.86) * step(0.42, max(g.y, step(0.13, abs(abs(u) - 0.52)))); m = max(leg, ch); k = mix(vec3(0.20, 0.12, 0.07), vec3(0.45, 0.32, 0.20), leg);
          vec2 b = g - vec2(i * 1.5 + 0.75 - r3 * 1.5, 1.98); float d = length(b * vec2(1., 1.25)); e += tone * on * (2.8 * (1. - smoothstep(0.11, 0.11 + ww, d)) + 0.035 / (d * d + 0.05)); if (abs(b.x) < 0.008 + ww * 0.5 && b.y > 0.) { m = max(m, 0.6); k = vec3(0.05); } }
        else if (kind == 3. && gDeep == 0.) { m = step(abs(u), 0.60) * step(0.3, h) * step(g.y, 1.42) * step(0.45, g.y); k = fo ? sTowar(vec2(g.x + i * 0.9, g.y - 0.42), ww) : sRail(vec2(g.x, g.y - 0.38), s + 0.7, ww); }
        else { float top = kind == 4. ? 1.25 : 1.08; m = step(g.y, top) * step(abs(g.x - W * 0.2 * (r3 - 0.5)), W * 0.62); k = g.y > top - 0.05 ? vec3(0.60, 0.56, 0.50) : fo && g.y > 0.68 && (kind == 4. || gDeep > 0.) ? sTowar(vec2(g.x * 1.5 + shift, (g.y - 0.68) * 1.5 + 0.5), ww * 1.5) : kind == 4. && g.y > 0.70 ? mix(vec3(0.55, 0.34, 0.13), vec3(0.76, 0.60, 0.36), sH(floor(vec2(g.x / 0.10, g.y / 0.16)))) * 1.25 : mix(vec3(0.34, 0.24, 0.15), vec3(0.44, 0.43, 0.41), step(0.5, r2)) * (1. - 0.30 * sL(fract(g.x / 0.62) * 0.62 - 0.31, 0.006, ww)) * (0.62 + 0.38 * smoothstep(0., 0.5, g.y)); }
        // ludzie: co kilka metrów ktoś stoi lub siedzi
        float hp = sH(vec2(i, s * 191.)); if (fo) { if (hp > (gDeep > 0. ? 0.40 : 0.62)) { bool lada = kind == 2. || kind == 4. || gDeep > 0.; float q6 = floor(fract(hp * 37.) * (lada ? 3. : 6.)); vec4 z = sSylwetka(vec2(u - (hp - 0.81) * 1.5 + 0.018 * sin(uTime * (0.5 + hp) + hp * 40.) * smoothstep(0.3, 1.6, g.y), g.y + (kind == 1. && gDeep == 0. ? 0.36 : 0.)), lada && q6 > 1.5 ? 5. : q6, ww); z.w *= lada ? step(kind == 4. ? 1.25 : 1.08, g.y) : kind == 1. ? step(0.75, g.y) : 1.; k = mix(k, z.rgb, z.w); m = max(m, z.w); } }
        else if (hp > 0.70) { float low = kind == 1. ? 0.38 : 0., x = u - (hp - 0.85) * 2.2; float body = sL(x, 0.20 - 0.05 * smoothstep(1.2, 1.45, g.y + low), ww) * step(g.y + low, 1.44) * step(kind == 1. ? 0.75 : 0., g.y) * (1. - sL(x, 0.022, ww) * step(g.y + low, 0.82)), head = 1. - smoothstep(0.10, 0.10 + ww, length(vec2(x, g.y + low - 1.60))); if (body + head > 0.01) { k = mix(k, head > body ? vec3(0.42, 0.28, 0.20) : sHue(fract(hp * 77.)) * 0.8, max(body, head)); m = max(m, max(body, head)); } } }
      if (m > 0.) { c = mix(c, k, m); e *= 1. - m * step(g.y, 1.7); L = mix(L, tone * (0.80 + 0.25 * smoothstep(0.2, 1.4, g.y)), m); } }
    /* Ktoś przechodzi w głębi lokalu: nogi i tak zasłania lada albo regał, więc wystarcza przesuwana sylwetka. */
    if (gMore > 0.5 && fo && w0 < 0.03 && gDeep == 0. && kind != 1. && fract(s * 43.7) < 0.55) { float tp = Z * 0.80 / a.z; if (tp < t && tm < t) { vec2 g = q + D.xy * tp, gm = q + D.xy * tm; float cover = kind == 2. || kind == 4. ? 1.08 : 1.32, ph = uTime * 0.11 + s * 60., x0 = W * 0.75 * sin(ph + 0.6 * sin(ph * 0.53)); if (gm.y > cover && g.y < 1.85) { vec4 z = sSylwetka(vec2((g.x - x0) * (cos(ph) > 0. ? 1. : -1.), g.y + 0.012 * sin(uTime * 5.)), 2. + floor(fract(s * 91.) * 3.), w); c = mix(c, z.rgb, z.w); e *= 1. - z.w; L = mix(L, tone * 0.72, z.w); } } }
    // Manekiny (kind 3): przygaszone ubrania, sylwetka ciemniejsza przy brzegach.
    float tf = 0.40 / a.z; if (tf < t) { vec2 g = q + D.xy * tf; float ww = w0 * 1.2 + 0.003, m = 0., y = g.y - base; vec3 k = vec3(0.), lit = vec3(0.);
      if (abs(g.x) < W - 0.05 && y > -0.02) { float n = max(1., floor(2. * W / 1.05)), u = (g.x / (2. * W) + 0.5) * n, i = floor(u), h = sH(vec2(i, s * 29.)); u = (fract(u) - 0.5) * 2. * W / n;
        if (kind == 3. && fo) { if (h > 0.30) { vec4 z = sSylwetka(vec2(u, y - 0.10), 6. + floor(fract(h * 19.) * 6.), ww); m = z.w; k = z.rgb * 1.1; } if (y < 0.12) { m = 1.; k = vec3(0.50, 0.48, 0.45); } }
        else if (kind == 3.) { float yy = y - 0.12; if (h > 0.34) { float hd = 1. - smoothstep(0.085, 0.085 + ww, length(vec2(u, yy - 1.62) * vec2(1., 0.8))), wd = yy > 1.42 ? 0.05 : yy > 0.95 ? mix(0.13, 0.21, smoothstep(0.98, 1.38, yy)) : h > 0.6 ? mix(0.30, 0.13, smoothstep(0.35, 0.95, yy)) : 0.13, bd = sL(u, wd, ww) * step(yy, 1.52) * step(h > 0.6 ? 0.35 : 0., yy); if (h <= 0.6 && yy < 0.85) bd *= 1. - sL(u, 0.02, ww); vec3 col = sHue(fract(h * 19. + step(0.95, yy) * 0.37)); col = mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 0.45) * 0.85 * (1. - 0.45 * smoothstep(0.35, 1., abs(u) / wd)); m = max(hd, bd); k = hd > 0.5 || yy > 1.42 ? vec3(0.55, 0.50, 0.45) : col; } if (y < 0.12) { m = 1.; k = vec3(0.58); } }
        else if (fo && (kind == 5. || kind == 4. || (kind == 0. && r2 > 0.45))) { float top = kind == 4. ? 0.95 : 0.75 + 0.45 * h; m = step(abs(u), 0.46) * step(y, top); k = y < 0.12 || y > top - 0.03 || abs(u) > 0.44 ? vec3(0.27, 0.25, 0.23) : sTowar(vec2(g.x * 1.25 + h * 5., (y - 0.12) * 1.25 + 0.42 * step(0.5, h)), ww * 1.25) * (0.80 + 0.35 * smoothstep(0.1, top, y)); } // niski regał tuż za szybą
        else if (kind == 5. || (kind == 0. && r2 > 0.45)) { float hh = 0.25 + 0.55 * h, v = u / 0.26, j = floor(v), hi = hh * (0.5 + 0.5 * sH(vec2(j + i * 7., s * 13.))); m = step(abs(u), 0.44) * step(y, hi); k = y < 0.16 ? vec3(0.60, 0.57, 0.52) : sHue(sH(vec2(j + i * 3., floor(y / 0.17) + s * 5.))) * 1.25 * (0.7 + 0.3 * smoothstep(0., 0.12, min(fract(v), 1. - fract(v)))); if (uFoto < 0.5 && h > 0.62 && abs(u) < 0.30 && y > 1.05 && y < 1.75) { m = 1.; k = sPoster(vec2(u / 0.6 + 0.5, (y - 1.05) / 0.70), h, ww); } }
        else if (kind == 4.) { float sh = fract(y / 0.34); m = step(y, 0.98) * step(abs(u), 0.47); k = sh < 0.10 ? vec3(0.62, 0.58, 0.50) : sh < 0.55 ? mix(vec3(0.42, 0.22, 0.08), vec3(0.78, 0.56, 0.27), sH(vec2(floor(u / 0.11) + i * 9., floor(y / 0.34) + s * 3.))) : vec3(0.); m *= step(sh, 0.55); }
        else if (kind == 1.) { float d = length((vec2(u, y - 0.62)) * vec2(1., 0.72)) + 0.16 * (kfN(vec2(u * 26. + y * 9., y * 21. - u * 13.) + i * 7.) - 0.5) + 0.07 * (kfN(vec2(u, y) * 61.) - 0.5); if (h > 0.62) { m = max(1. - smoothstep(0.24, 0.26 + ww, d), step(abs(u), 0.14) * step(y, 0.34)); k = y < 0.33 ? vec3(0.42, 0.24, 0.15) : mix(vec3(0.03, 0.07, 0.025), vec3(0.11, 0.22, 0.06), kfN(vec2(u * 38. + y * 17., y * 25. - u * 21.)) * (0.5 + 0.5 * smoothstep(0.35, 0.85, y))); } }
        else if (uFoto < 0.5 && h > 0.55 && abs(u) < 0.33 && y > 0.75 && y < 1.72) { m = 1.; k = sPoster(vec2(u / 0.66 + 0.5, (y - 0.75) / 0.97), h, ww); }
        // Jedno zdjęcie na wystawie: plansza na stojaku, u części sklepów podświetlana.
        if (uFoto > 0.5 && gDeep == 0. && fract(s * 23.3) < 0.72 && i == floor(fract(s * 41.3) * n)) { float hp = kind == 3. ? 1.42 : kind == 1. || kind == 4. ? 0.80 : 1.12; vec2 d = vec2(hp / 1.5, hp), st = vec2(0.5 - u / d.x, (y - (kind == 3. ? 0.22 : kind == 4. ? 1.02 : 0.66)) / d.y), o = abs(st - 0.5) * d - d * 0.5;
          if (max(o.x, o.y) < 0.018) { bool rim = max(o.x, o.y) > 0.; m = 1.; gPl = 1.; k = rim ? vec3(0.42) : sFoto(st, gF1, d); if (!rim && fract(s * 71.7) < 0.55) lit = k * mix(0.34, 0.42, uLamps); } } }
      if (m > 0.) { c = mix(c, k, m); e = e * (1. - m) + lit; L = mix(L, tone * 1.25, m); } }
    return c * L * on + e;
  }`;

// Siatka zdjęć branż w atlasie: kolumny, lewy dół pierwszego pola, krok i rozmiar pola (uv).
const grid = (text, key, g = { x: 0, y: 0, w: 1, h: 1, dx: 1, dy: 1, cols: 1 }, A = ATLAS, uv2 = (a, b) => `${(a / A.w).toFixed(7)}, ${(b / A.h).toFixed(7)}`) => text.replaceAll(`${key}_CELL`, uv2(g.w, g.h)).replaceAll(`${key}_ORG`, uv2(g.x, A.h - g.y - g.h)).replaceAll(`${key}_STEP`, uv2(g.dx, g.dy)).replaceAll(`${key}_COLS`, `${g.cols}.`), PLAKATY_POLE = { ...POLE, y: PLAKATY_ATLAS.y + POLE.y }, SHOP_FOTO = grid(grid(grid(grid(grid(SHOP, 'FOTO', GRID.BRANZE), 'KARTKA', GRID.KARTKI), 'TOWAR', GRID.TOWARY, TOWAR_ATLAS), 'SYLW', GRID.SYLWETKI, TOWAR_ATLAS), 'WITRYNA', PLAKATY_POLE, TOWAR_ATLAS).replaceAll('WITRYNA_LIT', `${NAPISOW}.`).replaceAll('WITRYNA_KLEJ', `${NAKLEJEK}.`);
export { SHOP_FOTO as WNETRZE_GLSL }; // wnętrza lokali dla przejść podziemnych (underground/witryny.js)
// Tylko witryny na ulicy: przejścia podziemne nie mają atlasu napisów.
const DRUK_GLSL = `
  /* Drobny druk (naklejki w atlasie napisów): at = metry od środka naklejki, m = jej wymiary, px = [lewy, dolny, szerokość, wysokość] w pikselach pasa. Wynik: maska farby. */
  uniform vec2 uDruk;
  float sDruk(vec2 at, vec2 m, vec4 px){ vec2 st = vec2(-at.x, at.y) / m + 0.5; if (st.x < 0. || st.x > 1. || st.y < 0. || st.y > 1.) return 0.; vec2 k = px.zw * uDruk; /* x witryny rośnie w lewo, patrząc z ulicy */ return textureGrad(tText, (px.xy + st * px.zw) * uDruk, gX * k / m, gY * k / m).r; }
  float sPole(vec2 at, vec2 m, float w){ vec2 d = abs(at) - m * 0.5; return smoothstep(w, -w, max(d.x, d.y)); }`;
let shared;
function shopMaterial() {
  if (shared) return shared;
  const m = shared = bindGlass(new THREE.MeshLambertMaterial({ vertexColors: true, alphaToCoverage: true }));
  m.defines = { KW_NAD_ZIEMIA: 1 }; // bez map podziemi: na WebGL shader może mieć najwyżej 16 tekstur
  m.onBeforeCompile = (sh) => {
    glassUniforms(sh); Object.assign(sh.uniforms, texUniforms, maleUniforms, fotoUniforms, szyldUniforms, { tText: { value: atlas.t }, uLamps: worldUniforms.uLamps, uTime: worldUniforms.uTime, uDruk: { value: new THREE.Vector2(1 / (COLS * CW), 1 / (atlas.all * CH)) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; attribute vec4 aA, aB; varying vec4 vA; flat varying vec4 vB; varying vec3 vP, vNw;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvA = aA; vB = aB; vNw = normal;
        if ((aA.w > 4.5 && aA.w < 5.5 || aA.w > 1.5 && aA.w < 2.5 || aA.w > 7.5) && aA.z != 0.) { // markiza: podmuchy idą ulicą, a płótno drga szybciej niż one
          float g = dot(position.xz, vec2(0.21, 0.17)), gust = 0.35 + 0.65 * smoothstep(-0.2, 1., sin(uTime * 0.43 + g) * sin(uTime * 0.19 + g * 0.6 + 2.)), w = sin(uTime * 3.1 + dot(position.xz, vec2(2.3, 2.9))) + 0.5 * sin(uTime * 5.7 + dot(position.xz, vec2(5.1, 4.3)));
          transformed += normal * aA.z * gust * (w * 0.017 + 0.020); }
        vP = transformed;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vA; flat varying vec4 vB; varying vec3 vP, vNw; uniform sampler2D tText; uniform float uLamps, uNight; uniform vec3 uSkyTop, uSkyLow;
      ${NOISE} ${TEX_GLSL} ${MALE_GLSL} ${FOTO_GLSL} ${SZYLD_GLSL} ${CLOTH_GLSL}`)
      .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${GLASS_GLSL}\n${SHOP_FOTO}\n${DRUK_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        int code = int(vA.w + 0.5); float glassy = 0., extra = 0., alpha = 1., sdS = 0.5; vec3 inner = vec3(0.), sN = normalize(vNw), sV = normalize(vP - cameraPosition); vec2 sCell = vec2(0.5); bool sFlat = code == 7; if (sFlat) code = 1;
        vec2 sw = fwidth(vA.xy); gX = dFdx(vA.xy); gY = dFdy(vA.xy); gF1 = floor(vA.z + 0.5); gF3 = floor(gF1 / 131072.); gF1 -= 131072. * gF3; gF2 = floor(gF1 / 128.); gF1 -= 128. * gF2; if (gF2 > 895.5) gF2 -= 896.; else { gWl = gF2; gF2 = gF1; } // pochodne muszą być liczone poza gałęzią
        // Farba i drewno listew, portali i ram: położenie na powierzchni w metrach i jedna tekstura; brązowe części to drewno, reszta malowany metal.
        vec2 mQ = abs(sN.y) > 0.98 ? vP.xz : vec2(dot(vP.xz, vec2(-sN.z, sN.x) / max(length(sN.xz), 0.1)), vP.y * (abs(sN.y) < 0.3 ? 1. : 2.6)), mX = dFdx(mQ), mY = dFdy(mQ); float mPx = max(length(mX), length(mY)), mOn = texOn() * maleOn() * (1. - smoothstep(0.03, 0.12, mPx));
        if (mOn > 0. && code != 4 && code != 5 && code != 6 && code != 8) { bool brown = diffuseColor.r > diffuseColor.g * 1.2 && diffuseColor.g > diffuseColor.b * 1.12 && diffuseColor.r < 0.45; diffuseColor.rgb *= mix(1., brown ? maleAt(${MALE.drewno}, mQ, vec2(0.), mX, mY).x : maleAt(${MALE['metal-malowany']}, mQ, vec2(0.), mX, mY).x, (brown ? 1.4 : 1.2) * mOn); }
        if (code == 1) {
          float W = vB.x, H = vB.y, dx = vB.z, pk = vB.w, lay = mod(pk, 8.), kind = mod(floor(pk / 8.), 8.), dbl = mod(floor(pk / 64.), 2.), s = mod(floor(pk / 128.), 4096.) / 4096.; gTw = floor(pk / 524288.); sdS = s;
          vec3 D = vec3(dot(sV, vec3(-sN.z, 0., sN.x)), sV.y, max(-dot(sV, sN), 0.04)), fr = diffuseColor.rgb; vec2 p = vA.xy; float w = max(sw.x, sw.y), dw = dbl > 0.5 ? 0.86 : 0.48, R = sFlat ? 0.001 : 0.15, open = 1.; bool side = false;
          float zone = dw + 0.14; if (lay == 2. && abs(p.x - dx) < zone && p.y < 2.5) { R = 0.85; float tx = ((D.x > 0. ? zone : -zone) - (p.x - dx)) / (abs(D.x) < 1e-3 ? (D.x > 0. ? 1e-3 : -1e-3) : D.x); /* drzwi cofnięte w głąb: boki wnęki, sufit i próg */
            if (tx < R / D.z) { side = true; vec3 h = vec3(p, 0.) + D * tx; diffuseColor.rgb = h.y < 0. ? vec3(0.30, 0.29, 0.27) : fr * (h.y < 0.5 ? 0.75 : 0.5) * (1. - 0.45 * h.z); if (h.y > 0.5 && h.y < 2.3) { inner = vec3(0.16, 0.14, 0.11) * mix(0.5, 2.4, uLamps); glassy = 0.7; } }
            else if (p.y + D.y * R / D.z > 2.5) { side = true; diffuseColor.rgb = vec3(0.55); extra = 1.4 * uLamps * (1. - smoothstep(0.05, 0.10, length(vec2(p.x - dx + D.x * (2.5 - p.y) / max(D.y, 1e-3), D.z * (2.5 - p.y) / max(D.y, 1e-3) - 0.45)))); } }
          vec2 q = p + D.xy * R / D.z;
          if (!side && (abs(q.x) > W || q.y > H || q.y < 0.)) { diffuseColor.rgb = q.y < 0. ? vec3(0.34, 0.33, 0.31) : fr * mix(1.05, 0.60, smoothstep(0., 1., q.y > H ? (q.y - H) / max(q.y - p.y, 1e-3) : 0.5)); side = true; }
          if (!side) {
            float d = abs(q.x - dx), rs = lay == 0. ? 0.10 : lay == 1. ? 0.48 : lay == 2. ? 0.42 : lay == 3. ? 0.22 : lay == 4. ? 0.75 : 0.10, dt = min(2.28, H - 0.12), hw = lay == 3. || lay == 0. ? 0.022 : 0.036, pw = lay == 0. ? 2.3 : lay == 1. ? 1.15 : lay == 2. ? 1.7 : lay == 3. ? 1.45 : lay == 4. ? 0.95 : 3.2;
            float l0 = -W, l1 = dx - dw, r0 = dx + dw, r1 = W, inD = step(d, dw), a0 = q.x < dx ? l0 : r0, len = max(q.x < dx ? l1 - l0 : r1 - r0, 0.05), n = max(1., floor(len / pw + 0.5)), k = (q.x - a0) / len * n, id = floor(k) + (q.x < dx ? 0. : 40.), f = fract(k) * len / n;
            float bar = max(sL(W - abs(q.x), hw * 1.6, w), sL(H - q.y, hw * 1.6, w)); bar = max(bar, sL(d - dw, hw, w)); if (inD < 0.5) bar = max(bar, max(sL(min(f, len / n - f), hw * 0.7, w), 1. - smoothstep(rs - w * 0.5, rs + w * 0.5, q.y)));
            float tr = H > 2.7 ? H - 0.55 : 9.; if (lay == 1. || lay == 3. || lay == 4.) bar = max(bar, sL(q.y - max(tr, dt), hw * 0.8, w)); else if (inD > 0.5) bar = max(bar, sL(q.y - dt, hw, w));
            float steel = 0.; if (inD > 0.5 && q.y < dt) { bar = max(bar, max(sL(d - dw + 0.05, 0.035, w), max(1. - smoothstep(0.09, 0.09 + w, q.y), dbl > 0.5 ? sL(q.x - dx, 0.035, w) : 0.))); steel = (dbl > 0.5 ? sL(d - 0.11, 0.014, w) : sL(q.x - dx - dw + 0.14, 0.014, w)) * sIn(q.y, 0.75, 1.5, w); }
            vec3 wood = fr; if (q.y < rs && inD < 0.5) { vec2 m = vec2(min(f, len / n - f), min(q.y, rs - q.y)); wood *= 1. - 0.35 * sL(min(m.x, m.y) - 0.09, 0.008, w) * step(0.3, rs); }
            // zamknięte rolety i kraty: za dnia pojedyncze lokale, wieczorem połowa sklepów i usług
            float late = step(0.62, fract(s * 53.)) * step(0.5, uLamps) * step(0.5, abs(kind - 1.)), shut = step(0.965, fract(s * 19.)), grid = max(late, step(0.92, fract(s * 53.)) * step(abs(kind - 2.), 0.1));
            float on = mix(0.36, kind == 1. ? 1.0 : 1.1, uLamps) * mix(1., 0.30, late);
            gMore = step(1.5, uTex); inner = sInside(q, D, W, H, kind, s, w, on, inD > 0.5 ? -9. : rs);
            bool plakat = false;
            if (inD < 0.5) { float hv = sH(vec2(id, s * 311.)); // folia i plakaty na szybie
              if (kind == 2. && fract(s * 97.) > 0.45) inner = mix(inner, vec3(0.42, 0.44, 0.44) * mix(0.8, 1.2, uLamps), 0.78 * (1. - gPl) * sIn(q.y, max(rs, 0.7), 1.62, w));
              else if (uFoto < 0.5 && kind != 1. && kind != 3. && hv > 0.80 && q.y < 2.05 && q.y > rs + 0.05) { vec2 g = vec2(f / (len / n), (q.y - rs) / (2.05 - rs)); inner = mix(inner, sPoster(g, fract(hv * 9.), w) * mix(0.62, 0.95, uLamps), 0.94); }
              // Drugie zdjęcie na szybie: jeden plakat w jednej kwaterze, co drugi lokal.
              float tx = (fract(s * 67.1) * 2. - 1.) * (W - 0.5), pw2 = len / n, c0 = a0 + floor(k) * pw2; plakat = uFoto > 0.5 && gWl < -0.5 && !(gF1 == gF2 && fract(s * 23.3) < 0.72) && fract(s * 83.9) < (kind == 1. ? 0.34 : 0.56) && tx >= c0 && tx < c0 + pw2; if (plakat) { vec2 m = vec2(1., 1.5) * min((kind == 1. ? 0.80 : 1.38) / 1.5, pw2 - 0.14), st = vec2(0.5 - (q.x - c0 - pw2 * 0.5) / m.x, (q.y - max(rs + 0.08, 1.42 - m.y * 0.5)) / m.y);
                if (max(abs(st.x - 0.5), abs(st.y - 0.5)) < 0.5) { // folia z pęcherzami, przez którą trochę widać wnętrze, albo papier; stare egzemplarze są wyblakłe
                  float old = fract(s * 47.3), foil = step(old, 0.45); vec3 ad = sFoto(st, gF2, m); ad = mix(ad, vec3(dot(ad, vec3(0.3, 0.59, 0.11))) * vec3(0.94, 1.02, 1.10) + 0.04, 0.55 * smoothstep(0.6, 1., old)) * (0.90 + 0.16 * kfN(st * vec2(5., 9.) + s * 90.)); vec2 em = min(st, 1. - st) * m; ad *= 1. - 0.25 * (1. - smoothstep(0., 0.012 + w, min(em.x, em.y))) * (1. - foil); inner = mix(inner, ad * mix(0.62, 0.80, uLamps), mix(0.98, 0.86, foil)); } }
              // Zwykły lokal: jego jedyny w mieście plakat albo naklejka, w kwaterze wybranej przez ownSeed().
              if (gWl > -0.5 && uTowar > 0. && tx >= c0 && tx < c0 + pw2) { plakat = true; vec2 m = vec2(1., 1.5) * min((kind == 1. ? 0.78 : 1.0) * (0.74 + 0.26 * fract(s * 131.7)), pw2 - 0.10), st = vec2(0.5 - (q.x - c0 - pw2 * 0.5) / m.x, (q.y - max(rs + 0.06, 1.48 - m.y * 0.5)) / m.y);
                if (max(abs(st.x - 0.5), abs(st.y - 0.5)) < 0.5) { vec4 ad = sWlasny(st, gWl, m); ad.rgb *= 0.95 + 0.08 * kfN(st * vec2(5., 9.) + s * 90.); if (gWl > gKlej - 0.5) { vec2 em = min(st, 1. - st) * m; ad.rgb *= 1. - 0.25 * (1. - smoothstep(0., 0.010 + w, min(em.x, em.y))); } inner = mix(inner, ad.rgb * mix(0.66, gWl < gLit - 0.5 ? mix(0.11, 0.55, late) : 0.84, uLamps), ad.a * 0.985 * uTowar); /* nocą folia jest ciemna na tle oświetlonego wnętrza */ } } }
            float card = sIn(q.x - dx - dw, 0.14, 0.34, w) * sIn(q.y, 1.38, 1.66, w); if (uFoto < 0.5 || gF3 > 62.5) inner = mix(inner, vec3(0.62) * mix(0.8, 1., uLamps), card * (0.75 + 0.25 * step(0.4, fract(q.y / 0.045))));
            else { float tl = (fract(s * 37.7) - 0.5) * 0.16; vec2 kd = vec2(0.24, 0.336), kc = q - (inD > 0.5 ? vec2(dx + (dbl > 0.5 ? 0.42 : 0.02), 1.52) : vec2(dx + dw + 0.24, 1.50)); kc = vec2(kc.x + kc.y * tl, kc.y - kc.x * tl); if (!plakat && max(abs(kc.x) - kd.x * 0.5, abs(kc.y) - kd.y * 0.5) < 0. && (inD > 0.5) == (fract(s * 59.3) < 0.55)) inner = sKartka(vec2(0.5 - kc.x / kd.x, 0.5 + kc.y / kd.y), gF3, kd) * mix(0.60, 0.85, uLamps); }
            float dirt = 0.;
            bool blisko = w < 0.030 && uTex > 1.5; /* tylko ustawienia wysokie i ultra */
            if (blisko) { /* z bliska: klamka z szyldem i zamkiem, napisy na drzwiach, godziny otwarcia, naklejki, kurz i ślady dłoni */
              float leaf = dbl > 0.5 ? (q.x < dx ? -1. : 1.) : 1., h1 = fract(s * 131.7), h2 = fract(s * 211.3), h3 = fract(s * 307.9), lum = mix(0.62, 0.90, uLamps); vec2 dc = vec2(dbl > 0.5 ? (q.x - dx) * leaf - 0.43 : q.x - dx, q.y);
              if (inD > 0.5 && w < 0.018) {
                float push = sDruk(vec2(dc.x + (dbl > 0.5 ? 0.10 * leaf : 0.12), q.y - 1.22), vec2(0.17, 0.064), h1 < 0.5 ? vec4(NAKL_PCHAC) : vec4(NAKL_CIAGNAC)); if (leaf > 0.) inner = mix(inner, h2 < 0.5 ? vec3(0.80) * lum : vec3(0.05), push);
                if (h2 < 0.75 && leaf > 0.) { vec2 c2 = vec2(q.x - dx - (dbl > 0.5 ? 0.45 : -0.05), q.y - 0.96); float i4 = floor((0.13 - c2.x) / 0.065), pic = sDruk(c2, vec2(0.26, 0.0645), vec4(NAKL_KARTY)); inner = mix(inner, (i4 < 1. ? vec3(0.10, 0.20, 0.45) : i4 < 2. ? vec3(0.55, 0.12, 0.08) : i4 < 3. ? vec3(0.70, 0.66, 0.56) : vec3(0.08, 0.32, 0.22)) * lum, pic); }
                if (h3 < 0.6 && leaf < 0.5 || (dbl < 0.5 && h3 < 0.4)) inner = mix(inner, vec3(0.55, 0.06, 0.05) * lum, sDruk(vec2(dc.x, q.y - (dbl > 0.5 ? 1.02 : 0.80)), vec2(0.26, 0.0645), vec4(NAKL_IKONY)));
                if (h1 > 0.35 && fract(s * 53.) < 0.62 && kind != 4. && (dbl < 0.5 || leaf < 0.) && !(fract(s * 59.3) < 0.55 && dbl < 0.5)) { vec2 c3 = vec2(dc.x, q.y - 1.72); c3 = vec2(c3.x + c3.y * 0.05, c3.y - c3.x * 0.05); float pl = sPole(c3, vec2(0.32, 0.105), w); inner = mix(inner, h2 < 0.5 ? vec3(0.62, 0.09, 0.07) * lum : vec3(0.06, 0.24, 0.13) * lum, pl); inner = mix(inner, vec3(0.88) * lum, sDruk(c3, vec2(0.32, 0.105), vec4(NAKL_OTWARTE))); inner *= 1. - 0.7 * step(abs(abs(c3.x) - (c3.y - 0.05) * -0.6 - 0.13), 0.002 + w * 0.5) * sIn(c3.y, 0.052, 0.20, w); }
                dirt += 0.10 * smoothstep(0.30, 0., length((q - vec2(dbl > 0.5 ? dx : dx + dw - 0.14, 1.12)) * vec2(1., 0.7))) * smoothstep(0.35, 0.75, kfN(q * 23. + s * 9.)); }
              float side0 = dx - dw - 0.24 - 0.10 * h1, hx = side0 - 0.16 > -W ? side0 : dx + dw + 0.24 + 0.10 * h1; bool other = side0 - 0.16 > -W; if (inD < 0.5 && !plakat && (other || fract(s * 59.3) < 0.55) && hx + 0.16 < W) { vec2 c4 = vec2(q.x - hx, q.y - 1.50), m4 = vec2(0.22, 0.317); float pl = sPole(c4, m4, w), ink = sDruk(c4, m4, vec4(floor(h3 * 4.) * 200., 0., 200., 288.)); vec3 bgc = h2 < 0.35 ? vec3(0.80, 0.79, 0.75) : h2 < 0.6 ? vec3(0.045, 0.05, 0.055) : inner; inner = mix(inner, bgc * (h2 < 0.35 ? lum : 1.), pl * (h2 < 0.6 ? 0.96 : 0.)); inner = mix(inner, h2 < 0.35 ? vec3(0.06, 0.07, 0.10) : vec3(0.82) * lum, ink);
                if (kind == 1. && h1 < 0.6) { vec2 c5 = vec2(q.x - hx, q.y - 1.13); inner = mix(inner, vec3(0.035, 0.05, 0.04), sPole(c5, m4, w)); inner = mix(inner, vec3(0.80, 0.77, 0.66) * lum, sDruk(c5, m4, vec4(800., 0., 200., 288.))); } }
              if (inD < 0.5 && !plakat && kind != 1. && h2 > 0.88) { vec2 c6 = vec2(q.x - (W - 0.32), q.y - 1.36); c6 = vec2(c6.x - c6.y * 0.03, c6.y + c6.x * 0.03); if (W - 0.32 > dx + dw + 0.5) { inner = mix(inner, vec3(0.78, 0.77, 0.73) * lum, sPole(c6, vec2(0.21, 0.28), w)); inner = mix(inner, vec3(0.08, 0.08, 0.12), sDruk(c6, vec2(0.21, 0.28), vec4(NAKL_PRACA))); } }
              dirt += 0.13 * exp(-max(q.y - rs, 0.) * 7.) * (0.5 + kfN(q * vec2(7., 3.) + s * 5.)) + 0.05 * smoothstep(0.45, 0.9, kfN(vec2(q.x * 6.3, q.y * 1.1 + s * 40.))) * smoothstep(0.35, 0.7, kfN(q * 1.3 + s * 17.)); }
            if (uTex > 1.5 && inD < 0.5 && (kind == 3. || kind == 5.) && fract(s * 173.3 + a0 * 3.7) < 0.17 && (gWl > -0.5 ? ((fract(s * 67.1) * 2. - 1.) * (W - 0.5) < dx) != (q.x < dx) : gF1 != gF2) && len > 1.2) { vec2 c7 = vec2(q.x - a0 - len * 0.5, q.y - min(H - 0.75, 2.02)), m7 = vec2(1.02, 0.23) * min(1.5, len / 1.3); inner = mix(inner, vec3(0.66, 0.05, 0.05) * mix(0.75, 1.1, uLamps), sDruk(c7, m7, vec4(NAKL_SALE)) * 0.95); } /* litery wycięte z folii */
            float mesh = grid * max(sL(fract(q.x / 0.11) * 0.11 - 0.055, 0.005, w), sL(fract(q.y / 0.11) * 0.11 - 0.055, 0.005, w)) * (1. - clamp(w * 7., 0., 0.75)); bar = clamp(bar, 0., 1.); wood = mix(wood, vec3(0.62, 0.62, 0.60), steel); bar = max(bar, steel); wood = mix(wood, vec3(0.34), mesh * (1. - bar)); bar = max(bar, mesh);
            if (shut > 0.5 || (late > 0.5 && fract(s * 61.) > 0.55)) { float rib = abs(fract(q.y / 0.09) - 0.5); wood = mix(vec3(0.40, 0.41, 0.41), vec3(0.24, 0.25, 0.26), step(0.5, fract(s * 71.))) * (0.78 + 0.34 * mix(smoothstep(0., 0.5, rib), 0.6, clamp(w * 12., 0., 1.))) * (0.88 + 0.2 * nFbm(vec2(q.x * 1.3, q.y * 0.6) + s * 40.)); bar = 1.; }
            if (blisko && inD > 0.5 && q.y < dt && lay == 2.) { vec2 k2 = vec2(abs(q.x - dx - (dbl > 0.5 ? 0. : dw - 0.09)), q.y - 1.05); float szyld = sPole(k2 - vec2(dbl > 0.5 ? 0.045 : 0., 0.), vec2(0.045, 0.23), w), lever = sPole(k2 - vec2(dbl > 0.5 ? 0.11 : 0.05, 0.05), vec2(0.13, 0.020), w), key = smoothstep(0.009 + w, 0.009, length(k2 - vec2(dbl > 0.5 ? 0.045 : 0., -0.06))); float kl = max(szyld, lever); wood = mix(wood, vec3(0.46, 0.38, 0.22) * (0.75 + 0.5 * smoothstep(0.03, 0.07, k2.y)), kl); wood = mix(wood, vec3(0.03), key); bar = max(bar, kl); } /* klamka z mosiężnym szyldem */
            if (inD > 0.5 && q.y < 0.035) { wood = vec3(0.42, 0.42, 0.40) * (0.75 + 0.35 * step(0.5, fract(q.y / 0.009))); bar = 1.; } /* próg z ryflowanej blachy */
            inner = mix(inner, vec3(0.42, 0.40, 0.36) * mix(1. - 0.75 * uNight, 0.55, uLamps) * 0.6, clamp(dirt, 0., 0.35));
            diffuseColor.rgb = wood; glassy = 1. - bar; sCell = vec2(fract(k), fract(q.y / H));
            inner *= mix(1., 0.62, smoothstep(H - 0.5, H, q.y) * (1. - uLamps));
          }
          diffuseColor.rgb *= 1. - 0.35 * smoothstep(0.35, 0., H - p.y) * (1. - glassy);
        } else if (code == 2 || code == 3) {
          float ink = texture2D(tText, vA.xy).r, iw = clamp(fwidth(ink) * 0.8, 0.04, 0.5); ink = mix(smoothstep(0.5 - iw, 0.5 + iw, ink), ink, smoothstep(0.3, 0.5, iw));
          if (code == 2) { vec3 fg = vec3(mod(floor(vB.y / 65536.), 256.), mod(floor(vB.y / 256.), 256.), mod(vB.y, 256.)) / 255.; fg *= fg; diffuseColor.rgb = mix(diffuseColor.rgb, fg, ink); extra = uLamps * mix(vB.z, vB.x, ink); } else { alpha = ink; extra = uLamps * vB.x; }
          if (alpha < 0.02) discard;
        } else if (code == 6) { if (uFoto > 0.5) diffuseColor.rgb = fotoTex(vA.xy, gX, gY); extra = uLamps * vB.x; }
        else if (code == 8) { if (uSzyld < 0.5) { if (vB.y > 0.5) discard; } else { vec2 ms = szyldMaska(vA.xy, gX, gY);
            if (vB.y > 0.5) { float iw = clamp(fwidth(ms.x) * 0.7, 0.06, 0.5); alpha = mix(smoothstep(0.5 - iw, 0.5 + iw, ms.x), ms.x, smoothstep(0.3, 0.5, iw)); if (alpha < 0.02) discard; }
            if (vB.y < 1.5) diffuseColor.rgb = max(szyldKolor(vA.xy, gX, gY), vec3(0.012)); extra = uLamps * (vB.x * ms.y + vB.z); } }
        else if (code == 4) extra = 0.25 + uLamps * vB.x;
        else if (code == 0) extra = uLamps * vB.x;
        else if (code == 5) { float v = vA.x, wv = sw.x; diffuseColor.rgb = mix(diffuseColor.rgb, vB.rgb, mix(smoothstep(0.5 - wv, 0.5 + wv, abs(fract(v) - 0.5) * 2.), 0.5, smoothstep(0.3, 1., wv))); extra = 0.10 * uLamps; // płótno markizy: splot, plamy, zwisy między prętami i falująca frędzla
          { vec2 q = mQ; float px = mPx; if (mOn > 0.) diffuseColor.rgb *= mix(1., maleAt(${MALE.plotno}, q, vec2(0.), mX, mY).x, 1.2 * mOn); diffuseColor.rgb *= 0.92 * plotno(q, fract(dot(vB.rgb, vec3(17.3, 5.1, 9.7))), min(px, 0.2)); vec3 T = vec3(-sN.z, 0., sN.x); kwBump = T * (abs(sN.y) < 0.3 ? 0.14 * cos(v * 6.2832) + 0.06 * cos(v * 2.1 + 1.) : 0.04 * cos(v * 3.1416)) * (1. - smoothstep(0.02, 0.10, px)); } }
        diffuseColor.a = 1.;`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>${clothThrough('code == 5 && sN.y < -0.2')}`)
      .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * extra; if (extra > 0. && code != 1 && code != 4) outgoingLight = fotoCap(outgoingLight, uLamps);
        if (glassy > 0.004) { outgoingLight = mix(outgoingLight, inner, glassy); float sDet = 1. - smoothstep(0.1, 0.5, max(sw.x, sw.y)); vec2 at = vec2(dot(vP.xz, vec2(-sN.z, sN.x)), vP.y);
          outgoingLight = gReflect(outgoingLight, vP, sN, gBend(sN, sCell, at, sdS, 0.006, sDet, sDet), glassy, vec4(0.96, 0.98, 1., 0.10), length(fwidth(sV)) * 0.7, kwLit, sDet); }
        diffuseColor.a = alpha;
        #include <opaque_fragment>`);
  };
  const before = m.onBeforeCompile; m.onBeforeCompile = (sh) => { before(sh); for (const [k, v] of Object.entries(NAKL)) sh.fragmentShader = sh.fragmentShader.replaceAll(`NAKL_${k.toUpperCase()}`, v.map((n) => `${n}.`).join(', ')); };
  return m;
}

// Bufor siatki lokali. Punkt (u, y, o): wzdłuż ściany od środka lokalu, wysokość, wysunięcie przed ścianę.
class Mesh {
  constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.b = []; this.i = []; }
  at(s) { this.s = s; this.cx = Math.cos(s.a); this.cz = Math.sin(s.a); }
  quad(q, n, col, code, uv, b = [0, 0, 0, 0], cols, id = 0) {
    const k = this.p.length / 3, { cx, cz, s } = this;
    q.forEach(([u, y, o], i) => { const c = cols?.[i] ?? col; this.p.push(s.x + cx * u + cz * (o + s.off), y, s.z + cz * u - cx * (o + s.off)); this.n.push(cx * n[0] + cz * n[2], n[1], cz * n[0] - cx * n[2]); this.c.push(c.r, c.g, c.b); this.a.push(uv ? uv[i][0] : 0, uv ? uv[i][1] : 0, id, code); this.b.push(...b); });
    this.i.push(k, k + 2, k + 1, k, k + 3, k + 2); // (u, y, o) jest układem lewoskrętnym
  }
  // Płótno: siatka nu × nv z gładkimi normalnymi, dwustronna. pt(k, t) → [u, y, o]; k i t od 0 do 1; id = jak mocno rusza się na wietrze (ujemne od spodu, bo tam normalna patrzy w drugą stronę).
  sheet(nu, nv, pt, col, code, uv, b, sway) {
    const { cx, cz, s } = this, e = 1e-3, sub = (p, q) => p.map((x, i) => x - q[i]), at = (k, t) => pt(k, t);
    for (const f of [1, -1]) { const k0 = this.p.length / 3, c = f > 0 ? col : col.clone().multiplyScalar(0.7), B = f > 0 ? b : b.map((x) => x * 0.7);
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = i / nu, t = j / nv, [u, y, o] = at(k, t), U = sub(at(Math.min(1, k + e), t), at(Math.max(0, k - e), t)), T = sub(at(k, Math.min(1, t + e)), at(k, Math.max(0, t - e))), n = [U[1] * T[2] - U[2] * T[1], U[2] * T[0] - U[0] * T[2], U[0] * T[1] - U[1] * T[0]], l = -f / Math.hypot(...n), [a, h, g] = n.map((x) => x * l), q = uv(k, t); this.p.push(s.x + cx * u + cz * (o + s.off), y, s.z + cz * u - cx * (o + s.off)); this.n.push(cx * a + cz * g, h, cz * a - cx * g); this.c.push(c.r, c.g, c.b); this.a.push(q[0], q[1], f * sway(k, t), code); this.b.push(...B); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = k0 + j * (nu + 1) + i, d = a + nu + 1; if (f > 0) this.i.push(a, a + 1, d, a + 1, d + 1, d); else this.i.push(a, d, a + 1, a + 1, d, d + 1); } }
  }
  // front: [lewy dół, lewa góra, prawa góra, prawy dół], patrząc z ulicy; u rośnie w prawo przeciwnie do widza, dlatego kolejność z u malejącym
  front(u0, u1, y0, y1, o, col, code = 0, uv = null, b, id) { this.quad([[u1, y0, o], [u1, y1, o], [u0, y1, o], [u0, y0, o]], [0, 0, 1], col, code, uv, b, undefined, id); }
  box(u0, u1, y0, y1, o0, o1, col, b, code = 0) {
    this.front(u0, u1, y0, y1, o1, col, code, null, b); const dn = col.clone().multiplyScalar(0.8);
    this.quad([[u1, y0, o0], [u1, y1, o0], [u1, y1, o1], [u1, y0, o1]], [1, 0, 0], col, code, null, b); this.quad([[u0, y0, o1], [u0, y1, o1], [u0, y1, o0], [u0, y0, o0]], [-1, 0, 0], col, code, null, b);
    this.quad([[u1, y1, o1], [u1, y1, o0], [u0, y1, o0], [u0, y1, o1]], [0, 1, 0], col, code, null, b); if (y0 > 0.05) this.quad([[u0, y0, o1], [u0, y0, o0], [u1, y0, o0], [u1, y0, o1]], [0, -1, 0], dn, code, null, b);
  }
  // napis z atlasu na prostokącie; flip – druga strona semafora
  text(u0, u1, y0, y1, o, col, [a, b, c, d], code, B, id) { this.front(u0, u1, y0, y1, o, col, code, [[a, b], [a, d], [c, d], [c, b]], B, id); }
  build(name, at, shadow) {
    if (!this.i.length) return null; const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
    g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new F(this.n, 3)); g.setAttribute('color', new F(this.c, 3)); g.setAttribute('aA', new F(this.a, 4)); g.setAttribute('aB', new F(this.b, 4)); g.setIndex(this.i); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, shopMaterial()); m.name = name; m.receiveShadow = true; m.castShadow = shadow; m.boundingSphere = g.boundingSphere; m.userData.lod = { at, near: g, far: null }; return m;
  }
}

const C = (h) => new THREE.Color(h), pack = (c) => { const v = [c.r, c.g, c.b].map((x) => Math.round(Math.sqrt(Math.max(0, Math.min(1, x))) * 255)); return v[0] * 65536 + v[1] * 256 + v[2]; };
const frac = (v) => v - Math.floor(v), tame = (c, s = 0.8, l = 1) => { const h = {}; c.getHSL(h, THREE.SRGBColorSpace); return new THREE.Color().setHSL(h.h, h.s * s, h.l * l, THREE.SRGBColorSpace); };
const TINT = LOOK.map((l) => l.map((c) => C(c))), FRAMES = ['#26282a', '#2f3133', '#3a3c3d', '#8b8f91', '#c9cac7', '#3b2a20', '#1f2a26'].map(C), CLOTH = ['#7d2f2c', '#2f5346', '#2b3f5c', '#8f6137', '#3f4345', '#b9ae97'].map(C), CREAM = C('#ddd8c8'), WARM = C('#ffdca8'), STEEL = C('#4a4d4f'), WHITE = C('#e9e7e0');
// Wykończenie witryny zależy od budynku: [listwa z tłem, litery na murze, drewniany portal, ciemna listwa, markiza z nazwą, kaseton]
const STYLE = { stone: [0.16, 0.44, 0.10, 0.18, 0.07, 0.05], old: [0.15, 0.27, 0.23, 0.17, 0.13, 0.05], block: [0.34, 0.13, 0, 0.35, 0.06, 0.12] };
const draw = (list, r) => { for (let i = 0; i < list.length; i++) if ((r -= list[i]) < 0) return i; return 0; };

// Ziarno witryny decyduje też o rolecie (patrz `shut` i `late` w shaderze); lokale sieci ze znakiem są zawsze otwarte.
const openSeed = (n, open) => { if (open) while (frac((n / 4096) * 19) > 0.95 || frac((n / 4096) * 53) > 0.6 || frac((n / 4096) * 23.3) > 0.7) n = (n + 1) % 4096; return n; };
// Własny plakat zwykłego lokalu ma być widoczny: szuka ziarna, przy którym trafia w szeroką kwaterę okna (67.1 i podział jak w shaderze), nie w drzwi i nie przed planszę z wystawy (41.3).
const ownSeed = (n, W, door, dw, lay) => {
  const pole = [2.3, 1.15, 1.7, 1.45, 0.95, 3.2][lay], k = Math.max(1, Math.floor(2 * W / 1.05)); let naj = [-9, n];
  for (let i = 0; i < 240 && naj[0] < 0.95; i++) { const m = (n + i * 17) % 4096, s = m / 4096, x = (frac(s * 67.1) * 2 - 1) * (W - 0.5); if (Math.abs(x - door) < dw) continue; const [a, b] = x < door ? [-W, door - dw] : [door + dw, W], len = b - a, w = len / Math.max(1, Math.floor(len / pole + 0.5)), c = a + (Math.floor((x - a) / w) + 0.5) * w, stoi = ((Math.floor(frac(s * 41.3) * k) + 0.5) / k * 2 - 1) * W, v = Math.min(w, 1.05) - (Math.abs(c - stoi) < 0.75 ? 0.4 : 0) - (frac(s * 19) > 0.965 ? 0.5 : 0); if (v > naj[0]) naj = [v, m]; }
  return naj[1];
};
// Sieć z własnym plakatem ma go zawsze na wystawie i nigdy za drzwiami: szuka ziarna, przy którym plansza (miejsce liczy shader, 41.3) stoi w wolnym polu. W lokalu bez wolnego pola zostaje pierwsze ziarno.
const posterSeed = (n, W, door, dw) => { const k = Math.max(1, Math.floor(2 * W / 1.05)), first = openSeed(n, true); for (let i = 0, m = first; i < 400; i++, m = openSeed((m + 1) % 4096, true)) { const x = ((Math.floor(frac((m / 4096) * 41.3) * k) + 0.5) / k * 2 - 1) * W; if (Math.abs(x - door) > dw + 0.4) return m; } return first; };

// Wzorcowy odcinek Marszałkowskiej: witryny mają prawdziwą głębokość (szyba cofnięta o DEEP), a słupki, rygle i ościeżnice są bryłami w siatce drobnej.
// Podziały są policzone tak samo jak w shaderze (l0, r0, pw, hw, rs, dt), więc po zniknięciu brył widać ten sam rysunek.
const DEEP = 0.22, deepAt = (x, z) => { const c = 0.34202, k = 0.93969, u = x * c + z * k, v = -x * k + z * c; return u > -270 && u < 233 && v > -362 && v < -300; };
function stolarka(m, W, H, door, dbl, lay, col) {
  const dw = dbl ? 0.86 : 0.48, rs = [0.10, 0.48, 0.42, 0.22, 0.75, 0.10][lay], hw = lay === 0 || lay === 3 ? 0.022 : 0.036, pw = [2.3, 1.15, 1.7, 1.45, 0.95, 3.2][lay], dt = Math.min(2.28, H - 0.12), a = 0.035 - DEEP, o = a + 0.10, t = Math.max(0.026, hw), tr = Math.max(H > 2.7 ? H - 0.55 : 9, dt), high = (lay === 1 || lay === 3 || lay === 4) && tr < H - 0.15;
  const V = (u, y0, y1, h, out = o) => m.box(u - h, u + h, y0, y1, a, out, col), G = (u0, u1, y, h, out = o) => u1 - u0 > 0.05 && m.box(u0, u1, y - h, y + h, a, out, col);
  for (const k of [-1, 1]) m.box(k < 0 ? -W : W - 0.06, k < 0 ? -W + 0.06 : W, 0, H, a, o, col); m.box(-W, W, H - 0.07, H, a, o, col);
  for (const [l, r] of [[-W, door - dw], [door + dw, W]]) { const len = r - l; if (len < 0.15) continue; const n = Math.max(1, Math.floor(len / pw + 0.5)); for (let i = 1; i < n; i++) V(l + (len * i) / n, rs, H - 0.07, t); m.box(l, r, 0, rs, a, o + 0.02, col); m.box(l, r, rs, rs + 0.025, a, o + 0.06, col); if (high) G(l, r, tr, t); }
  if (lay === 2) return; // drzwi w głębokiej wnęce zostają w shaderze
  for (const k of [-1, 1]) V(door + k * dw, 0, H - 0.07, 0.045, o + 0.03); G(door - dw, door + dw, dt, 0.045, o + 0.03);
  for (const k of dbl ? [-1, 1] : [1]) { const u = dbl ? door + k * 0.11 : door + dw - 0.14; m.box(u - 0.016, u + 0.016, 0.72, 1.62, a + 0.07, a + 0.10, STEEL); for (const y of [0.82, 1.52]) m.box(u - 0.01, u + 0.01, y - 0.01, y + 0.01, a, a + 0.07, STEEL); }
}

// Lakier i płótno nigdy nie są zupełnie czarne: odbijają co najmniej kilka procent światła, inaczej w cieniu witryna traci krawędzie i wygląda jak wycięta.
const lakier = (c, least = 0.045) => { const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; return l < least ? c.clone().addScalar((least - l) * 0.8) : c; };

// Lampka na wysięgniku nad szyldem.
function lampka(m, u, top) { m.box(u - 0.012, u + 0.012, top + 0.02, top + 0.045, 0.1, 0.46, STEEL); m.box(u - 0.05, u + 0.05, top - 0.06, top + 0.03, 0.38, 0.50, STEEL); m.quad([[u - 0.04, top - 0.062, 0.49], [u - 0.04, top - 0.062, 0.39], [u + 0.04, top - 0.062, 0.39], [u + 0.04, top - 0.062, 0.49]], [0, -1, 0], WARM, CODE.LAMP, null, [3, 0, 0, 0]); }

// s: {x, z, a, name, W, d, H, F, base, era, wall, row} – środek otworu, pół szerokości, przesunięcie drzwi, wysokość otworu i pasa nad nim, epoka i barwa ściany, row: ciąg lokali w pawilonie.
function shopFront(mb, fine, s, names) {
  const [text, look, icon, kind0] = names[s.name], kind = kind0 === INSIDE.SERVICE && /Rozmaz|Jubiler|Lombard|Zegarmistrz|Optyk|Szewc|Krawiec/.test(text) ? INSIDE.GIFTS : kind0, [ad1, ad2, note] = shopAds(text, s.x, s.z), r = (k) => frac(Math.sin(s.x * 12.9898 + s.z * 78.233 + k * 37.719) * 43758.5453), chain = icon === ICON.TOAD, [bg0, fg0] = TINT[look], light = (c) => c.getHSL({}, THREE.SRGBColorSpace).l;
  const logo = ZNAK[text], P = logo ? null : szyld(text); // sieć ze znakiem z atlasu: szyld-listwa we własnym kolorze, zawsze ten sam; reszta ma własny projekt
  const st = P ? { P: 0, L: 1, R: 2, M: 4, K: 5 }[P.typ] : chain || logo ? 0 : draw(STYLE[s.row || !s.era || s.era === 3 || s.era === 4 ? 'block' : s.era === 1 ? 'old' : 'stone'], r(1)), { W } = s, loose = st === 1 || st === 4, dbl = W > 1.9 && r(3) > 0.45 ? 1 : 0;
  // Wysokość szyldu wynika z projektu: wyższy schodzi na otwór i wchodzi do 20 cm w górę, jeśli pozwalają okna piętra (lid).
  const plate = P && !loose, top0 = s.H + s.F, up = Math.max(0, Math.min(0.2, (s.lid ?? top0) - top0 - 0.04)), q = P ? Math.min(1, (2 * W + 0.1) / P.w, plate ? (top0 + up - 2.42) / P.h : 1) : 1, aw = P ? P.w * q / 2 : 0, ah = P ? P.h * q : 0, full = !P || st === 2 || P.pelny || aw > W - 0.3;
  const F = plate ? ah : s.F, top = top0 + (P ? Math.min(up, Math.max(0, (st === 1 ? ah - 0.2 : F) - s.F)) : 0), Hs = top - F, H = st === 1 ? top - (P ? ah + 0.19 : 0.52) : st === 4 ? top0 - 0.3 : Hs - (full ? 0 : 0.09);
  const deep = deepAt(s.x, s.z) ? DEEP : 0; if (deep) s = { ...s, off: s.off + deep }; mb.at(s); fine.at(s); const bg = P ? P.lewa : logo ? bg0 : tame(bg0, 0.78, 0.96), fg = P ? P.napis : fg0, dark = P && light(P.dodatek) < 0.4 && light(bg) >= 0.45 && light(fg) >= 0.45 ? P.dodatek : light(bg) < 0.45 ? bg : light(fg) < 0.45 ? tame(fg, 0.8) : C('#2b2d2f');
  const frame0 = lakier(st === 2 ? tame(dark, 0.7, 0.85) : chain ? FRAMES[1] : P && r(4) < 0.4 ? tame(dark, 0.85, 0.9) : s.row ? FRAMES[Math.floor(r(4) * 3)] : FRAMES[Math.floor(r(4) * FRAMES.length)]), frame = deep ? frame0.clone().lerp(C('#7d8385'), 0.4) : frame0; // głębsza stolarka jest jaśniejsza, inaczej w podcieniu zlewa się w czarną plamę
  const lay = st === 2 ? (r(5) < 0.6 ? 2 : 4) : s.era === 1 ? [0, 1, 1, 2, 3][Math.floor(r(5) * 5)] : [0, 0, 3, 3, 5, 1][Math.floor(r(5) * 6)], door = Math.max(-W + (dbl ? 0.95 : 0.58), Math.min(W - (dbl ? 0.95 : 0.58), s.d)), seed0 = Math.floor(r(2) * 4096), own = PLAKAT[text], seed = own !== undefined ? ownSeed(seed0, W, door, dbl ? 0.86 : 0.48, lay) : MARKI[text] ? posterSeed(seed0, W, door, dbl ? 0.86 : 0.48) : openSeed(seed0, logo);
  const pk = lay + 8 * kind + 64 * dbl + 128 * seed + 524288 * towarOf(text, kind0); mb.front(-W, W, 0, H, 0.035 - deep, frame, deep ? CODE.FLAT : CODE.PANE, [[W, 0], [W, H], [-W, H], [-W, 0]], [W, H, door, pk], ad1 + 128 * (own ?? 896 + ad2) + 131072 * note);
  // obramienie otworu
  const wall = s.wall, stone = wall.clone().lerp(C('#cfcac0'), 0.35), T = st === 2 ? 0.20 : loose ? 0.11 : 0.05, O = st === 2 ? 0.13 : loose ? 0.075 : 0.06, trim = st === 2 ? frame : loose ? stone : frame;
  for (const k of [-1, 1]) mb.box(k < 0 ? -W - T : W, k < 0 ? -W : W + T, 0, H + (loose ? T : 0), -deep, O, trim);
  if (deep) { mb.box(-W, W, H, top, -deep, 0, trim); stolarka(fine, W, H, door, dbl, lay, frame); }
  if (loose) mb.box(-W, W, H, H + T, 0, O, trim); if (st === 2) for (const k of [-1, 1]) { mb.box(k < 0 ? -W - T - 0.03 : W - 0.03, k < 0 ? -W + 0.03 : W + T + 0.03, 0, 0.38, 0, O + 0.04, trim); mb.box(k < 0 ? -W - T - 0.03 : W - 0.03, k < 0 ? -W + 0.03 : W + T + 0.03, H - 0.16, H, 0, O + 0.05, trim); }
  // nazwa
  const uv = nameUv(s.name), wide = atlas.wide[s.name], lit = [0, 0.55, 0.9, 1.15][Math.floor(r(6) * 4)], tw = (h) => Math.min(h * (CW / CH), W * 1.9), put = (m, u, y, h, o, c, code, B, id) => { const w = tw(h), hh = w / (CW / CH); m.text(u - w / 2, u + w / 2, y - hh / 2, y + hh / 2, o, c, uv, code, B, id); };
  const shift = r(7) < 0.6 ? 0 : Math.max(0, W - tw(F * 0.92) * wide / 2 - 0.15) * (r(7) < 0.8 ? -1 : 1);
  if (plate) {
    // Projekt z atlasu na skrzynce. Dłuższa witryna: gładki projekt przedłuża się w barwach brzegów, małą różnicę dopełnia rozciągnięcie, a wzorzysty wisi jako osobna tablica na listwie w kolorze stolarki. Krótsza tablica wisi na murze, czasem z boku.
    const E = full ? W + (st === 2 ? T : 0.05) : aw, u0 = full || r(7) < 0.6 ? 0 : (W - aw) * (r(7) < 0.8 ? -1 : 1), o = st === 5 ? 0.20 : st === 2 ? 0.16 : full || r(8) < 0.5 ? 0.12 : 0.05, glow = st === 5 ? 0.55 : 0;
    if (!full) mb.box(-W - T, W + T, H, H + 0.07, 0, O + 0.01, trim);
    const luz = E - aw > 0.03, osobno = luz && !P.gladki && E > aw * 1.14, m = osobno ? 0.035 : 0, t = luz && !osobno && !P.gladki ? E : aw * (1 - (2 * m) / F), o1 = osobno ? 0.08 : o, o2 = osobno ? Math.max(o, 0.13) : o;
    if (osobno) mb.box(-E, E, Hs, top, 0, o1, frame); const gdzie = osobno && E > aw * 2.25 ? [-E / 2, E / 2] : [u0], R = osobno ? t : E; // bardzo szeroki lokal ma dwie tablice
    for (const u1 of gdzie) {
      mb.box(u1 - R, u1 + R, Hs + m, top - m, osobno ? o1 : 0, o2, lakier(P.lewa, 0.02), [glow, 0, 0, 0]); if (luz && P.gladki) mb.front(u1 - E, u1 - aw + 0.01, Hs, top, o + 0.006, lakier(P.prawa, 0.02), CODE.SOLID, null, [glow, 0, 0, 0]);
      mb.text(u1 - t, u1 + t, Hs + m, top - m, o2 + 0.009, WHITE, P.uv, CODE.SZYLD, [1, 0, st === 2 ? 0.30 : 0.05, 0]);
      if (st === 5) for (const y of [Hs + m, top - m - 0.02]) fine.box(u1 - R - 0.008, u1 + R + 0.008, y - 0.005, y + 0.025, osobno ? o1 : 0, o2 + 0.014, frame);
    }
    if (st === 2) mb.box(-E - 0.07, E + 0.07, top, top + 0.09, 0, 0.27, frame);
    if ((st === 2 || (st === 0 && r(20) < 0.4)) && E > 1.2) for (let k = 0, n = Math.max(2, Math.round(E * 1.1)); k < n; k++) lampka(fine, u0 - E + ((k + 0.5) / n) * 2 * E, top);
  } else if (P && st === 1) { // same litery na murze; gdy ich barwa ginie na ścianie, zostaje kształt w kolorze, który się odcina
    const u0 = r(7) < 0.6 ? 0 : Math.max(0, W - aw - 0.1) * (r(7) < 0.8 ? -1 : 1), y = H + 0.17, lw = light(wall), mono = Math.abs(lw - light(fg)) < 0.24, col = !mono ? fg : lw > 0.45 ? (light(P.dodatek) < 0.3 ? P.dodatek : C('#26241f')) : WHITE, t = (m, o, c, b) => m.text(u0 - aw, u0 + aw, y, y + ah, o, c, P.uv, CODE.SZYLD, b);
    t(fine, 0.045, col.clone().multiplyScalar(0.4), [0, 2, 0, 0]); t(fine, 0.065, col.clone().multiplyScalar(0.55), [0, 2, 0, 0]); t(mb, 0.085, col, [1.2, mono ? 2 : 1, 0.04, 0]);
  } else if (st === 0 || st === 2 || st === 3) {
    const plate = st === 2 ? frame : st === 3 ? lakier(r(8) < 0.7 ? FRAMES[Math.floor(r(9) * 3)] : wall.clone().multiplyScalar(0.45)) : bg, ink = st === 2 ? CREAM : st === 3 ? (light(fg) > 0.55 ? fg : WHITE) : fg, E = W + (st === 2 ? T : 0.05), glow = logo ? 0.3 : st === 0 && lit > 0.8 ? 0.45 : 0;
    mb.box(-E, E, s.H, top, 0, st === 2 ? 0.16 : 0.12, plate, [glow, 0, 0, 0]); const tall = /ccc|slon/.test(logo) ? 4 : 5, zw = Math.min(W, (F - 0.03) * tall / 2);
    if (logo) mb.text(-zw, zw, s.H + F / 2 - zw / tall, s.H + F / 2 + zw / tall, 0.128, plate, fotoCrop(logo, tall), CODE.FOTO, [0.3, 0, 0, 0]);
    else put(mb, shift, s.H + F / 2, F * 0.92, st === 2 ? 0.168 : 0.128, plate, CODE.PLATE, [st === 2 ? lit * 0.4 : Math.max(0.5, lit), pack(ink), glow, 0]);
    // Zdjęcie na szyldzie obok nazwy, gdy zostaje na nie miejsce.
    if (!logo && st !== 2 && F > 0.42 && r(18) < 0.62) { const half = tw(F * 0.92) * wide / 2 + 0.12; [-1, 1].forEach((k) => { const from = shift + k * half, room = k > 0 ? W - from : from + W, w = Math.min(room, F * 2.3); if (room < F * 1.3 || (shift === 0 && k > 0 && r(19) < 0.5)) return; const a = k > 0 ? W - w : -W, id = k > 0 ? ad2 : ad1; if (!STRIP[BRANZE[id]]) return; mb.text(a, a + w, s.H + 0.03, top - 0.03, 0.128, plate, fotoCrop(BRANZE[id], w / (F - 0.06), STRIP[BRANZE[id]]), CODE.FOTO, [glow + 0.35, 0, 0, 0]); }); }
    if (st === 2) mb.box(-E - 0.07, E + 0.07, top, top + 0.09, 0, 0.27, frame);
    if ((st === 2 || (st === 3 && lit === 0)) && W > 1.3) for (let k = 0, n = Math.max(2, Math.round(W * 1.1)); k < n; k++) lampka(fine, -W + ((k + 0.5) / n) * 2 * W, top);
  } else if (st === 1) { // litery przestrzenne na murze, czasem podświetlone
    const h = Math.min(0.5, F * 0.85) * (0.8 + 0.35 * r(8)), deep = light(wall) > 0.42 ? (r(9) < 0.5 ? C('#2c2a28') : tame(dark, 0.8, 0.8)) : WHITE, y = top - 0.12;
    put(fine, shift, y, h, 0.055, deep.clone().multiplyScalar(0.55), CODE.LETTERS, [0, 0, 0, 0]); put(fine, shift, y, h, 0.085, deep, CODE.LETTERS, [lit * 1.4, 0, 0, 0]);
  } else if (st === 5) { const w = Math.min(W, tw(F) * wide / 2 + 0.12); mb.box(-W - 0.05, W + 0.05, s.H, s.H + 0.09, 0, 0.09, frame); mb.box(-w, w, s.H + 0.06, top, 0, 0.24, bg, [0.7, 0, 0, 0]); mb.text(-w, w, s.H + 0.06, top, 0.247, bg, [uv[0] + (uv[2] - uv[0]) * (0.5 - wide / 2), uv[1], uv[0] + (uv[2] - uv[0]) * (0.5 + wide / 2), uv[3]], CODE.PLATE, [1.1, pack(fg), 0.7, 0]); }
  // markiza: skośne płótno i frędzla z nazwą
  if (st === 4 || (kind === INSIDE.CAFE && st !== 5 && r(10) < 0.42) || (kind !== INSIDE.SERVICE && !chain && s.era === 1 && r(10) < 0.10)) {
    const y = st === 4 ? H + 0.05 : H - 0.02, out = 1.15 + 0.35 * r(11), dn = 0.42 + 0.2 * r(12), v = 0.20, E = W + 0.03, cloth = st === 4 ? lakier(P ? P.lewa : tame(dark, 0.75), 0.075) : P && r(21) < 0.65 ? lakier(tame(dark, 0.85), 0.075) : CLOTH[Math.floor(r(13) * CLOTH.length)], two = r(14) < 0.45 && st !== 4, k = E * 2 / 0.44, b = two ? [0.62, 0.59, 0.50, 0] : [cloth.r, cloth.g, cloth.b, 0], q = [[E, y - dn, out], [E, y, 0.1], [-E, y, 0.1], [-E, y - dn, out]], sl = Math.hypot(out, dn), un = [[k, 0], [k, 1], [0, 1], [0, 0]];
    // Płótno zwisa między krokwiami i napina się przy brzegach, falbana jest wycięta w ząbki; jedno i drugie rusza się na wietrze (vertex shader).
    const bays = Math.max(2, Math.round(E * 2 / 1.1)), pt = (k, t) => { const f = k * bays, bow = 4 * (f % 1) * (1 - (f % 1)); return [E - 2 * E * k, y - dn * t - 0.028 * bow * Math.sin(Math.PI * Math.min(1, t * 1.15)) - 0.02 * Math.sin(Math.PI * t), 0.1 + (out - 0.1) * t]; }, teeth = Math.max(4, Math.round(E * 2 / 0.22)), soft = st === 4 ? 0.35 : 1;
    mb.sheet(bays * 6, 5, pt, cloth, CODE.STRIPES, (h, t) => [k * (1 - h), 1 - t], b, (h, t) => 0.35 * soft * Math.sin(Math.PI * t));
    mb.sheet(teeth * 4, 2, (h, t) => { const f = (h * teeth) % 1; return [E - 2 * E * h, y - dn - v * t * (0.74 + 0.26 * Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2))) , out + 0.006 * Math.sin(h * teeth * Math.PI * 0.9) * t]; }, cloth, CODE.STRIPES, (h, t) => [k * (1 - h), -t * 0.3], b, (h, t) => soft * (0.15 + 0.85 * t));
    fine.box(-E, E, y - 0.03, y + 0.075, 0, 0.135, STEEL); fine.box(-E, E, y - dn - 0.022, y - dn - 0.002, out - 0.035, out - 0.012, STEEL);
    for (const k2 of [-1, 1]) { fine.box(k2 * E - 0.015, k2 * E + 0.015, y - dn - 0.03, y - dn, 0.05, out - 0.012, STEEL); } if (P && st === 4) { const w = Math.min(aw, E - 0.1), h = ah * w / aw; fine.text(-w, w, y - dn - v * 0.44 - h / 2, y - dn - v * 0.44 + h / 2, out + 0.018, fg, P.uv, CODE.SZYLD, [0.3, 1, 0.06, 0], soft * 0.6); } else if (st === 4) put(fine, 0, y - dn - v / 2, v * 0.9, out + 0.016, cloth, CODE.PLATE, [0.25, pack(CREAM), 0.1, 0], soft * 0.6);
  }
  // semafor na wysięgniku, prostopadle do ściany
  if (P ? P.tarcza : !(logo && s.row) && r(15) < (chain ? 0.9 : s.era ? 0.42 : 0.22)) {
    const k = r(16) < 0.5 ? -1 : 1, u = k * (W + T * 0.5), y = Math.min(top + 0.05, s.lid ?? 9) - 0.42, round = P ? P.okragla : icon || r(17) < 0.55, w = P ? 0.5 + 0.2 * r(17) : round ? 0.56 : 0.8, h = P ? w : round ? 0.56 : 0.30, col = st === 0 || chain ? bg : dark, ink = pack(light(col) > 0.5 ? C('#2b2622') : CREAM);
    fine.box(u - 0.012, u + 0.012, y + h / 2 + 0.03, y + h / 2 + 0.055, 0, 0.22 + w, STEEL);
    const first = [...text.replace(/^.*\s(?=\S+$)/, '').toUpperCase()][0], g = icon || Math.max(4, ALPHA.indexOf(first) + 4), U = P ? P.tarcza : round ? glyphUv(g) : uv, code = P ? CODE.SZYLD : CODE.PLATE, B = P ? [1, 0, 0.12, 0] : [0.8, ink, 0.35, 0]; // litera albo znak na okrągłej tarczy
    for (const f of [-1, 1]) { // dwie strony tarczy
      const x = u + f * 0.03, n = [f, 0, 0], c0 = 0.2 + w / 2;
      if (round) { const N = 14; for (let i = 0; i < N; i += 2) { const P = [i, i + 1, i + 2].map((j) => { const t = (j / N) * Math.PI * 2; return [Math.cos(t), Math.sin(t)]; }), uvOf = ([p, q]) => [(U[0] + U[2]) / 2 + (-f * p) * (U[2] - U[0]) / 2 * -1 * 0.98, (U[1] + U[3]) / 2 + q * (U[3] - U[1]) / 2 * 0.98], Q = [[0, 0], ...(f > 0 ? P : [...P].reverse())]; fine.quad(Q.map(([p, q]) => [x, y + q * h / 2, c0 + p * w / 2]), n, col, code, Q.map(uvOf), B); } }
      else { const L = [x, y - h / 2, c0 - w / 2], Rr = [x, y + h / 2, c0 + w / 2], q = [[x, L[1], Rr[2]], [x, Rr[1], Rr[2]], [x, Rr[1], L[2]], [x, L[1], L[2]]], t = [[U[0], U[1]], [U[0], U[3]], [U[2], U[3]], [U[2], U[1]]]; fine.quad(f > 0 ? [q[3], q[2], q[1], q[0]] : q, n, col, code, t, B); }
    }
    if (!round) for (const f of [0, 1]) fine.box(u - 0.03, u + 0.03, y - h / 2 - 0.02 + f * (h + 0.02), y - h / 2 + f * (h + 0.02), 0.2, 0.2 + w, STEEL);
  }
}

// Dwie siatki na kafel: otwory z listwami (do 300 m) i drobiazgi (do 110 m).
export function buildShops(list, names) {
  if (!list.length || typeof document === 'undefined') return [];
  if (import.meta.env.DEV) (window.__lokale ??= []).push(...list.map(({ x, z, a, name, W, H, F, lid, era, row }) => ({ n: names[name][0], x, z, a, W, H, F, lid, era, row })));
  atlas ||= makeAtlas(names); const mb = new Mesh(), fine = new Mesh();
  for (const s of list) shopFront(mb, fine, s, names);
  return [mb.build('lokale', 300, true), fine.build('lokale drobne', 110, false)].filter(Boolean);
}
