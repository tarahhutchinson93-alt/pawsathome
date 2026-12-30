/** A long warm soak with the calmest animals in the world. */
import { celebrate, leapDown, leapOnto, walkAllTheWay } from '../activity-kit.js';
import { sound } from '../../audio/sound-effects.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { group, sphere } from '../../engine/shapes.js';
import { fabric } from '../../engine/surface-materials.js';
import { changeNeed, say } from '../../game/session.js';
import { petsHere } from '../../house/travel.js';
import { frameActivity } from '../../input/overview.js';
import { SOAK_DEPTH, SPRING } from '../../outings/zoo/exhibits/hot-spring.js';
import { stampPassport } from '../../outings/zoo/passport.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

const SOAK_SECONDS = 13;

const fruit = () =>
  group(
    sphere(0.045, fabric('#f3953a'), 0, 0.04, 0, 1, 0.9, 1, 14),
    sphere(0.013, fabric('#6fa653'), 0.012, 0.083, 0, 1.6, 0.4, 0.8, 8),
  );

export function* capybaraSoak(pet) {
  let orange = null;
  const isMain = !isSoakTaken(pet);
  const x = SPRING.x + (isMain ? 0.05 : -0.35);
  frameActivity(pet, () => [SPRING.x, 0.4, SPRING.z, 4, 5, 0.34, 0]);
  setStatus(pet, 'soaking with the capybaras');
  try {
    yield* walkAllTheWay(pet, x, SPRING.z + SPRING.radiusZ + 0.75);
    holdPose(pet, 'five', Math.PI, vec3(x, 0, SPRING.z));
    yield seconds(0.7);
    yield* leapOnto(pet, x, -SOAK_DEPTH * Math.min(1, pet.model.H * pet.root.scale.x * 2.2), SPRING.z + 0.32);
    sound.splash();
    emitParticles('drop', vec3(x, 0.1, SPRING.z + 0.2), 9, { z: 0.1, g: 4, vy: 1.5 });
    holdPose(pet, pet.model.cat ? 'loaf' : 'sit', 0.2, null);
    yield seconds(1.4);
    orange = fruit();
    orange.position.set(0, pet.model.hs * 0.95, 0);
    pet.bones.head.add(orange);
    say(`Somebody has put an orange on ${pet.data.name}’s head. This is an honor.`);
    pet.isDozing = true;
    let nextHeart = 1;
    for (let time = 0; time < SOAK_SECONDS; time += clock.frameSeconds) {
      changeNeed(pet, 'energy', clock.frameSeconds * 1.6);
      changeNeed(pet, 'clean', clock.frameSeconds);
      if ((nextHeart -= clock.frameSeconds) < 0) {
        nextHeart = randomBetween(3.4, 2);
        emitParticles('heart', pet.headPos(), 1);
        pet.slowBlink();
      }
      yield seconds(0);
    }
    pet.isDozing = false;
    pet.bones.head.remove(orange);
    yield* leapDown(pet, x, SPRING.z + SPRING.radiusZ + 0.8);
    pet.shake = 1.1;
    holdPose(pet, 'stand', 0);
    emitParticles('drop', pet.headPos(), 8, { z: 0.08, g: 4, vy: 1.4 });
    yield seconds(1.2);
    yield* celebrate(pet, 14);
    stampPassport('capybara');
    yield seconds(1.5);
  } finally {
    pet.isDozing = false;
    if (orange) pet.bones.head.remove(orange);
  }
}

const isSoakTaken = (pet) => petsHere().some((other) => other !== pet && other.pos.y < -0.02);
