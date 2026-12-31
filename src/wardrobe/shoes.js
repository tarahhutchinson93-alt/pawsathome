/**
 * Real shoes: an upper that fits over the paw, a sole, and the fun bits
 */
import * as THREE from 'three';
import { HALF_PI } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { cylinder, extrude, heartShape, roundedBox, sphere, starShape, torus } from '../engine/shapes.js';
import { fabric } from '../engine/surface-materials.js';
import { WARDROBE_SLOTS, bowModel, flowerModel } from './base-items.js';
import { coneModel, flatRing } from './hats.js';
import { addItem, glossy } from './party-items.js';

const shoeSize = (M) => ((M.pw || 0.064) / 0.064) * 1.15 + M.fl * 4.2;

export const addShoes = (id, n, p, cols, f, o = {}) =>
  addItem(id, 'feet', n, p, cols, (M, c) => [
    ...(o.bare
      ? []
      : [
          [
            'cloth',
            {
              kind: 'socks',
              inShoe: shoeSize(M),
              pat: o.pat || 'plain',
              c: o.sock ? o.sock(c) : [c[0], c[0], c[0]],
            },
          ],
        ]),
    ...['fLp', 'fRp', 'rLt', 'rRt'].map((q, i) => {
      const b = M.B[q];
      const k = shoeSize(M);
      const g = new THREE.Group();
      f(g, c, i % 2 ? -1 : 1, i < 2);
      g.scale.setScalar(k);
      g.position.set(b[0], 0, b[2] + 0.026 * k);
      return [q, g];
    }),
  ]);

export const shoeUpper = (c, h = 0.062, w = 0.082, l = 0.108, m) =>
  sphere(1, m || matte(c), 0, 0.034, 0, w, h, l, 18);

export const shoeSole = (c, h = 0.026, w = 0.158, l = 0.222, m) => {
  const o = cylinder(0.5, 0.485, 1, m || matte(c), 0, h / 2 + 0.001, 0.002, 30);
  o.scale.set(w * 1.06, h, l * 1.06);
  return o;
};

