/**
 * What the extra stops look like. Each function fills `g`, which stands at the stop's own spot, and
 * returns the parts that move. Parts that move are wrapped in `moving()`, everything else is joined up.
 */
import * as THREE from 'three';
import { HALF_PI, TAU } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import {
  cylinder,
  extrude,
  group,
  heartShape,
  roundedBox,
  sphere,
  starShape,
  torus,
} from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { flowerModel } from '../../wardrobe/base-items.js';
import { coneModel } from '../../wardrobe/hats.js';
import { glossy } from '../../wardrobe/party-items.js';
import { fence } from '../countryside.js';
import { leafTree } from '../destinations.js';
import { treePalette } from '../../engine/renderer.js';
import { pennants, signBoard } from '../scenery-kit.js';

const DARK = '#2b2320';
const OAK = '#8f6240';

const moving = (g, ...parts) => {
  const model = group(...parts);
  model.userData.keep = true;
  g.add(model);
  return model;
};

const place = (model, x, y, z, turn = 0) => {
  model.position.set(x, y, z);
  model.rotation.y = turn;
  return model;
};

const cap = (radius, color) => {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 12, 0, TAU, 0, HALF_PI), fabric(color));
  return mesh;
};

/* ---------- garden ---------- */

export const TRAMPOLINE = { height: 0.4, radius: 1 };

export function trampoline(g) {
  g.add(fence(-3.2, -3.35, 2.4, -3.35, '#fdf6ea'));
  g.add(place(leafTree(0.9, treePalette()), -2.4, 0, -4.6));
  const { height, radius } = TRAMPOLINE;
  for (let i = 0; i < 8; i++) {
    const turn = (i / 8) * TAU;
    g.add(
      cylinder(
        0.03,
        0.035,
        height,
        matte('#5f7f9a'),
        Math.cos(turn) * radius,
        height / 2,
        Math.sin(turn) * radius,
        10,
      ),
    );
  }
  const pad = torus(radius, 0.09, fabric('#e8604a'), 0, height, 0);
  pad.rotation.x = HALF_PI;
  pad.scale.z = 0.6;
  g.add(pad);
  const mat = moving(g, cylinder(radius * 0.94, radius * 0.94, 0.02, matte('#3b4658'), 0, 0, 0, 36));
  const star = extrude(starShape(0.34), 0.012, matte('#f6c544'));
  star.rotation.x = -HALF_PI;
  star.position.y = 0.014;
  mat.add(star);
  mat.position.y = height;
  return { mat };
}

export const SWING = { top: 2.2, rope: 1.72 };

export function tireSwing(g) {
  g.add(fence(-2.4, -3.0, 3.2, -3.0, '#fdf6ea'));
  g.add(place(leafTree(0.95, treePalette()), 2.2, 0, -4.3));
  const beam = cylinder(0.075, 0.075, 2.5, wood(OAK), 0, SWING.top, 0, 14);
  beam.rotation.z = HALF_PI;
  g.add(beam);
  for (const side of [-1, 1])
    for (const lean of [-1, 1]) {
      const leg = cylinder(0.06, 0.075, 2.35, wood(OAK), side * 1.18, 1.1, lean * 0.42, 12);
      leg.rotation.x = -lean * 0.37;
      g.add(leg);
    }
  const swing = moving(g);
  swing.position.y = SWING.top;
  const tire = torus(0.34, 0.13, matte('#3a3740'), 0, -SWING.rope, 0);
  tire.rotation.x = HALF_PI;
  swing.add(tire, cylinder(0.3, 0.3, 0.03, fabric('#e8a35a'), 0, -SWING.rope + 0.03, 0, 24));
  for (let i = 0; i < 3; i++) {
    const turn = (i / 3) * TAU + 0.5;
    const from = new THREE.Vector3(Math.cos(turn) * 0.36, -SWING.rope + 0.05, Math.sin(turn) * 0.36);
    const rope = cylinder(
      0.014,
      0.014,
      from.length(),
      matte('#d9c3a0'),
      from.x / 2,
      from.y / 2,
      from.z / 2,
      6,
    );
    rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), from.clone().normalize().negate());
    swing.add(rope);
  }
  return { swing };
}

/* ---------- woods ---------- */

export const DRUMS = [
  { name: 'Red', color: '#d9433a', x: -1.3, z: 0.1, height: 0.3, note: 262 },
  { name: 'Orange', color: '#f0893a', x: -0.68, z: -0.42, height: 0.4, note: 330 },
  { name: 'Yellow', color: '#f0b92c', x: 0, z: 0.05, height: 0.34, note: 392 },
  { name: 'Blue', color: '#4a9fd0', x: 0.68, z: -0.42, height: 0.44, note: 440 },
  { name: 'Purple', color: '#8e6fc9', x: 1.3, z: 0.1, height: 0.36, note: 523 },
];

