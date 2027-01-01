/** What you can see on a pet (bandage, knots, bow) and the things held up to it. */
import * as THREE from 'three';
import { matte } from '../../engine/materials.js';
import { cylinder, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { fabric } from '../../engine/surface-materials.js';

export function bandage(M) {
  const r = M.Rb * 0.27 + M.fl * 0.75;
  const length = M.Rb * 0.42;
  const wrap = matte('#8ec9f0');
  const g = group(cylinder(r, r * 1.03, length, wrap, 0, 0, 0, 18));
  for (const end of [-0.5, 0.5]) {
    const edge = torus(r, length * 0.12, wrap, 0, end * length, 0);
    edge.rotation.x = Math.PI / 2;
    g.add(edge);
  }
  g.add(sphere(r * 0.28, matte('#e8735f'), 0, 0, r, 1, 1, 0.4, 10));
  return g;
}

export function knot(M) {
  const size = M.Rb * 0.17;
  const g = new THREE.Group();
  const colors = ['#8a6a48', '#a5845c', '#70543a'];
  for (let i = 0; i < 6; i++) {
    const color = fabric(colors[i % colors.length]);
    const bit = sphere(size * (0.75 - (i % 3) * 0.12), color, 0, 0, 0, 1, 1, 1, 8);
    bit.position.set(
      Math.sin(i * 2.1) * size,
      Math.cos(i * 1.7) * size * 0.7,
      Math.sin(i * 3.3) * size * 0.8,
    );
    g.add(bit);
  }
  return g;
}

export function headBow(size, color) {
  const cloth = fabric(color);
  const g = group(sphere(size * 0.12, cloth, 0, 0, 0, 1, 1, 1, 10));
  for (const side of [-1, 1]) {
    const loop = sphere(size * 0.24, cloth, side * size * 0.24, 0, 0, 1.15, 0.75, 0.45, 12);
    loop.rotation.z = side * 0.3;
    g.add(loop);
  }
  return g;
}

const steel = () => matte('#c9d2d9');

export const TOOLS = {
  thermometer: () =>
    group(
      roundedBox(0.34, 0.05, 0.05, 0.02, matte('#ffffff'), 0, 0, 0),
      sphere(0.04, matte('#e8735f'), -0.18, 0, 0),
      roundedBox(0.09, 0.07, 0.06, 0.02, matte('#5fa9d8'), 0.13, 0, 0),
    ),
  tweezers: () => {
    const g = new THREE.Group();
    for (const side of [-1, 1]) {
      const arm = roundedBox(0.28, 0.018, 0.03, 0.008, steel(), 0.04, side * 0.025, 0);
      arm.rotation.z = side * 0.16;
      g.add(arm);
    }
    return g;
  },
  cloth: () => group(roundedBox(0.22, 0.17, 0.07, 0.03, fabric('#a8dccb'), 0, 0, 0)),
  bandage: () => {
    const roll = group(
      cylinder(0.09, 0.09, 0.09, matte('#fdfaf2'), 0, 0, 0, 16),
      torus(0.045, 0.012, matte('#e8dcc6'), 0, 0.05, 0),
    );
    roll.children[1].rotation.x = Math.PI / 2;
    return roll;
  },
  spoon: () =>
    group(
      sphere(0.07, steel(), 0, 0, 0, 1.2, 0.5, 0.9, 12),
      sphere(0.045, matte('#f6c544'), 0, 0.03, 0, 1.2, 0.5, 0.9, 10),
      roundedBox(0.28, 0.025, 0.035, 0.01, steel(), 0.2, 0, 0),
    ),
  dropper: () =>
    group(
      cylinder(0.035, 0.035, 0.2, matte('#dff2f8', { transparent: true, opacity: 0.85 }), 0, 0, 0, 10),
      cylinder(0.008, 0.02, 0.08, steel(), 0, -0.14, 0, 8),
      sphere(0.05, matte('#e8735f'), 0, 0.13, 0),
    ),
  heartbeat: () =>
    group(
      cylinder(0.08, 0.08, 0.04, steel(), 0, 0, 0, 16),
      cylinder(0.012, 0.012, 0.3, matte('#3d4654'), 0.14, 0.09, 0, 8),
    ),
  towel: () =>
    group(
      roundedBox(0.75, 0.06, 0.6, 0.03, fabric('#8ec9f0'), 0, 0, 0),
      roundedBox(0.77, 0.062, 0.1, 0.02, fabric('#fff6e6'), 0, 0, 0.18),
    ),
};
