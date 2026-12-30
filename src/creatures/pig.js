/**
 * Pig and piglets
 */
import * as THREE from 'three';
import { noise, randomBetween, smoothstep, vec3 } from '../core/helpers.js';
import { HALF_PI } from '../core/units.js';
import { bigEye, createLegs, softBody } from './soft-body.js';
import { matte } from '../engine/materials.js';
import { cylinder, sphere } from '../engine/shapes.js';

export function pigModel(baby) {
  const P = baby ? '#ffc9c0' : '#f8b9b0';
  const D = '#ec9a92';
  const G = new THREE.Group();
  const b = new THREE.Group();
  const h = new THREE.Group();
  const K = 'pg' + (baby ? 1 : 0);
  b.add(
    softBody(
      'B' + K,
      [
        {
          e: [
            [0, 0.31, -0.03],
            [0.182, 0.172, 0.245],
          ],
        },
        {
          e: [
            [0, 0.32, 0.12],
            [0.16, 0.155, 0.14],
          ],
        },
        {
          e: [
            [0, 0.31, -0.16],
            [0.165, 0.16, 0.14],
          ],
        },
      ],
      (p, nn) => {
        const m = smoothstep(
          0.12,
          0.07,
          Math.hypot(p.x - 0.13, p.y - 0.38, p.z + 0.1) + noise(p.x * 14, p.y * 14, p.z * 14) * 0.03,
        );
        return baby ? [P, '#a86a5a', m * 0.75] : [P, D, smoothstep(0, -0.9, nn.y) * 0.5];
      },
      {
        h: 0.02,
        k: 0.05,
        f: 0.0035,
      },
    ),
  );
  h.position.set(0, 0.37, 0.2);
  h.add(
    softBody(
      'H' + K,
      [
        {
          e: [
            [0, 0.02, 0.06],
            [0.128, 0.12, 0.115],
          ],
        },
        {
          c: [[0, -0.02, 0.14], [0, -0.022, 0.205], 0.058, 0.054],
        },
      ],
      (p) => [
        P,
        '#f08a86',
        smoothstep(0.045, 0.02, Math.hypot(Math.abs(p.x) - 0.092, p.y + 0.012, p.z - 0.12)) * 0.7,
      ],
      {
        h: 0.0165,
        k: 0.028,
        f: (p) => (p.z > 0.18 ? 0 : 0.0035),
      },
    ),
    (() => {
      const d = cylinder(0.052, 0.055, 0.018, matte(D), 0, -0.022, 0.258, 22);
      d.rotation.x = HALF_PI;
      return d;
    })(),
  );
  for (const s of [-1, 1]) {
    h.add(sphere(0.0115, matte('#a85a55'), s * 0.02, -0.02, 0.268, 0.9, 1.35, 0.5, 10));
  }
  bigEye(h, 0.0215, 0.062, 0.048, 0.142, {
    t: 0.45,
  });
  const E = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group();
    e.add(
      softBody(
        'er' + K,
        [
          {
            e: [
              [0, 0.035, 0.0],
              [0.05, 0.055, 0.016],
            ],
          },
          {
            c: [[0, 0.07, 0.01], [0, 0.095, 0.045], 0.026, 0.01],
          },
        ],
        () => P,
        {
          h: 0.011,
          k: 0.014,
          f: 0.004,
        },
      ),
      sphere(1, matte('#f3a29a'), 0, 0.04, 0.014, 0.032, 0.036, 0.008, 12),
    );
    e.position.set(s * 0.075, 0.115, 0.055);
    e.rotation.set(0.35, s * 0.25, -s * 0.42);
    h.add(e);
    E.push(e);
  }
  b.add(h);
  const pts = [];
  for (let i = 0; i <= 22; i++) {
    const a = (i / 22) * 8.5;
    pts.push(vec3(Math.cos(a) * 0.027, Math.sin(a) * 0.027, -i * 0.0034));
  }
  const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0085, 8), matte(D));
  t.position.set(0, 0.36, -0.28);
  b.add(t);
  G.add(b);
  createLegs(G, K, [0.085, 0.11], [0.09, -0.14], {
    h: 0.19,
    r: 0.036,
    c: P,
    c2: P,
    kn: 0.4,
    th: 1.2,
    bz: 0,
    f: 0.004,
    f2: 0.003,
    hoof: '#b9786f',
  });
  Object.assign(G.userData, {
    bob: b,
    big: 1,
    head: h,
    ears: E,
    tail2: t,
    legs: G.userData.walk4,
    sd: randomBetween(6),
  });
  if (baby) {
    G.scale.setScalar(0.5);
  }
  return G;
}
