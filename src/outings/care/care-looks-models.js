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

/** The coat color of the vertex nearest to a spot, so a tuft matches whatever markings are there. */
function coatColorAt(M, spot) {
  const { position, color } = M.g.attributes;
  const vertex = new THREE.Vector3();
  let [nearest, best] = [0, Infinity];
  for (let i = 0; i < position.count; i++) {
    const distance = vertex.fromBufferAttribute(position, i).distanceToSquared(spot);
    if (distance < best) [nearest, best] = [i, distance];
  }
  return new THREE.Color().fromBufferAttribute(color, nearest);
}

/** A little tangle: a few locks of the pet’s own fur sticking out the wrong way from its side. */
export function knot(M, spot, side) {
  const material = new THREE.MeshStandardMaterial({ roughness: 1 });
  material.color.copy(coatColorAt(M, spot)).multiplyScalar(0.9);
  const length = M.fl * 1.3 + M.Rb * 0.07;
  const strand = new THREE.ConeGeometry(M.Rb * 0.045, length, 5);
  strand.translate(0, length / 2, 0);
  const g = new THREE.Group();
  for (let i = 0; i < 11; i++) {
    const lock = new THREE.Mesh(strand, material);
    lock.position.set(0, Math.sin(i * 2.4) * M.Rb * 0.07, Math.cos(i * 1.9) * M.Rb * 0.09);
    // mostly lying back along the body, each at its own angle
    lock.rotation.set(-1 + Math.sin(i * 3.1) * 0.8, 0, -side * (0.9 + Math.cos(i * 1.3) * 0.35));
    g.add(lock);
  }
  return g;
}

/** A soft wad of shed fur in the pet’s own color. */
export function fluff(M, spot) {
  const color = coatColorAt(M, spot);
  const soft = new THREE.MeshStandardMaterial({
    roughness: 1,
    color,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const puff = new THREE.IcosahedronGeometry(M.Rb * 0.1, 1);
  const hair = new THREE.ConeGeometry(M.Rb * 0.006, M.Rb * 0.2, 3);
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const wisp = new THREE.Mesh(puff, soft);
    wisp.position.set(
      Math.cos(i * 2.4) * M.Rb * 0.08,
      Math.sin(i * 1.7) * M.Rb * 0.04,
      Math.sin(i * 2.4) * M.Rb * 0.06,
    );
    g.add(wisp);
  }
  // loose hairs sticking out every way, so it reads as fur and not as pebbles
  const strandColor = new THREE.MeshStandardMaterial({ roughness: 1, color });
  for (let i = 0; i < 40; i++) {
    const strand = new THREE.Mesh(hair, strandColor);
    strand.position.set(
      Math.cos(i * 2.4) * M.Rb * 0.13,
      Math.sin(i * 1.3) * M.Rb * 0.06,
      Math.sin(i * 2.4) * M.Rb * 0.1,
    );
    strand.rotation.set(Math.sin(i * 3.1) * 1.6, i, Math.cos(i * 1.9) * 1.6);
    g.add(strand);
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