export function mushroomDrums(g) {
  g.add(
    place(leafTree(1.5, treePalette()), -2.7, 0, -3.4),
    place(leafTree(1.25, treePalette()), 2.3, 0, -3.9),
  );
  const drums = DRUMS.map(({ color, x, z, height }) => {
    g.add(cylinder(0.12, 0.16, height, matte('#fff3e0'), x, height / 2, z, 16));
    const top = cap(0.34, color);
    top.scale.y = 0.55;
    const drum = moving(g, top);
    for (let i = 0; i < 6; i++) {
      const turn = i * 1.05;
      const reach = i % 2 ? 0.25 : 0.15;
      drum.add(
        sphere(
          0.035,
          matte('#fff9ee'),
          Math.cos(turn) * reach,
          0.187 * Math.sqrt(1 - (reach / 0.34) ** 2),
          Math.sin(turn) * reach,
          1,
          0.4,
          1,
          10,
        ),
      );
    }
    drum.position.set(x, height - 0.04, z);
    return drum;
  });
  return { drums };
}

export function owlTree(g) {
  g.add(
    cylinder(0.55, 0.78, 2.3, wood('#7a5238'), 0, 1.15, 0, 20),
    place(leafTree(1.35, treePalette()), 2.6, 0, -2.2),
  );
  g.add(torus(0.55, 0.07, wood('#6b4630'), 0, 2.3, 0));
  g.children.at(-1).rotation.x = HALF_PI;
  const hole = cylinder(0.33, 0.33, 0.1, matte('#2f1f16'), 0, 1.45, 0.58, 24);
  hole.rotation.x = HALF_PI;
  const rim = torus(0.34, 0.05, wood('#a9744a'), 0, 1.45, 0.63);
  g.add(hole, rim);
  for (const [x, y, turn] of [
    [-0.75, 1.9, 0.9],
    [0.72, 2.05, -0.8],
  ]) {
    const branch = cylinder(0.06, 0.11, 0.7, wood('#7a5238'), x, y, 0, 10);
    branch.rotation.z = turn;
    g.add(branch);
  }
  const owl = moving(
    g,
    sphere(0.23, fabric('#a9805a'), 0, 0, 0, 1, 1.15, 0.9),
    sphere(0.16, fabric('#f0dcbc'), 0, -0.06, 0.1, 1, 1.1, 0.8),
    coneModel(0.03, 0.07, matte('#f0a02c'), 0, 0.045, 0.24, 10),
  );
  owl.children[2].rotation.x = HALF_PI + 0.5;
  for (const side of [-1, 1])
    owl.add(
      sphere(0.085, matte('#fff6e0'), side * 0.085, 0.09, 0.16, 1, 1, 0.5),
      sphere(0.04, matte(DARK), side * 0.08, 0.09, 0.205, 1, 1, 0.5),
      coneModel(0.045, 0.12, fabric('#8a6242'), side * 0.13, 0.27, 0.03, 10),
    );
  const wings = [-1, 1].map((side) => {
    const wing = group(sphere(0.13, fabric('#8a6242'), side * 0.04, -0.1, 0, 0.45, 1.25, 0.8));
    wing.position.set(side * 0.19, 0.06, 0.02);
    owl.add(wing);
    return wing;
  });
  owl.position.set(0, 1.42, 0.5);
  return { owl, wings };
}

/* ---------- mountains ---------- */

export const ZIP = { from: [0, 2.45], to: [17.7, 1.05], hang: 1.02, deck: 1.35 };

