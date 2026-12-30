/** An elephant and her calf at a watering hole. */
import { ZOO_X } from '../../../config/zoo.js';
import { ease, lerp, pick, randomBetween, vec3 } from '../../../core/helpers.js';
import { faceVisitor, strollTo } from '../../../creatures/animal-behavior.js';
import { curlTrunk, elephantModel } from '../../../creatures/zoo/elephant.js';
import { swing } from '../../../engine/idle-motion.js';
import { emitParticles } from '../../../engine/particles.js';
import { placeAt } from '../../../engine/renderer.js';
import { ROCK_COLORS } from '../../countryside.js';
import { ovalPoints, waterPatch } from '../../scenery-kit.js';

const POOL = { x: ZOO_X.elephant - 1.5, z: -5.6, radiusX: 1.05, radiusZ: 0.6 };
const HOME = { x: ZOO_X.elephant + 0.5, z: -5.75 };
/** Trunk curl when resting and when lifted to spray. */
export const TRUNK_CURL = { rest: 0.25, up: 1.55 };

export const elephantExhibit = {
  key: 'elephant',
  name: 'Elephants',
  x: ZOO_X.elephant,
  width: 5,
  ground: '#d8b98a',
  obstacles: [],
  build({ g, add }) {
    g.add(waterPatch(POOL.x, POOL.z, POOL.radiusX * 2, POOL.radiusZ * 2));
    for (const [x, z, turn] of ovalPoints(16, POOL.x, POOL.z, POOL.radiusX + 0.05, POOL.radiusZ + 0.05))
      placeAt(g, ROCK_COLORS(randomBetween(0.16, 0.1), pick(['#b9b2a6', '#a49c90']), 0.65), x, 0, z, turn);
    for (const [x, z, size] of [
      [ZOO_X.elephant + 2.3, -7.6, 0.75],
      [ZOO_X.elephant + 1.6, -8, 0.5],
      [ZOO_X.elephant - 2, -8.2, 0.6],
    ])
      placeAt(g, ROCK_COLORS(size, '#b5a58f', 0.8), x, 0.1, z, x);
    return {
      mother: add('elephant', elephantModel(), HOME.x, HOME.z, 0.1),
      calf: add('elephant', elephantModel(true), ZOO_X.elephant - 0.95, -4.85, -0.3),
      curl: TRUNK_CURL.rest,
      curlGoal: TRUNK_CURL.rest,
      lookAt: null,
    };
  },
  update(state, dt) {
    const { mother, calf } = state;
    state.curl = lerp(state.curl, state.curlGoal, ease(6, dt));
    curlTrunk(mother.o, state.curl + swing(1.1, 0.06), swing(0.8, 0.12));
    curlTrunk(calf.o, 0.45 + swing(2.3, 0.35), swing(1.7, 0.25));
    if (state.lookAt) {
      const { x, z } = mother.o.position;
      faceVisitor(mother.o, Math.atan2(state.lookAt.x - x, state.lookAt.z - z), dt, 2);
    }
    calf.t -= dt;
    if (calf.t < 0) {
      calf.t = randomBetween(9, 4);
      calf.goal = [ZOO_X.elephant + randomBetween(-0.2, -1.4), randomBetween(-4.7, -5.1)];
    }
    if (calf.goal && strollTo(calf, dt, 0.35, ...calf.goal)) calf.goal = null;
    for (const [i, { o }] of [mother, calf].entries()) {
      const { flaps, head, tail2 } = o.userData;
      const flap = Math.max(0, swing(0.9, 1, i * 2)) * swing(5, 0.3);
      flaps[0].rotation.y = 0.5 + flap;
      flaps[1].rotation.y = -0.5 - flap;
      head.rotation.x = swing(0.7, 0.05, i);
      tail2.rotation.z = swing(1.9, 0.35, i);
    }
  },
};

/** The tip of the mother's trunk. */
export const trunkTip = (state) => state.mother.o.userData.trunk.at(-1).localToWorld(vec3(0, -0.09, 0));

export function sprayWater(state, target, drops) {
  const from = trunkTip(state);
  for (let i = 0; i < drops; i++) {
    const along = i / drops;
    const at = from.clone().lerp(target, along);
    at.y += Math.sin(along * Math.PI) * 0.45;
    emitParticles('drop', at, 1, { z: 0.11, g: 3.4, vy: 0.4, sp: 0.6 });
  }
}
