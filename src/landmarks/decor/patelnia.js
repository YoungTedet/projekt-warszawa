// Patelnia i niebieskie tuby metra Centrum: wygląd. Kształt i kolizje: landmarks/patelnia.js. Źródła: docs/referencje-patelnia.md.
import { PORECZ } from '../../data/props.js';
import * as THREE from 'three';
import { TEX, TEX_GLSL, texUniforms } from '../../world/textures.js';
import earcut from 'earcut';
import { NOISE } from '../../world/noise.js';
import { MeshBuilder, polygon } from '../../world/geometry.js';
import { Carver } from './rzezbiarz.js';
import { FRAME, DEPTH as D, EAST, SOUTH, WEST, RAMPWALL, FRONT, GATE, HOLES, STAIRS, SIDES, TUBES, PAVILION, STALLS, POSTS, FACE, LIFTS, CABIN, BOARD, METROS, shaft, toWorld } from '../patelnia.js';
import { PAVILION_WELLS } from '../../underground/metro-plan.js'; // otwory w posadzce nad schodami pawilonu
import { signedArea } from '../../geo/polygon.js';
import { STATION_DRAWN as OPEN } from '../../underground/plan.js'; // OPEN: wnętrza rysuje stacja, tu zostaje to, co widać z zewnątrz
import { mat } from '../../world/przedmioty.js';
import { Zestaw, klocek, deska, krazek, walec, rura, M, X, Y } from './druk-miasta.js';
import { wejscieWindy, kabina } from './winda.js';

const BLUE = mat('lakier', 0x2b4a88), NAVY = mat('lakier', 0x1a2c5c), STONE = mat('kamien', 0xc9b9ab), WHITE = mat('tynk', 0xdedcd4), GREY = mat('lany', 0x8d8f90), STEP = mat('granit', 0x9a978f), DARK = mat('lakier', 0x33353a), STEEL = mat('stal', 0xa9adb0);
const PX = 2048, PY = 2300, CELL = { east: [0, 0, 2048, 400], south: [0, 400, 2048, 400], portal: [0, 802, 1024, 128], under: [1026, 802, 1020, 128], m: [0, 934, 252, 252], back: [0, 1590, 900, 256], white: [2004, 2260, 30, 30], tile: [1500, 1592, 480, 250], gate: [904, 1592, 590, 250] };
const poster = (i) => [258 + (i % 9) * 198, 934, 192, 252], shop = (i) => [(i % 4) * 512 + 2, i % 8 < 4 ? 1190 : 1850, 508, 396];

