/**
 * Deer
 */
import * as THREE from 'three';
import { randomBetween, smoothstep, vec3 } from '../core/helpers.js';
import { bigEye, createLegs, softBody, softEar } from './soft-body.js';
import { matte } from '../engine/materials.js';
import { sphere } from '../engine/shapes.js';

export function deerModel(baby, buck) {
  const K = baby ? 'fawn' : buck ? 'buck' : 'doe';
  const T = baby ? '#c98c50' : buck ? '#a9713f' : '#b67d48';
  const D = baby ? '#a56a38' : '#8a5930';
  const W = '#fbf0df';
  const G = new THREE.Group();
  const b = new THREE.Group();
  const spots = [];
  if (baby) {
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < 8; i++) {
        spots.push([
          0.045 + r * 0.031,
          0.77 - r * 0.042 + (i % 2) * 0.012,
          -0.27 + i * 0.068 + (r % 2) * 0.034,
        ]);
      }
    }
  }
  const body = softBody(
    'dB' + K,
    [
      {
        e: [
          [0, 0.67, -0.02],
          [0.128, 0.13, 0.27],
        ],
      },
      {
        e: [
          [0, 0.69, 0.17],
          [0.112, 0.135, 0.125],
        ],
      },
      {
        e: [
          [0, 0.685, -0.2],
          [0.122, 0.13, 0.125],
        ],
      },
      {
        c: [[0, 0.71, 0.18], [0, 0.755, 0.25], 0.1, 0.088],
      },
      {
        e: [
          [0, 0.71, -0.3],
          [0.05, 0.05, 0.04],
        ],
      },
    ],
    (p, nn) => {
      const bl = smoothstep(-0.2, -0.72, nn.y) * smoothstep(0.72, 0.62, p.y);
      const rm =
        smoothstep(-0.26, -0.31, p.z) *
        smoothstep(0.18, 0.0, Math.abs(p.x) - 0.0) *
        smoothstep(0.8, 0.72, p.y);
      let w = Math.max(bl, rm);
      if (baby) {
        for (const [x, y, z] of spots) {
          w = Math.max(
            w,
            smoothstep(0.021, 0.013, Math.hypot((Math.abs(p.x) - x) * 0.35, p.y - y, p.z - z)) *
              (nn.y < 0.93 ? 1 : 0),
          );
        }
      }
      return w > 0.02 ? [T, W, w] : [T, D, smoothstep(0.55, 1, nn.y)];
    },
    {
      h: baby ? 0.0145 : 0.019,
      k: 0.04,
      f: 0.013,
    },
  );
  b.add(body);
  const nk = new THREE.Group();
  nk.position.set(0, 0.745, 0.235);
  nk.add(
    softBody(
      'dN' + K,
      [
        {
          e: [
            [0, -0.01, -0.01],
            [0.088, 0.088, 0.09],
          ],
        },
        {
          c: [[0, -0.02, -0.005], [0, 0.27, 0.08], 0.08, 0.055],
        },
        {
          c: [[0, 0.02, 0.02], [0, 0.2, 0.08], 0.07, 0.056],
        },
      ],
      (p, nn) => [T, W, smoothstep(0.35, 0.8, nn.z) * smoothstep(0.09, 0.2, p.y)],
      {
        h: 0.017,
        k: 0.03,
        f: 0.013,
      },
    ),
  );
  const h = new THREE.Group();
  const q = baby ? 1.16 : 1;
  h.position.set(0, 0.27, 0.085);
  h.add(
    softBody(
      'dH' + K,
      [
        {
          e: [
            [0, 0.035, 0.02],
            [0.078, 0.074, 0.09],
          ],
        },
        {
          c: [[0, 0.018, 0.07], [0, -0.022, 0.175], 0.05, 0.031],
        },
        {
          e: [
            [0.036, 0.005, 0.05],
            [0.04, 0.042, 0.05],
          ],
        },
        {
          e: [
            [-0.036, 0.005, 0.05],
            [0.04, 0.042, 0.05],
          ],
        },
      ],
      (p, nn) => {
        const ch = smoothstep(0.0, -0.035, p.y - (0.02 - p.z * 0.16)) * smoothstep(-0.1, -0.55, nn.y);
        const mz = smoothstep(0.135, 0.158, p.z) * smoothstep(0.2, -0.3, nn.y);
        const ey = smoothstep(0.04, 0.03, Math.hypot(Math.abs(p.x) - 0.07, p.y - 0.043, p.z - 0.066));
        return Math.max(ch, mz, ey * 0.5) > 0.04
          ? [T, W, Math.max(ch, mz, ey * 0.5)]
          : [T, D, smoothstep(0.5, 1, nn.y) * smoothstep(0.02, 0.12, p.z) * 0.8];
      },
      {
        h: 0.0125,
        k: 0.02,
        f: (p) => (p.z > 0.15 ? 0.003 : 0.009),
      },
    ),
    sphere(
      1,
      new THREE.MeshStandardMaterial({
        color: '#2b1d1a',
        roughness: 0.25,
      }),
      0,
      -0.008,
      0.2,
      0.021,
      0.016,
      0.013,
      14,
    ),
  );
  bigEye(h, 0.0255, 0.07, 0.043, 0.066, {
    iris: '#5a3418',
    lash: !buck,
    t: 0.95,
  });
  const E = softEar(h, 'd', 0.048, 0.075, -0.02, baby ? 0.15 : 0.165, 0.042, T, '#f6d3c2', 1.12, -0.35, {
    ry: 0.35,
  });
  if (buck) {
    const m = matte('#d9c19a');
    const tb = (pts, r) =>
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => vec3(...p))), 14, r, 7),
        m,
      );
    for (const s of [-1, 1]) {
      h.add(
        tb(
          [
            [s * 0.03, 0.095, -0.005],
            [s * 0.075, 0.18, -0.045],
            [s * 0.14, 0.27, -0.03],
            [s * 0.16, 0.36, 0.03],
            [s * 0.135, 0.42, 0.085],
          ],
          0.0105,
        ),
      );
      for (const t of [
        [
          [s * 0.055, 0.15, -0.03],
          [s * 0.06, 0.2, 0.02],
          [s * 0.055, 0.245, 0.045],
        ],
        [
          [s * 0.12, 0.245, -0.037],
          [s * 0.12, 0.31, -0.055],
          [s * 0.115, 0.37, -0.05],
        ],
        [
          [s * 0.158, 0.34, 0.015],
          [s * 0.175, 0.41, 0.005],
          [s * 0.18, 0.455, 0.012],
        ],
      ]) {
        h.add(tb(t, 0.0078), sphere(0.0078, m, ...t[2], 1, 1, 1, 8));
      }
      h.add(
        sphere(0.0105, m, s * 0.135, 0.42, 0.085, 1, 1, 1, 8),
        sphere(0.016, matte(D), s * 0.03, 0.097, -0.005, 1, 0.6, 1, 10),
      );
    }
  }
  h.scale.setScalar(q);
  nk.add(h);
  b.add(nk);
  const t = softBody(
    'dT',
    [
      {
        c: [[0, 0, 0], [0, -0.085, -0.035], 0.026, 0.018],
      },
    ],
    (p, nn) => [D, W, smoothstep(0.1, -0.4, nn.z * -1 + 0.2)],
    {
      h: 0.011,
      k: 0.01,
      f: 0.02,
    },
  );
  t.position.set(0, 0.745, -0.325);
  b.add(t);
  G.add(b);
  createLegs(G, 'd' + K, [0.062, 0.17], [0.068, -0.205], {
    h: 0.6,
    r: 0.026,
    c: T,
    c2: D,
    kn: 0.48,
    th: 2.15,
    bz: -0.045,
    hoof: '#2f2420',
  });
  Object.assign(G.userData, {
    bob: b,
    big: 1,
    head: nk,
    hd: h,
    hk: 0.32,
    tail2: t,
    ears: E,
    legs: G.userData.walk4,
    sd: randomBetween(6),
  });
  G.scale.setScalar(baby ? 0.6 : buck ? 1.16 : 1);
  return G;
}
