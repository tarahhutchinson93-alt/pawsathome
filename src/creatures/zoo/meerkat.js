/** Meerkats, standing to attention. */
import * as THREE from 'three';
import { smoothstep } from '../../core/helpers.js';
import { bigEye, softBody, softEar } from '../soft-body.js';
import { matte } from '../../engine/materials.js';
import { cylinder, group, sphere } from '../../engine/shapes.js';

const FUR = '#d9ae76';
const PALE = '#fbead0';
const MASK = '#5b4334';
const SIZE = 1.12;

export function meerkatModel() {
  const model = new THREE.Group();
  const body = group(
    softBody(
      'meerkatBody',
      [
        {
          e: [
            [0, 0.12, 0],
            [0.068, 0.1, 0.07],
          ],
        },
        { c: [[0, 0.14, 0], [0, 0.32, 0.005], 0.058, 0.042] },
        {
          e: [
            [0.05, 0.05, 0.03],
            [0.034, 0.05, 0.06],
          ],
        },
        {
          e: [
            [-0.05, 0.05, 0.03],
            [0.034, 0.05, 0.06],
          ],
        },
      ],
      (point, normal) => {
        const stripe = Math.sin(point.y * 95) > 0.3 && normal.z < -0.2 && point.y > 0.1 ? 0.3 : 0;
        return stripe ? [FUR, MASK, stripe] : [FUR, PALE, smoothstep(0.1, 0.7, normal.z)];
      },
      { h: 0.013, k: 0.02, f: 0.009 },
    ),
  );
  const head = new THREE.Group();
  head.position.set(0, 0.375, 0.012);
  head.add(
    softBody(
      'meerkatHead',
      [
        {
          e: [
            [0, 0.01, 0],
            [0.058, 0.052, 0.06],
          ],
        },
        { c: [[0, -0.005, 0.04], [0, -0.014, 0.085], 0.03, 0.016] },
      ],
      (point) => {
        const mask = smoothstep(
          0.029,
          0.018,
          Math.hypot(Math.abs(point.x) - 0.036, point.y - 0.014, point.z - 0.042),
        );
        return mask > 0.05 ? [PALE, MASK, mask] : [FUR, PALE, smoothstep(0.02, 0.05, point.z)];
      },
      { h: 0.01, k: 0.014, f: 0.006 },
    ),
    sphere(0.011, matte('#33241d'), 0, -0.01, 0.101, 1.1, 0.9, 0.8, 10),
  );
  bigEye(head, 0.0135, 0.034, 0.016, 0.046, { t: 0.55 });
  const ears = softEar(head, 'meerkat', 0.052, 0.012, -0.012, 0.026, 0.017, MASK, '#8a6a55', 1.35, 0);
  body.add(head);
  for (const side of [-1, 1]) {
    const arm = cylinder(0.014, 0.011, 0.12, matte(FUR), side * 0.033, 0.215, 0.046, 10);
    arm.rotation.set(-0.5, 0, side * -0.18);
    body.add(arm, sphere(0.015, matte(MASK), side * 0.022, 0.162, 0.075, 1, 1, 0.8, 8));
  }
  const tail = cylinder(0.014, 0.007, 0.22, matte(FUR), 0, 0.02, -0.14, 8);
  tail.rotation.x = Math.PI / 2 + 0.1;
  model.add(
    body,
    tail,
    ...[-1, 1].map((s) => sphere(0.022, matte(FUR), s * 0.045, 0.012, 0.075, 1, 0.55, 1.8, 10)),
  );
  Object.assign(model.userData, { bob: body, head, ears });
  model.scale.setScalar(SIZE);
  return model;
}