// Cały druk w jednej teksturze: murale, tablice, witryny i plakaty. Nazwy lokali i reklamy są zmyślone.
function atlas() {
  const cv = document.createElement('canvas'); cv.width = PX; cv.height = PY; const g = cv.getContext('2d'); let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const font = (px, w = 700) => { g.font = `${w} ${px}px "Avenir Next", "Trebuchet MS", sans-serif`; }, fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, text = (s, x, y, c, al = 'center') => { g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  // Murale: wschodni w ciepłych różach, południowy w żółci; duże proste formy, które powtarzają się co 24 m bez szwu.
  const mural = (y, base, set, kind) => {
    g.save(); g.beginPath(); g.rect(0, y, PX, 400); g.clip(); fill(base, 0, y, PX, 400);
    for (let i = 0; i < 15; i++) { const x = (i + 0.5) * (PX / 15), r = 70 + rnd() * 110, cy = y + (kind ? 400 : 60 + rnd() * 300), c = set[i % set.length];
      for (const dx of [-PX, 0, PX]) { g.fillStyle = c; g.beginPath(); if (kind) g.ellipse(x + dx, cy, r * 0.95, r * 1.7, 0, Math.PI, 0); else g.arc(x + dx, cy, r, i, i + Math.PI * (i % 3 ? 1 : 2)); g.fill();
        g.strokeStyle = set[(i + 2) % set.length]; g.lineWidth = 16; for (let k = 1; k < 4; k++) { g.beginPath(); if (kind) g.ellipse(x + dx, cy, r * (0.95 - k * 0.22), r * (1.7 - k * 0.4), 0, Math.PI, 0); else g.arc(x + dx, cy, r * (1 - k * 0.24), i, i + Math.PI * (i % 3 ? 1 : 2)); g.stroke(); } } }
    for (let i = 0; i < 90; i++) { const x = rnd() * PX, h = 60 + rnd() * 190, w = 5 + rnd() * 16, L = g.createLinearGradient(0, y, 0, y + h); L.addColorStop(0, 'rgba(46,38,30,.30)'); L.addColorStop(1, 'rgba(46,38,30,0)'); g.globalAlpha = 0.35 + rnd() * 0.5; g.fillStyle = L; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.lineTo(x + w * 0.15, y + h); g.lineTo(x - w * 0.1, y + h); g.fill(); } // zacieki spod gzymsu
    for (let i = 0; i < 7; i++) { g.globalAlpha = 0.5; fill(['#cdb98a', '#b9b4a8', '#d3c08a'][i % 3], rnd() * (PX - 200), y + 170 + rnd() * 150, 60 + rnd() * 120, 34 + rnd() * 60); } // zamalowane napisy
    // Podpisy sprayem: zmyślone słowa jednym ruchem, a co czwarty to duży napis z obwódką.
    for (let i = 0; i < 8; i++) { const big = i % 4 === 1, s = ['SOWA', 'zupa', 'MIGO', 'tram 0', 'KREM', 'jutro', 'ŻBIK', 'ola + ?', 'LATO', 'nie wiem', 'PYZA', 'halo', 'MGŁA', 'rondo', 'BUREK', 'kto?'][(i * 2 + kind * 5) % 16], x = (i + 0.1 + rnd() * 0.25) * ((PX - 120) / 8), q = y + (big ? 265 : 150 + (i % 3) * 65) + rnd() * 40; g.save(); g.translate(x, q); g.transform(1, (rnd() - 0.5) * 0.24, -0.12 - rnd() * 0.2, 1, 0, 0); g.globalAlpha = 0.86; g.lineJoin = 'round'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `${big ? 900 : 700} ${big ? 70 + rnd() * 16 : 24 + rnd() * 20}px "Marker Felt", "Segoe Print", "Comic Sans MS", cursive`;
      const ink = ['#1c1c20', '#28509a', '#f3f1ea', '#8d1f3c'][(i >> 1) % 4]; if (big) { g.strokeStyle = '#1c1c20'; g.lineWidth = 11; g.strokeText(s, 0, 0); g.strokeStyle = '#f3f1ea'; g.lineWidth = 5; g.strokeText(s, 0, 0); g.fillStyle = ['#7fb3c9', '#d8d4ca', '#c65f7c', '#8fb07a'][(i >> 2) % 4]; } else g.fillStyle = ink; g.fillText(s, 0, 0); if (!big && i % 3 === 0) { g.fillRect(-4, 24, 90, 4); } g.restore(); }
    g.globalAlpha = 1; const d = g.createLinearGradient(0, y + 330, 0, y + 400); d.addColorStop(0, 'rgba(40,34,28,0)'); d.addColorStop(1, 'rgba(40,34,28,.20)'); g.fillStyle = d; g.fillRect(0, y + 330, PX, 70); g.restore();
  };
  mural(0, '#d98fa6', ['#b6496f', '#f0c9c4', '#7c3357', '#e8b15c', '#f3e6d6'], 0); mural(400, '#dcb84c', ['#efe5c6', '#c9713a', '#3d6b78', '#e7cf7d', '#8f3f3b'], 1);
  const M = (x, y, r) => { g.fillStyle = '#f7c600'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#c8102e'; g.lineWidth = r * 0.24; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(x - r * 0.5, y + r * 0.48); g.lineTo(x - r * 0.38, y - r * 0.4); g.lineTo(x, y + r * 0.2); g.lineTo(x + r * 0.38, y - r * 0.4); g.lineTo(x + r * 0.5, y + r * 0.48); g.stroke(); };
  { const [x, y, w, h] = CELL.portal; fill('#1d3f8f', x, y, w, h); fill('#f7c600', x, y + h - 8, w, 8); M(x + 66, y + 60, 46); font(74); text('Centrum', x + 140, y + 62, '#ffffff', 'left'); font(34, 600); text('Kabaty', x + 990, y + 38, '#ffffff', 'right'); text('Młociny', x + 990, y + 84, '#ffffff', 'right'); fill('#ffffff', x + 800, y + 20, 3, 84); font(40); text('M1', x + 760, y + 62, '#ffffff'); }
  { const [x, y, w, h] = CELL.under; fill('#20262f', x, y, w, h); font(42, 600); text('Przejście podziemne', x + 40, y + 42, '#ffffff', 'left'); font(30, 500); text('Marszałkowska · Al. Jerozolimskie · tramwaje', x + 40, y + 92, '#cfd6dd', 'left'); g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.beginPath(); g.moveTo(x + 900, y + 64); g.lineTo(x + 975, y + 64); g.lineTo(x + 948, y + 38); g.moveTo(x + 975, y + 64); g.lineTo(x + 948, y + 90); g.stroke(); }
  { const [x, y, w, h] = CELL.m; fill('#1d3f8f', x, y, w, h); M(x + w / 2, y + h / 2, 112); }
  const POST = [['Lato', 'w mieście', '#f2b134', '#20343c'], ['KINO', 'letnie pokazy', '#273a63', '#f1e4c8'], ['Jazz', 'na dachu', '#a83a4c', '#f8e9d2'], ['Truskawki', 'prosto z pola', '#e9e2d0', '#b4263c'], ['OPEN', 'targ roślin', '#2f6b4f', '#f2ead2'], ['Balet', 'premiera', '#1b1b1f', '#d9b7c4'], ['Rower?', 'jedź wolniej', '#8fc4d6', '#16323f'], ['Wisła', 'plaże miejskie', '#d9713c', '#fdf2dc'], ['Szachy', 'turniej', '#d8d4ca', '#26262a']];
  POST.forEach(([a, b, bg, fg], i) => { const [x, y, w, h] = poster(i); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fill(bg, x, y, w, h); g.fillStyle = fg; g.globalAlpha = 0.85; g.beginPath(); if (i % 3 === 0) g.arc(x + w / 2, y + 150, 62, 0, 7); else if (i % 3 === 1) { g.moveTo(x + 20, y + 220); g.lineTo(x + w / 2, y + 84); g.lineTo(x + w - 20, y + 220); } else for (let k = 0; k < 5; k++) g.rect(x + 24 + k * 31, y + 210 - 26 * ((k * 2) % 5), 20, 40 + 26 * ((k * 2) % 5)); g.fill(); g.globalAlpha = 1; font(a.length > 6 ? 32 : 46, 800); text(a, x + w / 2, y + 40, fg); font(20, 600); text(b, x + w / 2, y + 236, fg); g.restore(); });
  const SHOPS = [['Obwarzanek', '#8a4b22', '#f4e6cc', 'wypieki'], ['Kwiaty Halszka', '#2c5a42', '#f3f0e2', 'kwiaty'], ['Kiosk Siódemka', '#b3342d', '#fff4e8', 'prasa'], ['Czajnik', '#1f3b4d', '#f0d9a6', 'kawa'], ['Pączek i Syn', '#7a2f4a', '#fbe6cf', 'wypieki'], ['Klucze · Ksero', '#d8a51f', '#23211c', 'prasa'], ['Zapiekanka', '#2d2d30', '#f2b53a', 'wypieki'], ['Warzywniak', '#46682f', '#f4efda', 'kwiaty']];
  SHOPS.forEach(([name, bg, fg, kind], i) => {
    const [x, y, w, h] = shop(i); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fill('#4d4238', x, y, w, h); const L = g.createLinearGradient(0, y + 80, 0, y + h); L.addColorStop(0, '#ffe9bf'); L.addColorStop(1, '#a98a63'); g.fillStyle = L; g.fillRect(x, y + 80, w, h - 80);
    for (let r = 0; r < 3; r++) { fill('#6b5138', x + 14, y + 168 + r * 62, w - 190, 6); for (let k = 0; k < 15; k++) { const c = kind === 'kwiaty' ? ['#d8486a', '#f2c23c', '#f6f0ea', '#a35ab0', '#e8804a'] : kind === 'prasa' ? ['#c33', '#2c62a8', '#f2ead8', '#e6b12e', '#4a8a5a'] : ['#c78a46', '#a5642c', '#e0ad6a', '#7c4a24', '#d99c55'], hh = 18 + rnd() * 26; fill('#00000033', x + 21 + k * 20, y + 168 + r * 62 - hh, 16, hh); fill(c[Math.floor(rnd() * 5)], x + 18 + k * 20, y + 168 + r * 62 - hh, 16, hh); if (kind === 'kwiaty') { fill('#3f6b3c', x + 24 + k * 20, y + 168 + r * 62 - 14, 4, 14); } } }
    fill('#3b2f26', x + w - 160, y + 96, 146, h - 96); fill('#d9c39a', x + w - 150, y + 106, 126, h - 116); fill('#463a31', x + w - 118, y + 150, 34, 90); fill('#d9b08c', x + w - 114, y + 122, 26, 30); fill('#5b4634', x, y + h - 74, w - 168, 74); fill('#ffffff18', x, y + h - 74, w - 168, 5);
    g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.moveTo(x + 60, y + h); g.lineTo(x + 210, y + 80); g.lineTo(x + 280, y + 80); g.lineTo(x + 130, y + h); g.fill(); g.strokeStyle = '#23262b'; g.lineWidth = 8; for (const u of [4, 170, 340, w - 4]) { g.beginPath(); g.moveTo(x + u, y + 80); g.lineTo(x + u, y + h); g.stroke(); }
    fill(bg, x, y, w, 80); font(name.length > 9 ? 46 : 56, 800); text(name, x + w / 2, y + 42, fg); g.restore();
  });
  { const [x, y, w, h] = CELL.back; const s = g.createLinearGradient(x, y, x + w, y); s.addColorStop(0, '#15394e'); s.addColorStop(1, '#2d7f86'); g.fillStyle = s; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#f3c65b'; g.beginPath(); g.arc(x + 720, y + 130, 74, 0, 7); g.fill(); g.fillStyle = '#e9f1ee'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x + 560, y + 186 + k * 20); for (let q = 0; q <= 24; q++) g.lineTo(x + 560 + q * 20, y + 186 + k * 20 + Math.sin(q * 0.8 + k) * 9); g.lineTo(x + 920, y + 193 + k * 20); g.lineTo(x + 560, y + 193 + k * 20); g.fill(); } font(78, 800); text('Nad wodę', x + 36, y + 96, '#ffffff', 'left'); font(34, 600); text('koleją, bez korków. Mazury w 2 h 40', x + 38, y + 160, '#d7eae6', 'left'); g.restore(); }
  { const [x, y, w, h] = CELL.tile; fill('#cfc9ba', x, y, w, h); g.strokeStyle = '#a39c8c'; g.lineWidth = 3; for (let i = 0; i <= 12; i++) { g.beginPath(); g.moveTo(x + i * 40, y); g.lineTo(x + i * 40, y + h); g.stroke(); } for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(x, y + i * 41); g.lineTo(x + w, y + i * 41); g.stroke(); } }
  { const [x, y, w, h] = CELL.gate; const s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, '#dfe4e6'); s.addColorStop(0.3, '#8d979c'); s.addColorStop(1, '#3d454b'); g.fillStyle = s; g.fillRect(x, y, w, h); fill('#141a22', x + 120, y + 70, 350, 180); for (let k = 0; k < 5; k++) fill('#f5efd8', x + 150 + k * 60, y + 84 + k * 3, 40, 6); fill('#1d3f8f', x + 100, y + 26, 390, 34); font(24, 600); text('do pociągów', x + 295, y + 44, '#ffffff'); for (let k = 0; k < 9; k++) fill('#59636a', x + 124 + k * 39, y + 200, 22, 50); }
  fill('#ffffff', 1990, 2250, 58, 50);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// Prostokąty z teksturą; a i b to lewy i prawy koniec widziany od przodu.
class Print {
  constructor(c) { this.c = c; this.p = []; this.n = []; this.t = []; this.g = []; this.i = []; }
  quad(P, N, [x, y, w, h], glow, s0 = 0, s1 = 1) {
    const k = this.p.length / 3, uv = [[s0, 1], [s1, 1], [s1, 0], [s0, 0]];
    P.forEach(([u, yy, v], j) => { const [X, Z] = this.c.world(u, v), [nx, nz] = [N[0] * this.c.c - N[2] * this.c.s, N[0] * this.c.s + N[2] * this.c.c]; this.p.push(X, yy, Z); this.n.push(nx, N[1], nz); this.t.push((x + 1 + uv[j][0] * (w - 2)) / PX, 1 - (y + 1 + uv[j][1] * (h - 2)) / PY); this.g.push(glow); });
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  wall(a, b, y0, y1, cell, glow = 0, out = 0.03, s0 = 0, s1 = 1) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L, 0, (b[0] - a[0]) / L], q = ([u, v]) => [u + n[0] * out, v + n[2] * out], A = q(a), B = q(b);
    this.quad([[A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]]], n, cell, glow, s0, s1);
  }
  // Mural wzdłuż łamanej, powtarzany co `len` metrów.
  run(line, y0, y1, cell, len, s = 0) {
    for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = 0; for (let g = 0; g < 60 && d < L - 1e-3; g++) { const f = (s + d) % len, e = Math.min(L - d, len - f), p = (t) => [a[0] + ((b[0] - a[0]) * t) / L, a[1] + ((b[1] - a[1]) * t) / L]; if (e < 1e-4) { d += 1e-3; continue; } this.wall(p(d), p(d + e), y0, y1, cell, 0, 0.02, f / len, (f + e) / len); d += e; } s += L; }
  }
  mesh() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('glow', new THREE.Float32BufferAttribute(this.g, 1)); g.setIndex(this.i); g.computeBoundingSphere();
    const m = new THREE.MeshLambertMaterial({ map: atlas() }); m.customProgramCacheKey = () => 'patelnia-druk';
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, texUniforms);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow; varying vec3 wP, wN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow; wP = position; wN = normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vGlow; varying vec3 wP, wN; ${NOISE} ${TEX_GLSL}`).replace('#include <map_fragment>', `#include <map_fragment>
        if (vMapUv.y > ${(1 - 800 / PY).toFixed(5)}) { // murale leżą na lanym betonie: faktura, styki szalunku, przybrudzenia i wytarta farba
          vec3 n = normalize(wN); vec2 q = vec2(dot(wP.xz, vec2(-n.z, n.x)), wP.y), tp = vec2(q.x, -q.y), dx = dFdx(tp), dy = dFdy(tp); float px = max(fwidth(q.x), fwidth(q.y)), mid = 1. - smoothstep(0.02, 0.12, px), tm = TEX_M[${TEX['beton-lany']}], on = texOn() * (1. - smoothstep(0.12, 0.25, px)); vec3 c = diffuseColor.rgb;
          if (on > 0.) { vec4 t = texUnpack(textureGrad(tMat, vec3(tp * tm, ${TEX['beton-lany']}.), dx * tm, dy * tm)); c *= mix(1., 1. + (t.x - 1.) * 1.9, on); if (uTex > 1.5) kwBump = vec3(-n.z * t.y, -t.z, n.x * t.y) * on * 1.4; }
          float s = abs(fract(q.x / 2.71 + 0.5) - 0.5) * 2.71; c *= 1. - 0.34 * mid * (1. - smoothstep(0.006, 0.006 + max(px, 0.006), s));
          c *= 0.90 + 0.13 * nVal(q * vec2(0.5, 0.7) + 3.) + 0.09 * nVal(q * vec2(1.9, 2.3) + 7.); if (mid > 0. && wP.y < -2.1) c = mix(c, vec3(0.34, 0.33, 0.31), smoothstep(0.80, 0.86, nVal(q * 4.6 + 11.) * 0.7 + 0.3 * nVal(q * 13.)) * smoothstep(-2.1, -3.8, wP.y) * mid * 0.75);
          diffuseColor.rgb = c; }`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vGlow;');
    };
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
  }
}

// Posadzka: drobna kostka w wachlarzach z jaśniejszymi pasami; `shade` z koloru wierzchołka.
function paving(worldUniforms) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }), a = (FRAME.angle * Math.PI) / 180, F = (v) => v.toFixed(4); m.customProgramCacheKey = () => 'patelnia-kostka';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLamps = worldUniforms.uLamps;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 gp;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngp = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 gp; uniform float uLamps; float pLit = 0.; ${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = gp - vec2(${F(FRAME.x)}, ${F(FRAME.z)}), p = vec2(q.x * ${F(Math.cos(a))} + q.y * ${F(Math.sin(a))}, -q.x * ${F(Math.sin(a))} + q.y * ${F(Math.cos(a))}); float w = max(length(dFdx(p)), length(dFdy(p)));
        float band = step(0.86, fract(p.x / 7.2 + 0.2)), S = mix(0.11, 0.4, band); vec2 c = p / S; c.x += 0.5 * mod(floor(c.y), 2.); float f = 1. - smoothstep(0.12, 0.6, w / S);
        vec2 j = abs(fract(c) - 0.5); float gap = smoothstep(0.40, 0.49, max(j.x, j.y)), tone = nHash(floor(c));
        vec3 col = mix(vec3(0.36, 0.345, 0.32), vec3(0.50, 0.48, 0.44), band); col *= 1. + (tone - 0.5) * 0.34 * f; col *= 1. - 0.38 * gap * f - 0.07 * (1. - f);
        col *= 0.82 + 0.34 * nFbm(p * 0.22) ; col *= 1. - 0.16 * smoothstep(0.62, 0.8, nFbm(p * 1.1 + 9.)); col *= 1. - 0.35 * smoothstep(0.80, 0.84, nVal(p * 3.1)) * smoothstep(0.03, 0.0, w) * 0.6;
        // Nocą: blask witryn i tub na posadzce, plamy pod kulami na murze południowym, świetlówki w przedsionku.
        pLit = 0.75 * exp(-max(0., p.y - 15.) / 6.) * smoothstep(-26., -16., p.x) + 0.45 * exp(-pow((p.y - 39. - 0.28 * min(p.x, 0.)) / 4.5, 2.)) * (0.6 + 0.4 * cos(p.x * 0.84)) + 0.9 * step(vColor.r, 0.7);
        diffuseColor.rgb = col * vColor.rgb; }`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1., 0.76, 0.50) * pLit * uLamps * 0.8;');
  };
  return m;
}

