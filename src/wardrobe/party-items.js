/**
 * More in the wardrobe
 */
import * as THREE from 'three';
import { vec3 } from '../core/helpers.js';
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
import {
  ITEMS_BY_ID,
  WARDROBE_ITEMS,
  backSeat,
  bowModel,
  defineItem,
  flowerModel,
  glassesLenses,
  neckwear,
} from './base-items.js';

export const glossy = (c, r = 0.35) =>
  new THREE.MeshStandardMaterial({
    color: c,
    roughness: r,
  });

export const addItem = (...a) => {
  const i = defineItem(...a);
  const at = WARDROBE_ITEMS.map((x) => x.slot).lastIndexOf(i.slot);
  WARDROBE_ITEMS.splice(at + 1, 0, i);
  ITEMS_BY_ID[i.id] = i;
};

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  addItem(
    'bunny',
    'hat',
    'Bunny ears',
    35,
    [
      ['#fff6ee', '#f7a8b8'],
      ['#c9a27c', '#f7c9b8'],
      ['#8b94a6', '#f7a8b8'],
    ],
    (M, c) => {
      const s = M.hs;
      const p = backSeat(M);
      const g = new THREE.Group();
      const b = torus(s * 0.55, s * 0.045, matte(c[1]), 0, -s * 0.05, 0, Math.PI);
      g.add(b);
      for (const k of [-1, 1]) {
        const e = group(
          sphere(s * 0.2, matte(c[0]), 0, s * 0.42, 0, 0.72, 2.3, 0.4),
          sphere(s * 0.13, matte(c[1]), 0, s * 0.4, s * 0.055, 0.65, 2.5, 0.3),
        );
        e.position.set(k * s * 0.24, s * 0.05, 0);
        e.rotation.z = -k * 0.2;
        g.add(e);
      }
      g.position.copy(p).add(vec3(0, -s * 0.34, 0));
      for (const o of g.children) {
        o.position.y += s * 0.32;
      }
      b.position.y = -s * 0.12;
      return [['head', g]];
    },
  );
  addItem(
    'beret',
    'hat',
    'Artist beret',
    25,
    [['#c9374f'], ['#33303f'], ['#e8c9a0'], ['#5f8f6a']],
    (M, c) => {
      const s = M.hs;
      const p = backSeat(M);
      const g = group(
        sphere(s * 0.62, matte(c[0]), s * 0.1, s * 0.1, 0, 1.05, 0.34, 1),
        cylinder(s * 0.03, s * 0.03, s * 0.16, matte(c[0]), s * 0.1, s * 0.36, 0, 8),
      );
      const r = torus(s * 0.44, s * 0.06, matte(c[0]));
      r.rotation.x = HALF_PI;
      g.add(r);
      g.position.copy(p);
      g.rotation.set(-0.1, 0, -0.2);
      return [['head', g]];
    },
  );
  addItem(
    'wizard',
    'hat',
    'Wizard hat',
    55,
    [
      ['#4b4fa8', '#f6c544'],
      ['#7a4b9c', '#8fe0c0'],
      ['#33303f', '#f0803c'],
    ],
    (M, c) => {
      const s = M.hs;
      const p = backSeat(M);
      const m = matte(c[0]);
      const g = group(
        cylinder(s * 0.85, s * 0.9, s * 0.05, m, 0, 0, 0, 36),
        cylinder(s * 0.3, s * 0.52, s * 0.5, m, 0, s * 0.26, 0),
      );
      const t = cylinder(s * 0.03, s * 0.3, s * 0.6, m, s * 0.09, s * 0.76, -s * 0.02);
      t.rotation.z = -0.3;
      g.add(t, cylinder(s * 0.5, s * 0.54, s * 0.12, matte(c[1]), 0, s * 0.08, 0));
      for (const [x, y, r] of [
        [-0.15, 0.3, 0.09],
        [0.2, 0.42, 0.07],
        [0.02, 0.62, 0.06],
      ]) {
        const st = extrude(starShape(s * r), 0.006, matte(c[1]));
        st.position.set(s * x, s * y, s * (0.5 - y * 0.36));
        g.add(st);
      }
      g.position.copy(p).add(vec3(0, s * 0.03, 0));
      g.rotation.x = -0.12;
      return [['head', g]];
    },
  );
  addItem(
    'phones',
    'hat',
    'Headphones',
    40,
    [
      ['#f27a9b', '#fff4e2'],
      ['#3f8fa8', '#fff4e2'],
      ['#33303f', '#f0803c'],
    ],
    (M, c) => {
      const s = M.hs;
      const y = M.hc[1];
      const g = new THREE.Group();
      const r = M.surf([0.8, y + s * 0.12, M.hc[2] - 0.01], [-1, 0, 0]).x + s * 0.05;
      const b = torus(r, s * 0.07, matte(c[0]), 0, 0, 0, Math.PI);
      b.scale.y = 1.12;
      g.add(b);
      for (const k of [-1, 1]) {
        const e = group(
          cylinder(s * 0.26, s * 0.26, s * 0.13, matte(c[1])),
          cylinder(s * 0.2, s * 0.2, s * 0.16, matte(c[0])),
        );
        e.rotation.z = HALF_PI;
        e.position.x = k * r;
        g.add(e);
      }
      g.position.set(0, y + s * 0.12, M.hc[2] - 0.01);
      return [['head', g]];
    },
  );
  addItem('square', 'face', 'Square glasses', 20, [['#33303f'], ['#c9374f'], ['#5fa9d8']], (M, c) => [
    glassesLenses(M, (r) => {
      const f = matte(c[0]);
      const g = new THREE.Group();
      const w = r * 0.95;
      const h = r * 0.78;
      const t = r * 0.13;
      for (const s of [-1, 1]) {
        g.add(
          roundedBox(w * 2 + t, t, t, t * 0.4, f, 0, s * h, 0),
          roundedBox(t, h * 2 + t, t, t * 0.4, f, s * w, 0, 0),
        );
      }
      g.userData.f = f;
      return g;
    }),
  ]);
  addItem(
    'lei',
    'neck',
    'Flower garland',
    30,
    [
      ['#f78fb0', '#ffd34d', '#fff'],
      ['#ff9a5a', '#fff', '#f27a9b'],
      ['#8e6fc9', '#cfe6ff', '#fff'],
    ],
    (M, c) =>
      neckwear(M, (g, r) => {
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU;
          const f = flowerModel(c[i % 3], 0.055);
          f.position.set(Math.sin(a) * (r + 0.03), Math.cos(a) * (r + 0.03), 0.02);
          f.rotation.set(-Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0);
          g.add(f);
        }
      }),
  );
  addItem(
    'fairy',
    'back',
    'Butterfly wings',
    65,
    [
      ['#ff9a5a', '#ffd06b', '#4a3020'],
      ['#6fb8f0', '#cfe6ff', '#33527e'],
      ['#f27a9b', '#ffd3e0', '#8a3a5a'],
    ],
    (M, c) => {
      const g = new THREE.Group();
      for (const s of [-1, 1]) {
        const w = new THREE.Group();
        w.add(
          sphere(0.17, matte(c[2]), 0, 0.15, 0.05, 0.1, 1, 0.8, 16),
          sphere(0.145, matte(c[0]), s * 0.012, 0.15, 0.05, 0.1, 1, 0.8, 16),
          sphere(0.11, matte(c[2]), 0, 0.08, -0.11, 0.1, 1, 0.85, 14),
          sphere(0.09, matte(c[1]), s * 0.012, 0.08, -0.11, 0.1, 1, 0.85, 14),
          sphere(0.045, matte(c[1]), s * 0.022, 0.18, 0.06, 0.1, 1, 1, 10),
        );
        w.position.x = s * 0.04;
        w.rotation.z = -s * 0.6;
        w.userData.flap = s;
        g.add(w);
      }
      g.position.set(0, M.H + M.Rb + M.fl, M.hz - 0.14);
      return [['chest', g]];
    },
  );
  addItem(
    'balloon',
    'back',
    'Party balloon',
    30,
    [['#e0564c'], ['#5fa9d8'], ['#f6c544'], ['#8e6fc9']],
    (M, c) => {
      const y = M.H + M.Rb + M.fl;
      const m = glossy(c[0], 0.25);
      const h = extrude(heartShape(0.13), 0.05, m, 0.03);
      h.position.set(-0.14, 0.62, -0.12);
      const st = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            vec3(0, 0, 0),
            vec3(-0.05, 0.2, -0.02),
            vec3(-0.1, 0.35, -0.1),
            vec3(-0.14, 0.5, -0.1),
          ]),
          16,
          0.005,
          6,
        ),
        matte('#fff'),
      );
      const g = group(h, st, bowModel(matte(c[0]), 0.05));
      g.position.set(0, y, -0.05);
      return [['body', g]];
    },
  );
}
