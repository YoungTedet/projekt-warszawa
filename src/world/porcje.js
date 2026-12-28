// Dokładanie dużych rzeczy w trakcie gry po kawałku: najwyżej kilka milisekund liczenia i kilka MB dla karty na klatkę. Bez tego postacie zatrzymywały grę na 0,3–0,75 s.
// Tekstury KTX2 idą warstwa po warstwie przez `layerUpdates` z three, więc w pamięci nie powstaje kopia całej tablicy.
import * as THREE from 'three';

// Zadanie po następnej klatce, a nie w jej środku; karta przeglądarki w tle nie rysuje klatek, więc jest też limit czasu.
export const klatka = () => new Promise((ok) => { let done = false; const end = () => { if (!done) { done = true; clearTimeout(t); setTimeout(ok, 0); } }, t = setTimeout(end, 60); if (typeof requestAnimationFrame === 'function') requestAnimationFrame(end); });

// Czeka, aż karta skończy to, co dostała (najwyżej 2 s). Pytanie o znacznik nie zatrzymuje gry, a zwykłe pytania do WebGL (rozszerzenia, uniformy) stoją, dopóki kolejka nie zejdzie.
export async function karta(renderer) {
  const gl = renderer.getContext(), s = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!s) return klatka(); gl.flush(); const t0 = performance.now();
  do await klatka(); while (gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t0 < 2000 && !gl.isContextLost()); gl.deleteSync(s);
}

// `await porcje.krok(bajty)` po każdym kawałku pracy: puszcza klatkę, gdy minął czas, a gdy do karty poszło dość danych, czeka też, aż je przyjmie.
// Na wolnym albo zajętym komputerze klatka trwa dłużej, więc porcja rośnie do ok. 30% jej czasu (najwyżej 12 ms). Ze stałą porcją wczytywanie ciągnęło się tam minutami.
export class Porcje {
  constructor(renderer = null, ms = 4, bajty = 6e6) { this.renderer = renderer; this.ms = this.min = ms; this.limit = bajty; this.t0 = performance.now(); this.n = 0; }
  async krok(bajty = 0) {
    this.n += bajty; const pelne = this.n >= this.limit, t = performance.now(); if (!pelne && t - this.t0 < this.ms) return;
    if (pelne && this.renderer) await karta(this.renderer); else { await klatka(); this.ms = Math.max(this.min, Math.min(12, 0.3 * (performance.now() - t))); } this.t0 = performance.now(); this.n = 0;
  }
}

