/** Giraffes, big and small. */
import * as THREE from 'three';
import { randomBetween, smoothstep } from '../../core/helpers.js';
import { bigEye, createLegs, softBody, softEar } from '../soft-body.js';
import { patchCoat } from './coat-patterns.js';
import { matte } from '../../engine/materials.js';
import { cylinder, group, sphere } from '../../engine/shapes.js';

const CREAM = '#f8e6bd';
const PATCH = '#c98442';
const NOSE = '#a87a5a';
const HOOF = '#5a4030';
const PATCH_SIZE = 0.15;
const SEAM_WIDTH = 0.2;
const SIZE = { adult: 1.95, baby: 1.12 };

const coat = (point) => [CREAM, PATCH, smoothstep(0.45, 0.8, patchCoat(point, PATCH_SIZE, SEAM_WIDTH))];

function giraffeHead() {
  const head = new THREE.Group();
  head.add(
    softBody(
      'giraffeHead',
      [
        {
          e: [
            [0, 0.03, 0.02],
            [0.075, 0.075, 0.085],
          ],
        },
        { c: [[0, 0.015, 0.06], [0, -0.045, 0.205], 0.056, 0.047] },
        {
          e: [
            [0, -0.05, 0.215],
            [0.053, 0.042, 0.045],
          ],
        },
      ],
      (point) => [CREAM, NOSE, smoothstep(0.17, 0.23, point.z) * 0.75],
      { h: 0.014, k: 0.025, f: 0.005 },
    ),
  );
  for (const side of [-1, 1]) {
    const horn = cylinder(0.011, 0.015, 0.1, matte(CREAM), side * 0.032, 0.13, -0.01, 10);
    horn.rotation.z = side * -0.16;
    head.add(
      horn,
      sphere(0.021, matte('#6a4630'), side * 0.04, 0.182, -0.01),
      sphere(0.008, matte('#6a4630'), side * 0.021, -0.035, 0.257, 1, 1.4, 0.5, 8),
    );
  }
  bigEye(head, 0.024, 0.066, 0.035, 0.07, { iris: '#4a2c18', lash: true, t: 0.95 });
  const ears = softEar(head, 'giraffe', 0.055, 0.075, -0.03, 0.12, 0.036, CREAM, '#f6cdb8', 1.45, -0.2, {
    ry: 0.3,
  });
  return { head, ears };
}

export function giraffeModel(isBaby) {
  const model = new THREE.Group();
  const body = new THREE.Group();
  body.add(
    softBody(
      'giraffeBody',
      [
        {
          e: [
            [0, 0.92, -0.02],
            [0.16, 0.165, 0.28],
          ],
        },
        {
          e: [
            [0, 0.97, 0.17],
            [0.145, 0.18, 0.14],
          ],
        },
        {
          e: [
            [0, 0.88, -0.2],
            [0.15, 0.15, 0.13],
          ],
        },
        { c: [[0, 1.0, 0.18], [0, 1.1, 0.25], 0.13, 0.1] },
      ],
      coat,
      { h: 0.024, k: 0.05, f: 0.007 },
    ),
  );
  const neck = new THREE.Group();
  neck.position.set(0, 1.06, 0.22);
  const mane = matte('#a8683b');
  neck.add(
    softBody(
      'giraffeNeck',
      [
        { c: [[0, -0.02, 0], [0, 0.66, 0.17], 0.098, 0.052] },
        {
          e: [
            [0, 0, -0.01],
            [0.105, 0.12, 0.11],
          ],
        },
      ],
      coat,
      { h: 0.02, k: 0.035, f: 0.006 },
    ),
  );
  for (let i = 0; i < 12; i++) {
    const along = i / 11;
    neck.add(sphere(0.026, mane, 0, 0.06 + along * 0.6, -0.085 + along * 0.21, 0.45, 1.5, 0.9, 8));
  }
  const { head, ears } = giraffeHead();
  head.position.set(0, 0.69, 0.18);
  neck.add(head);
  const tail = group(
    cylinder(0.012, 0.008, 0.32, matte(CREAM), 0, -0.16, 0, 8),
    sphere(0.028, mane, 0, -0.34, 0, 0.8, 1.7, 0.8, 10),
  );
  tail.position.set(0, 0.95, -0.33);
  body.add(neck, tail);
  model.add(body);
  createLegs(model, 'giraffe', [0.085, 0.17], [0.085, -0.2], {
    h: 0.86,
    r: 0.033,
    c: CREAM,
    c2: '#fdf3da',
    kn: 0.48,
    th: 1.9,
    bz: -0.03,
    hoof: HOOF,
    f: 0.006,
  });
  Object.assign(model.userData, {
    bob: body,
    big: 1,
    head: neck,
    hd: head,
    hk: 0.7,
    tail2: tail,
    ears,
    legs: model.userData.walk4,
    sd: randomBetween(6),
  });
  model.scale.setScalar(isBaby ? SIZE.baby : SIZE.adult);
  return model;
}
