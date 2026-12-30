/** Red pandas, with that tail. */
import * as THREE from 'three';
import { randomBetween, smoothstep } from '../../core/helpers.js';
import { bigEye, createLegs, softBody, softEar } from '../soft-body.js';
import { matte } from '../../engine/materials.js';
import { sphere } from '../../engine/shapes.js';

const RUST = '#c9592c';
const DARK = '#3d2723';
const WHITE = '#fff3e4';
const RING = '#e99a5c';
const SIZE = 1.2;

export function redPandaModel() {
  const model = new THREE.Group();
  const body = new THREE.Group();
  body.add(
    softBody(
      'redPandaBody',
      [
        {
          e: [
            [0, 0.2, -0.01],
            [0.105, 0.095, 0.17],
          ],
        },
        {
          e: [
            [0, 0.21, 0.1],
            [0.09, 0.09, 0.08],
          ],
        },
        {
          e: [
            [0, 0.2, -0.12],
            [0.1, 0.095, 0.085],
          ],
        },
      ],
      (point, normal) => [RUST, DARK, smoothstep(-0.05, -0.55, normal.y)],
      { h: 0.018, k: 0.03, f: 0.02 },
    ),
  );
  const head = new THREE.Group();
  head.position.set(0, 0.29, 0.18);
  head.add(
    softBody(
      'redPandaHead',
      [
        {
          e: [
            [0, 0.01, 0.01],
            [0.098, 0.082, 0.078],
          ],
        },
        {
          e: [
            [0, -0.022, 0.072],
            [0.04, 0.032, 0.036],
          ],
        },
        {
          e: [
            [0.055, -0.02, 0.015],
            [0.045, 0.045, 0.045],
          ],
        },
        {
          e: [
            [-0.055, -0.02, 0.015],
            [0.045, 0.045, 0.045],
          ],
        },
      ],
      (point, normal) => {
        const side = Math.abs(point.x);
        const muzzle = smoothstep(0.052, 0.042, Math.hypot(point.x, point.y + 0.02, point.z - 0.085));
        const brow = smoothstep(
          0.024,
          0.016,
          Math.hypot(side - 0.042, point.y - 0.05, (point.z - 0.06) * 0.6),
        );
        const cheek = smoothstep(
          0.036,
          0.026,
          Math.hypot(side - 0.082, point.y + 0.012, (point.z - 0.045) * 0.7),
        );
        const white = Math.max(muzzle, brow, cheek);
        return white > 0.05 ? [RUST, WHITE, white] : [RUST, DARK, smoothstep(-0.35, -0.8, normal.y) * 0.8];
      },
      { h: 0.012, k: 0.02, f: 0.013 },
    ),
    sphere(0.015, matte('#241816'), 0, -0.008, 0.112, 1.15, 0.8, 0.7, 12),
  );
  bigEye(head, 0.0155, 0.043, 0.014, 0.07, { t: 0.45 });
  const ears = softEar(head, 'redPanda', 0.068, 0.055, -0.005, 0.07, 0.036, WHITE, DARK, 0.62, 0);
  body.add(head);
  const tail = new THREE.Group();
  const curl = [];
  let parent = tail;
  for (let i = 0; i < 7; i++) {
    const link = new THREE.Group();
    const radius = i === 6 ? 0.04 : 0.058 - Math.abs(i - 3) * 0.004;
    const shade = i % 2 ? RING : RUST;
    link.add(
      softBody(
        'redPandaTail' + i,
        [
          {
            e: [
              [0, 0, -0.03],
              [radius, radius, 0.05],
            ],
          },
        ],
        () => (i === 6 ? DARK : shade),
        {
          h: 0.016,
          k: 0.02,
          f: 0.022,
        },
      ),
    );
    if (i) link.position.z = -0.062;
    parent.add(link);
    curl.push(link);
    parent = link;
  }
  tail.position.set(0, 0.22, -0.17);
  body.add(tail);
  model.add(body);
  createLegs(model, 'redPanda', [0.06, 0.1], [0.062, -0.12], {
    h: 0.16,
    r: 0.03,
    c: DARK,
    c2: DARK,
    kn: 0.45,
    th: 1.3,
    bz: -0.01,
    f: 0.012,
    f2: 0.01,
    hoof: '#2a1b18',
    split: 0,
  });
  Object.assign(model.userData, {
    bob: body,
    head,
    ears,
    curl,
    legs: model.userData.walk4,
    sd: randomBetween(6),
  });
  model.scale.setScalar(SIZE);
  return model;
}
