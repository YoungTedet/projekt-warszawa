// Figura bez siatki: kości liczą się normalnie, ale nic nie jest rysowane. Stoi w miejscu postaci gracza, dopóki nie wczyta się właściwa (miasto.js, `gracz`).
import * as THREE from 'three';
import { ROW, solve } from './rig.js';

export class Pusta {
  constructor() { this.data = new Float32Array(ROW * 4); this.mesh = new THREE.Object3D(); this.touchPoints = Array.from({ length: 16 }, () => []); this.grip = [0, 0]; }
  pose(P) { return solve(P, this.data); }
}
