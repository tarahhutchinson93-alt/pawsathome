import { pick } from '../../core/helpers.js';
import { matte } from '../../engine/materials.js';
import { cylinder, group, roundedBox, sphere } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { signBoard } from '../scenery-kit.js';

/** The gate, the snack cart, the balloon stand and the signs. */
export function zooGate() {
  const post = matte('#6f9a5f');
  const gate = group(
    cylinder(0.14, 0.17, 2.7, post, -1.35, 1.35, 0, 16),
    cylinder(0.14, 0.17, 2.7, post, 1.35, 1.35, 0, 16),
    roundedBox(3.2, 0.66, 0.12, 0.1, matte('#e8735f'), 0, 2.72, 0),
  );
  const sign = signBoard('ZOO', 1.5, 0.5, { background: '#e8735f', ink: '#fff6e0' });
  sign.position.set(0, 2.72, 0.066);
  gate.add(sign);
  for (const side of [-1, 1]) {
    gate.add(sphere(0.2, matte('#f6c544'), side * 1.35, 2.84, 0));
    for (let i = 0; i < 6; i++) {
      const leaf = sphere(
        0.13,
        fabric(i % 2 ? '#7fb56a' : '#5f9e57'),
        side * 1.35,
        0.35 + i * 0.38,
        0.12,
        1.1,
        0.7,
        0.6,
        10,
      );
      leaf.rotation.z = i;
      gate.add(leaf);
    }
  }
  return gate;
}

export function snackCart() {
  const cart = group(
    roundedBox(1.15, 0.6, 0.6, 0.06, matte('#fff3da'), 0, 0.62, 0),
    roundedBox(1.2, 0.08, 0.66, 0.03, wood('#c98d58'), 0, 0.95, 0),
    cylinder(0.025, 0.025, 1, matte('#e8735f'), -0.5, 1.4, 0, 8),
    cylinder(0.025, 0.025, 1, matte('#e8735f'), 0.5, 1.4, 0, 8),
  );
  for (let i = 0; i < 6; i++)
    cart.add(
      roundedBox(0.24, 0.05, 0.86, 0.02, matte(i % 2 ? '#fff6e6' : '#e8735f'), -0.6 + i * 0.24, 1.9, 0),
    );
  for (const side of [-0.38, 0.38]) {
    const wheel = cylinder(0.24, 0.24, 0.06, wood('#8a5a34'), side, 0.24, 0.32, 20);
    wheel.rotation.x = Math.PI / 2;
    cart.add(wheel);
  }
  for (let i = 0; i < 4; i++)
    cart.add(sphere(0.07, matte(pick(['#f3a9bd', '#fff1dc', '#b8dcae'])), -0.36 + i * 0.24, 1.05, 0.1));
  return cart;
}

export function balloonStand() {
  const stand = group(cylinder(0.16, 0.22, 0.5, matte('#5fa9c8'), 0, 0.25, 0, 18));
  for (const [i, color] of ['#e8735f', '#f6c544', '#8ec9cf', '#c9b6e8', '#9cc47f'].entries()) {
    const x = Math.sin(i * 1.26) * 0.3;
    const z = Math.cos(i * 1.26) * 0.18;
    const string = cylinder(0.004, 0.004, 1.2, matte('#8a7a66'), x / 2, 1.05, z / 2, 5);
    string.rotation.z = -x * 0.42;
    stand.add(string, sphere(0.2, matte(color), x, 1.85 + (i % 2) * 0.16, z, 1, 1.18, 1, 18));
  }
  return stand;
}

export function exhibitSign(name) {
  const board = signBoard(name, 1.05, 0.26);
  board.position.set(0, 0.86, 0.036);
  return group(
    cylinder(0.035, 0.04, 0.8, wood('#a8683b'), 0, 0.4, 0, 10),
    roundedBox(1.15, 0.34, 0.06, 0.04, wood('#c98d58'), 0, 0.86, 0),
    board,
  );
}