export function zipLine(g) {
  const plank = wood('#b57743');
  for (const [x, top, deck] of [
    [ZIP.from[0], ZIP.from[1], ZIP.deck],
    [ZIP.to[0], ZIP.to[1] + 0.55, 0.18],
  ]) {
    for (const dx of [-0.5, 0.5])
      for (const dz of [-0.45, 0.45])
        g.add(cylinder(0.055, 0.065, top + 0.12, wood(OAK), x + dx, (top + 0.12) / 2, dz, 10));
    g.add(roundedBox(1.25, 0.09, 1.15, 0.02, plank, x, deck, 0));
    g.add(
      roundedBox(1.25, 0.08, 0.08, 0.02, plank, x, top + 0.1, 0.45),
      roundedBox(1.25, 0.08, 0.08, 0.02, plank, x, top + 0.1, -0.45),
    );
    g.add(roundedBox(0.1, 0.1, 1.05, 0.02, plank, x, top + 0.04, 0));
  }
  // steps up to the start
  for (let i = 0; i < 5; i++)
    g.add(roundedBox(0.34, 0.07, 0.75, 0.02, plank, -0.95 - i * 0.24, ZIP.deck - 0.2 - i * 0.25, 0));
  for (const z of [-0.36, 0.36]) {
    const rail = roundedBox(1.75, 0.09, 0.05, 0.02, wood(OAK), -1.32, 0.66, z);
    rail.rotation.z = 0.81;
    g.add(rail);
  }
  const start = new THREE.Vector3(ZIP.from[0], ZIP.from[1], 0);
  const end = new THREE.Vector3(ZIP.to[0], ZIP.to[1] + 0.55, 0);
  const rope = cylinder(
    0.016,
    0.016,
    start.distanceTo(end),
    matte('#4a4650'),
    (start.x + end.x) / 2,
    (start.y + end.y) / 2,
    0,
    8,
  );
  rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
  g.add(rope);
  const wheel = cylinder(0.07, 0.07, 0.05, glossy('#d9433a', 0.3), 0, 0.03, 0, 18);
  wheel.rotation.x = HALF_PI;
  const seat = moving(g, wheel, roundedBox(0.72, 0.05, 0.5, 0.02, fabric('#e8a33a'), 0, -ZIP.hang, 0));
  for (const x of [-0.3, 0.3])
    for (const z of [-0.2, 0.2]) {
      const from = new THREE.Vector3(x, -ZIP.hang, z);
      const strap = cylinder(0.012, 0.012, from.length(), matte('#d9433a'), x / 2, -ZIP.hang / 2, z / 2, 6);
      strap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), from.clone().normalize());
      seat.add(strap);
    }
  seat.position.set(ZIP.from[0], ZIP.from[1], 0);
  return { seat };
}

export function campsite(g) {
  for (let i = 0; i < 9; i++) {
    const turn = (i / 9) * TAU;
    g.add(
      sphere(
        0.1,
        fabric('#8f99a3'),
        1.45 + Math.cos(turn) * 0.36,
        0.05,
        0.45 + Math.sin(turn) * 0.36,
        1,
        0.75,
        1,
        10,
      ),
    );
  }
  for (const turn of [0.3, 1.35, 2.4]) {
    const log = cylinder(0.05, 0.05, 0.52, wood('#6b4630'), 1.45, 0.1, 0.45, 10);
    log.rotation.set(0, turn, HALF_PI - 0.2);
    g.add(log);
  }
  const flame = moving(
    g,
    coneModel(0.15, 0.42, new THREE.MeshBasicMaterial({ color: '#ff9a2f' }), 0, 0.21, 0, 12),
    coneModel(0.09, 0.27, new THREE.MeshBasicMaterial({ color: '#ffe07a' }), 0, 0.15, 0.03, 12),
  );
  flame.position.set(1.45, 0.12, 0.45);
  const canvas = new THREE.Shape();
  canvas.moveTo(-0.85, 0);
  canvas.lineTo(0, 1.25);
  canvas.lineTo(0.85, 0);
  canvas.lineTo(0.34, 0);
  canvas.lineTo(0, 0.86);
  canvas.lineTo(-0.34, 0);
  canvas.closePath();
  const front = extrude(canvas, 0.03, fabric('#f0893a'));
  front.position.z = 0.75;
  const tent = moving(g, front);
  for (const side of [-1, 1]) {
    const roof = roundedBox(1.52, 0.03, 1.55, 0.01, fabric('#e8742a'), side * 0.425, 0.625, 0);
    roof.rotation.z = -side * 0.974;
    tent.add(roof);
  }
  tent.add(roundedBox(1.4, 0.05, 1.4, 0.02, fabric('#5f8a86'), 0, 0.03, 0));
  tent.scale.y = 0.22;
  tent.position.set(-0.3, 0, -0.5);
  return { tent, flame };
}

/* ---------- beach ---------- */

export const NET = { height: 1.05, rival: 1.55, player: -1.35 };

