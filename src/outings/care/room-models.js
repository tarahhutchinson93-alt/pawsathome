/** The walls, floor and furnishings the salon and the clinic share. */
import * as THREE from 'three';
import { CARE_ROOM } from '../../config/care-visits.js';
import { matte } from '../../engine/materials.js';
import { canvasTexture } from '../../engine/renderer.js';
import { cylinder, group, roundedBox, sphere } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';

const FLOOR = { depth: 8.4, z: -0.25, lift: 0.006, tiles: 2 };
const WALL = { height: 3.3, thick: 0.16, low: 0.55, skirting: 0.22 };

/** A checked floor in two colors. */
export function tiledFloor(light, dark) {
  const map = canvasTexture(
    128,
    128,
    (context) => {
      context.fillStyle = light;
      context.fillRect(0, 0, 128, 128);
      context.fillStyle = dark;
      context.fillRect(0, 0, 64, 64);
      context.fillRect(64, 64, 64, 64);
    },
    CARE_ROOM.halfWidth * FLOOR.tiles,
    FLOOR.depth,
  );
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(CARE_ROOM.halfWidth * 2, FLOOR.depth),
    matte('#fff', { map }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, FLOOR.lift, FLOOR.z);
  floor.receiveShadow = true;
  return floor;
}

/** A tall back wall and two low side walls, so nothing gets in the way of the view. */
export function walls(color, trim) {
  const { halfWidth, wallZ } = CARE_ROOM;
  const paint = matte(color);
  const edge = matte(trim);
  const g = group(
    roundedBox(halfWidth * 2 + WALL.thick, WALL.height, WALL.thick, 0.03, paint, 0, WALL.height / 2, wallZ),
    roundedBox(
      halfWidth * 2 + WALL.thick,
      WALL.skirting,
      0.06,
      0.02,
      edge,
      0,
      WALL.skirting / 2,
      wallZ + 0.1,
    ),
    roundedBox(halfWidth * 2 + 0.4, 0.12, 0.3, 0.03, edge, 0, WALL.height, wallZ),
  );
  for (const side of [-1, 1]) {
    g.add(
      roundedBox(WALL.thick, WALL.low, FLOOR.depth, 0.04, paint, side * halfWidth, WALL.low / 2, FLOOR.z),
      roundedBox(0.28, 0.08, FLOOR.depth, 0.03, edge, side * halfWidth, WALL.low, FLOOR.z),
    );
  }
  return g;
}

export function window3(x, y, sky) {
  const frame = matte('#fff6e6');
  const g = group(
    roundedBox(1.5, 1.2, 0.04, 0.01, new THREE.MeshBasicMaterial({ color: sky }), 0, 0, 0),
    roundedBox(1.66, 0.09, 0.12, 0.02, frame, 0, 0.62, 0.02),
    roundedBox(1.74, 0.11, 0.22, 0.02, frame, 0, -0.62, 0.06),
    roundedBox(0.08, 1.24, 0.1, 0.02, frame, -0.77, 0, 0.02),
    roundedBox(0.08, 1.24, 0.1, 0.02, frame, 0.77, 0, 0.02),
    roundedBox(0.06, 1.2, 0.08, 0.02, frame, 0, 0, 0.03),
  );
  g.position.set(x, y, CARE_ROOM.wallZ + 0.1);
  return g;
}

/** A sign with words on it. */
export function nameSign(text, background, ink) {
  const map = canvasTexture(512, 96, (context) => {
    context.fillStyle = background;
    context.fillRect(0, 0, 512, 96);
    context.fillStyle = ink;
    context.font = 'bold 52px system-ui, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, 256, 50);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.6), new THREE.MeshBasicMaterial({ map }));
}

export function pottedPlant() {
  const g = group(cylinder(0.22, 0.17, 0.34, matte('#d98a5b'), 0, 0.17, 0));
  for (let i = 0; i < 7; i++) {
    const leaf = sphere(0.14, fabric(i % 2 ? '#6fae62' : '#86c274'), 0, 0.62, 0, 0.55, 2.2, 0.4, 10);
    const stem = group(leaf);
    stem.rotation.set(0.5, i * 0.9, 0, 'YXZ');
    g.add(stem);
  }
  return g;
}

/** A sturdy table with a soft mat; the top of the mat is at `top`. */
export function petTable(top, mat) {
  const g = group(
    roundedBox(1.9, 0.09, 1.15, 0.03, wood('#c98d58'), 0, top - 0.08, 0),
    roundedBox(1.7, 0.05, 0.98, 0.02, fabric(mat), 0, top - 0.02, 0),
  );
  for (const x of [-0.8, 0.8])
    for (const z of [-0.45, 0.45])
      g.add(cylinder(0.05, 0.06, top - 0.1, matte('#8f9aa6'), x, (top - 0.1) / 2, z, 10));
  return g;
}
