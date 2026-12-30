/** What the train passes between the animals: flower arches, a tunnel, a bridge, a mushroom village. */
import * as THREE from 'three';
import { pick, randomBetween } from '../../core/helpers.js';
import { TAU } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { grassPalette, placeAt, treePalette } from '../../engine/renderer.js';
import { cylinder, group, roundedBox, sphere } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { waterPatch } from '../scenery-kit.js';
import { BENDS, railAt } from './railway.js';
import { season } from '../../state/season.js';
import { flowerModel } from '../../wardrobe/base-items.js';

const TOPIARY_X = [BENDS.archWest.x + 0.9, BENDS.tunnel.x + 1.9, BENDS.hill.x + 1.3];
const PETALS = ['#f29ab0', '#fff4e0', '#f6c544', '#c9b6e8', '#f0a07a'];

/** A leafy hoop over the rails, covered in blossom. */
function flowerArch(seed) {
  const arch = group();
  const leaves = treePalette();
  const radius = 1.02;
  for (let i = 0; i <= 22; i++) {
    const turn = (i / 22) * Math.PI;
    const [z, y] = [Math.cos(turn) * radius, 0.28 + Math.sin(turn) * radius * 1.18];
    for (const x of [-0.16, 0.16])
      arch.add(sphere(0.17, fabric(leaves[(i + seed) % leaves.length]), x, y, z, 1.05, 1, 1, 10));
    if (season.isWinter && i % 2) continue;
    const bloom = flowerModel(PETALS[(i * 3 + seed) % PETALS.length], 0.085);
    bloom.position.set(i % 2 ? 0.33 : -0.33, y + 0.02, z);
    bloom.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2;
    const front = flowerModel(PETALS[(i + seed) % PETALS.length], 0.075);
    front.position.set(
      (i % 3) * 0.15 - 0.15,
      0.28 + Math.sin(turn) * (radius * 1.18 + 0.17),
      Math.cos(turn) * (radius + 0.17),
    );
    front.rotation.x = turn - Math.PI / 2;
    arch.add(bloom, front);
  }
  return arch;
}

/** A grassy hill with the line running straight through it. */
function hillTunnel() {
  const length = 2.3;
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, 1.55, 1.95, 0, Math.PI);
  shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-0.62, 0.001);
  hole.lineTo(-0.62, 0.72);
  hole.absarc(0, 0.72, 0.62, Math.PI, 0, true);
  hole.lineTo(0.62, 0.001);
  hole.closePath();
  shape.holes.push(hole);
  const hill = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: length - 0.5,
      bevelSize: 0.22,
      bevelThickness: 0.25,
      bevelSegments: 5,
      curveSegments: 28,
    }),
    fabric(grassPalette()[0]),
  );
  hill.rotation.y = Math.PI / 2;
  hill.position.x = -(length - 0.5) / 2;
  const model = group(hill);
  for (const end of [-1, 1])
    for (let i = 0; i <= 10; i++) {
      const turn = (i / 10) * Math.PI;
      const stone = roundedBox(
        0.16,
        0.24,
        0.24,
        0.05,
        matte(i % 2 ? '#d9cbb8' : '#c4b5a2'),
        end * (length / 2 + 0.03),
        0.72 + Math.sin(turn) * 0.76,
        Math.cos(turn) * 0.76,
      );
      stone.rotation.x = -turn;
      model.add(stone);
    }
  for (let i = 0; i < 16 && !season.isWinter; i++) {
    const bloom = flowerModel(PETALS[i % PETALS.length], 0.07);
    const turn = 0.25 + (i % 8) * 0.17;
    bloom.position.set(randomBetween(0.85, -0.85), Math.sin(turn) * 2.13, Math.cos(turn) * 1.78);
    bloom.rotation.x = -turn;
    model.add(bloom);
  }
  return model;
}

/** A humped bridge over a stream. */
function streamBridge(g, bend) {
  g.add(waterPatch(bend.x, -4.6, 1.5, 5, '#6fbfd6'));
  const timber = wood('#b98552');
  for (let i = -3; i <= 3; i++) {
    const at = railAt(bend.x + i * 0.45);
    if (at.y < 0.05) continue;
    for (const side of [-0.42, 0.42]) {
      g.add(
        cylinder(0.045, 0.05, at.y + 0.02, timber, at.x, at.y / 2, at.z + side, 8),
        cylinder(0.03, 0.03, 0.42, matte('#fff4e2'), at.x, at.y + 0.2, at.z + side * 1.25, 8),
        sphere(0.05, matte('#efbf52'), at.x, at.y + 0.43, at.z + side * 1.25, 1, 1, 1, 10),
      );
    }
  }
  for (const [x, z] of [
    [-0.35, -2.85],
    [0.3, -5.9],
    [0.42, -2.7],
  ])
    g.add(sphere(0.16, fabric('#6fae62'), bend.x + x, 0.02, z, 1.2, 0.12, 1, 12));
}

