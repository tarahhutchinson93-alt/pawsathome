/** A warm spring that capybaras share with flamingos, and with anybody who hops in. */
import { ZOO_X } from '../../../config/zoo.js';
import { chancePerFrame, pick, randomBetween, vec3 } from '../../../core/helpers.js';
import { capybaraModel } from '../../../creatures/zoo/capybara.js';
import { flamingoModel } from '../../../creatures/zoo/flamingo.js';
import { swing } from '../../../engine/idle-motion.js';
import { emitParticles } from '../../../engine/particles.js';
import { placeAt } from '../../../engine/renderer.js';
import { ROCK_COLORS } from '../../countryside.js';
import { ovalPoints, waterPatch } from '../../scenery-kit.js';

export const SPRING = { x: ZOO_X.capybara, z: -3.7, radiusX: 1.75, radiusZ: 0.92 };
/** Capybaras and pets sit this far below the surface. */
export const SOAK_DEPTH = 0.2;
const STEAM_CHANCE = 0.07;
export const FLAMINGO_SPOT = { x: ZOO_X.flamingo - 0.75, z: -3.35 };

export const hotSpringExhibit = {
  key: 'capybara',
  name: 'Hot spring',
  x: ZOO_X.capybara - 0.6,
  width: 0,
  ground: null,
  obstacles: [[SPRING.x, SPRING.z, 0, SPRING.radiusX * 2, SPRING.radiusZ * 2]],
  build({ g, add }) {
    g.add(waterPatch(SPRING.x, SPRING.z, SPRING.radiusX * 2, SPRING.radiusZ * 2, '#74c4c6'));
    for (const [x, z, turn] of ovalPoints(
      26,
      SPRING.x,
      SPRING.z,
      SPRING.radiusX + 0.08,
      SPRING.radiusZ + 0.08,
    ))
      placeAt(
        g,
        ROCK_COLORS(randomBetween(0.17, 0.11), pick(['#b9b2a6', '#a49c90', '#c9c1b4']), 0.7),
        x,
        0,
        z,
        turn,
      );
    for (const [x, z, size] of [
      [1.3, -5.6, 0.75],
      [0.2, -6, 1],
      [-1.1, -5.8, 0.6],
    ])
      placeAt(g, ROCK_COLORS(size, '#a9a294', 0.9), SPRING.x + x, 0.1, z, x);
    const soakers = [
      add('capybara', capybaraModel(false, true), SPRING.x - 0.85, SPRING.z - 0.2, 0.5),
      add('capybara', capybaraModel(), SPRING.x + 0.95, SPRING.z - 0.3, -0.5),
      add('capybara', capybaraModel(true, true), SPRING.x + 0.2, SPRING.z - 0.5, 0.1),
    ];
    const flock = [
      [0, -4.75, 0.6],
      [-0.75, -5.2, -0.4],
      [0.35, -5.55, 1.2],
      [-0.4, -4.35, 0.2],
    ].map(([x, z, turn]) => add('flamingo', flamingoModel(), ZOO_X.flamingo - 0.7 + x, z, turn));
    return { soakers, flock, flamingosLook: false };
  },
  update(state) {
    if (chancePerFrame(STEAM_CHANCE)) emitParticles('smoke', steamPoint(), 1, { z: 0.2, vy: 0.35 });
    state.soakers.forEach(({ o }, i) => {
      o.position.y = -(i === 2 ? SOAK_DEPTH * 0.45 : SOAK_DEPTH) + swing(1.1, 0.008, i);
      o.userData.head.rotation.x = -0.08 + swing(0.6, 0.05, i);
    });
    state.flock.forEach(({ o }, i) => {
      const dip = Math.max(0, swing(0.4, 1, i * 1.7) - 0.6) * 2;
      o.userData.head.rotation.x = state.flamingosLook ? 0 : dip * 1.3;
      o.userData.head.rotation.y = swing(0.7, 0.35, i * 2);
      o.rotation.z = swing(0.9, 0.02, i);
    });
  },
};

const steamPoint = () =>
  vec3(
    SPRING.x + randomBetween(SPRING.radiusX, -SPRING.radiusX) * 0.8,
    0.12,
    SPRING.z + randomBetween(SPRING.radiusZ, -SPRING.radiusZ) * 0.7,
  );
