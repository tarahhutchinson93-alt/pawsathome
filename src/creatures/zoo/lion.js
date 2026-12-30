/** A very relaxed lion, lying down. */
import * as THREE from 'three';
import { randomBetween, smoothstep } from '../../core/helpers.js';
import { bigEye, softBody, softEar } from '../soft-body.js';
import { matte } from '../../engine/materials.js';
import { cylinder, group, sphere } from '../../engine/shapes.js';

const TAWNY = '#e6b063';
const BELLY = '#f9e2b4';
const MANE = '#a5602c';
const MANE_LIGHT = '#c9803c';
const SIZE = 1.75;

function lionHead() {
  const head = new THREE.Group();
  head.add(
    softBody(
      'lionFace',
      [
        {
          e: [
            [0, 0.03, 0.05],
            [0.115, 0.115, 0.1],
          ],
        },
        {
          e: [
            [0, -0.025, 0.13],
            [0.062, 0.05, 0.06],
          ],
        },
        {
          e: [
            [0.034, -0.04, 0.15],
            [0.04, 0.034, 0.036],
          ],
        },
        {
          e: [
            [-0.034, -0.04, 0.15],
            [0.04, 0.034, 0.036],
          ],
        },
        {
          e: [
            [0, -0.08, 0.11],
            [0.045, 0.035, 0.05],
          ],
        },
      ],
      (point) => [TAWNY, BELLY, smoothstep(0.0, -0.03, point.y) * smoothstep(0.08, 0.12, point.z)],
      { h: 0.014, k: 0.022, f: 0.007 },
    ),
    softBody(
      'lionMane',
      [
        {
          e: [
            [0, 0.02, -0.05],
            [0.2, 0.21, 0.12],
          ],
        },
        {
          e: [
            [0, -0.12, -0.03],
            [0.14, 0.13, 0.11],
          ],
        },
      ],
      (point, normal) => [MANE, MANE_LIGHT, smoothstep(0.1, 0.9, normal.z)],
      { h: 0.024, k: 0.05, f: 0.055, wool: 1, bump: 0.025, bf: 16 },
    ),
    sphere(0.026, matte('#7a4436'), 0, 0.0, 0.198, 1.15, 0.75, 0.6, 14),
  );
  const jaw = group(
    sphere(0.042, matte(BELLY), 0, 0, 0.03, 1, 0.5, 1, 14),
    sphere(0.026, matte('#f08f8c'), 0, 0.012, 0.045, 1, 0.4, 1.2, 12),
  );
  jaw.position.set(0, -0.088, 0.128);
  head.add(jaw);
  bigEye(head, 0.021, 0.05, 0.045, 0.14, { iris: '#c98a2a', t: 0.4 });
  const ears = softEar(head, 'lion', 0.125, 0.15, 0.03, 0.085, 0.042, TAWNY, '#f7cfb4', 0.65, 0);
  return { head, jaw, ears };
}

export function lionModel() {
  const model = new THREE.Group();
  const body = new THREE.Group();
  body.add(
    softBody(
      'lionBody',
      [
        {
          e: [
            [0, 0.21, -0.04],
            [0.17, 0.17, 0.32],
          ],
        },
        {
          e: [
            [0, 0.24, 0.2],
            [0.155, 0.17, 0.15],
          ],
        },
        {
          e: [
            [0.12, 0.15, -0.26],
            [0.1, 0.15, 0.16],
          ],
        },
        {
          e: [
            [-0.12, 0.15, -0.26],
            [0.1, 0.15, 0.16],
          ],
        },
        { c: [[0.12, 0.06, 0.24], [0.12, 0.05, 0.5], 0.062, 0.055] },
        { c: [[-0.12, 0.06, 0.24], [-0.12, 0.05, 0.5], 0.062, 0.055] },
        { c: [[0.2, 0.05, -0.2], [0.21, 0.045, 0], 0.055, 0.05] },
        { c: [[-0.2, 0.05, -0.2], [-0.21, 0.045, 0], 0.055, 0.05] },
        {
          e: [
            [0.12, 0.048, 0.53],
            [0.062, 0.046, 0.065],
          ],
        },
        {
          e: [
            [-0.12, 0.048, 0.53],
            [0.062, 0.046, 0.065],
          ],
        },
      ],
      (point, normal) => [
        TAWNY,
        BELLY,
        Math.max(smoothstep(-0.2, -0.9, normal.y), smoothstep(0.5, 0.58, point.z) * 0.7),
      ],
      { h: 0.024, k: 0.03, f: 0.01 },
    ),
  );
  const { head, jaw, ears } = lionHead();
  head.position.set(0, 0.47, 0.32);
  const tail = new THREE.Group();
  const tailLinks = [];
  let parent = tail;
  for (let i = 0; i < 6; i++) {
    const link = group(cylinder(0.02, 0.019, 0.11, matte(TAWNY), 0, 0, -0.05, 8));
    link.children[0].rotation.x = Math.PI / 2;
    if (i) link.position.z = -0.1;
    parent.add(link);
    tailLinks.push(link);
    parent = link;
  }
  parent.add(sphere(0.045, matte(MANE), 0, 0, -0.13, 0.9, 0.9, 1.5, 12));
  tail.position.set(0.05, 0.08, -0.4);
  body.add(head, tail);
  model.add(body);
  Object.assign(model.userData, { bob: body, head, jaw, ears, tailLinks, sd: randomBetween(6) });
  model.scale.setScalar(SIZE);
  return model;
}
