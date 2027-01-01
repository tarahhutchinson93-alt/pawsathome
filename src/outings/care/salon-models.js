/** Everything in the grooming salon. */
import * as THREE from 'three';
import { SALON } from '../../config/care-visits.js';
import { matte } from '../../engine/materials.js';
import { placeAt } from '../../engine/renderer.js';
import { cylinder, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { nameSign, petTable, pottedPlant, tiledFloor, walls, window3 } from './room-models.js';

const PINK = '#f3a9bd';
const MINT = '#a8dccb';
const CREAM = '#fff6e6';

/** A wide, shallow tub a pet can stand in. */
function washTub() {
  const china = matte('#ffffff');
  const g = group(roundedBox(2.1, 0.08, 1.4, 0.03, china, 0, 0.04, 0));
  for (const z of [-0.72, 0.72]) g.add(roundedBox(2.2, 0.34, 0.12, 0.05, china, 0, 0.19, z));
  for (const x of [-1.08, 1.08]) g.add(roundedBox(0.12, 0.34, 1.44, 0.05, china, x, 0.19, 0));
  const chrome = matte('#b9c4cc');
  g.add(
    cylinder(0.035, 0.035, 0.9, chrome, -0.85, 0.65, -0.72, 10),
    roundedBox(0.07, 0.07, 0.3, 0.03, chrome, -0.85, 1.1, -0.6),
    sphere(0.09, chrome, -0.85, 1.05, -0.45, 1, 0.6, 1, 12),
  );
  const duck = group(
    sphere(0.11, matte('#f6c544'), 0, 0, 0, 1.2, 0.85, 1, 14),
    sphere(0.07, matte('#f6c544'), 0.07, 0.11, 0),
    sphere(0.03, matte('#f08a3c'), 0.14, 0.1, 0, 1.4, 0.6, 1, 8),
  );
  placeAt(g, duck, 0.75, 0.43, -0.72, -0.5);
  return g;
}

function groomingChair() {
  const rim = torus(0.7, 0.07, fabric(CREAM), 0, SALON.chair.top - 0.03, 0);
  rim.rotation.x = Math.PI / 2;
  return group(
    cylinder(0.7, 0.75, 0.12, fabric(PINK), 0, SALON.chair.top - 0.06, 0),
    rim,
    cylinder(0.09, 0.09, SALON.chair.top - 0.1, matte('#8f9aa6'), 0, (SALON.chair.top - 0.1) / 2, 0),
    cylinder(0.45, 0.5, 0.05, matte('#8f9aa6'), 0, 0.03, 0),
  );
}

function mirror() {
  const rim = torus(0.85, 0.08, matte('#e0ab45'));
  rim.scale.y = 1.2;
  const glass = sphere(
    0.83,
    new THREE.MeshStandardMaterial({ color: '#cfe6ee', roughness: 0.04, metalness: 0.5 }),
    0,
    0,
    -0.02,
    1,
    1.2,
    0.04,
    40,
  );
  return group(glass, rim);
}

function bottleShelf() {
  const g = group();
  const colors = [PINK, MINT, '#c9b6e8', '#f6c544', '#8ec9f0'];
  for (const y of [0, 0.62]) {
    g.add(roundedBox(1.9, 0.07, 0.3, 0.02, wood('#c98d58'), 0, y, 0));
    for (let i = 0; i < 6; i++) {
      const color = matte(colors[(i + (y ? 2 : 0)) % colors.length]);
      const height = 0.22 + (i % 3) * 0.06;
      g.add(
        cylinder(0.08, 0.09, height, color, -0.75 + i * 0.3, y + height / 2 + 0.03, 0, 14),
        cylinder(0.035, 0.035, 0.07, matte(CREAM), -0.75 + i * 0.3, y + height + 0.07, 0, 8),
      );
    }
  }
  return g;
}

function towelStack() {
  const g = group();
  [MINT, PINK, CREAM, '#8ec9f0'].forEach((c, i) =>
    g.add(roundedBox(0.7, 0.13, 0.45, 0.06, fabric(c), i % 2 ? 0.03 : -0.02, 0.07 + i * 0.13, 0)),
  );
  return g;
}

export function buildSalon(g) {
  g.add(tiledFloor('#fdeef2', '#f6cdd8'), walls('#bfe5da', CREAM));
  placeAt(g, washTub(), SALON.tub.x, 0, SALON.tub.z);
  placeAt(g, petTable(SALON.table.top, MINT), SALON.table.x, 0, SALON.table.z);
  placeAt(g, groomingChair(), SALON.chair.x, 0, SALON.chair.z);
  placeAt(g, mirror(), SALON.mirror.x, 1.55, SALON.mirror.z + 0.12);
  placeAt(g, bottleShelf(), SALON.shelf.x, 1.15, SALON.shelf.z);
  placeAt(g, towelStack(), -6.7, 0, -3.8);
  placeAt(g, pottedPlant(), 6.8, 0, -3.8);
  placeAt(g, pottedPlant(), -6.9, 0, 1.8);
  g.add(window3(-5, 2.1, '#bfe2f5'), window3(1.7, 2.1, '#bfe2f5'));
  placeAt(g, nameSign('Bubbles & Bows', CREAM, '#c95f7e'), -1.4, 2.75, -4.28);
}

/** Held up to the pet while drying. */
export function dryer() {
  const body = matte(PINK);
  const barrel = cylinder(0.11, 0.14, 0.42, body, 0, 0, 0, 18);
  barrel.rotation.z = Math.PI / 2;
  const nozzle = cylinder(0.08, 0.11, 0.1, matte('#8f9aa6'), -0.25, 0, 0, 18);
  nozzle.rotation.z = Math.PI / 2;
  const handle = roundedBox(0.09, 0.28, 0.08, 0.03, body, 0.08, -0.18, 0);
  handle.rotation.z = 0.25;
  return group(barrel, nozzle, handle);
}

export function brush() {
  const g = group(
    roundedBox(0.34, 0.09, 0.17, 0.04, wood('#a8683b'), 0, 0, 0),
    roundedBox(0.28, 0.06, 0.13, 0.02, matte('#f6e0a0'), 0, -0.07, 0),
    cylinder(0.03, 0.035, 0.24, wood('#a8683b'), 0.27, 0, 0, 10),
  );
  g.children[2].rotation.z = Math.PI / 2;
  return g;
}

export function clippers() {
  const blue = matte('#5fa9d8');
  const blade = matte('#c9d2d9');
  const g = group();
  for (const side of [-1, 1]) {
    const arm = group(
      roundedBox(0.26, 0.025, 0.04, 0.01, blade, -0.1, 0, 0),
      torus(0.06, 0.018, blue, 0.09, 0, 0),
    );
    arm.rotation.z = side * 0.3;
    g.add(arm);
  }
  return g;
}
