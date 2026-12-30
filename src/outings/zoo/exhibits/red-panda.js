/** Red pandas on a climbing frame of logs. */
import { ZOO_X } from '../../../config/zoo.js';
import { ease, lerp } from '../../../core/helpers.js';
import { HALF_PI } from '../../../core/units.js';
import { redPandaModel } from '../../../creatures/zoo/red-panda.js';
import { swing } from '../../../engine/idle-motion.js';
import { placeAt, treePalette } from '../../../engine/renderer.js';
import { cylinder, group, roundedBox, sphere } from '../../../engine/shapes.js';
import { fabric, wood } from '../../../engine/surface-materials.js';
import { leafTree } from '../../destinations.js';

const DECK_TOP = 0.86;
/** High enough to be seen over a parked train. */
const LOG_LIFT = 0.62;
const LOG_TOP = 0.42 + LOG_LIFT;

/** How a red panda holds itself in each pose: body pitch, body roll, extra height, head pitch. */
const PANDA_POSES = {
  rest: { pitch: 0, roll: 0, rise: 0, nod: 0 },
  tall: { pitch: -1.2, roll: 0, rise: 0.1, nod: 1.05 },
  roll: { pitch: 0, roll: 2.7, rise: 0.27, nod: -0.2 },
  bow: { pitch: 0.38, roll: 0, rise: 0.02, nod: -0.35 },
};
export const PANDA_POSE_KEYS = ['tall', 'roll', 'bow'];

const bamboo = () => {
  const clump = group();
  for (let i = 0; i < 7; i++) {
    const height = 1.7 + (i % 3) * 0.4;
    const x = (i % 4) * 0.13;
    const z = (i % 2) * 0.16;
    clump.add(cylinder(0.022, 0.026, height, fabric('#8db75c'), x, height / 2, z, 8));
    for (let leaf = 0; leaf < 4; leaf++) {
      const blade = sphere(0.1, fabric('#79a74f'), x + 0.09, height - leaf * 0.24, z, 1.6, 0.16, 0.42, 8);
      blade.rotation.set(0, leaf * 1.7, -0.45);
      clump.add(blade);
    }
  }
  return clump;
};

export const redPandaExhibit = {
  key: 'redPanda',
  name: 'Red pandas',
  x: ZOO_X.redPanda,
  width: 4.4,
  ground: '#a9b76c',
  obstacles: [],
  build({ g, add }) {
    const timber = wood('#a87546');
    const log = cylinder(0.19, 0.21, 2.1, wood('#8a6242'), 0, 0.23, 0, 16);
    log.rotation.z = HALF_PI;
    const stand = group(log);
    for (const x of [-0.7, 0.7])
      for (const lean of [-1, 1]) {
        const prop = cylinder(0.045, 0.055, LOG_LIFT + 0.2, timber, x, -LOG_LIFT / 2 + 0.08, lean * 0.15, 10);
        prop.rotation.x = lean * -0.3;
        stand.add(prop);
      }
    placeAt(g, stand, ZOO_X.redPanda - 0.6, LOG_LIFT, -5);
    const deck = group(roundedBox(1.7, 0.09, 0.95, 0.03, timber, 0, DECK_TOP - 0.045, 0));
    for (const x of [-0.72, 0.72])
      for (const z of [-0.36, 0.36]) deck.add(cylinder(0.05, 0.06, DECK_TOP, timber, x, DECK_TOP / 2, z, 10));
    const ramp = roundedBox(1.3, 0.07, 0.34, 0.02, timber, -1.32, 0.42, 0.1);
    ramp.rotation.z = 0.62;
    deck.add(ramp);
    placeAt(g, deck, ZOO_X.redPanda + 1, 0, -6);
    placeAt(g, leafTree(0.95, treePalette()), ZOO_X.redPanda - 1.7, 0, -7.4, 1);
    for (const x of [-2, 0.2, 2]) placeAt(g, bamboo(), ZOO_X.redPanda + x, 0, -7.9 + (x % 1), x);
    const model = add('redPanda', redPandaModel(), ZOO_X.redPanda - 0.6, -5, 0.15);
    model.o.position.y = LOG_TOP;
    const napper = add('redPanda', redPandaModel(), ZOO_X.redPanda + 1, -5.95, -0.9);
    napper.o.position.y = DECK_TOP;
    return { model, napper, poseKey: 'rest', pose: { ...PANDA_POSES.rest } };
  },
  update(state, dt) {
    const goal = PANDA_POSES[state.poseKey];
    for (const part in goal) state.pose[part] = lerp(state.pose[part], goal[part], ease(6, dt));
    const { pitch, roll, rise, nod } = state.pose;
    const { o } = state.model;
    o.rotation.x = pitch;
    o.rotation.z = roll;
    o.position.y = LOG_TOP + rise;
    o.userData.head.rotation.x = nod + swing(0.8, 0.05);
    o.userData.head.rotation.y = swing(0.5, 0.35) * (state.poseKey === 'rest' ? 1 : 0.2);
    state.napper.o.userData.bob.position.y = -0.09 + swing(1.2, 0.004);
    state.napper.o.userData.head.rotation.x = 0.35;
    for (const { userData } of [o, state.napper.o]) {
      userData.curl.forEach((link, i) => {
        link.rotation.x = 0.1 - i * 0.05;
        link.rotation.y = swing(0.9, 0.16, -i * 0.4);
      });
    }
  },
};
