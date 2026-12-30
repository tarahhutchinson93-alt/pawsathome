/** Flamingos, usually on one leg. */
import * as THREE from 'three';
import { randomBetween, smoothstep, vec3 } from '../../core/helpers.js';
import { bigEye, softBody } from '../soft-body.js';
import { matte } from '../../engine/materials.js';
import { cylinder, group, sphere } from '../../engine/shapes.js';

const PINK = '#f79aa8';
const DEEP = '#ee6f86';
const LEG = '#ee8a92';
const LEG_LENGTH = 0.46;
const HALF_TILT = 1.25;
const SIZE = 1.15;

function longLeg(side) {
  const leg = group(
    cylinder(0.011, 0.011, LEG_LENGTH, matte(LEG), 0, -LEG_LENGTH / 2, 0, 8),
    sphere(0.017, matte(LEG), 0, -LEG_LENGTH / 2, 0, 1, 1, 1, 8),
    sphere(0.03, matte(LEG), 0, -LEG_LENGTH + 0.008, 0.022, 1, 0.25, 1.4, 10),
  );
  leg.position.set(side * 0.035, LEG_LENGTH, 0);
  return leg;
}

export function flamingoModel() {
  const model = new THREE.Group();
  const body = group(
    softBody(
      'flamingoBody',
      [
        {
          e: [
            [0, 0.54, -0.02],
            [0.095, 0.095, 0.15],
          ],
        },
        { c: [[0, 0.57, -0.12], [0, 0.55, -0.23], 0.055, 0.018] },
      ],
      (point, normal) => [
        PINK,
        DEEP,
        smoothstep(0.1, 0.8, Math.abs(normal.x)) * smoothstep(0.05, -0.1, point.z),
      ],
      { h: 0.018, k: 0.025, f: 0.016 },
    ),
  );
  const neck = new THREE.Group();
  neck.position.set(0, 0.56, 0.1);
  const curve = new THREE.CatmullRomCurve3(
    [
      [0, 0, -0.03],
      [0, 0.06, 0.07],
      [0, 0.18, 0.05],
      [0, 0.3, -0.02],
      [0, 0.41, 0.03],
    ].map((point) => vec3(...point)),
  );
  neck.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.024, 12), matte(PINK)));
  const head = group(
    softBody(
      'flamingoHead',
      [
        {
          e: [
            [0, 0, 0.01],
            [0.038, 0.038, 0.05],
          ],
        },
      ],
      () => PINK,
      {
        h: 0.011,
        k: 0.012,
        f: 0.007,
      },
    ),
  );
  const beak = group(
    cylinder(0.021, 0.015, 0.06, matte('#fff1ea'), 0, -0.008, 0.07, 12),
    cylinder(0.016, 0.004, 0.055, matte('#33292c'), 0, -0.038, 0.098, 12),
  );
  beak.children[0].rotation.x = -HALF_TILT;
  beak.children[1].rotation.x = -0.35;
  head.add(beak);
  bigEye(head, 0.0095, 0.03, 0.012, 0.024, { t: 1.1, iris: '#f2c33c' });
  head.position.set(0, 0.42, 0.04);
  neck.add(head);
  body.add(neck);
  const legs = [longLeg(-1), longLeg(1)];
  model.add(body, ...legs);
  legs[1].children[0].scale.y = 0.5;
  legs[1].children[0].position.y = -LEG_LENGTH / 4;
  legs[1].children[1].position.y = -LEG_LENGTH / 2;
  legs[1].children[2].visible = false;
  const shin = cylinder(0.01, 0.01, LEG_LENGTH / 2.4, matte(LEG), 0, -LEG_LENGTH / 2 + 0.02, -0.09, 8);
  shin.rotation.x = 1.2;
  legs[1].add(shin);
  legs[1].rotation.x = -0.15;
  Object.assign(model.userData, { bob: body, head: neck, standingLegs: legs, sd: randomBetween(6) });
  model.scale.setScalar(SIZE);
  return model;
}
