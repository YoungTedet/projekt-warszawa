// Figura bez siatki: kości liczą się normalnie, ale nic nie jest rysowane. Stoi w miejscu postaci gracza, dopóki nie wczyta się właściwa (miasto.js, `gracz`).
import * as THREE from 'three';
import { J, ROW, solve } from './rig.js';

// Przybliżona bryła ciała: po osiem rogów na kość, w pozycji wyjściowej, żeby gleba przed wczytaniem postaci też kończyła się na ziemi.
const kostka = (k, z, y0, y1, r, dx = 0, d = 0.11) => [-d + dx, d + dx].flatMap((x) => [y0, y1].flatMap((y) => [z - r, z + r].map((q) => [x, y, q, k, 0])));
const BRYLA = [[0, 0.84, 1.02, 0.15], [0, 1.02, 1.18, 0.14], [0, 1.18, 1.44, 0.16], [0, 1.5, 1.78, 0.08], ...[[J.shoulderZ, J.elbowY, J.shoulderY, 0.045, 0, 0.045], [J.shoulderZ, J.wristY, J.elbowY, 0.04, 0, 0.04], [J.shoulderZ, 0.72, J.wristY, 0.02, 0, 0.04], [J.hipZ, J.kneeY, J.hipY, 0.07, 0, 0.08], [J.hipZ, J.ankleY, J.kneeY, 0.055, 0, 0.06], [J.hipZ, 0, J.ankleY, 0.045, 0.06, 0.13]].flatMap(([z, ...r]) => [[-z, ...r], [z, ...r]])];

export class Pusta {
  constructor() { this.data = new Float32Array(ROW * 4); this.mesh = new THREE.Object3D(); this.mesh.iFx = { array: new Float32Array(4) }; this.touchPoints = BRYLA.map((b, k) => kostka(k, ...b)); this.grip = [0, 0]; this.coat = [0.02, 0.05]; }
  pose(P) { return solve(P, this.data); }
  write() {} // kości nie idą do żadnego shadera
}
