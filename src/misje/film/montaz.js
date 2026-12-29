// Montaż filmu z nagranych ujęć: same triki, bez nudnego dojazdu, a na końcu najlepszy moment jeszcze raz w zwolnionym tempie. Bez DOM; puszcza to EkranFilmu.ciecie().
// ujęcie: { czas, triki: [{ nazwa, od, do, q, ok, gleba, petarda }] }; cięcie: { u, od, do, tempo, powtorka }.
const { max, min } = Math, PRZED = 1.1, PO = 0.7, WSTEP = 1.8, WOLNO = 0.4;
// Moment na powtórkę: gleba jest ciekawsza od wszystkiego, potem najlepiej sfilmowany trik.
export function najlepszy(l) { let naj = null, ile = 0; for (const u of l) for (const q of u.triki) { const w = q.ok ? q.q + (q.gleba ? 1 : 0) : 0; if (w > ile) { ile = w; naj = { u, q }; } } return naj; }
export function montaz(l) {
  const C = []; l.forEach((u, i) => {
    const P = i ? [] : [[0, min(WSTEP, u.czas)]]; for (const q of u.triki) P.push([max(0, q.od - PRZED), min(u.czas, q.do + PO)]); if (!P.length) P.push([0, min(5, u.czas)]);
    const Z = []; for (const p of P) { const o = Z.at(-1); if (o && p[0] <= o[1] + 0.5) o[1] = max(o[1], p[1]); else Z.push(p); } for (const [od, d] of Z) C.push({ u, od, do: d, tempo: 1 });
  });
  const N = najlepszy(l); if (N) C.push({ u: N.u, od: max(0, N.q.od - 0.35), do: min(N.u.czas, N.q.do + 0.35), tempo: WOLNO, powtorka: N.q.nazwa }); return C;
}
export const dlugosc = (C) => C.reduce((s, c) => s + (c.do - c.od) / c.tempo, 0);