// Osobne pliki KTX2 tego samego formatu i rozmiaru jako jedna tablica na karcie. `pliki` = adresy, null = warstwa pusta (przezroczysta czerń). Naraz wczytuje się `naraz` plików, a po wysłaniu każdy zwalnia pamięć.
// Tablicę można potem uzupełniać: `await t.userData.warstwa(numer, adres)`; warstwy zapasowe zamów jako null.
export async function tablicaKTX2(renderer, loader, pliki, { kolor = false, powtarzaj = false, anizotropia = 4, porcje = new Porcje(renderer), naraz = 4, pomin = 0 } = {}) { // pomin: ile największych poziomów opuścić
  const praca = pliki.map((p, i) => [p, i]).filter((q) => q[0]); let t = null, teraz = null, kolej = Promise.resolve();
  const zaloz = (a) => { // sam przydział pamięci, bez danych; three woła potem subarray() tylko dla zgłoszonej warstwy
    t = new THREE.CompressedArrayTexture(a.mipmaps.map((m, l) => ({ width: m.width, height: m.height, data: { BYTES_PER_ELEMENT: 1, subarray: () => teraz.mipmaps[l].data } })), a.mipmaps[0].width, a.mipmaps[0].height, pliki.length, a.format, a.type);
    t.minFilter = a.mipmaps.length > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = kolor ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = anizotropia; if (powtarzaj) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData.warstwa = warstwa;
    t.source.dataReady = false; t.needsUpdate = true; renderer.initTexture(t); t.source.dataReady = true;
  };
  const warstwa = async (nr, plik, l = loader) => {
    const q = await l.loadAsync(plik), a = { format: q.format, type: q.type, mipmaps: q.mipmaps.slice(pomin), dispose: () => q.dispose() }; /* q bywa wspólne: ten sam plik pobierany w tej chwili przez kogoś innego (postać z misji) */ const wyslij = async () => {
      if (!t) { zaloz(a); await porcje.krok(Infinity); } const p = t.mipmaps; if (a.format !== t.format || a.mipmaps.length !== p.length || a.mipmaps[0].width !== p[0].width || a.mipmaps[0].height !== p[0].height) throw new Error(`KTX2: inny format lub rozmiar: ${plik} (${a.format}, ${a.mipmaps.length} × ${a.mipmaps[0]?.width}, tablica ${t.format}, ${p.length} × ${p[0].width})`);
      teraz = a; t.addLayerUpdate(nr); t.needsUpdate = true; try { renderer.initTexture(t); } finally { teraz = null; } const n = a.mipmaps.reduce((s, m) => s + m.data.byteLength, 0); a.dispose(); await porcje.krok(n);
    };
    const moja = kolej.then(wyslij); kolej = moja.catch(() => {}); return moja; // na kartę zawsze po jednej, w kolejności przyjścia
  };
  await Promise.all(Array.from({ length: Math.min(naraz, praca.length) }, async () => { while (praca.length) { const [p, i] = praca.shift(); await warstwa(i, p); } })); return t;
}

// Tekstura danych RGBA wgrywana pasami wierszy. Pas to osobny wycinek danych, bo przy `updateRanges` Safari przegląda całą tablicę od początku i każdy następny pas trwa dłużej (20–47 ms).
export async function wgrajPasami(renderer, t, porcje = new Porcje(renderer)) {
  const { width, height, data } = t.image, W = width * 4, pas = Math.max(1, Math.floor(1e6 / (W * data.BYTES_PER_ELEMENT))), od = new THREE.Vector2(); t.source.dataReady = false; t.needsUpdate = true; renderer.initTexture(t); t.source.dataReady = true; await porcje.krok(Infinity);
  for (let y = 0; y < height; y += pas) { const n = Math.min(pas, height - y), d = new THREE.DataTexture(data.subarray(y * W, (y + n) * W), width, n, t.format, t.type); renderer.copyTextureToTexture(d, t, null, od.set(0, y)); await porcje.krok(n * W * data.BYTES_PER_ELEMENT); }
}

// Wierzchołki siatki wysyłane po jednym atrybucie: siatka z niewidocznym materiałem trafia w three do kolejki, więc bufor idzie na kartę, ale nic się nie rysuje.
export async function wgrajSiatke(renderer, g, porcje = new Porcje(renderer)) {
  const scena = new THREE.Scene(), cel = new THREE.WebGLRenderTarget(1, 1), kamera = new THREE.Camera(), m = new THREE.MeshBasicMaterial({ visible: false });
  for (const k in g.attributes) {
    const a = g.attributes[k], q = new THREE.BufferGeometry(), o = new THREE.Mesh(q, m); q.setAttribute(k, a); o.frustumCulled = false; scena.children = [o]; const stary = renderer.getRenderTarget(), cien = renderer.shadowMap.autoUpdate, dirty = renderer.shadowMap.needsUpdate;
    try { renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false; renderer.setRenderTarget(cel); renderer.render(scena, kamera); } finally { renderer.setRenderTarget(stary); renderer.shadowMap.autoUpdate = cien; renderer.shadowMap.needsUpdate = dirty; q.deleteAttribute(k); q.dispose(); } await porcje.krok((a.data ?? a).array.byteLength);
  }
  cel.dispose(); m.dispose();
}

