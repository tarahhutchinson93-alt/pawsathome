/**
 * Jackets worn open over a hoodie, and other warm layers
 */
import * as THREE from 'three';

import { HALF_PI } from '../core/units.js';
import { matte } from '../engine/materials.js';
import {
  cylinder,
  extrude,
  group,
  heartShape,
  roundedBox,
  sphere,
  starShape,
  torus,
} from '../engine/shapes.js';
import { neckwear } from './base-items.js';
import { hoodLayer, onSides } from './everyday-items.js';
import { addItem, glossy } from './party-items.js';

const SILVER = '#d5dae2';

export const cloth = (pat, c, size = 1) => ['cloth', { kind: 'sweater', pat, c, sz: size }];

/** Where on the front of the body something lies, clear of a round chest. */
export const onChest = (M, x, y, lift) =>
  M.surf([x, y, M.hz + 0.7], [0, 0, -1]).z + M.fl * 0.96 + 0.008 + lift;

/** A panel that hugs the chest. `edges(t)` gives its left and right side, from the top (0) to the bottom (1). */
function chestPanel(M, top, bottom, edges, material, lift = 0) {
  const rows = 14;
  const columns = 4;
  const vertices = [];
  const faces = [];
  for (let row = 0; row <= rows; row++) {
    const y = top + ((bottom - top) * row) / rows;
    const [left, right] = edges(row / rows);
    for (let column = 0; column <= columns; column++) {
      const x = left + ((right - left) * column) / columns;
      vertices.push(x, y, onChest(M, x, y, lift));
    }
    if (!row) continue;
    for (let column = 0; column < columns; column++) {
      const at = row * (columns + 1) + column;
      const above = at - columns - 1;
      faces.push(above, at, above + 1, above + 1, at, at + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  material.side = THREE.DoubleSide;
  return ['chest', new THREE.Mesh(geometry, material)];
}

const neckline = (M) => M.H + 0.075;
const hem = (M) => M.H * 0.6;

export const chestStrip = (M, left, right, material, lift = 0) =>
  chestPanel(M, neckline(M), hem(M), () => [left, right], material, lift);

/** The open front: hoodie in the middle, a zip on each side. */
const openFront = (M, inside, zip = SILVER) => [
  chestStrip(M, -0.044, 0.044, matte(inside), 0.012),
  chestStrip(M, -0.05, -0.04, glossy(zip, 0.3), 0.017),
  chestStrip(M, 0.04, 0.05, glossy(zip, 0.3), 0.017),
];

/** How far a lapel reaches from the zip at each height, with a notch below the collar. */
function lapelReach(t) {
  if (t < 0.3) return 0.075 + t * 0.12;
  if (t < 0.45) return 0.075;
  return 0.125 - (t - 0.45) * 0.19;
}

/** Collar with notched lapels lying on the chest, plus the hoodie's drawstrings. */
function lapels(M, material, cord, stud) {
  const top = neckline(M) + 0.01;
  const bottom = M.H - 0.09;
  const parts = neckwear(M, (g, r) => {
    const ring = torus(r + 0.02, 0.026, material);
    ring.scale.z = 1.3;
    g.add(ring);
  });
  for (const side of [-1, 1]) {
    const edge = chestPanel(
      M,
      top,
      bottom - 0.004,
      (t) => [side * 0.044, side * (0.053 + lapelReach(t))],
      matte('#1d1a22', { transparent: true, opacity: 0.35 }),
      0.02,
    );
    parts.push(
      edge,
      chestPanel(M, top, bottom, (t) => [side * 0.044, side * (0.048 + lapelReach(t))], material, 0.025),
    );
    if (stud) {
      const y = top - 0.035;
      const x = side * 0.112;
      parts.push(['chest', sphere(0.009, glossy(stud, 0.2), x, y, onChest(M, x, y, 0.028), 1, 1, 0.6, 8)]);
    }
    if (cord) {
      for (let i = 0; i < 6; i++) {
        const y = M.H + 0.03 - i * 0.018;
        const x = side * 0.021;
        const isEnd = i === 5;
        parts.push([
          'chest',
          sphere(isEnd ? 0.0095 : 0.0062, matte(cord), x, y, onChest(M, x, y, 0.02), 1, 1.7, 1, 8),
        ]);
      }
    }
  }
  return parts;
}

/** A closed hoodie: the ring of the hood and two strings. */
function hoodieFront(M, color, cord) {
  const strings = [-1, 1].map((side) =>
    chestPanel(M, M.H + 0.05, M.H - 0.06, () => [side * 0.018, side * 0.027], matte(cord), 0.012),
  );
  return [...neckwear(M, (g, r) => g.add(torus(r + 0.02, 0.028, matte(color)))), ...strings];
}

const zipPocket = (M, color) =>
  onSides(
    M,
    (side) => {
      const zip = group(
        roundedBox(0.09, 0.012, 0.008, 0.003, glossy(SILVER, 0.3)),
        roundedBox(0.1, 0.026, 0.005, 0.003, matte(color)),
        roundedBox(0.008, 0.026, 0.008, 0.002, glossy(SILVER, 0.3), 0.045 * side, -0.018, 0.003),
      );
      zip.rotation.z = side * 0.5;
      return group(zip);
    },
    -0.04,
    -0.03,
  );

const sidePatch = (M, make, z = -0.02, y = 0.04) => onSides(M, make, z, y);

const letterPatch = (color, back) => () => {
  const badge = cylinder(0.05, 0.05, 0.008, matte(back), 0, 0, 0, 24);
  badge.rotation.x = HALF_PI;
  const star = extrude(starShape(0.034), 0.006, matte(color));
  star.position.z = 0.005;
  return group(badge, star);
};

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  addItem(
    'moto',
    'body',
    'Leather jacket and hoodie',
    60,
    [
      ['#2b2830', '#a9b1bd', '#ffffff'],
      ['#7a4526', '#f1e4cc', '#ffffff'],
      ['#2b2830', '#ff5fa8', '#ffffff'],
      ['#c22f3d', '#33303f', '#ffffff'],
      ['#ff6fbf', '#fff4fa', '#7fe8ff'],
      ['#7a3cff', '#b6ff4a', '#ffffff'],
      ['#19b9a8', '#ffb23f', '#ffffff'],
    ],
    (M, c) => [
      cloth('leather', [c[0], c[1], c[1]]),
      ...hoodLayer(M, c[1]),
      ...openFront(M, c[1]),
      ...lapels(M, glossy(c[0], 0.38), c[2], SILVER),
      ...zipPocket(M, c[0]),
    ],
  );
  addItem(
    'denimhood',
    'body',
    'Denim jacket and hoodie',
    45,
    [
      ['#5f86b5', '#f3cf7a', '#e9e4da'],
      ['#33475f', '#f29ab0', '#f29ab0'],
      ['#e8a0c8', '#8fe0ff', '#fffaf0'],
      ['#6fcf97', '#ff8a5c', '#fff4d6'],
    ],
    (M, c) => [
      cloth('denim', [c[0], c[0], c[2]]),
      ...hoodLayer(M, c[2]),
      ...openFront(M, c[2], '#d9a441'),
      ...lapels(M, matte(c[0]), '#ffffff', '#d9a441'),
      ...onSides(
        M,
        () =>
          group(
            roundedBox(0.1, 0.08, 0.012, 0.006, matte(c[0])),
            sphere(0.008, glossy('#d9a441', 0.3), 0, 0.02, 0.01),
          ),
        -0.05,
        -0.04,
      ),
    ],
  );
  addItem(
    'bomber',
    'body',
    'Shiny bomber jacket',
    45,
    [
      ['#5f7050', '#2f3a2c', '#ff9f43'],
      ['#ff7fc4', '#7a3cff', '#ffffff'],
      ['#2f6fe0', '#ff5a36', '#ffe83f'],
      ['#b9c6da', '#5f7dff', '#ff8ad8'],
      ['#c6ff3f', '#2b2830', '#ff4fa8'],
    ],
    (M, c) => [
      cloth('satin', [c[0], c[1], c[1]]),
      ...openFront(M, c[2], c[1]),
      ...neckwear(M, (g, r) => {
        const ring = torus(r + 0.016, 0.036, matte(c[1]));
        ring.scale.z = 1.4;
        g.add(ring);
      }),
      ...sidePatch(M, letterPatch(c[1], c[2])),
    ],
  );
  addItem(
    'teddyjacket',
    'body',
    'Fluffy teddy jacket',
    40,
    [
      ['#d8a978', '#8a5a3a', '#fff4e2'],
      ['#fff0e4', '#e58aa5', '#f7a8b8'],
      ['#b79cff', '#5fe0d0', '#fff4e2'],
      ['#8fe388', '#ff8fd0', '#fffaf0'],
    ],
    (M, c) => [
      cloth('fleece', [c[0], c[1], c[1]]),
      ...openFront(M, c[2], c[1]),
      ...neckwear(M, (g, r) => {
        for (let i = 0; i < 26; i++) {
          const turn = (i / 26) * Math.PI * 2;
          g.add(
            sphere(
              0.046,
              matte(c[0]),
              Math.cos(turn) * (r + 0.02),
              Math.sin(turn) * (r + 0.02),
              (i % 2) * 0.012,
              1,
              1,
              1.1,
              10,
            ),
          );
        }
      }),
      ...sidePatch(M, () => extrude(heartShape(0.05), 0.01, matte(c[1]))),
    ],
  );
  addItem(
    'galaxyhood',
    'body',
    'Galaxy hoodie',
    45,
    [
      ['#1f1b4a', '#7a3cff', '#ff6fd0'],
      ['#0f3a4a', '#19b9a8', '#b6ff4a'],
      ['#4a1238', '#ff5a7a', '#ffc04a'],
    ],
    (M, c) => [cloth('galaxy', c), ...hoodLayer(M, c[1]), ...hoodieFront(M, c[0], '#ffffff')],
  );
  addItem(
    'glitterjacket',
    'body',
    'Sparkle jacket',
    55,
    [
      ['#ff5fb8', '#ffd1ea', '#ffffff'],
      ['#c9a13a', '#fff2b0', '#2b2830'],
      ['#7f8ca3', '#e8f2ff', '#5f7dff'],
      ['#7a3cff', '#5fe0ff', '#ff8ad8'],
      ['#17a88a', '#c6ff8a', '#fffaf0'],
    ],
    (M, c) => [
      cloth('glitter', [c[0], c[1], c[0]]),
      ...openFront(M, c[2], c[1]),
      ...lapels(M, glossy(c[0], 0.25), null, '#ffffff'),
    ],
  );
  addItem(
    'track',
    'body',
    'Track jacket',
    30,
    [
      ['#2f5fd0', '#ffffff', '#ffffff'],
      ['#ff5a36', '#ffe83f', '#ffffff'],
      ['#19b9a8', '#ff8ad8', '#ffffff'],
      ['#2b2830', '#c6ff3f', '#c6ff3f'],
    ],
    (M, c) => [
      cloth('satin', [c[0], c[1], c[1]]),
      chestStrip(M, -0.008, 0.008, matte(c[2]), 0.012),
      ...neckwear(M, (g, r) => {
        const ring = torus(r + 0.016, 0.032, matte(c[0]));
        ring.scale.z = 1.7;
        const trim = torus(r + 0.022, 0.012, matte(c[1]));
        trim.position.z = 0.05;
        g.add(ring, trim);
      }),
      ...onSides(
        M,
        () =>
          group(...[-0.03, 0, 0.03].map((x) => roundedBox(0.012, 0.15, 0.008, 0.003, matte(c[1]), x, 0, 0))),
        M.hz - 0.2,
        0.0,
      ),
    ],
  );
}
