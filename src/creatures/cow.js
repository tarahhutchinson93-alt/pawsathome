/**
 * Cow and calf
 */
import * as THREE from 'three';
import { noise, randomBetween, smoothstep } from '../core/helpers.js';
import { bigEye, createLegs, softBody, softEar } from './soft-body.js';
import { matte } from '../engine/materials.js';
import { cylinder, group, sphere, torus } from '../engine/shapes.js';
import { flowerModel } from '../wardrobe/base-items.js';
import { glossy } from '../wardrobe/party-items.js';

export function cowModel(calf) {
  const W = '#fffaf0';
  const Kc = calf ? '#c98a55' : '#3d302d';
  const P = '#f7bdb3';
  const G = new THREE.Group();
  const b = new THREE.Group();
  const h = new THREE.Group();
  const K = calf ? 'cf' : 'cw';
  const PT = [
    [0.2, 0.95, -0.36, 0.17],
    [-0.24, 0.8, -0.12, 0.2],
    [0.25, 0.78, 0.14, 0.17],
    [-0.2, 0.95, 0.32, 0.13],
    [0.1, 0.68, -0.56, 0.13],
    [-0.24, 0.72, -0.45, 0.1],
  ];
  b.add(
    softBody(
      'B' + K,
      [
        {
          e: [
            [0, 0.79, -0.05],
            [0.27, 0.265, 0.42],
          ],
        },
        {
          e: [
            [0, 0.83, 0.28],
            [0.22, 0.23, 0.2],
          ],
        },
        {
          e: [
            [0, 0.81, -0.38],
            [0.24, 0.23, 0.2],
          ],
        },
        {
          c: [[0, 0.9, 0.38], [0, 1.0, 0.52], 0.16, 0.13],
        },
        {
          e: [
            [0, 0.55, -0.26],
            [0.115, 0.07, 0.12],
          ],
        },
      ],
      (p, nn) => {
        let w = 0;
        for (const [x, y, z, r] of PT) {
          w = Math.max(
            w,
            smoothstep(
              r,
              r - 0.028,
              Math.hypot(p.x - x, p.y - y, (p.z - z) * 0.85) + noise(p.x * 9, p.y * 9, p.z * 9) * 0.05,
            ),
          );
        }
        if (p.y < 0.56 && nn.y < 0.2 && Math.abs(p.z + 0.26) < 0.15) {
          return P;
        }
        return [W, Kc, w];
      },
      {
        h: 0.026,
        k: 0.055,
        f: 0.013,
      },
    ),
  );
  for (const [x, z] of [
    [-0.05, -0.31],
    [0.05, -0.31],
    [-0.05, -0.21],
    [0.05, -0.21],
  ]) {
    b.add(sphere(0.017, matte('#eb9d92'), x, 0.475, z, 1, 1.6, 1, 10));
  }
  h.position.set(0, 1.03, 0.55);
  h.add(
    softBody(
      'H' + K,
      [
        {
          e: [
            [0, 0.06, 0.05],
            [0.145, 0.14, 0.145],
          ],
        },
        {
          e: [
            [0, -0.055, 0.18],
            [0.118, 0.088, 0.092],
          ],
        },
        {
          e: [
            [0, 0.0, 0.12],
            [0.115, 0.1, 0.1],
          ],
        },
      ],
      (p, nn) => {
        const mz = smoothstep(0.135, 0.165, p.z) * smoothstep(0.06, 0.0, p.y);
        if (mz > 0.02) {
          return [W, P, mz];
        }
        const e = Math.max(smoothstep(0.05, 0.075, Math.abs(p.x) + Math.max(0, p.z - 0.1) * 0.35));
        return [W, Kc, e * smoothstep(-0.05, 0.02, p.y)];
      },
      {
        h: 0.019,
        k: 0.035,
        f: (p) => (p.z > 0.17 ? 0.003 : 0.011),
      },
    ),
  );
  for (const s of [-1, 1]) {
    h.add(sphere(0.017, matte('#c9776e'), s * 0.042, -0.04, 0.262, 1, 0.72, 0.5, 12));
    if (!calf) {
      const c = softBody(
        'hn',
        [
          {
            c: [[0, 0, 0], [0.0, 0.06, 0], 0.027, 0.02],
          },
          {
            c: [[0, 0.06, 0], [-0.012, 0.1, 0.0], 0.02, 0.009],
          },
        ],
        (p) => ['#f3e6cb', '#b99a72', smoothstep(0.06, 0.11, p.y)],
        {
          h: 0.011,
          k: 0.012,
          f: 0,
        },
      );
      c.position.set(s * 0.085, 0.165, 0.03);
      c.rotation.z = -s * 0.5;
      c.scale.x = s;
      h.add(c);
    }
  }
  const mo = torus(0.034, 0.005, matte('#a8605a'), 0, -0.085, 0.262, 2.2);
  mo.rotation.z = Math.PI + 0.47;
  h.add(mo);
  bigEye(h, 0.033, 0.092, 0.065, 0.15, {
    lash: 1,
    t: 0.55,
    iris: '#4a2d1c',
  });
  const E = softEar(h, K, 0.125, 0.12, 0.02, 0.17, 0.055, Kc, P, 1.72, 0, {
    ry: 0.25,
  });
  h.add(
    softBody(
      'T' + K,
      [
        {
          e: [
            [0, 0.19, 0.06],
            [0.05, 0.032, 0.05],
          ],
        },
        {
          c: [[0, 0.19, 0.08], [0.0, 0.14, 0.17], 0.03, 0.012],
        },
      ],
      () => (calf ? W : Kc),
      {
        h: 0.013,
        k: 0.02,
        f: 0.02,
      },
    ),
  );
  {
    const f = flowerModel(calf ? '#f6c544' : '#f29ab0', 0.055);
    f.position.set(-0.125, 0.185, 0.075);
    f.rotation.set(-0.3, -0.5, 0.2);
    h.add(f);
  }
  b.add(h);
  const bl = group(
    torus(0.155, 0.017, matte(calf ? '#5f9fb8' : '#d9534a'), 0, 0, 0),
    sphere(0.044, glossy('#e0b040', 0.3), 0, -0.17, 0.05, 1, 1.05, 1, 18),
  );
  bl.children[0].rotation.x = 1.05;
  bl.position.set(0, 0.95, 0.47);
  b.add(bl);
  const t = new THREE.Group();
  t.add(
    cylinder(0.016, 0.012, 0.42, matte(W), 0, -0.2, 0, 10),
    softBody(
      'tf' + K,
      [
        {
          e: [
            [0, -0.43, 0],
            [0.035, 0.06, 0.035],
          ],
        },
      ],
      () => Kc,
      {
        h: 0.012,
        f: 0.026,
      },
    ),
  );
  t.position.set(0, 0.93, -0.57);
  t.rotation.x = 0.14;
  b.add(t);
  G.add(b);
  createLegs(G, K, [0.145, 0.27], [0.15, -0.37], {
    h: 0.56,
    r: 0.056,
    c: W,
    c2: W,
    kn: 0.45,
    th: 1.45,
    bz: -0.025,
    hoof: '#5a4640',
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
  if (calf) {
    G.scale.setScalar(0.6);
  }
  return G;
}