// Duże płótno (atlas szyldów, reklam) wysłane w całości zatrzymuje grę na 30–150 ms. Tu idzie pasami: najpierw sam przydział, potem wiersze jako zwykłe dane, a na końcu pomniejszenia.
// W trakcie tekstura jest pusta, więc wywołuj to, zanim siatka się pokaże.
export async function wgrajPlotno(renderer, t, porcje = new Porcje(renderer), pas = 4e6) {
  const c = t.image, { width: w, height: h } = c, g = c.getContext('2d'); if (!g || t.premultiplyAlpha || t.format !== THREE.RGBAFormat || t.type !== THREE.UnsignedByteType) return false;
  const n = Math.max(1, Math.floor(pas / (w * 4))), auto = t.mipmapsAutoUpdate, od = new THREE.Vector2(); t.source.dataReady = false; try { renderer.initTexture(t); } finally { t.source.dataReady = true; } await porcje.krok(Infinity);
  for (let y = 0; y < h; y += n) {
    const k = Math.min(n, h - y), d = new THREE.DataTexture(g.getImageData(0, y, w, k).data, w, k); od.set(0, t.flipY ? h - y - k : y);
    t.mipmapsAutoUpdate = auto && y + k >= h; renderer.copyTextureToTexture(d, t, null, od); await porcje.krok(Infinity);
  }
  t.mipmapsAutoUpdate = auto; return true;
}
// Wszystkie jeszcze nie wysłane płótna z materiałów (także z własnych uniformów shaderów, znanych po kompilacji) większe niż `od` pikseli.
export async function wgrajPlotna(renderer, materialy, od = 3e5) {
  const P = renderer.properties, porcje = new Porcje(renderer), lista = new Set(), dodaj = (t) => { const c = t?.isTexture && t.image; if (c && t.version > 0 && P.get(t).__version === undefined && typeof HTMLCanvasElement !== 'undefined' && c instanceof HTMLCanvasElement && c.width * c.height >= od) lista.add(t); };
  for (const m of materialy) { for (const k in m) dodaj(m[k]); const U = P.get(m).uniforms ?? m.uniforms; for (const k in U) dodaj(U[k]?.value); }
  for (const t of lista) if (P.get(t).__version === undefined) try { await wgrajPlotno(renderer, t, porcje); } catch (e) { console.warn('Tekstura pójdzie w całości:', e.message); t.needsUpdate = true; } return lista.size;
}
// Płótna, które są już na karcie, oddają pamięć: ok. 50 atlasów to prawie 500 MB. Płótno, na którym coś się jeszcze rysuje, musi mieć `texture.userData.zmienna = true`.
export function zwolnijPlotna(renderer, materialy) {
  if (typeof HTMLCanvasElement === 'undefined') return; const P = renderer.properties, dla = new Map(), dodaj = (t) => { const c = t?.isTexture && t.image; if (c instanceof HTMLCanvasElement && c.width * c.height >= 3e5) { if (!dla.has(c)) dla.set(c, new Set()); dla.get(c).add(t); } };
  for (const m of materialy) { for (const k in m) dodaj(m[k]); const U = P.get(m).uniforms ?? m.uniforms; for (const k in U) dodaj(U[k]?.value); }
  for (const [c, l] of dla) if (!c.isConnected && [...l].every((t) => !t.userData.zmienna && P.get(t).__version === t.version)) { const wymiary = { width: c.width, height: c.height }; for (const t of l) t.source.data = wymiary; c.width = c.height = 0; }
}
// Pytania o rozszerzenia czekają na kartę, więc zadajemy je na ekranie wczytywania; three pamięta odpowiedzi.
export function rozszerzenia(renderer) { for (const n of ['WEBGL_multi_draw', 'WEBGL_compressed_texture_astc', 'WEBGL_compressed_texture_etc1', 'WEBGL_compressed_texture_etc', 'WEBGL_compressed_texture_s3tc', 'EXT_texture_compression_bptc', 'WEBGL_compressed_texture_pvrtc', 'WEBKIT_WEBGL_compressed_texture_pvrtc']) renderer.extensions.has(n); }
