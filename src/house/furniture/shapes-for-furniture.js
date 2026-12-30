/** Parts that several pieces of furniture share: legs, padding, pillows, flames. */
import * as THREE from 'three';
import { color } from '../../core/helpers.js';
import { HALF_PI } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { cylinder, group, roundedBox, sphere } from '../../engine/shapes.js';
import { fabric } from '../../engine/surface-materials.js';

/** The same color, `amount` of the way toward another one. */
export const shade = (from, amount, toward = '#ffffff') =>
  '#' + color(from).lerp(color(toward), amount).getHexString();

/** Four legs, leaning outward by `splay`. */
export function standOnLegs(
  model,
  halfWidth,
  halfDepth,
  height,
  material,
  { radius = 0.04, splay = 0 } = {},
) {
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const leg = cylinder(
        radius,
        radius * 0.7,
        height,
        material,
        x * halfWidth,
        height / 2,
        z * halfDepth,
        12,
      );
      leg.rotation.set(-z * splay, 0, x * splay);
      model.add(leg);
    }
  return model;
}

/** A loose cushion, leaning back. */
export function cushion(size, shadeOfFabric, x, y, z, turn = 0) {
  const pillow = roundedBox(size, size * 0.95, size * 0.34, size * 0.16, fabric(shadeOfFabric), x, y, z);
  pillow.rotation.set(-0.28, turn, turn * 0.4);
  return pillow;
}

/** Rows of little buttons pressed into padding. */
export function addButtons(model, material, { width, bottom, top, z, columns, rows }) {
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns - (row % 2); column++) {
      const x = ((column + (row % 2) / 2) / (columns - 1) - 0.5) * width;
      const y = bottom + (row / Math.max(1, rows - 1)) * (top - bottom);
      model.add(sphere(0.022, material, x, y, z, 1, 1, 0.5, 8));
    }
}

export function roll(radius, length, material, x, y, z, alongDepth = false) {
  const tube = cylinder(radius, radius, length, material, x, y, z, 24);
  if (alongDepth) tube.rotation.x = HALF_PI;
  else tube.rotation.z = HALF_PI;
  return tube;
}

/** Flames for `userData.fire`: the room makes them flicker by itself. */
export function flames(radius, y) {
  const fire = new THREE.Group();
  ['#ff8a2b', '#ffb13b', '#ff6a1f', '#ffd96b', '#ffe9a8'].forEach((tint, i) => {
    const material = new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.85 });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.1 - 0.012 * i, 0.42 - 0.04 * i, 10), material);
    flame.position.set(Math.cos(i * 2.4) * radius * (i ? 1 : 0), y, Math.sin(i * 2.4) * radius * (i ? 1 : 0));
    fire.add(flame);
  });
  return fire;
}

/** Everything on a bed except the frame. */
export function bedding(cover, { width = 2.2, depth = 2.05, y = 0.42, pillows = '#fffdf6' } = {}) {
  const linen = fabric('#fffaf0');
  const model = group(
    roundedBox(width, 0.26, depth, 0.11, linen, 0, y + 0.06, 0.02),
    roundedBox(width + 0.1, 0.17, depth * 0.7, 0.08, fabric(cover), 0, y + 0.17, depth * 0.16),
    roundedBox(width + 0.1, 0.19, 0.32, 0.09, fabric(shade(cover, 0.55)), 0, y + 0.18, -depth * 0.2),
  );
  for (const x of [-0.53, 0.53]) {
    const pillow = roundedBox(0.88, 0.2, 0.46, 0.1, fabric(pillows), x, y + 0.27, -depth * 0.37);
    pillow.rotation.x = 0.3;
    model.add(pillow);
  }
  return model;
}

export const brass = () => matte('#d9b25a');
