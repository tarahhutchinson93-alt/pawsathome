/** Giraffes under an umbrella tree, with a platform to reach them from. */
import { ZOO_X } from '../../../config/zoo.js';
import { ease, lerp, vec3 } from '../../../core/helpers.js';
import { giraffeModel } from '../../../creatures/zoo/giraffe.js';
import { swing } from '../../../engine/idle-motion.js';
import { placeAt } from '../../../engine/renderer.js';
import { cylinder, group, roundedBox, sphere } from '../../../engine/shapes.js';
import { fabric, wood } from '../../../engine/surface-materials.js';

export const PLATFORM = { x: ZOO_X.giraffe + 0.3, z: -2.85, width: 1.3, depth: 0.9, height: 0.8 };
/** How far the neck leans forward when a giraffe bends down to the platform. */
export const GIRAFFE_REACH = 1.72;

const acacia = () => {
  const bark = wood('#8a6242');
  const leaves = fabric('#86a653');
  const tree = group(
    cylinder(0.09, 0.15, 2.7, bark, 0, 1.35, 0, 12),
    sphere(1.25, leaves, 0, 3.05, 0, 1.25, 0.28, 0.9, 20),
    sphere(0.8, leaves, -0.9, 2.75, 0.2, 1.2, 0.26, 0.9, 16),
    sphere(0.75, leaves, 0.95, 2.82, -0.1, 1.2, 0.26, 0.9, 16),
  );
  tree.children[0].rotation.z = 0.08;
  return tree;
};

function feedingPlatform() {
  const deck = wood('#c08a52');
  const { width, depth, height } = PLATFORM;
  const platform = group(roundedBox(width, 0.08, depth, 0.02, deck, 0, height - 0.04, 0));
  for (const x of [-width / 2 + 0.07, width / 2 - 0.07]) {
    for (const z of [-depth / 2 + 0.07, depth / 2 - 0.07])
      platform.add(cylinder(0.05, 0.05, height, deck, x, height / 2, z, 10));
  }
  for (const [step, y] of [0.2, 0.4, 0.6].entries())
    platform.add(roundedBox(0.34, 0.06, 0.6, 0.02, deck, -width / 2 - 0.72 + step * 0.24, y, 0.05));
  return platform;
}

export const giraffeExhibit = {
  key: 'giraffe',
  name: 'Giraffes',
  x: ZOO_X.giraffe,
  width: 5.2,
  ground: '#dfc78f',
  obstacles: [
    [PLATFORM.x, PLATFORM.z, 0, PLATFORM.width, PLATFORM.depth],
    [PLATFORM.x - 1.15, PLATFORM.z, 0, 0.9, 0.7],
  ],
  build({ g, add }) {
    placeAt(g, acacia(), ZOO_X.giraffe - 2.1, 0, -7.6, 0.3);
    placeAt(g, acacia(), ZOO_X.giraffe + 2.6, 0, -9, 1.4);
    placeAt(g, feedingPlatform(), PLATFORM.x, 0, PLATFORM.z);
    return {
      adult: add('giraffe', giraffeModel(), ZOO_X.giraffe + 0.3, -5.55, 0),
      baby: add('giraffe', giraffeModel(true), ZOO_X.giraffe - 1.45, -5.3, 0.5),
      reach: 0,
      isFeeding: false,
    };
  },
  update(state, dt) {
    state.reach = lerp(state.reach, state.isFeeding ? GIRAFFE_REACH : 0, ease(2.4, dt));
    for (const [i, { o }] of [state.adult, state.baby].entries()) {
      const { head, tail2 } = o.userData;
      const sway = swing(0.5, 1, i * 2);
      head.rotation.x = (i ? 0 : state.reach) + 0.05 + sway * 0.05;
      head.rotation.y = (i || !state.isFeeding ? 0.35 : 0.04) * swing(0.32, 1, i);
      tail2.rotation.z = swing(2.2, 0.3, i);
    }
  },
};

export const giraffeMouth = (state) => state.adult.o.userData.hd.localToWorld(vec3(0, -0.06, 0.26));
