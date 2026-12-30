/** A penguin colony with an icy slide and a cold pool. */
import { ZOO, ZOO_X } from '../../../config/zoo.js';
import { ease, lerp, randomBetween } from '../../../core/helpers.js';
import { strollTo } from '../../../creatures/animal-behavior.js';
import { penguinModel } from '../../../creatures/zoo/penguin.js';
import { swing } from '../../../engine/idle-motion.js';
import { matte } from '../../../engine/materials.js';
import { placeAt } from '../../../engine/renderer.js';
import { group, roundedBox, sphere } from '../../../engine/shapes.js';
import { groundPatch, waterPatch } from '../../scenery-kit.js';
import { clock } from '../../../state/clock.js';
import { glossy } from '../../../wardrobe/party-items.js';

export const PENGUIN_NAMES = ['Pebble', 'Waddles', 'Admiral', 'Flip', 'Snowball'];
const COLONY = { x0: ZOO_X.penguin - 1.7, x1: ZOO_X.penguin + 1, z0: -6.1, z1: -4.75 };
const WADDLE = { rate: 11, tilt: 0.2, minSpeed: 0.05 };

const iceberg = () => {
  const ice = glossy('#d9eff8', 0.25);
  const snow = matte('#ffffff');
  const slide = roundedBox(0.7, 0.1, 1.7, 0.05, glossy('#c3e4f2', 0.12), 0, 0.62, 0.85);
  slide.rotation.x = 0.62;
  return group(
    sphere(0.85, ice, 0, 0.45, -0.3, 1.15, 0.95, 0.8, 9),
    sphere(0.6, ice, -0.9, 0.25, -0.1, 1, 0.9, 0.8, 8),
    sphere(0.55, ice, 0.95, 0.2, -0.3, 1, 0.9, 0.8, 8),
    sphere(0.62, snow, 0, 1, -0.32, 1.15, 0.36, 0.8, 14),
    slide,
  );
};

/** Rocks from foot to foot, faster the faster it goes. */
export function waddle(penguin, dt) {
  const { bob, flippers, feet } = penguin.o.userData;
  const last = penguin.last ?? penguin.o.position.clone();
  const speed =
    Math.hypot(penguin.o.position.x - last.x, penguin.o.position.z - last.z) / Math.max(dt, 0.001);
  penguin.last = last.copy(penguin.o.position);
  penguin.stride = lerp(penguin.stride ?? 0, speed > WADDLE.minSpeed ? 1 : 0, ease(8, dt));
  const step = Math.sin(clock.now * WADDLE.rate + penguin.p);
  bob.rotation.z = step * WADDLE.tilt * penguin.stride;
  bob.position.y = Math.abs(step) * 0.018 * penguin.stride;
  feet[0].position.y = 0.018 + Math.max(0, step) * 0.04 * penguin.stride;
  feet[1].position.y = 0.018 + Math.max(0, -step) * 0.04 * penguin.stride;
  const flutter = penguin.stride * 0.5 + Math.max(0, swing(0.7, 1, penguin.p) - 0.75) * 3;
  flippers[0].rotation.z = -0.22 - flutter * (0.5 + swing(14, 0.3));
  flippers[1].rotation.z = 0.22 + flutter * (0.5 + swing(14, 0.3));
}

export const penguinExhibit = {
  key: 'penguin',
  name: 'Penguins',
  x: ZOO_X.penguin,
  width: 5,
  ground: '#eaf4fa',
  fenceHeight: 0.36,
  obstacles: [],
  build({ g, add }) {
    g.add(waterPatch(ZOO_X.penguin + 1.55, -5.2, 1.7, 1.2, '#4aa6cc'));
    g.add(groundPatch(matte('#ffffff'), ZOO_X.penguin - 0.8, -5.4, 2.8, 1.6, 2));
    placeAt(g, iceberg(), ZOO_X.penguin - 0.4, 0, -7.6);
    const colony = PENGUIN_NAMES.map((name, i) =>
      add('penguin', penguinModel(i > 2), ZOO_X.penguin - 1.6 + i * 0.55, -5.1 - (i % 2) * 0.5, i - 2, {
        name,
      }),
    );
    return { colony, isParading: false };
  },
  update(state, dt) {
    for (const penguin of state.colony) {
      if (!state.isParading) {
        penguin.t -= dt;
        if (penguin.t < 0) {
          penguin.t = randomBetween(7, 2);
          penguin.goal = [randomBetween(COLONY.x1, COLONY.x0), randomBetween(COLONY.z1, COLONY.z0)];
        }
        if (penguin.goal && strollTo(penguin, dt, 0.4, ...penguin.goal)) penguin.goal = null;
      }
      waddle(penguin, dt);
    }
  },
};

/** The opening in the fence that the penguins use for their walk. */
export const PENGUIN_GATE = { x: ZOO_X.penguin - 1.9, z: ZOO.fenceZ };
