/**
 * More shoes: boots, slip-ons and silly slippers
 */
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
import { fabric } from '../engine/surface-materials.js';
import { coneModel, flatRing } from './hats.js';
import { glossy } from './party-items.js';
import { addShoes, shoeLaces, shoeSole, shoeUpper } from './shoes.js';

const SILVER = '#d5dae2';

export const smile = (g, dark, z = 0.1) => {
  for (const x of [-0.028, 0.028]) g.add(sphere(0.0095, matte(dark), x, 0.062, z - 0.012, 1, 1, 1, 8));
  const mouth = torus(0.013, 0.0032, matte(dark), 0, 0.052, z, Math.PI);
  mouth.rotation.set(-0.5, 0, Math.PI);
  g.add(mouth);
};

/** A shaft around the ankle, for boots. */
export const bootShaft = (material, height = 0.07, radius = 0.066) => {
  const shaft = cylinder(radius * 1.04, radius, height, material, 0, 0.06 + height / 2, -0.026, 26);
  shaft.material.side = 2;
  return shaft;
};

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  addShoes(
    'biker',
    'Biker boots',
    40,
    [
      ['#2b2830', '#4a4650', SILVER],
      ['#7a4526', '#3a2a22', '#e0b050'],
      ['#ff5fa8', '#2b2830', SILVER],
      ['#7a3cff', '#2b2830', '#c6ff3f'],
    ],
    (g, c, side) => {
      const leather = glossy(c[0], 0.32);
      const metal = glossy(c[2], 0.2);
      g.add(
        shoeSole(c[1], 0.036, 0.17, 0.238),
        shoeUpper(c[0], 0.064, 0.085, 0.112, leather),
        bootShaft(leather, 0.05),
      );
      const strap = torus(0.077, 0.009, glossy(c[1], 0.35), 0, 0.045, 0.004, Math.PI);
      strap.scale.y = 0.72;
      g.add(strap, roundedBox(0.008, 0.028, 0.03, 0.003, metal, side * 0.079, 0.06, 0.004));
      for (const x of [-0.03, 0, 0.03])
        g.add(sphere(0.007, metal, x, 0.034, 0.108 - Math.abs(x) * 0.3, 1, 1, 1, 8));
      for (const z of [-0.08, -0.03, 0.02, 0.07])
        g.add(roundedBox(0.178, 0.015, 0.02, 0.003, matte(c[1]), 0, 0.009, z));
    },
  );
  addShoes(
    'shinyboots',
    'Shiny rain boots',
    30,
    [
      ['#f7c83c', '#e0a31c', '#ffffff'],
      ['#ff6fb5', '#b8357a', '#ffffff'],
      ['#3f8fe0', '#1f5a9a', '#ffe83f'],
      ['#8fe03f', '#4f9a1c', '#ffffff'],
      ['#9a6bff', '#5a34b8', '#7fe8ff'],
    ],
    (g, c) => {
      const rubber = glossy(c[0], 0.16);
      g.add(
        shoeSole(c[1], 0.028, 0.166, 0.232),
        shoeUpper(c[0], 0.062, 0.083, 0.11, rubber),
        bootShaft(rubber, 0.066),
      );
      const rim = flatRing(0.07, 0.009, glossy(c[1], 0.2), 0.124);
      rim.position.z = -0.026;
      const heart = extrude(heartShape(0.022), 0.005, matte(c[2]));
      heart.position.set(0, 0.092, 0.04);
      heart.rotation.x = -0.3;
      g.add(rim, heart);
    },
  );
  addShoes(
    'frogboot',
    'Frog rain boots',
    35,
    [
      ['#6fc04a', '#4f9a34', '#ffffff'],
      ['#ff8fc8', '#d95a98', '#ffffff'],
      ['#4fc8d8', '#2a93a8', '#ffffff'],
    ],
    (g, c) => {
      const rubber = glossy(c[0], 0.22);
      g.add(
        shoeSole(c[1], 0.028, 0.168, 0.234),
        shoeUpper(c[0], 0.06, 0.084, 0.112, rubber),
        bootShaft(rubber, 0.05),
      );
      for (const x of [-0.036, 0.036])
        g.add(
          sphere(0.023, rubber, x, 0.092, 0.056, 1, 1, 1, 14),
          sphere(0.0165, matte(c[2]), x, 0.096, 0.068, 1, 1, 1, 12),
          sphere(0.009, matte('#2b2320'), x, 0.097, 0.081, 1, 1, 0.7, 10),
        );
      const mouth = torus(0.03, 0.0035, matte('#2b2320'), 0, 0.055, 0.103, Math.PI);
      mouth.rotation.set(-0.35, 0, Math.PI);
      mouth.scale.y = 0.45;
      g.add(mouth);
    },
  );
  addShoes(
    'checkslip',
    'Checkered slip-ons',
    25,
    [
      ['#33303f', '#ffffff'],
      ['#ff5fa8', '#ffffff'],
      ['#3fc8e0', '#ffe83f'],
      ['#b6ff4a', '#7a3cff'],
    ],
    (g, c) => {
      g.add(shoeSole('#fffaf0', 0.03, 0.162, 0.226), shoeUpper(c[1], 0.055, 0.081, 0.108));
      for (let row = 0; row < 4; row++)
        for (let col = 0; col < 5; col++) {
          if ((row + col) % 2) continue;
          const x = (col - 2) * 0.026;
          const z = 0.088 - row * 0.026;
          const y = 0.034 + 0.055 * Math.sqrt(Math.max(0.04, 1 - (x / 0.081) ** 2 - (z / 0.108) ** 2));
          const tile = roundedBox(0.0255, 0.006, 0.0255, 0.001, matte(c[0]), x, y, z);
          tile.rotation.set((z / 0.108) * 0.75, 0, (-x / 0.081) * 0.6);
          g.add(tile);
        }
    },
  );
  addShoes(
    'platform',
    'Rainbow platforms',
    40,
    [
      ['#ffffff', '#ff6fb5'],
      ['#33303f', '#5fe0ff'],
      ['#ffd1ea', '#7a3cff'],
    ],
    (g, c) => {
      const layers = ['#ff5a5a', '#ffb23f', '#ffe83f', '#5fd07a', '#4fa8ff', '#a05cff'];
      layers.forEach((color, i) => {
        const layer = shoeSole(color, 0.0095, 0.164, 0.23);
        layer.position.y = 0.006 + i * 0.0095;
        g.add(layer);
      });
      const upper = shoeUpper(c[0], 0.05, 0.081, 0.108);
      upper.position.y = 0.062;
      g.add(upper);
      const star = extrude(starShape(0.026), 0.006, matte(c[1]));
      star.position.set(0, 0.108, 0.036);
      star.rotation.x = -1.05;
      g.add(star);
    },
  );
  addShoes(
    'loafer',
    'Smart loafers',
    30,
    [
      ['#7a3f22', '#3a2418', '#e0b050'],
      ['#2b2830', '#1b1920', SILVER],
      ['#9a2f45', '#4a1826', '#e0b050'],
      ['#4fb8c8', '#1f5a6a', '#ffffff'],
    ],
    (g, c) => {
      const leather = glossy(c[0], 0.24);
      g.add(
        shoeSole(c[1], 0.022, 0.15, 0.216),
        shoeUpper(c[0], 0.052, 0.078, 0.108, leather),
        roundedBox(0.115, 0.012, 0.03, 0.005, leather, 0, 0.083, 0.02),
        roundedBox(0.04, 0.008, 0.012, 0.003, glossy(c[2], 0.2), 0, 0.091, 0.02),
      );
    },
    { sock: () => ['#ffffff', '#ffffff', '#ffffff'] },
  );
  addShoes(
    'moonboot',
    'Moon boots',
    45,
    [
      ['#e8edf5', '#5f7dff', '#ff8ad8'],
      ['#2f2b5a', '#b6ff4a', '#5fe0ff'],
      ['#ffb0dc', '#ffffff', '#7a3cff'],
    ],
    (g, c) => {
      g.add(shoeSole(c[1], 0.04, 0.182, 0.246));
      for (let i = 0; i < 4; i++)
        g.add(torus(0.074 - i * 0.002, 0.02, glossy(c[0], 0.3), 0, 0.055 + i * 0.026, -0.016));
      g.children.slice(1).forEach((ring) => (ring.rotation.x = HALF_PI));
      g.add(
        shoeUpper(c[0], 0.066, 0.09, 0.116, glossy(c[0], 0.3)),
        roundedBox(0.1, 0.016, 0.022, 0.006, matte(c[2]), 0, 0.094, 0.03),
      );
    },
  );
  addShoes(
    'beeslip',
    'Bumblebee slippers',
    30,
    [
      ['#ffd23f', '#33303f', '#ffffff'],
      ['#ff9fd6', '#7a3f8f', '#ffffff'],
      ['#8fe8ff', '#2f4f9a', '#ffffff'],
    ],
    (g, c) => {
      g.add(shoeSole(c[1], 0.018, 0.156, 0.22), shoeUpper(c[0], 0.062, 0.086, 0.114, fabric(c[0])));
      for (const z of [-0.03, 0.015]) {
        const stripe = torus(0.0835, 0.009, fabric(c[1]), 0, 0.034, z, Math.PI);
        stripe.scale.y = 0.75;
        g.add(stripe);
      }
      for (const side of [-1, 1]) {
        const wing = sphere(
          0.03,
          matte(c[2], { transparent: true, opacity: 0.8 }),
          side * 0.05,
          0.11,
          -0.012,
          1,
          0.3,
          0.65,
          14,
        );
        wing.rotation.z = side * 0.6;
        const feeler = cylinder(0.003, 0.003, 0.034, matte(c[1]), side * 0.017, 0.1, 0.066, 6);
        feeler.rotation.z = -side * 0.3;
        g.add(wing, feeler, sphere(0.0065, matte(c[1]), side * 0.022, 0.118, 0.066, 1, 1, 1, 8));
      }
      smile(g, '#33303f', 0.112);
    },
  );
  addShoes(
    'berryslip',
    'Strawberry slippers',
    30,
    [
      ['#f0455a', '#5fae4a', '#ffe9a8'],
      ['#ff9fc8', '#5fae4a', '#ffffff'],
      ['#7f8cff', '#4f9a8a', '#ffffff'],
    ],
    (g, c) => {
      g.add(shoeSole(c[1], 0.018, 0.156, 0.22), shoeUpper(c[0], 0.062, 0.086, 0.114));
      for (const [x, z] of [
        [-0.04, 0.05],
        [0, 0.078],
        [0.04, 0.05],
        [-0.02, 0.024],
        [0.024, 0.02],
      ]) {
        const y = 0.034 + 0.062 * Math.sqrt(1 - (x / 0.086) ** 2 - (z / 0.114) ** 2);
        g.add(sphere(0.0055, matte(c[2]), x, y, z, 0.8, 0.8, 1.4, 8));
      }
      for (let i = 0; i < 5; i++) {
        const leaf = coneModel(0.013, 0.045, matte(c[1]));
        const turn = (i / 5) * Math.PI * 2;
        leaf.position.set(Math.cos(turn) * 0.022, 0.1, -0.022 + Math.sin(turn) * 0.022);
        leaf.rotation.set(Math.sin(turn) * 1.35, 0, -Math.cos(turn) * 1.35);
        g.add(leaf);
      }
    },
  );
  addShoes(
    'studs',
    'Soccer shoes',
    25,
    [
      ['#c6ff3f', '#2b2830', '#ffffff'],
      ['#ff5a36', '#ffffff', '#ffe83f'],
      ['#3fc8ff', '#ff5fa8', '#ffffff'],
    ],
    (g, c, side) => {
      const sole = shoeSole(c[1], 0.014, 0.15, 0.218);
      sole.position.y = 0.022;
      g.add(sole);
      for (const [x, z] of [
        [-0.045, 0.07],
        [0.045, 0.07],
        [-0.05, 0.01],
        [0.05, 0.01],
        [-0.04, -0.07],
        [0.04, -0.07],
      ])
        g.add(cylinder(0.01, 0.007, 0.017, matte(c[1]), x, 0.0085, z, 10));
      g.add(shoeUpper(c[0], 0.056, 0.079, 0.11, glossy(c[0], 0.3)));
      const swoop = group(roundedBox(0.006, 0.014, 0.08, 0.003, matte(c[1]), 0, 0, 0));
      swoop.position.set(side * 0.077, 0.05, -0.005);
      swoop.rotation.x = 0.35;
      g.add(swoop);
      shoeLaces(g, c[2]);
    },
    { sock: (c) => [c[2], c[1], c[1]], pat: 'stripe' },
  );
}
