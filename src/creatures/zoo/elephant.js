/** Elephants, with a trunk that curls. */
import * as THREE from 'three';
import { randomBetween, smoothstep } from '../../core/helpers.js';
import { bigEye, createLegs, softBody } from '../soft-body.js';
import { matte } from '../../engine/materials.js';
import { cylinder, group, sphere } from '../../engine/shapes.js';

const SKIN = '#a3adbd';
const SHADE = '#8b95a8';
const BLUSH = '#eebcb9';
const SKIN_FUZZ = 0.003;
const TRUNK = { links: 7, linkLength: 0.082, thick: 0.07, thin: 0.034 };
const SIZE = { adult: 1.65, baby: 0.88 };

function trunkModel() {
  const links = [];
  const root = new THREE.Group();
  let parent = root;
  for (let i = 0; i < TRUNK.links; i++) {
    const from = TRUNK.thick + ((TRUNK.thin - TRUNK.thick) * i) / TRUNK.links;
    const to = TRUNK.thick + ((TRUNK.thin - TRUNK.thick) * (i + 1)) / TRUNK.links;
    const link = new THREE.Group();
    link.add(
      softBody('elephantTrunk' + i, [{ c: [[0, 0, 0], [0, -TRUNK.linkLength, 0], from, to] }], () => SKIN, {
        h: 0.02,
        k: 0.02,
        f: SKIN_FUZZ,
      }),
    );
    if (i) link.position.y = -TRUNK.linkLength;
    parent.add(link);
    links.push(link);
    parent = link;
  }
  parent.add(sphere(0.026, matte(BLUSH), 0, -TRUNK.linkLength - 0.018, 0.004, 1, 0.5, 1, 12));
  return { root, links };
}

function flapEar(side) {
  const ear = new THREE.Group();
  ear.add(
    softBody(
      'elephantEar' + side,
      [
        {
          e: [
            [side * 0.17, 0.02, 0],
            [0.17, 0.19, 0.03],
          ],
        },
        {
          e: [
            [side * 0.13, -0.12, 0],
            [0.1, 0.12, 0.028],
          ],
        },
      ],
      (point, normal) => [
        SKIN,
        BLUSH,
        smoothstep(0.2, 0.7, normal.z) * smoothstep(0.02, 0.1, side * point.x),
      ],
      { h: 0.02, k: 0.03, f: SKIN_FUZZ },
    ),
  );
  ear.position.set(side * 0.15, 0.07, -0.03);
  ear.rotation.y = side * -0.5;
  return ear;
}

/** Bends the trunk. 0 hangs straight, positive curls forward and up. */
export function curlTrunk(elephant, curl, sway = 0) {
  elephant.userData.trunk.forEach((link, i) => {
    link.rotation.x = -curl * (i ? 0.42 : 0.2);
    link.rotation.z = sway * (i / TRUNK.links);
  });
}

export function elephantModel(isBaby) {
  const model = new THREE.Group();
  const body = new THREE.Group();
  body.add(
    softBody(
      'elephantBody',
      [
        {
          e: [
            [0, 0.68, -0.05],
            [0.29, 0.28, 0.4],
          ],
        },
        {
          e: [
            [0, 0.72, 0.16],
            [0.25, 0.26, 0.2],
          ],
        },
        {
          e: [
            [0, 0.66, -0.26],
            [0.26, 0.26, 0.19],
          ],
        },
      ],
      (point, normal) => [SKIN, SHADE, smoothstep(-0.1, -0.9, normal.y) * 0.7],
      { h: 0.034, k: 0.06, f: SKIN_FUZZ },
    ),
  );
  const head = new THREE.Group();
  head.position.set(0, 0.85, 0.34);
  head.add(
    softBody(
      'elephantHead',
      [
        {
          e: [
            [0, 0.05, 0.06],
            [0.185, 0.19, 0.17],
          ],
        },
        {
          e: [
            [0, 0.13, 0.05],
            [0.14, 0.12, 0.12],
          ],
        },
        {
          e: [
            [0, -0.05, 0.14],
            [0.115, 0.12, 0.1],
          ],
        },
      ],
      (point) => [
        SKIN,
        BLUSH,
        0.5 * smoothstep(0.06, 0.025, Math.hypot(Math.abs(point.x) - 0.13, point.y + 0.03, point.z - 0.17)),
      ],
      { h: 0.026, k: 0.04, f: SKIN_FUZZ },
    ),
  );
  const { root, links } = trunkModel();
  root.position.set(0, -0.03, 0.225);
  root.rotation.x = -0.24;
  const ears = [flapEar(-1), flapEar(1)];
  head.add(root, ...ears);
  bigEye(head, 0.029, 0.13, 0.06, 0.18, { iris: '#54341f', lash: true, t: 0.8 });
  if (!isBaby) {
    for (const side of [-1, 1]) {
      const tusk = cylinder(0.021, 0.007, 0.16, matte('#fff6e2'), side * 0.095, -0.11, 0.25, 12);
      tusk.rotation.x = -1.15;
      head.add(tusk);
    }
  } else {
    for (let i = 0; i < 5; i++)
      head.add(sphere(0.016, matte('#6d6a72'), (i - 2) * 0.02, 0.25, 0.05, 0.4, 1.8, 0.4, 6));
  }
  const tail = group(
    cylinder(0.02, 0.01, 0.32, matte(SKIN), 0, -0.16, 0, 8),
    sphere(0.028, matte('#5d5a63'), 0, -0.33, 0, 0.8, 1.6, 0.8, 8),
  );
  tail.position.set(0, 0.74, -0.44);
  body.add(head, tail);
  model.add(body);
  createLegs(model, 'elephant', [0.15, 0.17], [0.15, -0.24], {
    h: 0.5,
    r: 0.085,
    c: SKIN,
    c2: SHADE,
    kn: 0.5,
    th: 1.35,
    bz: 0,
    f: SKIN_FUZZ,
    f2: SKIN_FUZZ,
    hoof: '#b9c1cd',
    split: 0,
  });
  Object.assign(model.userData, {
    bob: body,
    big: 1,
    head,
    tail2: tail,
    trunk: links,
    flaps: ears,
    legs: model.userData.walk4,
    sd: randomBetween(6),
  });
  curlTrunk(model, 0.25);
  model.scale.setScalar(isBaby ? SIZE.baby : SIZE.adult);
  return model;
}
