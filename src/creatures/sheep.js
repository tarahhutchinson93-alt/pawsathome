/**
 * Sheep and lambs
 */
import * as THREE from 'three';
import { color, randomBetween, smoothstep } from '../core/helpers.js';
import { PI } from '../core/units.js';
import { bigEye, createLegs, softBody, softEar } from './soft-body.js';
import { matte } from '../engine/materials.js';
import { group, sphere, torus } from '../engine/shapes.js';
import { glossy } from '../wardrobe/party-items.js';

export function sheepModel(c = '#fbf6ea', fc = '#3a3230', lamb) {
  const dk = color(c).r < 0.3;
  const face = dk ? '#2c2624' : lamb ? '#fff3e4' : fc === 'cream' ? '#f7e3cf' : '#4a3d3a';
  const G = new THREE.Group();
  const b = new THREE.Group();
  const h = new THREE.Group();
  const K = 's' + c + face + (lamb ? 1 : 0);
  b.add(
    softBody(
      'B' + K,
      [
        {
          e: [
            [0, 0.37, -0.02],
            [0.2, 0.185, 0.26],
          ],
        },
        {
          e: [
            [0, 0.4, 0.14],
            [0.155, 0.15, 0.13],
          ],
        },
        {
          e: [
            [0, 0.36, -0.2],
            [0.17, 0.16, 0.12],
          ],
        },
      ],
      (p, nn) => [c, dk ? '#5d5250' : '#e6d8c2', smoothstep(0.0, -0.9, nn.y) * 0.6],
      {
        h: 0.022,
        k: 0.05,
        f: 0.034,
        wool: 1,
        bump: 0.026,
        bf: 15,
      },
    ),
  );
  h.position.set(0, 0.47, 0.23);
  h.add(
    softBody(
      'H' + K,
      [
        {
          e: [
            [0, 0.02, 0.05],
            [0.088, 0.088, 0.095],
          ],
        },
        {
          e: [
            [0, -0.03, 0.12],
            [0.055, 0.05, 0.06],
          ],
        },
      ],
      (p) => [
        face,
        dk ? '#4a403d' : '#f3b9ab',
        smoothstep(0.03, 0.012, Math.hypot(Math.abs(p.x) - 0.066, p.y + 0.022, p.z - 0.1)) * 0.75,
      ],
      {
        h: 0.013,
        k: 0.026,
        f: 0.006,
      },
    ),
    softBody(
      'C' + K,
      [
        {
          e: [
            [0, 0.1, 0.02],
            [0.075, 0.045, 0.07],
          ],
        },
        {
          e: [
            [0, 0.115, 0.06],
            [0.045, 0.032, 0.04],
          ],
        },
      ],
      () => c,
      {
        h: 0.015,
        k: 0.025,
        f: 0.024,
        wool: 1,
        bump: 0.014,
        bf: 24,
      },
    ),
    sphere(
      1,
      matte(dk || face === '#4a3d3a' ? '#1f1716' : '#d98f86'),
      0,
      -0.012,
      0.178,
      0.017,
      0.0115,
      0.008,
      12,
    ),
  );
  for (const s of [-1, 1]) {
    h.add(
      (() => {
        const m = torus(
          0.013,
          0.0032,
          matte(dk || face === '#4a3d3a' ? '#1f1716' : '#9a5f58'),
          s * 0.012,
          -0.032,
          0.173,
          PI,
        );
        m.rotation.z = Math.PI;
        return m;
      })(),
    );
  }
  bigEye(h, 0.0205, 0.056, 0.03, 0.115, {
    t: 0.5,
    c: '#1a1210',
  });
  const E = softEar(h, 's' + face, 0.075, 0.05, 0.02, 0.105, 0.034, face, '#f0b9ac', 1.75, 0, {
    ry: 0.2,
  });
  b.add(h);
  if (!dk) {
    const bl = group(
      torus(0.085, 0.009, matte(lamb ? '#f29ab0' : '#5f9fb8'), 0, 0, 0),
      sphere(0.021, glossy('#e0b040', 0.3), 0, -0.09, 0.02, 1, 1, 1, 14),
    );
    bl.children[0].rotation.x = 1.15;
    bl.position.set(0, 0.43, 0.23);
    b.add(bl);
  }
  const t = softBody(
    'T' + K,
    [
      {
        e: [
          [0, 0, 0],
          [0.045, 0.055, 0.045],
        ],
      },
    ],
    () => c,
    {
      h: 0.014,
      f: 0.024,
      wool: 1,
      bump: 0.01,
      bf: 26,
    },
  );
  t.position.set(0, 0.4, -0.31);
  b.add(t);
  G.add(b);
  createLegs(G, K, [0.085, 0.12], [0.09, -0.15], {
    h: 0.25,
    r: 0.03,
    c: face,
    c2: face,
    kn: 0.42,
    th: 1.2,
    bz: -0.01,
    f: 0.006,
    f2: 0.004,
    hoof: '#2f2624',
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
  if (lamb) {
    G.scale.setScalar(0.62);
  }
  return G;
}
