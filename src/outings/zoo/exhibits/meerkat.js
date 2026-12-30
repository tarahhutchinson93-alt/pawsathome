/** Meerkats popping out of a sandy mound. */
import * as THREE from 'three';
import { ZOO_X } from '../../../config/zoo.js';
import { ease, lerp, randomBetween } from '../../../core/helpers.js';
import { TAU } from '../../../core/units.js';
import { meerkatModel } from '../../../creatures/zoo/meerkat.js';
import { swing } from '../../../engine/idle-motion.js';
import { matte } from '../../../engine/materials.js';
import { placeAt } from '../../../engine/renderer.js';
import { group, sphere } from '../../../engine/shapes.js';
import { fabric } from '../../../engine/surface-materials.js';
import { ROCK_COLORS } from '../../countryside.js';

/** Left, middle and right burrow. */
export const BURROWS = [-1.15, 0, 1.15].map((offset) => [ZOO_X.meerkat + offset, -4.85]);
const HIDING_DEPTH = 0.62;

const burrow = () => {
  const rim = group();
  const sand = fabric('#d9b47a');
  for (let i = 0; i < 11; i++) {
    const turn = (i / 11) * TAU;
    rim.add(sphere(0.1, sand, Math.cos(turn) * 0.24, 0.02, Math.sin(turn) * 0.19, 1.2, 0.75, 1, 10));
  }
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), matte('#4a3322'));
  hole.rotation.x = -Math.PI / 2;
  hole.position.y = 0.02;
  hole.scale.y = 0.8;
  rim.add(hole);
  return rim;
};

export const meerkatExhibit = {
  key: 'meerkat',
  name: 'Meerkats',
  x: ZOO_X.meerkat,
  width: 4.2,
  ground: '#e6c88e',
  fenceHeight: 0.36,
  obstacles: [],
  build({ g, add }) {
    const sand = fabric('#dcb97f');
    for (const [x, z, size] of [
      [-0.7, -6.7, 0.8],
      [0.8, -6.9, 0.95],
      [0.1, -7.4, 1.1],
    ])
      g.add(sphere(size, sand, ZOO_X.meerkat + x, 0, z, 1.4, 0.55, 0.9, 20));
    placeAt(g, ROCK_COLORS(0.34, '#b9a184', 0.8), ZOO_X.meerkat - 1.75, 0.05, -5.6, 1);
    BURROWS.forEach(([x, z]) => placeAt(g, burrow(), x, 0, z));
    const lookouts = BURROWS.map(([x, z]) => add('meerkat', meerkatModel(), x, z, 0));
    const sentry = add('meerkat', meerkatModel(), ZOO_X.meerkat + 0.1, -7.35, 0);
    sentry.o.position.y = 0.58;
    return { lookouts, sentry, up: [0, 0, 0], isUp: [false, false, false], isPlaying: false, nextPop: 1 };
  },
  update(state, dt) {
    if (!state.isPlaying && (state.nextPop -= dt) < 0) {
      state.nextPop = randomBetween(2.4, 0.9);
      const which = Math.floor(Math.random() * BURROWS.length);
      state.isUp[which] = !state.isUp[which];
    }
    state.lookouts.forEach(({ o }, i) => {
      state.up[i] = lerp(state.up[i], state.isUp[i] ? 1 : 0, ease(11, dt));
      o.position.y = -HIDING_DEPTH * (1 - state.up[i]);
      o.visible = state.up[i] > 0.04;
    });
    [...state.lookouts, state.sentry].forEach(({ o }, i) => {
      const glance = Math.sign(swing(0.9, 1, i * 1.9)) * 0.75;
      o.userData.head.rotation.y = lerp(
        o.userData.head.rotation.y,
        state.isPlaying ? 0 : glance,
        ease(9, dt),
      );
    });
  },
};