/** Toadstool cottages with lit windows. */
function toadstool(cap, size) {
  const glow = new THREE.MeshBasicMaterial({ color: '#ffe08a' });
  const house = group(
    cylinder(0.26, 0.34, 0.6, matte('#fff3e0'), 0, 0.3, 0, 22),
    sphere(0.56, matte(cap), 0, 0.6, 0, 1, 0.72, 1, 26),
    cylinder(0.5, 0.3, 0.06, matte('#ffe9d2'), 0, 0.58, 0, 26),
    roundedBox(0.17, 0.3, 0.05, 0.05, wood('#a8683b'), -0.07, 0.17, 0.31),
    sphere(0.055, glow, 0.15, 0.37, 0.27, 1, 1, 0.4, 12),
  );
  for (let i = 0; i < 7; i++) {
    const turn = i * 1.05;
    const height = i ? 0.78 + (i % 2) * 0.1 : 1.01;
    const reach = i ? 0.42 - (i % 2) * 0.09 : 0;
    house.add(
      sphere(0.075, matte('#fff8ee'), Math.sin(turn) * reach, height, Math.cos(turn) * reach, 1, 0.55, 1, 12),
    );
  }
  house.scale.setScalar(size);
  return house;
}

/** Hedges clipped into a cat and a dog. */
function topiary(isCat) {
  const leaf = fabric('#6f9f57');
  const shape = group(
    cylinder(0.3, 0.26, 0.34, matte('#d98f6a'), 0, 0.17, 0, 22),
    sphere(0.34, leaf, 0, 0.66, 0, 1, 1.1, 0.9, 18),
    sphere(0.25, leaf, 0, 1.16, 0.04, 1.05, 0.95, 0.95, 18),
  );
  for (const side of [-1, 1]) {
    if (isCat) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 12), leaf);
      ear.position.set(side * 0.15, 1.42, 0.04);
      ear.rotation.z = side * -0.2;
      shape.add(ear);
    } else shape.add(sphere(0.11, leaf, side * 0.27, 1.13, 0.02, 0.6, 1.5, 0.8, 12));
    shape.add(sphere(0.025, matte('#2f2529'), side * 0.09, 1.2, 0.27, 1, 1.2, 0.6, 8));
  }
  shape.add(sphere(0.035, matte('#2f2529'), 0, 1.11, 0.295, 1.1, 0.8, 0.6, 8));
  return shape;
}

function flowerBed(width) {
  const bed = group(roundedBox(width, 0.1, 0.42, 0.05, matte('#8a6242'), 0, 0.04, 0));
  const count = Math.round(width / 0.17);
  for (let i = 0; i < count; i++) {
    const x = -width / 2 + 0.1 + (i / (count - 1)) * (width - 0.2);
    bed.add(sphere(0.1, fabric(i % 2 ? '#7fb56a' : '#5f9e57'), x, 0.14, (i % 2) * 0.12 - 0.06, 1, 0.8, 1, 8));
    if (season.isWinter) continue;
    const bloom = flowerModel(PETALS[i % PETALS.length], 0.07);
    bloom.position.set(x, 0.27, (i % 2) * 0.14 - 0.03);
    bloom.rotation.x = -0.6;
    bed.add(bloom);
  }
  return bed;
}

const overRails = (g, model, bend) => {
  const at = railAt(bend.x);
  return placeAt(g, model, at.x, at.y, at.z);
};

export function buildTrackside(g) {
  overRails(g, flowerArch(0), BENDS.archWest);
  overRails(g, hillTunnel(), BENDS.tunnel);
  overRails(g, flowerArch(2), { x: BENDS.flowers.x - 0.7 });
  overRails(g, flowerArch(4), { x: BENDS.flowers.x + 0.7 });
  streamBridge(g, BENDS.bridge);
  overRails(g, flowerArch(1), BENDS.hill);
  for (const [x, z, cap, size] of [
    [-1, -6.2, '#e8735f', 1.15],
    [0.25, -6.9, '#f0a45c', 1.5],
    [1.1, -5.9, '#c98ab8', 0.95],
    [-0.1, -3.45, '#e8735f', 0.42],
    [0.35, -3.3, '#f6c544', 0.3],
  ])
    placeAt(g, toadstool(cap, size), BENDS.village.x + x, 0, z, -x * 0.2);
  for (const [i, x] of TOPIARY_X.entries()) placeAt(g, topiary(i % 2 === 0), x, 0, -2.95, x * -0.01);
  for (const x of [-27.6, -21.2, -10.9, -5, 11.4, 19.9, 27.6]) placeAt(g, flowerBed(1.7), x, 0, 2.95);
  for (const bend of [BENDS.archWest, BENDS.hill]) {
    for (let i = 0; i < 6; i++) {
      const turn = (i / 6) * TAU;
      placeAt(
        g,
        sphere(randomBetween(0.6, 0.42), fabric(pick(treePalette())), 0, 0.3, 0, 1.1, 0.95, 1, 12),
        bend.x + Math.cos(turn) * 0.9,
        0,
        -7.2 + Math.sin(turn) * 1.1,
      );
    }
  }
}

export const TRACKSIDE_OBSTACLES = TOPIARY_X.map((x) => [x, -2.95, 0, 0.7, 0.7]);
