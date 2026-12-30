/** A lion on a warm rock, across a little moat. */
import * as THREE from 'three';
import { ZOO_X } from '../../../config/zoo.js';
import { ease, lerp, randomBetween } from '../../../core/helpers.js';
import { lionModel } from '../../../creatures/zoo/lion.js';
import { swing } from '../../../engine/idle-motion.js';
import { placeAt } from '../../../engine/renderer.js';
import { group } from '../../../engine/shapes.js';
import { ROCK_COLORS } from '../../countryside.js';
import { waterPatch } from '../../scenery-kit.js';

const ROCK_TOP = 0.62;

export const lionExhibit = {
  key: 'lion',
  name: 'Lion',
  x: ZOO_X.lion,
  width: 4.4,
  ground: '#d9bd7e',
  obstacles: [],
  build({ g, add }) {
    g.add(waterPatch(ZOO_X.lion, -4.75, 4, 0.55, '#69b3c4'));
    const slab = new THREE.Mesh(
      new THREE.CylinderGeometry(1.25, 1.5, ROCK_TOP, 9),
      ROCK_COLORS(0.1).material,
    );
    slab.position.y = ROCK_TOP / 2;
    slab.scale.z = 0.8;
    placeAt(
      g,
      group(slab, ROCK_COLORS(0.62, '#b9a184', 0.7), ROCK_COLORS(0.45, '#c4ae92', 0.8)),
      ZOO_X.lion,
      0,
      -6.35,
    );
    g.children.at(-1).children[1].position.set(-1.35, 0.15, 0.3);
    g.children.at(-1).children[2].position.set(1.3, 0.12, 0.45);
    for (const [x, z, size] of [
      [-1.5, -8, 1],
      [0.4, -8.5, 1.3],
      [1.9, -7.9, 0.8],
    ])
      placeAt(g, ROCK_COLORS(size, '#b09a80', 0.95), ZOO_X.lion + x, 0.2, z, x);
    const lion = add('lion', lionModel(), ZOO_X.lion - 0.1, -6.35, 0.25);
    lion.o.position.y = ROCK_TOP;
    return { lion, jaw: 0, jawGoal: 0, lift: 0, liftGoal: 0, yawnIn: randomBetween(12, 5) };
  },
  update(state, dt) {
    const { head, jaw, tailLinks, bob } = state.lion.o.userData;
    state.yawnIn -= dt;
    const isYawning = state.yawnIn < 0;
    if (state.yawnIn < -2) state.yawnIn = randomBetween(18, 8);
    state.jaw = lerp(state.jaw, Math.max(state.jawGoal, isYawning ? 0.7 : 0), ease(7, dt));
    state.lift = lerp(state.lift, Math.max(state.liftGoal, isYawning ? 0.4 : 0), ease(5, dt));
    jaw.rotation.x = state.jaw * 0.75;
    jaw.position.y = -0.088 - state.jaw * 0.022;
    head.rotation.x = 0.06 - state.lift * 0.45;
    head.rotation.y = swing(0.3, 0.3) * (1 - state.lift);
    bob.scale.y = 1 + swing(1.3, 0.008);
    tailLinks.forEach((link, i) => {
      link.rotation.y = 0.28 + swing(1.4, 0.12, -i * 0.5);
      link.rotation.x = i > 2 ? -0.12 * Math.max(0, swing(1.4, 1)) : 0;
    });
  },
};
