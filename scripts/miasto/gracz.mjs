// Postać gracza (S01): gotowe części z szafy Przymiarki-15 i dwie przeróbki kroju po przeliczeniu na szkielet gry.
// 1. Kurtka jest krótka: jej dół (y0) podjeżdża do DOL, więc spod niej widać białą koszulkę i pasek. Biblioteka chowa to, co leży pod kurtką, dlatego kurtkę i resztę stroju bierzemy z dwóch osobnych złożeń.
// Przód kurtki i koszulki jest spłaszczony o PLASKO, żeby dłonie przy upadku nie wchodziły w materiał.
// 2. Włosy są podniesione nad czołem mniej niż w oryginale: grzywka i boki schodzą niżej (WLOSY).
const DOL = 1.035, GORA = 1.3, WLOSY = { srodek: 1.6, bok: 1.02, dol: 1.22, przod: 0.014, grzywka: 0.03 }, OBSZYCIE = 0.6, PLASKO = 0.14, POLA = { pos: 3, nor: 3, uv: 2, bone: 4, wag: 4, kol: 4, meta: 4, usta: 4, oko: 4 };
const zostaw = (W, tak) => { const z = new Set(W.czesci.filter((c) => tak(c.nazwa)).flatMap((c) => Array.from({ length: c.ile }, (_, i) => c.od + i))); return W.idx.filter((_, i, l) => z.has(l[i - (i % 3)])); };
const kazdy = (W, re, f) => { for (const c of W.czesci) if (re.test(c.nazwa)) for (let i = c.od; i < c.od + c.ile; i++) f(i); };
export const strojGracza = { jest: (id) => id === 'S01', async zloz(stworz, osoba, warstwa) {
  const A = await stworz({}), K = osoba(A, warstwa); A.dispose(); const B = await stworz({ outer: null }), R = osoba(B, warstwa), n = R.ile, W = { ...R, ile: n + K.ile };
  let y0 = 9; kazdy(K, /_outer_/, (i) => { if (K.bone[i * 4] < 4) y0 = Math.min(y0, K.pos[i * 3 + 1]); });
  kazdy(K, /_outer_/, (i) => { let w = 0; for (let e = 0; e < 4; e++) if (K.bone[i * 4 + e] < 4) w += K.wag[i * 4 + e] / 255; const y = K.pos[i * 3 + 1]; if (y < GORA) K.pos[i * 3 + 1] += w * (GORA - y) * ((DOL - y0) / (GORA - y0)); });
  let jasnosc = [0, 0, 0], ile = 0; kazdy(K, /_Kurtka/, (i) => { for (let e = 0; e < 3; e++) jasnosc[e] += K.kol[i * 4 + e]; ile++; }); kazdy(K, /_Obszycie/, (i) => { for (let e = 0; e < 3; e++) K.kol[i * 4 + e] = (jasnosc[e] / ile) * OBSZYCIE; });
  kazdy(R, /_top_/, (i) => { const p = i * 3, y = R.pos[p + 1], w = Math.min(1, Math.max(0, (1.32 - y) / 0.14, (Math.abs(R.pos[p + 2]) - 0.08) / 0.04)) * (R.bone[i * 4] < 4 ? 1 : 1.5), v = Math.min(1, Math.max(0, (y - 0.95) / 0.03)); for (let e = 0; e < 3; e++) R.pos[p + e] -= R.nor[p + e] * 0.008 * w * v; if (y < 0.965) R.pos[p + 1] = 0.965 - (0.965 - y) * 0.2; });
  const S = WLOSY; kazdy(R, /^Hair/, (i) => { const p = i * 3, y = R.pos[p + 1]; R.pos[p + 2] *= S.bok; if (y < S.srodek + 0.08) { const w = Math.min(1, (S.srodek + 0.08 - y) / 0.08); R.pos[p + 1] = y - w * (S.srodek + 0.08 - y) * (S.dol - 1) - w * 0.012; } const f = Math.min(1, Math.max(0, (R.pos[p] - 0.03) / 0.06)); if (y > 1.62) { R.pos[p] += f * S.przod; R.pos[p + 1] -= f * S.grzywka; } });
  for (const X of [K, R]) kazdy(X, /_outer_|_top_/, (i) => { let t = 0; for (let e = 0; e < 4; e++) if (X.bone[i * 4 + e] < 4) t += X.wag[i * 4 + e] / 255; const y = X.pos[i * 3 + 1], w = t * Math.min(1, Math.max(0, (y - 0.98) / 0.06)) * Math.min(1, Math.max(0, (1.44 - y) / 0.08)); if (X.pos[i * 3] > 0) X.pos[i * 3] *= 1 - PLASKO * w; });
  for (const [k, s] of Object.entries(POLA)) { W[k] = new R[k].constructor((n + K.ile) * s); W[k].set(R[k]); W[k].set(K[k], n * s); }
  W.idx = [...zostaw(R, (x) => !/_outer_/.test(x)), ...zostaw(K, (x) => /_outer_/.test(x)).map((v) => v + n)]; W.klucze = [...new Set([...R.klucze, 'outer'])]; return { A: B, W };
} };
