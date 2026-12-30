/**
 * More hats
 */
import * as THREE from 'three';
import { lerp, vec3 } from '../core/helpers.js';
import { HALF_PI, TAU } from '../core/units.js';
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
import { bowModel, flowerModel } from './base-items.js';
import { hatDome, placeOnBack } from './everyday-items.js';
import { addItem, glossy } from './party-items.js';

export const addHat = (id, n, p, cols, f, y = -0.03, rx = -0.1) =>
  addItem(id, 'hat', n, p, cols, (M, c) => {
    const g = new THREE.Group();
    f(g, M.hs, c, M);
    return placeOnBack(M, g, y, rx);
  });

export const flatRing = (r, t, m, y = 0) => {
  const o = torus(r, t, m, 0, y, 0);
  o.rotation.x = HALF_PI;
  return o;
};

export const coneModel = (r, h, m, x = 0, y = 0, z = 0, n = 20) => {
  const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, n), m);
  o.position.set(x, y, z);
  return o;
};

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  addHat(
    'gift',
    'Present topper',
    25,
    [
      ['#5fa58c', '#d42f3a'],
      ['#d42f3a', '#f6c544'],
      ['#5f8fd0', '#ffffff'],
    ],
    (g, s, c) => {
      const a = fabric(c[0]);
      const b = matte(c[1]);
      g.add(
        roundedBox(s * 1.02, s * 0.46, s * 0.74, s * 0.08, a, 0, s * 0.24, 0),
        roundedBox(s * 0.2, s * 0.475, s * 0.76, s * 0.02, b, 0, s * 0.24, 0),
        roundedBox(s * 1.04, s * 0.475, s * 0.16, s * 0.02, b, 0, s * 0.24, 0),
      );
      const w = bowModel(b, s * 0.36);
      w.position.set(0, s * 0.6, s * 0.05);
      g.add(w);
      for (const k of [-1, 1]) {
        const t = roundedBox(s * 0.13, s * 0.32, s * 0.03, s * 0.01, b, k * s * 0.16, s * 0.52, s * 0.16);
        t.rotation.set(0.9, 0, k * 0.5);
        g.add(t);
      }
    },
  );
  addHat(
    'santa',
    'Santa hat',
    30,
    [
      ['#d42f3a', '#ffffff'],
      ['#3f8f5a', '#ffffff'],
      ['#f29ab0', '#ffffff'],
    ],
    (g, s, c) => {
      const a = fabric(c[0]);
      const b = fabric(c[1]);
      g.add(flatRing(s * 0.56, s * 0.14, b));
      const p = [
        [0, 0.0, 0, 0.5],
        [0.05, 0.3, -0.02, 0.42],
        [0.16, 0.55, -0.05, 0.31],
        [0.34, 0.72, -0.08, 0.21],
        [0.52, 0.74, -0.1, 0.13],
        [0.64, 0.62, -0.1, 0.09],
      ];
      for (let i = 0; i < p.length - 1; i++) {
        const [A, B] = [p[i], p[i + 1]];
        for (let j = 0; j < 4; j++) {
          const t = j / 4;
          const q = (k) => lerp(A[k], B[k], t) * s;
          g.add(sphere(q(3), a, q(0), q(1), q(2), 1, 1, 1, 16));
        }
      }
      g.add(sphere(s * 0.17, b, s * 0.68, s * 0.5, -s * 0.1));
    },
    -0.05,
  );
  addHat(
    'antler',
    'Reindeer antlers',
    30,
    [
      ['#a9714b', '#d42f3a'],
      ['#e9d2a8', '#3f8f5a'],
    ],
    (g, s, c) => {
      const m = fabric(c[0]);
      const b = torus(s * 0.6, s * 0.045, matte(c[1]), 0, -s * 0.12, 0, Math.PI);
      g.add(b);
      for (const k of [-1, 1]) {
        const h = new THREE.Group();
        const bar = (x, y, a, l, r = 0.055) => {
          const o = cylinder(s * r * 0.7, s * r, s * l, m, s * x, s * y, 0, 10);
          o.rotation.z = a;
          h.add(
            o,
            sphere(
              s * r * 0.72,
              m,
              s * x - (Math.sin(a) * s * l) / 2,
              s * y + (Math.cos(a) * s * l) / 2,
              0,
              1,
              1,
              1,
              8,
            ),
          );
        };
        bar(0.08 * k, 0.3, -0.25 * k, 0.62);
        bar(0.3 * k, 0.38, -1.05 * k, 0.34);
        bar(0.2 * k, 0.68, 0.55 * k * -1.4, 0.36);
        bar(0.05 * k, 0.72, 0.35 * k, 0.34);
        h.position.set(k * s * 0.32, s * 0.28, 0);
        g.add(h);
        g.add(sphere(s * 0.055, glossy('#f6c544', 0.25), k * s * 0.42, s * 0.18, s * 0.12, 1, 1, 1, 10));
      }
    },
    -0.02,
  );
  addHat(
    'ballcap',
    'Baseball cap',
    20,
    [
      ['#3f6fb8', '#ffffff'],
      ['#d9433a', '#33303f'],
      ['#33303f', '#f6c544'],
      ['#f29ab0', '#ffffff'],
    ],
    (g, s, c, M) => {
      const m = matte(c[0]);
      const v = cylinder(s * 0.52, s * 0.52, s * 0.045, m, 0, s * 0.03, s * 0.42, 28);
      v.scale.z = 0.95;
      g.add(hatDome(M, c[0], 0.6), v, sphere(s * 0.06, matte(c[1]), 0, s * 0.52, 0, 1, 0.6, 1, 10));
      const st = extrude(starShape(s * 0.15), s * 0.02, matte(c[1]));
      st.position.set(0, s * 0.27, s * 0.54);
      st.rotation.x = -0.35;
      g.add(st);
    },
    -0.12,
  );
  addHat(
    'bucket',
    'Bucket hat',
    20,
    [
      ['#f2c14e', '#ffffff'],
      ['#8fcfc4', '#ffffff'],
      ['#f7a8b8', '#ffffff'],
      ['#7f8fbf', '#f6c544'],
    ],
    (g, s, c) => {
      const m = fabric(c[0]);
      const b = new THREE.Mesh(
        new THREE.CylinderGeometry(s * 0.55, s * 0.92, s * 0.3, 36, 1, true),
        fabric(c[0]),
      );
      b.material.side = 2;
      b.position.y = s * 0.02;
      g.add(
        b,
        cylinder(s * 0.44, s * 0.55, s * 0.4, m, 0, s * 0.34, 0, 36),
        flatRing(s * 0.545, s * 0.035, matte(c[1]), s * 0.19),
      );
      const f = flowerModel(c[1], s * 0.16);
      f.position.set(s * 0.3, s * 0.36, s * 0.4);
      f.rotation.y = 0.6;
      g.add(f);
    },
    -0.08,
  );
  addHat(
    'tophat',
    'Fancy top hat',
    50,
    [
      ['#33303f', '#d9433a'],
      ['#7a4b9c', '#f6c544'],
      ['#ffffff', '#f29ab0'],
    ],
    (g, s, c) => {
      const m = matte(c[0]);
      g.add(
        cylinder(s * 0.84, s * 0.84, s * 0.05, m, 0, s * 0.02, 0, 40),
        cylinder(s * 0.52, s * 0.46, s * 0.78, m, 0, s * 0.42, 0, 36),
        cylinder(s * 0.475, s * 0.47, s * 0.15, matte(c[1]), 0, s * 0.13, 0, 36),
      );
    },
    0.0,
    -0.16,
  );
  addHat(
    'propeller',
    'Propeller beanie',
    35,
    [
      ['#d9433a', '#f6c544', '#3f8fd0'],
      ['#8e6fc9', '#8fe0c0', '#f29ab0'],
    ],
    (g, s, c) => {
      for (let i = 0; i < 6; i++) {
        const d = new THREE.Mesh(
          new THREE.SphereGeometry(s * 0.6, 8, 12, i * 1.0472, 1.0472, 0, 1.6),
          matte(c[i % 3]),
        );
        d.scale.y = 0.85;
        g.add(d);
      }
      g.add(cylinder(s * 0.03, s * 0.03, s * 0.18, matte('#ffffff'), 0, s * 0.58, 0, 8));
      const p = group(
        roundedBox(s * 0.42, s * 0.03, s * 0.12, s * 0.012, matte(c[1]), s * 0.2, 0, 0),
        roundedBox(s * 0.42, s * 0.03, s * 0.12, s * 0.012, matte(c[2]), -s * 0.2, 0, 0),
        sphere(s * 0.06, matte(c[0]), 0, 0, 0, 1, 1, 1, 10),
      );
      p.children[0].rotation.x = 0.4;
      p.children[1].rotation.x = -0.4;
      p.position.y = s * 0.68;
      p.userData.prop = 1;
      g.add(p);
    },
    -0.12,
  );
  addHat(
    'berryhat',
    'Strawberry hat',
    35,
    [
      ['#e8434f', '#5fa84e'],
      ['#f7a8b8', '#7fbf5a'],
    ],
    (g, s, c, M) => {
      const d = sphere(s * 0.62, matte(c[0]), 0, s * 0.06, 0, 1, 0.95, 1, 24);
      g.add(d);
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4;
        const y = 0.12 + (i % 4) * 0.13;
        const r = Math.sqrt(Math.max(0, 0.385 - (y - 0.06) ** 2));
        g.add(
          sphere(
            s * 0.032,
            matte('#ffe9a8'),
            Math.cos(a) * s * r,
            s * y,
            Math.sin(a) * s * r,
            0.7,
            1.2,
            0.7,
            6,
          ),
        );
      }
      for (let i = 0; i < 6; i++) {
        const l = sphere(
          s * 0.2,
          matte(c[1]),
          Math.cos(i * 1.047) * s * 0.2,
          s * 0.62,
          Math.sin(i * 1.047) * s * 0.2,
          1.1,
          0.18,
          0.5,
          10,
        );
        l.rotation.y = -i * 1.047;
        g.add(l);
      }
      g.add(cylinder(s * 0.03, s * 0.04, s * 0.2, matte(c[1]), 0, s * 0.74, 0, 8));
    },
    -0.18,
  );
  addHat(
    'pirate',
    'Pirate hat',
    45,
    [
      ['#2b2830', '#ffffff'],
      ['#7a2f36', '#f6c544'],
    ],
    (g, s, c) => {
      const m = matte(c[0], {
        side: 2,
      });
      const sh = new THREE.Shape();
      sh.moveTo(-s * 0.95, 0);
      sh.quadraticCurveTo(-s * 0.75, s * 0.62, 0, s * 0.72);
      sh.quadraticCurveTo(s * 0.75, s * 0.62, s * 0.95, 0);
      sh.quadraticCurveTo(0, s * 0.24, -s * 0.95, 0);
      const f = extrude(sh, s * 0.04, m);
      f.position.set(0, -s * 0.02, s * 0.36);
      f.rotation.x = -0.18;
      const b = extrude(sh, s * 0.04, m);
      b.position.set(0, -s * 0.02, -s * 0.4);
      b.rotation.x = 0.18;
      g.add(sphere(s * 0.5, m, 0, s * 0.12, 0, 1, 0.8, 1), f, b);
      const k = matte(c[1]);
      const p = extrude(heartShape(s * 0.13), s * 0.015, k);
      p.position.set(0, s * 0.3, s * 0.42);
      p.rotation.x = -0.18;
      g.add(p);
      for (const a of [-0.8, 0.8]) {
        const o = cylinder(s * 0.018, s * 0.018, s * 0.36, k, 0, s * 0.29, s * 0.4, 6);
        o.rotation.set(-0.18, 0, a);
        g.add(o);
      }
    },
    -0.06,
  );
  addHat(
    'unicorn',
    'Unicorn horn',
    45,
    [
      ['#ffe08a', '#f29ab0', '#a99be8'],
      ['#d8e6ff', '#8fe0c0', '#f29ab0'],
    ],
    (g, s, c) => {
      const h = coneModel(s * 0.13, s * 0.62, glossy(c[0], 0.3), 0, s * 0.3, s * 0.2);
      h.rotation.x = 0.28;
      g.add(h);
      for (let i = 0; i < 4; i++) {
        const t = flatRing(s * (0.125 - 0.026 * i), s * 0.014, glossy('#ffffff', 0.3), s * (0.08 + i * 0.13));
        t.position.z = s * (0.14 + i * 0.037);
        t.rotation.x += 0.28;
        g.add(t);
      }
      for (let i = 0; i < 7; i++) {
        const a = (i / 6 - 0.5) * 2.6;
        const f = flowerModel(c[1 + (i % 2)], s * 0.17);
        f.position.set(Math.sin(a) * s * 0.58, -s * 0.1 + Math.cos(a) * s * 0.1, Math.cos(a) * s * 0.2);
        f.lookAt(f.position.clone().add(vec3(Math.sin(a), 0.5, 1)));
        g.add(f);
      }
    },
    0.02,
  );
  addHat(
    'beebop',
    'Bee antennae',
    15,
    [
      ['#f6c544', '#33303f'],
      ['#f29ab0', '#8e6fc9'],
    ],
    (g, s, c) => {
      g.add(torus(s * 0.6, s * 0.04, matte(c[1]), 0, -s * 0.12, 0, Math.PI));
      for (const k of [-1, 1]) {
        const a = cylinder(s * 0.018, s * 0.018, s * 0.46, matte(c[1]), k * s * 0.3, s * 0.6, 0, 8);
        a.rotation.z = -k * 0.35;
        g.add(a, sphere(s * 0.13, fabric(c[0]), k * s * 0.39, s * 0.86, 0));
      }
    },
    -0.03,
  );
  addHat(
    'gradcap',
    'Graduation cap',
    25,
    [
      ['#2b2830', '#f6c544'],
      ['#3f5fa8', '#ffffff'],
    ],
    (g, s, c) => {
      const m = matte(c[0]);
      const b = roundedBox(s * 1.25, s * 0.05, s * 1.25, s * 0.01, m, 0, s * 0.36, 0);
      b.rotation.y = 0.785;
      g.add(
        cylinder(s * 0.5, s * 0.54, s * 0.32, m, 0, s * 0.16, 0, 32),
        b,
        sphere(s * 0.05, matte(c[1]), 0, s * 0.4, 0, 1, 0.5, 1, 8),
        cylinder(s * 0.012, s * 0.012, s * 0.36, matte(c[1]), s * 0.58, s * 0.2, s * 0.1, 6),
        cylinder(s * 0.02, s * 0.055, s * 0.16, matte(c[1]), s * 0.58, s * 0.0, s * 0.1, 10),
      );
      const l = cylinder(s * 0.012, s * 0.012, s * 0.6, matte(c[1]), s * 0.29, s * 0.4, s * 0.05, 6);
      l.rotation.z = HALF_PI;
      g.add(l);
    },
    -0.08,
  );
  addHat(
    'viking',
    'Viking helmet',
    55,
    [
      ['#aab2be', '#f3e6cf'],
      ['#d9a441', '#ffffff'],
    ],
    (g, s, c, M) => {
      const m = glossy(c[0], 0.35);
      const d = hatDome(M, c[0], 0.63);
      d.material = m;
      g.add(
        d,
        flatRing(s * 0.62, s * 0.05, glossy('#8a5a30', 0.6)),
        roundedBox(s * 0.09, s * 0.62, s * 0.04, s * 0.01, glossy('#8a5a30', 0.6), 0, s * 0.28, s * 0.52),
      );
      g.children[2].rotation.x = -0.55;
      for (const k of [-1, 1]) {
        for (let i = 0; i < 14; i++) {
          const t = i / 13;
          g.add(
            sphere(
              s * lerp(0.16, 0.035, t),
              matte(c[1]),
              k * s * (0.56 + 0.42 * Math.sin(t * 1.9)),
              s * (0.12 + 0.62 * t * t),
              0,
              1,
              1,
              1,
              12,
            ),
          );
        }
      }
    },
    -0.12,
  );
  addHat(
    'duckhat',
    'Duckling friend',
    40,
    [
      ['#f8cf3d', '#f0803c'],
      ['#ffffff', '#f0803c'],
    ],
    (g, s, c) => {
      const y = matte(c[0]);
      const o = matte(c[1]);
      const e = matte('#2b2320');
      g.add(
        sphere(s * 0.32, y, 0, s * 0.24, -s * 0.05, 1, 0.85, 1.15),
        sphere(s * 0.21, y, 0, s * 0.58, s * 0.1),
        sphere(s * 0.09, o, 0, s * 0.55, s * 0.32, 1.3, 0.45, 1, 12),
      );
      for (const k of [-1, 1]) {
        g.add(
          sphere(s * 0.028, e, k * s * 0.09, s * 0.63, s * 0.28, 1, 1, 1, 8),
          sphere(s * 0.18, y, k * s * 0.28, s * 0.27, -s * 0.08, 0.35, 0.7, 1.1, 12),
        );
      }
    },
  );
  addHat(
    'sunbonnet',
    'Sunflower bonnet',
    35,
    [
      ['#f6c544', '#6b4327'],
      ['#ffffff', '#f6c544'],
      ['#f29ab0', '#7a4b9c'],
    ],
    (g, s, c) => {
      const m = matte(c[0]);
      const w = new THREE.Group();
      for (let r = 0; r < 2; r++) {
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU + r * 0.196;
          const R0 = 1.2 - r * 0.1;
          const l = sphere(
            s * 0.34,
            m,
            Math.sin(a) * s * R0,
            Math.cos(a) * s * R0 * 0.95,
            -s * (0.04 + r * 0.07),
            0.44,
            1,
            0.14,
            12,
          );
          l.rotation.z = -a;
          w.add(l);
        }
      }
      const t = torus(s * 0.98, s * 0.1, fabric(c[1]));
      t.scale.y = 0.95;
      w.add(t);
      w.position.set(0, -s * 0.95, -s * 0.05);
      g.add(w);
    },
    0,
    0,
  );
  addHat(
    'cloudhat',
    'Little rain cloud',
    40,
    [
      ['#ffffff', '#8fc7f0'],
      ['#c9cede', '#6fa9d8'],
    ],
    (g, s, c) => {
      const m = matte(c[0]);
      for (const [x, y, z, r] of [
        [0, 0.62, 0, 0.3],
        [-0.27, 0.55, 0, 0.22],
        [0.28, 0.56, 0.02, 0.23],
        [0.1, 0.72, -0.05, 0.22],
        [-0.12, 0.7, 0.04, 0.2],
      ]) {
        g.add(sphere(s * r, m, s * x, s * y, s * z));
      }
      for (const [x, y] of [
        [-0.22, 0.2],
        [0, 0.12],
        [0.22, 0.22],
      ]) {
        g.add(sphere(s * 0.045, glossy(c[1], 0.2), s * x, s * y, s * 0.05, 1, 1.4, 1, 8));
      }
    },
  );
}