export const shoeLaces = (g, c, y0 = 0.082) => {
  for (let i = 0; i < 3; i++) {
    const b = cylinder(
      0.0055,
      0.0055,
      0.075,
      matte(c),
      0,
      y0 + 0.004 * (2 - i) - 0.012 * (2 - i) * 0,
      0.052 - i * 0.026,
      6,
    );
    b.position.y = 0.034 + 0.066 * Math.sqrt(Math.max(0.05, 1 - (b.position.z / 0.108) ** 2));
    b.rotation.z = HALF_PI;
    g.add(b);
  }
};

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  WARDROBE_SLOTS.find((s) => s[0] === 'feet')[1] = 'Shoes';
  addShoes(
    'hitop',
    'Canvas high-tops',
    20,
    [
      ['#d9433a', '#ffffff'],
      ['#33303f', '#ffffff'],
      ['#f29ab0', '#ffffff'],
      ['#5fb0c9', '#ffffff'],
    ],
    (g, c, s) => {
      g.add(
        shoeSole(c[1]),
        shoeUpper(c[0]),
        sphere(0.058, matte(c[1]), 0, 0.03, 0.066, 1.05, 0.62, 0.75, 14),
      );
      shoeLaces(g, c[1]);
      const st = extrude(starShape(0.026), 0.004, matte(c[1]));
      st.position.set(s * 0.078, 0.05, -0.03);
      st.rotation.y = s * HALF_PI;
      g.add(st);
    },
  );
  addShoes(
    'runner',
    'Running shoes',
    25,
    [
      ['#5fd0c0', '#ff7f6b', '#ffffff'],
      ['#f6c544', '#3f6fb8', '#ffffff'],
      ['#c792e8', '#8fe0c0', '#ffffff'],
    ],
    (g, c, s) => {
      g.add(
        shoeSole(c[2], 0.036, 0.162, 0.235),
        shoeSole(c[1], 0.012, 0.166, 0.238),
        shoeUpper(c[0], 0.056, 0.08, 0.112),
      );
      for (const z of [-0.02, 0.012]) {
        const b = roundedBox(0.006, 0.05, 0.014, 0.002, matte(c[1]), s * 0.079, 0.052, z);
        b.rotation.x = 0.5;
        g.add(b);
      }
      shoeLaces(g, c[2]);
    },
  );
  addShoes(
    'lightup',
    'Light-up sneakers',
    45,
    [
      ['#ffffff', '#7fe8ff', '#f29ab0'],
      ['#33303f', '#ff8ad8', '#f6c544'],
    ],
    (g, c) => {
      const m = new THREE.MeshBasicMaterial({
        color: c[1],
      });
      const s = shoeSole(c[1], 0.034, 0.164, 0.23, m);
      s.userData.glow = 1;
      g.add(s, shoeUpper(c[0]), sphere(0.056, matte(c[2]), 0, 0.034, 0.068, 1.05, 0.6, 0.75, 14));
      shoeLaces(g, c[2]);
    },
  );
  addShoes(
    'cowboot',
    'Cowboy boots',
    40,
    [
      ['#a9714b', '#6b3f22', '#f3e3cc'],
      ['#f3e3cc', '#c9443c', '#c9443c'],
      ['#7a2f36', '#33303f', '#f6c544'],
    ],
    (g, c) => {
      g.add(
        shoeSole(c[1], 0.02, 0.142, 0.22),
        roundedBox(0.11, 0.035, 0.06, 0.006, matte(c[1]), 0, 0.018, -0.075),
        shoeUpper(c[0], 0.06, 0.077, 0.1),
        sphere(0.05, matte(c[0]), 0, 0.03, 0.088, 0.85, 0.6, 1, 14),
      );
      const h = extrude(heartShape(0.02), 0.004, matte(c[2]));
      h.position.set(0, 0.088, 0.052);
      h.rotation.x = -0.75;
      g.add(h);
    },
    {
      pat: 'stripe',
      sock: (c) => [c[0], c[2], c[1]],
    },
  );
  addShoes(
    'ballet',
    'Ballet slippers',
    25,
    [
      ['#f8b6c8', '#f27a9b'],
      ['#ffffff', '#c9b6f0'],
      ['#c9b6f0', '#8e6fc9'],
    ],
    (g, c) => {
      g.add(shoeSole('#e9d2b8', 0.01, 0.13, 0.19), shoeUpper(c[0], 0.05, 0.076, 0.104));
      const b = bowModel(matte(c[1]), 0.03);
      b.position.set(0, 0.088, 0.045);
      b.rotation.x = -0.7;
      g.add(b);
    },
    {
      pat: 'check',
      sock: (c) => ['#fff5f0', c[1], c[1]],
    },
  );
  addShoes(
    'bunslip',
    'Bunny slippers',
    35,
    [
      ['#ffffff', '#f7a8b8'],
      ['#c9b08f', '#f7c9b8'],
      ['#c9c4d4', '#f7a8b8'],
    ],
    (g, c) => {
      const m = fabric(c[0]);
      g.add(sphere(1, m, 0, 0.045, 0.008, 0.093, 0.068, 0.122, 18), shoeSole('#e9d2b8', 0.014, 0.15, 0.2));
      for (const s of [-1, 1]) {
        const e = sphere(0.024, m, s * 0.032, 0.135, -0.005, 0.8, 2.4, 0.5, 12);
        const i = sphere(0.015, matte(c[1]), s * 0.032, 0.135, 0.007, 0.8, 2.4, 0.4, 10);
        e.rotation.z = i.rotation.z = -s * 0.2;
        g.add(e, i, sphere(0.008, matte('#2b2320'), s * 0.032, 0.078, 0.108, 1, 1, 1, 8));
      }
      g.add(sphere(0.011, matte(c[1]), 0, 0.064, 0.126, 1.3, 0.8, 0.8, 8));
    },
    {
      sock: (c) => [c[0], c[0], c[0]],
    },
  );
  addShoes(
    'duckslip',
    'Duck slippers',
    35,
    [
      ['#f8cf3d', '#f0803c'],
      ['#ffffff', '#f0803c'],
    ],
    (g, c) => {
      g.add(
        sphere(1, fabric(c[0]), 0, 0.045, 0.004, 0.092, 0.066, 0.118, 18),
        shoeSole(c[1], 0.014, 0.17, 0.22),
        sphere(0.045, matte(c[1]), 0, 0.045, 0.125, 1.25, 0.36, 0.85, 14),
      );
      for (const s of [-1, 1]) {
        g.add(sphere(0.009, matte('#2b2320'), s * 0.036, 0.09, 0.092, 1, 1, 1, 8));
      }
    },
  );
  addShoes(
    'dinofeet',
    'Dino feet',
    40,
    [
      ['#7fbf5a', '#f6e27a'],
      ['#8fb5e8', '#ffffff'],
      ['#c79be0', '#f6c544'],
    ],
    (g, c) => {
      g.add(sphere(1, fabric(c[0]), 0, 0.045, 0, 0.098, 0.066, 0.12, 18));
      for (const x of [-0.052, 0, 0.052]) {
        const t = coneModel(0.022, 0.05, matte(c[1]), x, 0.03, 0.12 - Math.abs(x) * 0.25, 10);
        t.rotation.x = 1.35;
        g.add(t);
      }
      g.add(coneModel(0.02, 0.045, matte(c[1]), 0, 0.115, -0.03, 4));
    },
    {
      pat: 'dots',
      sock: (c) => [c[0], c[1], c[0]],
    },
  );
  addShoes(
    'rskate',
    'Roller skates',
    55,
    [
      ['#ffffff', '#f27a9b', '#8fe0c0'],
      ['#33303f', '#f6c544', '#d9433a'],
      ['#8fc7f0', '#ffffff', '#f29ab0'],
    ],
    (g, c) => {
      g.add(
        roundedBox(0.11, 0.014, 0.2, 0.005, matte(c[1]), 0, 0.045, 0),
        shoeUpper(c[0], 0.056, 0.08, 0.106),
        sphere(0.018, matte(c[2]), 0, 0.03, 0.118, 1, 1, 1, 10),
      );
      for (const x of [-0.05, 0.05]) {
        for (const z of [-0.062, 0.066]) {
          const w = cylinder(0.022, 0.022, 0.024, matte(c[2]), x, 0.022, z, 16);
          w.rotation.z = HALF_PI;
          w.userData.wh = 1;
          g.add(w);
        }
      }
      shoeLaces(g, c[1]);
    },
  );
  addShoes(
    'sandal',
    'Beach sandals',
    15,
    [
      ['#c98d58', '#5fb0c9', '#f6c544'],
      ['#f3e3cc', '#f27a9b', '#ffffff'],
      ['#5a4032', '#7fbf5a', '#f29ab0'],
    ],
    (g, c) => {
      g.add(shoeSole(c[0], 0.022, 0.15, 0.225));
      for (const z of [0.05, -0.045]) {
        const t = torus(0.08, 0.011, matte(c[1]), 0, 0.03, z, Math.PI);
        t.scale.y = 0.95;
        g.add(t);
      }
      const f = flowerModel(c[2], 0.034);
      f.position.set(0, 0.11, 0.06);
      f.rotation.x = -0.4;
      g.add(f);
    },
    {
      bare: 1,
    },
  );
  addShoes(
    'snowboot',
    'Snow boots',
    30,
    [
      ['#6f8fc0', '#ffffff'],
      ['#c9443c', '#ffffff'],
      ['#5a5663', '#e9d2a8'],
    ],
    (g, c) => {
      g.add(shoeSole('#4a4650', 0.034, 0.17, 0.236), shoeUpper(c[0], 0.066, 0.086, 0.112));
      const r = flatRing(0.066, 0.026, fabric(c[1]), 0.125);
      r.position.z = -0.026;
      r.scale.set(1, 1.05, 1);
      g.add(r);
      shoeLaces(g, c[1]);
    },
  );
  addShoes(
    'maryj',
    'Party shoes',
    30,
    [
      ['#33303f', '#ffffff'],
      ['#d9433a', '#ffffff'],
      ['#f29ab0', '#ffffff'],
    ],
    (g, c) => {
      const m = glossy(c[0], 0.18);
      g.add(shoeSole(c[0], 0.02, 0.145, 0.21), shoeUpper(c[0], 0.054, 0.08, 0.106, m));
      const t = torus(0.074, 0.009, m, 0, 0.05, -0.028, Math.PI);
      t.scale.y = 0.8;
      g.add(t, sphere(0.011, glossy('#f6c544', 0.25), 0.068, 0.075, -0.026, 1, 1, 1, 8));
    },
    {
      pat: 'stripe',
      sock: (c) => ['#ffffff', c[0], '#ffffff'],
    },
  );
  addShoes(
    'hiker',
    'Hiking boots',
    35,
    [
      ['#c99a5a', '#6b4327', '#d9433a'],
      ['#7f8a6a', '#4a3d30', '#f6c544'],
    ],
    (g, c) => {
      g.add(
        shoeSole(c[1], 0.034, 0.168, 0.236),
        shoeUpper(c[0], 0.062, 0.084, 0.11),
        sphere(0.058, matte(c[1]), 0, 0.034, 0.07, 1.1, 0.6, 0.72, 14),
      );
      for (const z of [-0.08, -0.03, 0.02, 0.07]) {
        g.add(roundedBox(0.174, 0.014, 0.02, 0.003, matte(c[1]), 0, 0.008, z));
      }
      shoeLaces(g, c[2]);
    },
    {
      sock: (c) => [c[0], c[0], c[2]],
    },
  );
}
