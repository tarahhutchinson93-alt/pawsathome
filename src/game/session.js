/**
 * Game state
 */
import * as THREE from 'three';
import { extensible } from '../core/extensible.js';
import { byId, clamp } from '../core/helpers.js';

export const pets = [];
export const pointerNdc = new THREE.Vector2(9, 9);
export const raycaster = new THREE.Raycaster();

export const say = extensible((t) => {
  if (byId('say').textContent !== t) {
    byId('say').textContent = t;
  }
});

export const changeNeed = (p, k, n) => {
  p.data[k] = clamp(p.data[k] + n, 0, 100);
};

export const isNear = (p, x, z, d = 0.5) => Math.hypot(p.pos.x - x, p.pos.z - z) < d;