export function volleyball(g) {
  for (const z of [-1, 1]) g.add(cylinder(0.035, 0.045, 1.4, matte('#f6c544'), 0, 0.7, z, 12));
  for (let i = 0; i < 5; i++)
    g.add(roundedBox(0.012, 0.012, 2, 0.003, matte('#fffaf0'), 0, 0.68 + i * 0.13, 0));
  for (let i = 0; i < 14; i++)
    g.add(roundedBox(0.012, 0.52, 0.012, 0.003, matte('#fffaf0'), 0, 0.94, -0.95 + i * 0.146));
  g.add(roundedBox(0.03, 0.06, 2, 0.01, matte('#4a9fb8'), 0, 1.23, 0));
  for (const [x, z, width, depth] of [
    [0, 1.12, 4.6, 0.05],
    [0, -1.12, 4.6, 0.05],
    [-2.3, 0, 0.05, 2.24],
    [2.3, 0, 0.05, 2.24],
  ])
    g.add(roundedBox(width, 0.012, depth, 0.003, matte('#4a9fb8'), x, 0.008, z));
  const shell = matte('#e8604a');
  const crab = moving(g, sphere(0.27, shell, 0, 0.24, 0, 1.15, 0.7, 0.85));
  for (const side of [-1, 1]) {
    crab.add(
      cylinder(0.02, 0.02, 0.16, shell, 0.12, 0.46, side * 0.1, 8),
      sphere(0.055, matte('#fffaf0'), 0.14, 0.55, side * 0.1, 1, 1, 1, 12),
      sphere(0.028, matte(DARK), 0.09, 0.56, side * 0.1, 1, 1, 1, 10),
      sphere(0.12, shell, -0.18, 0.44, side * 0.36, 1, 0.8, 0.75, 14),
      cylinder(0.03, 0.03, 0.3, shell, -0.08, 0.32, side * 0.28, 8),
    );
    for (let i = 0; i < 3; i++) {
      const leg = cylinder(0.02, 0.012, 0.24, shell, -0.12 + i * 0.13, 0.09, side * 0.27, 8);
      leg.rotation.x = -side * 0.7;
      crab.add(leg);
    }
  }
  crab.position.set(NET.rival, 0, 0);
  const ball = moving(g, sphere(0.15, matte('#fffaf0'), 0, 0, 0));
  for (const [axis, color] of [
    ['x', '#e8604a'],
    ['y', '#4a9fb8'],
    ['z', '#f6c544'],
  ]) {
    const band = torus(0.149, 0.012, matte(color));
    if (axis !== 'z') band.rotation[axis] = HALF_PI;
    ball.add(band);
  }
  ball.position.set(NET.rival - 0.6, 0.15, 0.5);
  return { crab, ball };
}

export const FLAVORS = [
  { name: 'Banana', color: '#f8e08a' },
  { name: 'Peanut butter', color: '#d9a066' },
  { name: 'Salmon', color: '#f5a38a' },
  { name: 'Blueberry', color: '#8f8fd8' },
];
export const CONE_SPOT = [0.55, 0.62, 0.72];

export function iceCreamStand(g) {
  g.add(roundedBox(1.7, 0.85, 0.7, 0.05, matte('#fff6ee'), 0, 0.55, 0));
  for (let i = 0; i < 7; i++)
    g.add(roundedBox(0.12, 0.72, 0.02, 0.008, matte('#f29ab0'), -0.72 + i * 0.24, 0.55, 0.36));
  g.add(roundedBox(1.85, 0.06, 0.95, 0.02, wood('#e0b07a'), 0, 1, 0.08));
  for (const x of [-0.85, 0.85]) g.add(cylinder(0.03, 0.03, 1.25, matte('#fffaf0'), x, 1.6, 0.3, 10));
  for (let i = 0; i < 9; i++) {
    const strip = roundedBox(
      0.215,
      0.04,
      1.15,
      0.015,
      fabric(i % 2 ? '#fffaf0' : '#f27a9b'),
      -0.86 + i * 0.215,
      2.2,
      0.12,
    );
    strip.rotation.x = 0.22;
    g.add(strip);
  }
  const cone = coneModel(0.17, 0.5, wood('#d9a066'), 0, 2.62, -0.05, 18);
  cone.rotation.x = Math.PI;
  g.add(
    cone,
    sphere(0.2, matte('#f7a8bb'), 0, 2.94, -0.05),
    sphere(0.17, matte('#fff3d0'), 0, 3.16, -0.05),
    sphere(0.05, matte('#d9433a'), 0, 3.34, -0.05),
  );
  FLAVORS.forEach(({ color }, i) =>
    g.add(
      cylinder(0.13, 0.13, 0.06, matte('#c9d3dc'), -0.6 + i * 0.4, 1.05, 0.12, 18),
      sphere(0.11, matte(color), -0.6 + i * 0.4, 1.09, 0.12, 1, 0.6, 1),
    ),
  );
  for (const x of [-0.6, 0.6]) {
    const wheel = torus(0.17, 0.04, matte('#4a5560'), x, 0.18, 0.4);
    g.add(wheel, cylinder(0.04, 0.04, 0.06, matte('#f6c544'), x, 0.18, 0.4, 12));
    g.children.at(-1).rotation.x = HALF_PI;
  }
  return {};
}

export function iceCreamCone() {
  const cone = coneModel(0.075, 0.24, wood('#d9a066'), 0, 0, 0, 14);
  cone.rotation.x = Math.PI;
  return group(cone);
}

export const scoop = (color, i) =>
  sphere(0.085 - i * 0.008, matte(color), 0, 0.14 + i * 0.105, 0, 1, 0.92, 1, 16);

