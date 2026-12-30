/** Capybaras, friends to everybody. */
import * as THREE from 'three';
import { randomBetween, smoothstep } from '../../core/helpers.js';
import { bigEye, createLegs, softBody, softEar } from '../soft-body.js';
import { matte } from '../../engine/materials.js';
import { group, sphere } from '../../engine/shapes.js';
import { fabric } from '../../engine/surface-materials.js';

const FUR = '#b07c4c';
const DUSK = '#8a5c38';
const SIZE = { adult: 1.35, baby: 0.72 };

const orange = () =>
  group(
    sphere(0.042, fabric('#f3953a'), 0, 0.035, 0, 1, 0.9, 1, 16),
    sphere(0.014, fabric('#6fa653'), 0.012, 0.076, 0, 1.6, 0.4, 0.8, 8),
  );

export function capybaraModel(isBaby, hasOrange) {
  const model = new THREE.Group();
  const body = new THREE.Group();
  body.add(
    softBody(
      'capybaraBody',
      [
        {
          e: [
            [0, 0.27, -0.03],
            [0.145, 0.14, 0.24],
          ],
        },
        {
          e: [
            [0, 0.27, -0.17],
            [0.14, 0.135, 0.12],
          ],
        },
        {
          e: [
            [0, 0.29, 0.13],
            [0.115, 0.12, 0.12],
          ],
        },
        { c: [[0, 0.31, 0.16], [0, 0.37, 0.24], 0.1, 0.085] },
      ],
      (point, normal) => [FUR, DUSK, smoothstep(0.5, 1, normal.y) * 0.6],
      { h: 0.021, k: 0.035, f: 0.016 },
    ),
  );
  const head = new THREE.Group();
  head.position.set(0, 0.4, 0.25);
  head.add(
    softBody(
      'capybaraHead',
      [
        {
          e: [
            [0, 0.01, 0.02],
            [0.078, 0.075, 0.085],
          ],
        },
        { c: [[0, -0.005, 0.07], [0, -0.022, 0.155], 0.066, 0.058] },
        {
          e: [
            [0, -0.02, 0.17],
            [0.058, 0.056, 0.04],
          ],
        },
      ],
      (point) => [FUR, DUSK, smoothstep(0.14, 0.2, point.z) * 0.8],
      { h: 0.015, k: 0.025, f: 0.01 },
    ),
  );
  for (const side of [-1, 1]) {
    head.add(sphere(0.009, matte('#3a2820'), side * 0.02, -0.004, 0.21, 1, 1.2, 0.5, 8));
  }
  bigEye(head, 0.0155, 0.064, 0.038, 0.07, { t: 0.95 });
  const ears = softEar(head, 'capybara', 0.05, 0.065, -0.02, 0.036, 0.022, DUSK, '#caa07f', 0.7, -0.2);
  if (hasOrange) {
    const fruit = orange();
    fruit.position.set(0, 0.08, 0.02);
    head.add(fruit);
  }
  body.add(head);
  model.add(body);
  createLegs(model, 'capybara', [0.085, 0.12], [0.09, -0.17], {
    h: 0.17,
    r: 0.036,
    c: DUSK,
    c2: DUSK,
    kn: 0.45,
    th: 1.3,
    bz: -0.01,
    f2: 0.004,
    hoof: '#54392a',
    split: 0,
  });
  Object.assign(model.userData, {
    bob: body,
    big: 1,
    head,
    ears,
    legs: model.userData.walk4,
    sd: randomBetween(6),
  });
  model.scale.setScalar(isBaby ? SIZE.baby : SIZE.adult);
  return model;
}
