// Materiał hulajnogi: jedzie, więc faktura idzie za przedmiotem, a nie za miejscem w mieście (ruchomy() w przedmioty.js).
import * as THREE from 'three';
import { ruchomy } from '../../world/przedmioty.js';
let M = null; export const siatkaR = (g, name) => { const m = new THREE.Mesh(g, (M ??= ruchomy('hulajnoga'))); m.castShadow = m.receiveShadow = true; m.name = name; return m; };