// Kosz: stalowe pręty w dwóch obręczach, worek w środku, daszek na trzech słupkach, popielnica i tabliczka.
function koszPatelni(G, d) {
  const S = mat('ocynk', 0xa8a49a), n = 22; G.push(walec([[0.27, 0], [0.27, 0.03], [0.25, 0.04], [0, 0.04]], 0, 0, M.ciemny, 24), walec([[0.225, 0.05], [0.235, 0.1], [0.235, 0.8]], 0, 0, M.szpara, 20), walec([[0.24, 0.8], [0.232, 0.55]], 0, 0, M.czarny, 20)); for (const [y, h] of [[0.06, 0.05], [0.74, 0.07]]) G.push(walec([[0.262, y], [0.296, y], [0.3, y + 0.008], [0.3, y + h - 0.008], [0.296, y + h], [0.262, y + h]], 0, 0, S, 28));
  for (let i = 0; i < n; i++) { const t = (i / n) * 2 * Math.PI; G.push(deska(0.03, 0.66, 0.008, 0, 0.42, 0.279, S).rotateY(t)); }
  G.push(walec([[0.262, 0.68], [0.272, 0.7], [0.27, 0.81], [0.262, 0.83], [0.24, 0.79]], 0, 0, M.czarny, 22), walec([[0.235, 0.6], [0.12, 0.66], [0, 0.64]], 0, 0, mat('plastik', 0x3a3a38), 14)); // brzeg worka i śmieci
  for (let i = 0; i < 3; i++) { const t = 0.5 + (i / 3) * 2 * Math.PI; G.push(rura([[Math.cos(t) * 0.265, 0.78, Math.sin(t) * 0.265], [Math.cos(t) * 0.255, 1.0, Math.sin(t) * 0.255]], 0.011, S, 0, 8)); }
  G.push(walec([[0, 0.985], [0.27, 0.985], [0.3, 0.995], [0.3, 1.01], [0.2, 1.05], [0.1, 1.062], [0.09, 1.05], [0, 1.05]], 0, 0, S, 28), krazek(0.06, 0.02, 0, 1.045, 0, M.ciemny, 'y', 16), klocek(0.24, 0.3, 0.01, 0, 0.42, 0.293, S, 0.004, 1)); for (const x of [-0.1, 0.1]) for (const y of [0.3, 0.54]) G.push(krazek(0.007, 0.004, x, y, 0.298, M.jasna, 'z', 6)); d.add([0, 0.42, 0.2986], X, Y, 0.2, 0.25, 'kosz');
}
export function patelnia({ propMaterial, lampMaterial, worldUniforms }) {
  const c = new Carver({ ...FRAME, as: 'granit' }), gl = new Carver(FRAME), lm = new Carver(FRAME), T = new Print(c), PI = Math.PI;
  const wood = (a, b, y0, y1, t, col) => { // ściana o grubości t po lewej stronie kierunku a → b
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], A = [a[0] + n[0] * t, a[1] + n[1] * t], B = [b[0] + n[0] * t, b[1] + n[1] * t], s = Math.sign(t);
    c.face([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], col, [-n[0] * s, 0, -n[1] * s]); c.face([[A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]]], col, [n[0] * s, 0, n[1] * s]);
    c.face([[a[0], y1, a[1]], [b[0], y1, b[1]], [B[0], y1, B[1]], [A[0], y1, A[1]]], col, [0, 1, 0]);
    for (const [p, q, k] of [[a, A, -1], [b, B, 1]]) c.face([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], col, [(k * (b[0] - a[0])) / L, 0, (k * (b[1] - a[1])) / L]);
  };
  const lines = (l, fn) => { for (let i = 1; i < l.length; i++) fn(l[i - 1], l[i]); };
  const rail = (l, off, y0, y1, step = 0.18, col = BLUE) => lines(l, (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / L) * off, ((b[0] - a[0]) / L) * off], p = (t, y) => [a[0] + ((b[0] - a[0]) * t) / L + n[0], y, a[1] + ((b[1] - a[1]) * t) / L + n[1]]; c.bar(p(0, y1), p(L, y1), 0.055, col); c.bar(p(0, y0 + 0.08), p(L, y0 + 0.08), 0.035, col); const k = Math.max(1, Math.round(L / step)); for (let i = 0; i <= k; i++) c.bar(p((L * i) / k, y0), p((L * i) / k, y1), i % 12 ? 0.018 : 0.045, col); });

  // Mury: kolorowe lico, biały gzyms przy chodniku i niebieska balustrada od Marszałkowskiej.
  const wall = (l, t, top = 0.42) => lines(l, (a, b) => { wood(a, b, -D, -0.2, t, GREY); wood(a, b, -0.2, top, t * 1.12, WHITE); });
  wall(EAST, -0.35); wall(SOUTH, -0.35, 0.5); wall(WEST, -0.35, 0.5); wall(RAMPWALL, 0.25, 0.5); wall([EAST.at(-1), GATE.a], -0.35); wall([GATE.b, SOUTH[0]], -0.35, 0.5); wall(SIDES[0], -0.3); wall(SIDES[1], -0.3); wall(SIDES[2], 0.3); wall([[25.7, FRONT], [27.7, -7.9]], -0.3);
  rail([...EAST, GATE.a, GATE.b, SOUTH[0]], -0.18, 0.42, 1.1); for (const [i, t] of [[0, -0.15], [1, -0.15], [2, 0.15]]) rail(SIDES[i], t, 0.42, 1.1); rail([[25.7, FRONT], [27.7, -7.9]], -0.15, 0.42, 1.1); rail([[19.3, 26.7], [17.55, 33.7]], 0, 0.42, 1.1);
  rail(SOUTH.slice(0, 6), -0.18, 0.5, 1.08); rail(WEST, -0.18, 0.5, 1.08, 0.3, STEEL); rail(RAMPWALL, 0.12, 0.5, 1.08, 0.3, STEEL); rail(SOUTH.slice(5), -0.18, 0.5, 1.08, 0.3, STEEL);
  T.run(EAST, -D, -0.2, CELL.east, 24); T.run([EAST.at(-1), GATE.a], -D, -0.2, CELL.east, 24, 9); T.run([GATE.b, ...SOUTH], -D, -0.2, CELL.south, 24); T.run(WEST.slice(0, 6), -D, -0.2, CELL.south, 24, 6); T.run([[-24.8, 12.4], [-24.95, -0.1]], -D, -0.2, CELL.east, 24, 3);

  // Nadproża nad wejściami do przejścia, przedsionek i jego ściany.
  const lintel = (a, b, t) => { wood(a, b, -1.15, 0.42, t, WHITE); }; lintel(GATE.a, GATE.b, -0.35); T.wall(GATE.a, GATE.b, -1.1, -0.2, CELL.under, 0.25);
  lintel([17.55, 33.75], [22.5, 34.7], 0.25); lintel([17.8, 50.6], [12.8, 47.6], 0.25); rail([[17.55, 33.75], [22.5, 34.7]], 0.12, 0.42, 1.1); rail([[17.8, 50.6], [12.8, 47.6]], 0.12, 0.42, 1.1); T.wall([22.4, 34.65], [17.6, 33.72], -1.05, -0.35, CELL.under, 0.2, 0.03, 0.02, 0.6); T.wall([12.9, 47.65], [17.7, 50.55], -1.05, -0.35, CELL.under, 0.2, 0.03, 0.02, 0.6);

  // Schody: pełne stopnie z ciemnym noskiem, poręcze; pochylnia techniczna to jedna płyta.
  for (const s of STAIRS) {
    const L = Math.hypot(s.hi[0] - s.lo[0], s.hi[1] - s.lo[1]), d = [(s.hi[0] - s.lo[0]) / L, (s.hi[1] - s.lo[1]) / L], h = s.w / 2 + 0.12, P = (t, q, y) => [s.lo[0] + d[0] * t - d[1] * q, y, s.lo[1] + d[1] * t + d[0] * q];
    if (!s.n) { c.face([P(0, -h, -D), P(0, h, -D), P(L, h, 0), P(L, -h, 0)], 0x86847d, [0, 1, 0]); continue; }
    const go = L / s.n, up = D / s.n;
    for (let i = 0; i < s.n; i++) { const y = -D + i * up, t = i * go; c.face([P(t, -h, y), P(t, h, y), P(t, h, y + up - 0.03), P(t, -h, y + up - 0.03)], 0x7d7a73, [-d[0], 0, -d[1]]); c.face([P(t, -h, y + up - 0.03), P(t, h, y + up - 0.03), P(t, h, y + up), P(t, -h, y + up)], i === 0 || i === s.n - 1 ? 0xd2aa2c : 0x55534f, [-d[0], 0, -d[1]]); c.face([P(t, -h, y + up), P(t, h, y + up), P(t + 0.06, h, y + up), P(t + 0.06, -h, y + up)], i === 0 || i === s.n - 1 ? 0xd2aa2c : 0x5c5a55, [0, 1, 0]); c.face([P(t + 0.06, -h, y + up), P(t + 0.06, h, y + up), P(t + go, h, y + up), P(t + go, -h, y + up)], i % 2 ? STEP : 0x918e86, [0, 1, 0]); }
    for (const q of s.w > 5.5 ? [-h + 0.12 + PORECZ, 0, h - 0.12 - PORECZ] : [-h + 0.12 + PORECZ, h - 0.12 - PORECZ]) { for (const y of [0.92, 0.6]) c.bar(P(0, q, -D + y), P(L, q, y), 0.045, STEEL); for (let i = 0; i <= 6; i++) c.bar(P((L * i) / 6, q, -D + (D * i) / 6), P((L * i) / 6, q, -D + (D * i) / 6 + 0.92), 0.04, STEEL); }
  }

  // Tuba: niebieskie łuki i płatwie, mleczny poliwęglan. cu, v0…v1 w układzie rzeźbiarza; y = linia oparcia.
  const vault = (cu, r, rise, y, v0, v1, bays, w = 0.11, seg = 14, tint = 0xbfd3e6) => {
    const q = (k, off = 0) => { const t = PI - (PI * k) / seg; return [cu + Math.cos(t) * (r + off), y + Math.sin(t) * (rise + off)]; };
    for (let b = 0; b <= bays; b++) { const v = v0 + ((v1 - v0) * b) / bays; for (let k = 0; k < seg; k++) { const A = q(k), B = q(k + 1); const e = 0.12 * w / Math.max(0.05, Math.hypot(B[0] - A[0], B[1] - A[1])), dx = (B[0] - A[0]) * e * 1.2, dy = (B[1] - A[1]) * e * 1.2; c.bar([A[0] - dx, A[1] - dy, v], [B[0] + dx, B[1] + dy, v], b === bays || !b ? w * 1.6 : w, BLUE); } }
    for (const k of [0, 2, 5, 7, 9, 12, 14].map((k) => (k * seg) / 14)) { const A = q(k, 0.03); c.bar([A[0], A[1], v0], [A[0], A[1], v1], w * 0.8, BLUE); }
    for (let k = 0; k < seg; k++) { const A = q(k, 0.02), B = q(k + 1, 0.02), n = [(A[0] + B[0]) / 2 - cu, ((A[1] + B[1]) / 2 - y) * 1.2, 0]; gl.face([[A[0], A[1], v0], [B[0], B[1], v0], [B[0], B[1], v1], [A[0], A[1], v1]], tint, n); }
  };
  // Szczyt z przeszkleniem i portalem: belka z tablicą, słupki, otwarte skrzydła.
  const gable = (cu, r, rise, y, foot, v, door, sign) => {
    const seg = 14, arc = Array.from({ length: seg + 1 }, (_, k) => { const t = PI - (PI * k) / seg; return [cu + Math.cos(t) * r, y + Math.sin(t) * rise]; }), Y = foot + 2.45, hw = r - 0.08;
    const top = arc.filter((p) => p[1] > Y + 0.75); if (top.length > 2) gl.face(top.map(([a, b]) => [a, b, v]), 0xcfdde8, [0, 0, 1]);
    c.box(cu - hw, cu + hw, v - 0.09, v + 0.09, Y, Y + 0.75, NAVY, { bottom: true }); T.wall([cu - sign / 2, v + 0.1], [cu + sign / 2, v + 0.1], Y + 0.03, Y + 0.03 + Math.min(0.7, sign / 8), CELL.portal, 0.3);
    for (const k of [-1, -0.5, 0, 0.5, 1]) { const u = cu + k * r * 0.94, p = Math.sqrt(Math.max(0, 1 - (k * 0.94) ** 2)) * rise + y; if (p > Y + 0.8) c.bar([u, Y + 0.75, v], [u, p, v], 0.07, BLUE); }
    for (const k of [-1, 1]) { const e = cu + k * hw; gl.face([[cu + k * door, foot + 0.05, v], [e, foot + 0.05, v], [e, Y, v], [cu + k * door, Y, v]], 0xb7c9d8, [0, 0, 1]); for (const u of [door, (door + hw) / 2, hw]) c.bar([cu + k * u, foot, v], [cu + k * u, Y, v], 0.09, BLUE); c.box(cu + k * door - 0.03, cu + k * door + 0.03, v, v + 0.95, foot + 0.05, foot + 2.2, BLUE); }
  };
  const disc = (cu, y, v, r = 0.62) => { c.box(cu - 0.05, cu + 0.05, v - 0.12, v, y - 0.75, y, BLUE); T.wall([cu - r, v], [cu + r, v], y - r, y + r, CELL.m, 0.45, 0.06); T.wall([cu + r, v - 0.1], [cu - r, v - 0.1], y - r, y + r, CELL.m, 0.45, 0.06); };

  // Kosze stoją w zestawie z windami.
  const windy = new Zestaw(), bin = (u, v, y) => windy.dodaj(...toWorld(u, v), FRAME.angle, koszPatelni, y);
  for (const [i, t] of TUBES.entries()) {
    const cu = (t.u0 + t.u1) / 2, r = (t.u1 - t.u0) / 2 - 0.12, y = -D + 0.75, rise = 0.5 - y; vault(cu, r, rise, y, t.v0 + 0.1, t.v1, 8);
    for (const k of [-1, 1]) c.box(cu + k * (r + 0.1), cu + k * (r - 0.18), t.v0, t.v1, -D, y + 0.05, STONE);
    gable(cu, r, rise, y, -D, t.v1, 2.1, 6.6); disc(cu, 0.62, t.v1 + 0.15);
    // Wnętrze: bramki, automaty i ściana z zejściem na antresolę.
    if (!OPEN) T.wall([cu - r, t.v0 + 0.1], [cu + r, t.v0 + 0.1], -D, -0.3, CELL.gate, 0.55); if (!OPEN) for (let k = -3; k <= 3; k++) { c.box(cu + k * 0.95 - 0.12, cu + k * 0.95 + 0.12, 4.3, 5.6, -D, -D + 1.02, 0xb4b8ba); c.box(cu + k * 0.95 - 0.1, cu + k * 0.95 + 0.1, 4.6, 5.3, -D + 1.02, -D + 1.1, NAVY); gl.face([[cu + k * 0.95 + 0.12, -D + 0.25, 4.95], [cu + k * 0.95 + 0.83, -D + 0.25, 4.95], [cu + k * 0.95 + 0.83, -D + 1.5, 4.95], [cu + k * 0.95 + 0.12, -D + 1.5, 4.95]], 0xdbe8f0, [0, 0, 1]); }
    if (!OPEN) for (const k of [0, 1]) { const u = cu + (i ? 1 : -1) * (r - 0.75), v = 8 + k * 1.4; c.box(u - 0.35, u + 0.35, v - 0.45, v + 0.45, -D, -D + 1.95, k ? 0xe0b52a : BLUE); const s = i ? -1 : 1; T.wall([u + s * 0.36, v + s * 0.35], [u + s * 0.36, v - s * 0.35], -D + 0.9, -D + 1.8, poster(5 + k), 0.6); }
    for (const v of [3, 7, 11]) T.quad([[cu - 0.9, 0.18, v - 0.07], [cu + 0.9, 0.18, v - 0.07], [cu + 0.9, 0.18, v + 0.07], [cu - 0.9, 0.18, v + 0.07]], [0, -1, 0], CELL.white, 1.5);
    for (const k of [-1, 1]) bin(cu + k * 4.35, t.v1 + 0.6, -D);
  }
  // Lico budynku metra między tubami, attyka z obróbką i barierka na dachu.
  if (OPEN) for (const [a, b] of FACE) wood([Math.max(a, -24.8), FRONT], [b, FRONT], -D, -0.55, -0.3, WHITE);
  for (const [a, b] of [[-24.8, 25.7]]) { wood([a, FRONT], [b, FRONT], OPEN ? -0.55 : -D, 0.55, -0.3, WHITE); c.box(a, b, FRONT - 0.36, FRONT + 0.06, 0.55, 0.63, BLUE); rail([[a, FRONT], [b, FRONT]], -0.15, 0.63, 1.12, 0.16); c.box(a, b, FRONT - 0.02, FRONT + 0.1, -0.55, -0.3, BLUE); }
  [[-24.6, -21.2, 3], [-11.4, -8.75, 4], [-6.45, -3.6, 5], [5.1, 8.05, 2], [10.35, 12.8, 1], [21.2, 24.8, 7]].forEach(([a, b, i]) => T.wall([a, FRONT], [b, FRONT], -D + 0.08, -1.05, shop(i), 0.55, 0.08));
  if (OPEN) for (const [a, b] of [[-8.6, -6.6], [8.2, 10.2]]) for (const u of [a, b]) c.box(u - 0.06, u + 0.06, FRONT - 0.3, FRONT + 0.19, -D, -0.55, BLUE), u === a && c.box(a, b, FRONT - 0.28, FRONT + 0.18, -1.33, -0.5, NAVY, { bottom: true }); // ościeżnice i nadproża przejść do korytarza wind, między lokalami
  // Niski przeszklony pawilon: ciemny pas reklam, niebieska rama i ażurowa balustrada na dachu z papy.
  { const { u0, u1, v1, h } = PAVILION, y = -D + h; if (!OPEN) c.box(u0, u1, 0, v1, -D, -D + 0.35, STONE); else for (const u of [u0, u1 - 0.14]) c.box(u, u + 0.14, 0, v1, -D, -D + 0.35, STONE); c.box(u0 - 0.15, u1 + 0.15, 0, v1 + 0.15, y - 0.5, y, NAVY, { top: mat('beton', 0x4c4d4e) }); c.box(u0 - 0.2, u1 + 0.2, 0, v1 + 0.2, y, y + 0.08, BLUE, { top: mat('beton', 0x4c4d4e) }); rail([[u0, 0], [u0, v1], [u1, v1], [u1, 0]], 0, y + 0.08, y + 0.85, 0.22);
    for (let k = 0; k < 4; k++) { const a = 0.2 + k * 3.6; T.wall([u0, a], [u0, a + 3.5], -D + 0.35, y - 0.5, shop([6, 0, 3, 5][k]), 0.6, 0.03); T.wall([u1, a + 3.5], [u1, a], -D + 0.35, y - 0.5, shop([2, 4, 7, 6][k]), 0.6, 0.03); } if (OPEN) { // lokale mają grubość: ściana od środka z płytek i okienkami, szczyty z plakatami, słupy z blachy
      STALLS.forEach((q, i) => { const e = i ? q.u0 : q.u1, w = q.u1 - q.u0, top = y - 0.5, a = i ? [e, q.v0] : [e, q.v1], b = i ? [e, q.v1] : [e, q.v0]; c.box(q.u0 + 0.01, q.u1 - 0.01, q.v0, q.v1, -D, top, 0xd8d2c4);
        T.run([a, b], -D + 0.14, top - 0.02, CELL.tile, 4.6); c.box(e - 0.02, e + 0.02, q.v0, q.v1 + 0.015, -D, -D + 0.14, STONE); c.box(q.u0 - 0.02, q.u1 + 0.02, q.v1, q.v1 + 0.02, -D, -D + 0.35, STONE);
        if (!i) { T.wall([e, 14.15], [e, 11.2], -D + 0.14, top - 0.04, shop(2), 0.6, 0.04); T.wall([e, 11.05], [e, 8.4], -D + 0.14, top - 0.04, shop(5), 0.6, 0.04); T.wall([q.u0 + 0.12, q.v1], [q.u1 - 0.12, q.v1], -D + 0.62, -D + 0.62 + (w - 0.24) * 1.31, poster(3), 0.25, 0.04); } else for (let k = 0; k < 6; k++) T.wall([e, 0.9 + k * 2.3], [e, 2 + k * 2.3], -D + 0.75, -D + 2.19, poster((k * 4 + 1) % 9), 0.25, 0.04); });
      for (const [u, v] of [...POSTS, [u1 - 0.1, v1 - 0.12]]) { c.box(u - 0.1, u + 0.1, v - 0.1, v + 0.1, -D, y - 0.5, WHITE); c.box(u - 0.14, u + 0.14, v - 0.14, v + 0.14, -D, -D + 0.12, STEEL); } c.face([[u0, y - 0.49, 0], [u1, y - 0.49, 0], [u1, y - 0.49, v1], [u0, y - 0.49, v1]], 0xcfc8ba, [0, -1, 0]); c.box(-0.6, 2, v1 - 1.5, v1 - 0.35, -D, -D + 0.012, 0x3a3b3c, { top: 0x3a3b3c }); for (const [u, v] of [[-1.9, 13.6], [4.1, 13.6]]) c.lathe(u, v, [[0.2, -D], [0.21, -D + 0.62], [0.16, -D + 0.66], [0.15, -D + 0.55]], 12, 0x8f9498); }
    else for (let k = 0; k < 2; k++) T.wall([u0 + 0.1 + k * 4.2, v1], [u0 + 4.2 + k * 4.2, v1], -D + 0.35, y - 0.5, shop([6, 3][k]), 0.6, 0.03);
    for (let k = 0; k < 6; k++) T.wall([u0 - 0.15, 0.6 + k * 2.3], [u0 - 0.15, 2.4 + k * 2.3], y - 0.47, y - 0.03, CELL.white, 0.02, 0.02, 0, 0.1); for (const [u, v] of [[-1, 4], [2.6, 9]]) { c.box(u - 0.7, u + 0.7, v - 0.5, v + 0.5, y, y + 0.7, mat('ocynk', 0xb9bbbb)); } }
  for (const [u, v] of [[5.6, 40.6], [-8, 37.2], [-21.8, 26.5], [21.6, 16], [6.4, 15.4]]) bin(u, v, -D);
  // Poziom ulicy: wieże wind z różowobeżowych płytek, billboard na niebieskiej kratownicy, świetliki.
  const tiled = (u0, u1, v0, v1, y0, y1) => { const nu = Math.round((u1 - u0) / 0.42), nv = Math.round((v1 - v0) / 0.42), ny = Math.round((y1 - y0) / 0.42), tone = (i, j, s) => { const k = ((i * 7 + j * 13 + s * 5) % 9) / 9; return mat('granit', 0.52 + k * 0.05, 0.44 + k * 0.045, 0.38 + k * 0.04); }, G = 0.012;
    c.box(u0, u1, v0, v1, y0, y1, 0x7a6d62);
    for (const [s, n, len, at2] of [[0, nu, u1 - u0, (t, o) => [u0 + t, v0 - o]], [1, nu, u1 - u0, (t, o) => [u0 + t, v1 + o]], [2, nv, v1 - v0, (t, o) => [u0 - o, v0 + t]], [3, nv, v1 - v0, (t, o) => [u1 + o, v0 + t]]]) for (let i = 0; i < n; i++) for (let j = 0; j < ny; j++) { const a = at2((len * i) / n + G, 0.012), b = at2((len * (i + 1)) / n - G, 0.012), p = y0 + ((y1 - y0) * j) / ny + G, q = y0 + ((y1 - y0) * (j + 1)) / ny - G; c.face([[a[0], p, a[1]], [b[0], p, b[1]], [b[0], q, b[1]], [a[0], q, a[1]]], tone(i, j, s), [[0, 0, -1], [0, 0, 1], [-1, 0, 0], [1, 0, 0]][s]); } };
  for (const l of LIFTS) { const cu = (l.u0 + l.u1) / 2; tiled(l.u0, l.u1, l.v0, l.v1, 0, 3.3); c.box(l.u0 - 0.12, l.u1 + 0.12, l.v0 - 0.12, l.v1 + 0.12, 3.3, 3.5, BLUE); windy.dodaj(...toWorld(cu, l.v0 - 0.012), FRAME.angle + 180, (G, d) => wejscieWindy(G, d, { tablica: 2.62 })); vault(cu, 1.05, 0.75, 2.35, l.v0 - 1.7, l.v0, 2, 0.07, 14); for (const k of [-1, 1]) c.bar([cu + k * 1.05, 0, l.v0 - 1.6], [cu + k * 1.05, 2.35, l.v0 - 1.6], 0.08, BLUE); disc(cu, 3.95, l.v0 + 0.4, 0.45); }
  { const b = BOARD; for (const u of [b.u0 + 1.2, 0.5, b.u1 - 1.2]) { c.box(u - 0.13, u + 0.13, b.v - 0.13, b.v + 0.13, 0, b.y1, BLUE); c.bar([u, 0.1, b.v - 1.7], [u, b.y1 - 0.8, b.v - 0.2], 0.12, BLUE); } for (let k = 0; k < 8; k++) { const u = b.u0 + ((b.u1 - b.u0) * k) / 8, e = b.u0 + ((b.u1 - b.u0) * (k + 1)) / 8; c.bar([u, b.y0 - 0.05, b.v], [e, b.y0 - 0.65, b.v], 0.06, BLUE); c.bar([u, b.y0 - 0.65, b.v], [e, b.y0 - 0.05, b.v], 0.06, BLUE); } c.bar([b.u0, b.y0 - 0.65, b.v], [b.u1, b.y0 - 0.65, b.v], 0.09, BLUE);
    c.box(b.u0, b.u1, b.v - 0.22, b.v + 0.22, b.y0, b.y1, DARK); T.wall([b.u0 + 0.1, b.v + 0.22], [b.u1 - 0.1, b.v + 0.22], b.y0 + 0.1, b.y1 - 0.1, CELL.back, 0.12); T.wall([b.u1 - 0.1, b.v - 0.22], [b.u0 + 0.1, b.v - 0.22], b.y0 + 0.1, b.y1 - 0.1, CELL.back, 0.12); }
  for (const u of [-4.5, 5.5]) { c.box(u - 1, u + 1, -5.4, -2.2, 0, 0.3, STONE); vault(u, 0.9, 0.7, 0.3, -5.3, -2.3, 3, 0.05, 14); }
  // Winda z chodnika na dolny poziom.
  { const R = CABIN, m = [R.reduce((s, p) => s + p[0], 0) / 4, R.reduce((s, p) => s + p[1], 0) / 4]; R.forEach((a, i) => { const b = R[(i + 1) % 4], o = [(a[0] + b[0]) / 2 - m[0], 0, (a[1] + b[1]) / 2 - m[1]]; gl.face([[a[0], -D, a[1]], [b[0], -D, b[1]], [b[0], 2.45, b[1]], [a[0], 2.45, a[1]]], 0xa9bccb, o); c.bar([a[0], -D, a[1]], [a[0], 2.5, a[1]], 0.1, STEEL); for (const y of [0.05, 2.45]) c.bar([a[0], y, a[1]], [b[0], y, b[1]], 0.1, STEEL); }); c.face(R.map(([u, v]) => [u, 2.55, v]), 0x6f7478, [0, 1, 0]);
    // Kabina stoi na poziomie chodnika; drzwi od ulicy i na dole, w murze placu.
    const [p, q, , o] = R, kat = FRAME.angle + (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / PI, srodek = (a, b, k) => toWorld((a[0] + b[0]) / 2 + (((a[0] + b[0]) / 2 - m[0]) * k), (a[1] + b[1]) / 2 + (((a[1] + b[1]) / 2 - m[1]) * k));
    windy.dodaj(...toWorld(...m), kat, (G, d) => kabina(G, d, 1.62, 2.3)); windy.dodaj(...srodek(R[2], o, 0.045), kat, (G, d) => wejscieWindy(G, d, { w: 0.5, odstep: 0.29 })); windy.dodaj(...srodek(p, q, 0.06), kat + 180, (G, d) => wejscieWindy(G, d, { w: 0.5, odstep: 0.29, tablica: 2.62 }), -D); }

  // Latarnie: mleczne kule na krótkich słupkach wzdłuż murów.
  const globe = (u, v, y) => { c.lathe(u, v, [[0.07, y], [0.05, y + 0.1], [0.035, y + 0.2], [0.035, y + 1.75], [0.09, y + 1.8]], 8, mat('lakier', 0xd8d8d4)); lm.lathe(u, v, [[0.02, y + 1.8], [0.13, y + 1.84], [0.21, y + 1.95], [0.235, y + 2.06], [0.2, y + 2.19], [0.11, y + 2.28], [0.005, y + 2.3]], 12, [2.5, 2.5, 2.5]); };
  { let s = 3; for (const [line, y, t] of [[SOUTH, 0.5, 0.18], [WEST.slice(4), 0.5, 0.18]]) lines(line, (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]; for (; s < L; s += 7.5) globe(a[0] + ((b[0] - a[0]) * s) / L + n[0] * t, a[1] + ((b[1] - a[1]) * s) / L + n[1] * t, y); s -= L; }); }

  // Posadzka na dnie; w przedsionku i tubach ciemniejsza.
  const fl = new MeshBuilder(), W = (r) => r.map(([u, v]) => toWorld(u, v)); polygon(fl, earcut, [W(HOLES[0]), ...(OPEN ? PAVILION_WELLS.map((r) => (signedArea(r) > 0 ? [...r].reverse() : r)) : [])], -D, new THREE.Color(1, 1, 1)); for (const t of TUBES) polygon(fl, earcut, [W([[t.u0, t.v0], [t.u1, t.v0], [t.u1, t.v1], [t.u0, t.v1]])], -D + 0.004, new THREE.Color(0.8, 0.8, 0.8));

  // Tuby po północnej stronie stacji: ta sama konstrukcja, w środku prawdziwe schody w dół.
  for (const m of METROS) {
    const A = (m.angle * PI) / 180, h = m.w / 2 - 0.12, q = shaft(m), n = 26; for (const k of [c, gl]) Object.assign(k, { x: m.x, z: m.z, c: Math.cos(A), s: Math.sin(A) });
    vault(0, h, m.rise, m.spring, 0.1, m.len, m.len > 12 ? 8 : 5, m.w > 5 ? 0.11 : 0.085);
    for (const k of [-1, 1]) { c.box(k * (h + 0.1), k * (h - 0.2), 0, m.len, 0, 0.55, STONE); if (m.spring > 0.6) { gl.face([[k * h, 0.55, 0], [k * h, 0.55, m.len], [k * h, m.spring, m.len], [k * h, m.spring, 0]], 0xb7cbdd, [k, 0, 0]); for (let i = 0; i <= 5; i++) c.bar([k * h, 0.5, (m.len * i) / 5 + (i ? 0 : 0.1)], [k * h, m.spring, (m.len * i) / 5 + (i ? 0 : 0.1)], 0.09, BLUE); } if (OPEN) continue; c.face([[k * q.u, -D, q.v0], [k * q.u, -D, q.top], [k * q.u, 0.02, q.top], [k * q.u, 0.02, q.v0]], 0xa89f92, [-k, 0, 0]); c.bar([k * (q.u - 0.12), 0.95, q.top], [k * (q.u - 0.12), -D + 0.95, q.foot], 0.05, STEEL); }
    c.box(-h, h, 0, 0.12, 0, m.spring + 0.4, 0xb9b0a3); if (!OPEN) { c.face([[-q.u, 0.02, q.v0], [q.u, 0.02, q.v0], [q.u, 0.02, 0.1], [-q.u, 0.02, 0.1]], 0x8f8b82, [0, 1, 0]); T.wall([-q.u, q.v0], [q.u, q.v0], -D, -D + 2.6, CELL.gate, 0.6, 0.02); c.face([[-q.u, -D + 2.6, q.v0], [q.u, -D + 2.6, q.v0], [q.u, 0.02, q.v0], [-q.u, 0.02, q.v0]], 0xa89f92, [0, 0, 1]);
    c.face([[-q.u, -D, q.v0], [q.u, -D, q.v0], [q.u, -D, q.foot], [-q.u, -D, q.foot]], 0x6f6d68, [0, 1, 0]); c.face([[-h, 0.012, q.top], [h, 0.012, q.top], [h, 0.012, m.len], [-h, 0.012, m.len]], 0x827f78, [0, 1, 0]);
    const go = (q.top - q.foot) / n, up = D / n; for (let i = 0; i < n; i++) { const y = -D + i * up, v = q.foot + i * go; c.face([[-q.u, y, v], [q.u, y, v], [q.u, y + up, v], [-q.u, y + up, v]], i === n - 1 ? 0xd2aa2c : 0x6d6a65, [0, 0, -1]); c.face([[-q.u, y + up, v], [q.u, y + up, v], [q.u, y + up, v + go], [-q.u, y + up, v + go]], STEP, [0, 1, 0]); } }
    const door = m.w > 5 ? 2.1 : 1.15; gable(0, h, m.rise, m.spring, 0, m.len, door, m.w > 5 ? 6 : 3); disc(0, m.spring + m.rise + 0.45, m.len + 0.15, m.w > 5 ? 0.6 : 0.42);
    T.quad([[-0.7, m.spring + m.rise - 0.35, m.len * 0.3], [0.7, m.spring + m.rise - 0.35, m.len * 0.3], [0.7, m.spring + m.rise - 0.35, m.len * 0.3 + 0.12], [-0.7, m.spring + m.rise - 0.35, m.len * 0.3 + 0.12]], [0, -1, 0], CELL.white, 1.4);
  }

  // Maskę głębi z otworami robi src/underground/maska.js.

  const glass = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }); glass.customProgramCacheKey = () => 'patelnia-szklo';
  glass.onBeforeCompile = (sh) => { sh.uniforms.uLamps = worldUniforms.uLamps; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamps;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(0.62, 0.70, 0.78) * uLamps * 0.35;'); };
  const floor = new THREE.Mesh(fl.build(), paving(worldUniforms)); floor.receiveShadow = true; const pane = gl.mesh(glass, { cast: false }); pane.renderOrder = 3;
  const out = [floor, c.mesh(propMaterial), T.mesh(), lm.mesh(lampMaterial), pane]; for (const m of out) m.name = 'patelnia'; out.push(...windy.siatki('windy patelni', 90)); return out;
}