/* ---------- dog park ---------- */

/** Where the landing rings are, away from the rest of the park. */
export const RINGS = [-1.6, -3.2, -4.8];

export function frisbeeField(g) {
  RINGS.forEach((x, i) => {
    const ring = torus(0.62, 0.03, matte(['#f6c544', '#e8604a', '#4a9fb8'][i]), x, 0.02, 0.1);
    ring.rotation.x = HALF_PI;
    g.add(ring);
  });
  g.add(
    place(signBoard('FRISBEE', 0.9, 0.3), 1.1, 1, -1.35),
    cylinder(0.04, 0.05, 1, wood(OAK), 1.1, 0.5, -1.4, 10),
  );
  g.add(pennants(new THREE.Vector3(-1.9, 1.9, -2.1), new THREE.Vector3(1.7, 1.9, -2.1), 9));
  for (const x of [-1.9, 1.7]) g.add(cylinder(0.04, 0.045, 1.95, wood('#fff3e0'), x, 0.97, -2.1, 10));
  const rim = torus(0.17, 0.028, glossy('#e8604a', 0.35));
  rim.rotation.x = HALF_PI;
  const disc = moving(g, cylinder(0.165, 0.175, 0.022, glossy('#ff7a5f', 0.35), 0, 0.012, 0, 26), rim);
  disc.position.set(0.3, 0.03, -0.4);
  return { disc };
}

export const SEESAW = { height: 0.42, reach: 1.15, tilt: 0.33 };

export function seesaw(g) {
  const base = coneModel(0.42, SEESAW.height + 0.05, matte('#4a9fb8'), 0, SEESAW.height / 2, 0, 4);
  base.rotation.y = Math.PI / 4;
  g.add(base);
  const board = moving(g, roundedBox(2.9, 0.07, 0.5, 0.03, wood('#e8a35a'), 0, 0, 0));
  for (const x of [-SEESAW.reach, SEESAW.reach])
    board.add(roundedBox(0.62, 0.03, 0.46, 0.012, fabric('#e8604a'), x, 0.045, 0));
  for (const x of [-0.72, 0.72]) board.add(roundedBox(0.05, 0.2, 0.36, 0.02, matte('#f6c544'), x, 0.12, 0));
  board.position.y = SEESAW.height;
  board.rotation.z = SEESAW.tilt;
  // a patient partner for when nobody else is around
  const teddy = moving(
    g,
    sphere(0.2, fabric('#c98d58'), 0, 0.18, 0),
    sphere(0.16, fabric('#c98d58'), 0, 0.45, 0),
    sphere(0.055, fabric('#a9744a'), -0.12, 0.58, 0),
    sphere(0.055, fabric('#a9744a'), 0.12, 0.58, 0),
    sphere(0.07, fabric('#f0dcbc'), 0, 0.42, 0.12),
    sphere(0.02, matte(DARK), 0, 0.44, 0.19),
    sphere(0.018, matte(DARK), -0.06, 0.5, 0.13),
    sphere(0.018, matte(DARK), 0.06, 0.5, 0.13),
  );
  teddy.position.set(1.7, 0, -0.75);
  return { board, teddy };
}

/* ---------- farm ---------- */

export const BEDS = [-1.05, -0.35, 0.35, 1.05];

export function sproutGarden(g) {
  g.add(
    roundedBox(3.3, 0.16, 0.85, 0.05, wood('#a8683b'), 0, 0.08, -0.7),
    roundedBox(3.1, 0.06, 0.66, 0.03, fabric('#5f3f2b'), 0, 0.16, -0.7),
  );
  g.add(fence(-3, -2, 2.6, -2, '#d9c3a0'));
  g.add(place(leafTree(0.85, treePalette()), -2.6, 0, -3.2));
  const plants = BEDS.map((x) => {
    const plant = moving(g);
    plant.position.set(x, 0.18, -0.7);
    return plant;
  });
  const metal = glossy('#6fa9c9', 0.35);
  const spout = cylinder(0.02, 0.03, 0.26, metal, 0.19, 0.17, 0, 10);
  spout.rotation.z = -0.95;
  const handle = torus(0.09, 0.014, metal, -0.12, 0.13, 0);
  const can = moving(
    g,
    cylinder(0.11, 0.12, 0.2, metal, 0, 0.1, 0, 18),
    spout,
    handle,
    sphere(0.04, metal, 0.29, 0.245, 0),
  );
  can.position.set(1.85, 0, -0.35);
  return { plants, can };
}

