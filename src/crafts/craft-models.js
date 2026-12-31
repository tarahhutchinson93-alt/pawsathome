/** The finished things: picture, clay disc, mug, flower pot, cushion and hanging heart. */
import * as THREE from 'three';
import { ART_SIZE, drawCraft } from './designs.js';
import { matte } from '../engine/materials.js';
import { cylinder, extrude, group, heartShape, roundedBox, sphere, torus } from '../engine/shapes.js';
import { fabric, wood } from '../engine/surface-materials.js';
import { glossy } from '../wardrobe/party-items.js';

function artMaterial(craft) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = ART_SIZE;
  drawCraft(canvas.getContext('2d'), craft);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return matte('#ffffff', { map, transparent: true, depthWrite: false });
}

const flatArt = (craft, size, x, y, z) => {
  const art = new THREE.Mesh(new THREE.PlaneGeometry(size, size), artMaterial(craft));
  art.position.set(x, y, z);
  return art;
};

/** Art wrapped round the front of something cylindrical. */
const wrappedArt = (craft, topRadius, bottomRadius, height, y) => {
  const spread = 1.05;
  const shape = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 20, 1, true, -spread, spread * 2);
  const art = new THREE.Mesh(shape, artMaterial(craft));
  art.position.y = y;
  return art;
};

const OBJECTS = {
  frame: (craft) =>
    group(
      roundedBox(0.36, 0.36, 0.035, 0.012, wood('#b57743'), 0, 0.185, 0),
      roundedBox(0.3, 0.3, 0.01, 0.004, matte(craft.b), 0, 0.185, 0.018),
      flatArt(craft, 0.27, 0, 0.185, 0.026),
    ),
  plaque(craft) {
    const disc = cylinder(0.17, 0.17, 0.035, matte(craft.b), 0, 0.19, 0, 40);
    const rim = torus(0.165, 0.014, matte(craft.b), 0, 0.19, 0.008);
    disc.rotation.x = Math.PI / 2;
    return group(
      disc,
      rim,
      roundedBox(0.16, 0.03, 0.1, 0.01, wood('#a56f43'), 0, 0.015, 0),
      flatArt(craft, 0.26, 0, 0.185, 0.022),
    );
  },
  mug(craft) {
    const glaze = glossy(craft.b, 0.3);
    return group(
      cylinder(0.12, 0.11, 0.25, glaze, 0, 0.125, 0, 32),
      cylinder(0.1, 0.1, 0.01, matte('#6b4226'), 0, 0.246, 0, 24),
      torus(0.065, 0.018, glaze, 0.145, 0.13, 0),
      wrappedArt(craft, 0.1215, 0.1125, 0.22, 0.125),
    );
  },
  pot(craft) {
    const model = group(
      cylinder(0.15, 0.11, 0.21, matte(craft.b), 0, 0.105, 0, 32),
      cylinder(0.162, 0.162, 0.045, matte(craft.b), 0, 0.215, 0, 32),
      cylinder(0.14, 0.14, 0.01, matte('#6b4a34'), 0, 0.236, 0, 24),
      wrappedArt(craft, 0.151, 0.113, 0.185, 0.1),
    );
    for (const [x, turn] of [
      [-0.05, 0.5],
      [0.05, -0.5],
      [0, 0],
    ]) {
      const leaf = sphere(0.045, matte('#7fb56a'), x, 0.3, 0, 0.6, 1.7, 0.4, 12);
      leaf.rotation.z = turn;
      model.add(leaf);
    }
    return model;
  },
  cushion: (craft) =>
    group(
      roundedBox(0.36, 0.36, 0.15, 0.07, fabric(craft.b), 0, 0.18, 0),
      flatArt(craft, 0.27, 0, 0.18, 0.078),
    ),
  ornament(craft) {
    const heart = extrude(heartShape(0.17), 0.03, matte(craft.b), 0.012);
    heart.position.set(0, 0.17, 0);
    const gold = matte('#d9b25a');
    const stand = group(
      cylinder(0.01, 0.01, 0.4, gold, -0.18, 0.2, -0.02, 8),
      roundedBox(0.2, 0.012, 0.012, 0.004, gold, -0.09, 0.39, -0.01),
      cylinder(0.09, 0.1, 0.02, gold, -0.14, 0.01, 0, 24),
    );
    stand.userData.isStand = true;
    return group(
      heart,
      torus(0.035, 0.008, gold, 0, 0.32, 0.015),
      flatArt(craft, 0.2, 0, 0.18, 0.047),
      stand,
    );
  },
};

export function craftModel(craft) {
  const model = (OBJECTS[craft.o] ?? OBJECTS.frame)(craft);
  model.traverse((part) => {
    if (part.isMesh) part.castShadow = !part.material.transparent;
  });
  return model;
}
