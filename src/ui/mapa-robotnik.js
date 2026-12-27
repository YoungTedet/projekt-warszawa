// Obrazy mapy liczone w osobnym wątku: całe miasto z zapasem ostrości i rzadszy obraz otoczenia. Dzięki temu pierwszy odlot nie zatrzymuje gry.
// Wiadomości: { pole, B, wazne } zaczyna, { kafel } dokłada kafel miasta, { barwy: 'dzien' | 'noc' } prosi o obrazy; odpowiedź: { barwy, bliski, daleki }.
import { Rysunek, KOLORY, otoczenie, plotno, POLE_DALI } from './mapa-rysunek.js';

let rys = null, dal = null; const kafle = {};
onmessage = async ({ data: m }) => {
  if (m.kafel) { kafle[m.nr] = m.kafel; return; } if (m.B) { rys = new Rysunek({ bounds: m.B, tiles: kafle }, new Set(m.wazne)); dal = !m.dane ? Promise.resolve(null) : otoczenie(undefined, m.dane).then((o) => { if (o) for (const _ of o.kroki()); return o; }).catch(() => null); return; }
  const C = KOLORY[m.barwy], { minX, minZ, maxX, maxZ } = rys.B, wyslij = (co, q) => { const b = q.c.transferToImageBitmap(); postMessage({ barwy: m.barwy, [co]: { c: b, x: q.x, z: q.z, k: q.k } }, [b]); };
  if (!rys.gotowy) for (const _ of rys.kroki()); wyslij('bliski', plotno(C, minX, minZ, maxX, maxZ, 2.6, (g, k) => rys.miasto(g, C, k)));
  const o = await dal; if (o) wyslij('daleki', plotno(C, ...POLE_DALI, 0.62, (g, k) => o.obraz(g, C, k)));
};