const CROPS = {
  Sunflowers: () => {
    const flower = group(cylinder(0.02, 0.026, 0.75, matte('#5f9a45'), 0, 0.37, 0, 8));
    for (let i = 0; i < 12; i++) {
      const turn = (i / 12) * TAU;
      const petal = sphere(
        0.06,
        matte('#f6c02c'),
        Math.cos(turn) * 0.13,
        0.8 + Math.sin(turn) * 0.13,
        0.05,
        1.3,
        0.55,
        0.35,
        8,
      );
      petal.rotation.z = turn;
      flower.add(petal);
    }
    flower.add(sphere(0.095, matte('#6b4327'), 0, 0.8, 0.07, 1, 1, 0.45, 14));
    for (const side of [-1, 1])
      flower.add(sphere(0.09, matte('#6fae4f'), side * 0.09, 0.3 + side * 0.06, 0.01, 1, 0.3, 0.6, 10));
    return flower;
  },
  Pumpkins: () => {
    const pumpkin = group(cylinder(0.018, 0.028, 0.09, matte('#5f8a3f'), 0, 0.26, 0, 8));
    for (let i = 0; i < 7; i++) {
      const turn = (i / 7) * TAU;
      pumpkin.add(
        sphere(
          0.105,
          matte('#ef8a2f'),
          Math.cos(turn) * 0.09,
          0.13,
          Math.sin(turn) * 0.09,
          0.85,
          1.05,
          0.85,
          12,
        ),
      );
    }
    return pumpkin;
  },
  Carrots: () => {
    const tops = group(sphere(0.09, matte('#ef8230'), 0, 0.03, 0, 1, 0.7, 1, 12));
    for (let i = 0; i < 7; i++) {
      const leaf = coneModel(
        0.028,
        0.34,
        matte(i % 2 ? '#6fb84f' : '#4f9a3a'),
        Math.cos(i) * 0.06,
        0.22,
        Math.sin(i) * 0.06,
        8,
      );
      leaf.rotation.set(Math.sin(i) * 0.35, 0, -Math.cos(i) * 0.35);
      tops.add(leaf);
    }
    return tops;
  },
  Tulips: () => {
    const bunch = group();
    ['#e8506a', '#f6a8c0', '#f6c544'].forEach((color, i) => {
      const x = (i - 1) * 0.12;
      const tall = 0.34 + (i % 2) * 0.1;
      bunch.add(
        cylinder(0.012, 0.014, tall, matte('#5f9a45'), x, tall / 2, 0, 8),
        sphere(0.055, matte(color), x, tall + 0.03, 0, 0.9, 1.25, 0.9, 12),
      );
    });
    return bunch;
  },
};
export const CROP_NAMES = Object.keys(CROPS);
export const cropModel = (name) => CROPS[name]();
export const sproutModel = () =>
  group(
    cylinder(0.012, 0.015, 0.12, matte('#7fbf5a'), 0, 0.06, 0, 8),
    sphere(0.05, matte('#8fce66'), -0.045, 0.13, 0, 1, 0.35, 0.6, 10),
    sphere(0.05, matte('#8fce66'), 0.045, 0.14, 0, 1, 0.35, 0.6, 10),
  );

export const TRACTOR = { seat: [-0.42, 0.93, 0] };

export function tractor(g) {
  const red = glossy('#d9433a', 0.35);
  const yellow = glossy('#f6c544', 0.35);
  const dark = matte('#33303a');
  const body = moving(
    g,
    roundedBox(1.05, 0.42, 0.52, 0.1, red, 0.42, 0.68, 0),
    roundedBox(0.95, 0.12, 0.66, 0.04, red, -0.45, 0.55, 0),
    roundedBox(0.62, 0.08, 0.56, 0.04, fabric('#6b4327'), -0.42, 0.86, 0),
    roundedBox(0.08, 0.36, 0.56, 0.04, fabric('#6b4327'), -0.76, 1.03, 0),
    cylinder(0.035, 0.035, 0.4, dark, 0.72, 1.06, 0.14, 12),
    roundedBox(0.03, 0.26, 0.36, 0.01, yellow, 0.95, 0.68, 0),
  );
  for (const z of [-0.17, 0.17])
    body.add(sphere(0.06, new THREE.MeshBasicMaterial({ color: '#fff3c0' }), 0.95, 0.84, z, 1, 1, 1, 12));
  const wheel = torus(0.13, 0.016, dark, -0.02, 1.02, 0);
  wheel.rotation.set(0, HALF_PI - 0.5, 0);
  body.add(wheel);
  const wheels = [
    [-0.45, 0.42, 0.42],
    [0.62, 0.26, 0.36],
  ].flatMap(([x, radius, z]) =>
    [-1, 1].map((side) => {
      const hub = cylinder(radius * 0.55, radius * 0.55, 0.13, yellow, 0, 0, 0, 20);
      hub.rotation.x = HALF_PI;
      const tire = group(torus(radius * 0.78, radius * 0.24, dark), hub);
      for (let i = 0; i < 10; i++) {
        const turn = (i / 10) * TAU;
        const lug = roundedBox(
          0.08,
          0.05,
          0.16,
          0.01,
          dark,
          Math.cos(turn) * radius,
          Math.sin(turn) * radius,
          0,
        );
        lug.rotation.z = turn;
        tire.add(lug);
      }
      tire.position.set(x, radius, side * z);
      tire.userData.radius = radius;
      body.add(tire);
      return tire;
    }),
  );
  return { body, wheels };
}

