/** Penguins. */
import * as THREE from 'three';
import { smoothstep } from '../../core/helpers.js';
import { bigEye, softBody } from '../soft-body.js';
import { matte } from '../../engine/materials.js';
import { group, sphere } from '../../engine/shapes.js';
import { coneModel } from '../../wardrobe/hats.js';

const LOOKS = {
  adult: { back: '#3a4354', front: '#fffaf0', cheek: '#f6b545', size: 1.12 },
  chick: { back: '#a9b0bb', front: '#f3f1ea', cheek: '#dfe2e6', size: 0.74 },
};

function flipper(side, back) {
  const arm = group(
    softBody(
      'penguinArm' + back,
      [
        {
          e: [
            [0, -0.11, 0],
            [0.022, 0.125, 0.05],
          ],
        },
      ],
      () => back,
      {
        h: 0.014,
        k: 0.015,
        f: 0.006,
      },
    ),
  );
  arm.position.set(side * 0.128, 0.36, 0.01);
  arm.rotation.z = side * 0.22;
  return arm;
}

export function penguinModel(isChick) {
  const kind = isChick ? 'chick' : 'adult';
  const { back, front, cheek, size } = LOOKS[kind];
  const model = new THREE.Group();
  const body = group(
    softBody(
      'penguin' + kind,
      [
        {
          e: [
            [0, 0.22, 0],
            [0.135, 0.19, 0.125],
          ],
        },
        {
          e: [
            [0, 0.33, 0.005],
            [0.105, 0.13, 0.1],
          ],
        },
        {
          e: [
            [0, 0.49, 0.015],
            [0.095, 0.092, 0.092],
          ],
        },
        { c: [[0, 0.09, -0.08], [0, 0.03, -0.17], 0.05, 0.02] },
      ],
      (point, normal) => {
        const isFace = smoothstep(0.4, 0.44, point.y);
        const chest = smoothstep(0.0, 0.35, normal.z) * smoothstep(0.125, 0.1, Math.abs(point.x));
        const patch = smoothstep(
          0.058,
          0.045,
          Math.hypot(Math.abs(point.x) - 0.075, point.y - 0.47, point.z - 0.06),
        );
        if (isFace > 0.5) return [back, isChick ? front : cheek, patch];
        return [back, front, chest];
      },
      { h: 0.016, k: 0.03, f: isChick ? 0.024 : 0.007, wool: isChick ? 1 : 0 },
    ),
  );
  const beak = coneModel(0.026, 0.085, matte('#ef8f3a'), 0, 0.475, 0.135, 12);
  beak.rotation.x = Math.PI / 2;
  const flippers = [flipper(-1, back), flipper(1, back)];
  body.add(beak, ...flippers);
  const face = new THREE.Group();
  face.add(
    ...[-1, 1].map((side) => sphere(0.02, matte('#ffffff'), side * 0.05, 0.508, 0.088, 1, 1, 0.5, 12)),
  );
  bigEye(body, 0.0165, 0.05, 0.51, 0.088, { t: 0.5, dp: 0 });
  const feet = [-1, 1].map((side) => {
    const foot = sphere(0.045, matte('#ef8f3a'), side * 0.06, 0.018, 0.045, 1, 0.4, 1.6, 12);
    model.add(foot);
    return foot;
  });
  model.add(body);
  Object.assign(model.userData, { bob: body, flippers, feet });
  model.scale.setScalar(size);
  return model;
}
