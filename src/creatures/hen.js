/**
 * Hens and fluffy chicks
 */
import * as THREE from 'three';
import { clamp, noise, smoothstep } from '../core/helpers.js';
import { HALF_PI } from '../core/units.js';
import { bigEye, scratchPoint, softBody } from './soft-body.js';
import { reduceQuality } from '../engine/game-loop.js';
import { matte } from '../engine/materials.js';
import { cylinder, group, sphere } from '../engine/shapes.js';
import { graphics } from '../state/graphics.js';
import { coneModel } from '../wardrobe/hats.js';

export function henModel(i = 0) {
  const Q = [
    ['#d98a4a', '#a85c2a', '#3f4a3f'],
    ['#fffaf0', '#efe2cc', '#e6d6bd'],
    ['#6a5f68', '#4a424a', '#33303a'],
  ][i % 3];
  const G = new THREE.Group();
  const b = new THREE.Group();
  const L = [];
  const K = 'hn' + (i % 3);
  b.add(
    softBody(
      K,
      [
        {
          e: [
            [0, 0.19, -0.01],
            [0.108, 0.1, 0.125],
          ],
        },
        {
          c: [[0, 0.23, 0.06], [0, 0.33, 0.085], 0.066, 0.052],
        },
        {
          e: [
            [0, 0.345, 0.09],
            [0.052, 0.05, 0.052],
          ],
        },
        {
          c: [[0, 0.23, -0.1], [0, 0.33, -0.165], 0.05, 0.026],
        },
        {
          c: [[0.02, 0.23, -0.1], [0.045, 0.31, -0.17], 0.035, 0.018],
        },
        {
          c: [[-0.02, 0.23, -0.1], [-0.045, 0.31, -0.17], 0.035, 0.018],
        },
      ],
      (p, nn) =>
        p.z < -0.12
          ? [Q[0], Q[2], smoothstep(-0.12, -0.15, p.z)]
          : [
              Q[0],
              Q[1],
              clamp(noise(p.x * 46, p.y * 46, p.z * 46) * 1.5, 0, 0.9) * smoothstep(0.32, 0.26, p.y),
            ],
      {
        h: 0.0135,
        k: 0.024,
        f: 0.014,
      },
    ),
  );
  const r = matte('#e8453a');
  for (let j = 0; j < 3; j++) {
    b.add(
      sphere(
        0.019 - 0.003 * Math.abs(j - 1),
        r,
        0,
        0.4 - (j === 2 ? 0.008 : 0),
        0.068 + j * 0.024,
        0.55,
        1.05,
        0.9,
        12,
      ),
    );
  }
  const bk = coneModel(0.0155, 0.036, matte('#f0a83c'), 0, 0.342, 0.155, 10);
  bk.rotation.x = 1.62;
  b.add(bk);
  for (const s of [-1, 1]) {
    b.add(sphere(0.0125, r, s * 0.011, 0.305, 0.135, 0.8, 1.5, 0.7, 10));
    const w = softBody(
      'w' + K,
      [
        {
          e: [
            [0, 0, 0],
            [0.022, 0.058, 0.085],
          ],
        },
        {
          e: [
            [0, 0.012, -0.06],
            [0.014, 0.03, 0.045],
          ],
        },
      ],
      () => Q[1],
      {
        h: 0.0125,
        f: 0.012,
      },
    );
    w.position.set(s * 0.103, 0.205, -0.015);
    w.rotation.x = 0.12;
    b.add(w);
  }
  bigEye(b, 0.0125, 0.037, 0.355, 0.118, {
    t: 0.7,
  });
  G.add(b);
  const m = matte('#f0a83c');
  for (const s of [-1, 1]) {
    const l = group(cylinder(0.0085, 0.0085, 0.1, m, 0, -0.05, 0, 8));
    for (const a of [-0.5, 0, 0.5]) {
      const t = cylinder(0.006, 0.005, 0.045, m, Math.sin(a) * 0.02, -0.098, Math.cos(a) * 0.02, 6);
      t.rotation.set(HALF_PI, 0, -a);
      l.add(t);
    }
    l.position.set(s * 0.036, 0.102, 0);
    G.add(l);
    L.push(l);
  }
  G.userData.legs = L;
  G.userData.bob = b;
  return G;
}

export const chickModel = () => {
  const G = new THREE.Group();
  const b = new THREE.Group();
  const L = [];
  b.add(
    softBody(
      'chick',
      [
        {
          e: [
            [0, 0.075, -0.005],
            [0.056, 0.05, 0.06],
          ],
        },
        {
          e: [
            [0, 0.137, 0.028],
            [0.045, 0.042, 0.044],
          ],
        },
      ],
      (p, nn) => ['#ffe06a', '#f6bf3f', smoothstep(-0.1, -0.8, nn.y) * 0.8],
      {
        h: 0.011,
        k: 0.014,
        f: 0.014,
      },
    ),
  );
  const bk = coneModel(0.011, 0.021, matte('#f2953a'), 0, 0.132, 0.079, 8);
  bk.rotation.x = 1.6;
  b.add(bk);
  bigEye(b, 0.0095, 0.026, 0.146, 0.062, {
    t: 0.55,
  });
  for (const s of [-1, 1]) {
    b.add(sphere(1, matte('#f6cf55'), s * 0.054, 0.08, -0.008, 0.012, 0.024, 0.034, 10));
  }
  G.add(b);
  for (const s of [-1, 1]) {
    const l = cylinder(0.004, 0.004, 0.032, matte('#f2953a'), s * 0.02, 0.016, 0, 6);
    const q = group(l);
    G.add(q);
    L.push(q);
  }
  G.userData.legs = L;
  G.userData.bob = b;
  return G;
};

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  reduceQuality.extend(
    (base) =>
      function (n) {
        base(n);
        for (const g of Object.values(scratchPoint)) {
          g.sg.instanceCount = Math.min(g.sg.instanceCount, graphics.qualityReduction === 1 ? 4 : 3);
        }
      },
  );
}