/* ---------- zoo ---------- */

export function parrotPerch(g) {
  g.add(
    cylinder(0.05, 0.07, 1.25, wood(OAK), 0, 0.62, 0, 12),
    cylinder(0.32, 0.36, 0.08, wood('#b57743'), 0, 0.04, 0, 22),
  );
  const bar = cylinder(0.035, 0.035, 0.95, wood('#b57743'), 0, 1.27, 0, 10);
  bar.rotation.z = HALF_PI;
  g.add(bar);
  for (const x of [-0.42, 0.42]) g.add(cylinder(0.07, 0.05, 0.07, matte('#f6c544'), x, 1.33, 0, 14));
  const parrot = moving(
    g,
    sphere(0.14, fabric('#d9433a'), 0, 0.17, 0, 0.85, 1.3, 0.85),
    sphere(0.115, fabric('#d9433a'), 0, 0.4, 0.02),
    sphere(0.08, matte('#fff6ee'), 0, 0.39, 0.065, 1, 0.8, 0.7),
    coneModel(0.045, 0.11, matte('#2f2a33'), 0, 0.365, 0.145, 12),
    roundedBox(0.07, 0.36, 0.03, 0.012, fabric('#3f7fd0'), 0, -0.12, -0.1),
  );
  parrot.children[3].rotation.x = HALF_PI + 0.75;
  for (const side of [-1, 1]) parrot.add(sphere(0.018, matte(DARK), side * 0.055, 0.425, 0.115, 1, 1, 1, 8));
  const wings = [-1, 1].map((side) => {
    const wing = group(
      sphere(0.1, fabric('#3f7fd0'), 0, -0.1, 0, 0.32, 1.35, 0.8),
      sphere(0.07, fabric('#f6c544'), 0, -0.02, 0, 0.42, 0.8, 0.85),
    );
    wing.position.set(side * 0.12, 0.27, -0.01);
    parrot.add(wing);
    return wing;
  });
  parrot.position.set(0, 1.3, 0);
  return { parrot, wings };
}

/** Prints as [x, y, radius x, radius y, turn] on a tile one unit wide. */
const oval = (x, y, rx, ry = rx, turn = 0) => [x, y, rx, ry, turn];
export const FOOTPRINTS = [
  {
    name: 'Elephant',
    marks: [oval(0, 0, 0.36, 0.4), oval(-0.2, 0.4, 0.07), oval(0, 0.46, 0.08), oval(0.2, 0.4, 0.07)],
  },
  {
    name: 'Lion',
    marks: [
      oval(0, -0.14, 0.24, 0.18),
      oval(-0.28, 0.12, 0.09, 0.12, 0.3),
      oval(-0.1, 0.27, 0.09, 0.13),
      oval(0.1, 0.27, 0.09, 0.13),
      oval(0.28, 0.12, 0.09, 0.12, -0.3),
    ],
  },
  {
    name: 'Penguin',
    marks: [
      oval(0, -0.2, 0.12, 0.1),
      oval(-0.2, 0.1, 0.07, 0.26, 0.55),
      oval(0, 0.16, 0.07, 0.3),
      oval(0.2, 0.1, 0.07, 0.26, -0.55),
    ],
  },
  { name: 'Giraffe', marks: [oval(-0.13, 0, 0.11, 0.36, -0.07), oval(0.13, 0, 0.11, 0.36, 0.07)] },
];

export function printTable(g) {
  g.add(roundedBox(1.7, 0.1, 1.2, 0.04, wood('#a8683b'), 0, 0.07, 0));
  const sand = moving(g, roundedBox(1.55, 0.05, 1.05, 0.02, fabric('#ecd6a4'), 0, 0, 0));
  sand.position.y = 0.12;
  g.add(place(signBoard('WHO WAS HERE?', 1.3, 0.32), 0, 1, -0.72));
  for (const x of [-0.55, 0.55]) g.add(cylinder(0.035, 0.04, 1, wood(OAK), x, 0.5, -0.76, 10));
  const prints = moving(g);
  prints.position.y = 0.147;
  return { prints };
}

