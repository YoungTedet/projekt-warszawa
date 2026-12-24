// Deska zostawiona w świecie: po glebie albo po zejściu. Kiedy da się na nią wejść, a kiedy trzeba ją przywołać. Bez DOM i three.js, więc sprawdza to tester.
import { stand, clearDir, onStairs, restart } from './stand.js';
export const REACH = 2.2; // m, z tylu gracz sięga deski bez przywoływania

// Czy pieszy dosięgnie deski: ten sam poziom, nic wysokiego po drodze, deska nie w wodzie.
export function canReach(world, me, B) {
  const dx = B.x - me.x, dz = B.z - me.z, d = Math.hypot(dx, dz); if (!(d <= REACH) || Math.abs(B.y - me.y) > 0.7 || world.water?.(B.x, B.z)) return false;
  for (let k = 0.25; k < d; k += 0.25) if (world.hits(me.x + (dx / d) * k, me.z + (dz / d) * k, me.y, 0.1, 1.2, 0, 0.55)) return false;
  return true;
}
// Czy da się tu stać pieszo: jest podłoga, nie ma stopni, ściany ani wody. Krawężnik ani skos nie przeszkadzają.
export function footing(world, x, z, y) {
  const f = world.floor(x, z, y, 0.3); return Number.isFinite(f) && Math.abs(f - y) < 0.35 && !onStairs(world, x, z, f) && !world.hits(x, z, f, 0.36, 1.8) && !world.water?.(x, z);
}
// Miejsce po glebie: tutaj, a gdy się nie da, najbliższe wolne.
export const rise = (world, x, z, y) => (footing(world, x, z, y) ? { x, z, y } : stand(world, x, z, y, 0.36));
// Wejście: near = gracz staje tam, gdzie leży deska; w innym razie deska przychodzi do niego.
export function mount(world, me, B, yaw) {
  let near = !!B && canReach(world, me, B), p = near ? stand(world, B.x, B.z, B.y) : null;
  if (near && (Math.hypot(p.x - me.x, p.z - me.z) > REACH + 1.5 || Math.abs(p.y - me.y) > 0.7)) near = false; // przy desce nie ma gdzie stanąć
  if (!near) p = stand(world, me.x, me.z, me.y);
  // Kierunek zostaje taki, jak patrzy gracz, chyba że ma tuż przed sobą ścianę albo do 3 m stopnie.
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), steps = () => { let y = p.y; for (let k = 0.2; k <= 3; k += 0.2) { y = world.floor(p.x + fx * k, p.z + fz * k, y, 0.3); if (onStairs(world, p.x + fx * k, p.z + fz * k, y)) return true; } return false; };
  const free = !B || ([0.5, 1, 1.5].every((k) => !world.hits(p.x + fx * k, p.z + fz * k, p.y, 0.3, 1.75, 0, 0.09)) && !steps());
  let dir = free ? yaw : clearDir(world, p, yaw); if (dir === null) { p = restart(world, p.x, p.z, p.y, yaw); dir = p.dir; } // ciasno: miejsce, z którego da się ruszyć
  return { x: p.x, y: p.y, z: p.z, dir, near };
}