export function drawPrint({ marks }) {
  const print = group();
  for (const [x, y, rx, ry, turn] of marks) {
    const mark = cylinder(1, 1, 0.012, matte('#a8875a'), x, 0.005, -y, 22);
    mark.scale.set(rx, 1, ry);
    mark.rotation.y = turn;
    print.add(mark);
  }
  return print;
}

/* ---------- café ---------- */

export function openStage(g) {
  g.add(roundedBox(2.3, 0.16, 1.5, 0.04, wood('#c98d58'), 0, 0.08, -0.6));
  for (let i = 0; i < 13; i++)
    g.add(
      cylinder(0.095, 0.11, 1.95, fabric(i % 2 ? '#b8324a' : '#d9485f'), -1.08 + i * 0.18, 1.1, -1.28, 10),
    );
  g.add(roundedBox(2.5, 0.2, 0.12, 0.04, fabric('#8a1f36'), 0, 2.1, -1.24));
  for (const x of [-1.22, 1.22]) g.add(cylinder(0.05, 0.05, 2.2, matte('#e8b84a'), x, 1.1, -1.24, 12));
  g.add(place(signBoard('OPEN MIC', 1.1, 0.28, { background: '#3b2417', ink: '#ffd873' }), 0, 2.42, -1.2));
  g.add(
    cylinder(0.014, 0.014, 0.52, matte('#4a5560'), 0.3, 0.42, 0.02, 8),
    cylinder(0.11, 0.13, 0.025, matte('#4a5560'), 0.3, 0.17, 0.02, 18),
  );
  g.add(sphere(0.055, glossy('#33303a', 0.3), 0.3, 0.71, 0.02, 1, 1.15, 1, 14));
  const lamps = [-0.9, -0.3, 0.3, 0.9].map((x, i) => {
    const lamp = moving(
      g,
      sphere(
        0.06,
        new THREE.MeshBasicMaterial({ color: ['#ffd873', '#ff8fb0', '#8fdcff', '#b6f08a'][i] }),
        0,
        0,
        0,
        1,
        1,
        1,
        12,
      ),
    );
    lamp.position.set(x, 0.18, 0.13);
    return lamp;
  });
  return { lamps };
}

export const BLOOMS = [
  { name: 'Roses', color: '#e0486a' },
  { name: 'Daisies', color: '#fffaf0' },
  { name: 'Bluebells', color: '#6f8fe0' },
  { name: 'Tulips', color: '#f0893a' },
  { name: 'Lavender', color: '#a585d8' },
];
export const bloomModel = (color, size = 1) => {
  const bloom = flowerModel(color, 0.055);
  const stem = cylinder(0.008, 0.01, 0.26, matte('#5f9a45'), 0, -0.13, -0.01, 6);
  const model = group(stem, bloom);
  model.scale.setScalar(size);
  return model;
};

export function flowerCart(g) {
  g.add(roundedBox(1.6, 0.36, 0.72, 0.04, wood('#8fc0b0'), 0, 0.55, 0));
  for (const x of [-0.8, 0.8]) g.add(cylinder(0.03, 0.03, 1.2, wood('#fff3e0'), x, 1.25, 0, 10));
  for (let i = 0; i < 8; i++)
    g.add(
      roundedBox(
        0.225,
        0.035,
        0.95,
        0.012,
        fabric(i % 2 ? '#fffaf0' : '#5f9a8a'),
        -0.79 + i * 0.226,
        1.85,
        0,
      ),
    );
  for (const z of [-0.42, 0.42]) {
    const wheel = torus(0.3, 0.035, wood('#a8683b'), -0.35, 0.32, z);
    g.add(wheel);
    for (let i = 0; i < 4; i++) {
      const spoke = cylinder(0.014, 0.014, 0.58, wood('#a8683b'), -0.35, 0.32, z, 6);
      spoke.rotation.z = (i / 4) * Math.PI;
      g.add(spoke);
    }
  }
  g.add(cylinder(0.04, 0.04, 0.38, wood('#a8683b'), 0.65, 0.19, 0, 8));
  BLOOMS.forEach(({ color }, i) => {
    const x = -0.62 + i * 0.31;
    g.add(cylinder(0.12, 0.09, 0.2, matte('#e8d9c0'), x, 0.83, 0.08, 16));
    for (let n = 0; n < 5; n++) {
      const turn = (n / 5) * TAU;
      const bloom = flowerModel(color, 0.045);
      bloom.position.set(x + Math.cos(turn) * 0.075, 1.03 + (n % 2) * 0.07, 0.1 + Math.sin(turn) * 0.07);
      bloom.rotation.x = -0.4;
      g.add(bloom);
    }
  });
  const heart = extrude(heartShape(0.12), 0.02, matte('#e0486a'));
  heart.position.set(0, 0.55, 0.375);
  g.add(heart);
  return {};
}
