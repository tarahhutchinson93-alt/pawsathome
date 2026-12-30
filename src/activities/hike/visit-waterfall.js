import { sound } from '../../audio/sound-effects.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed, say } from '../../game/session.js';
import { wetShake } from '../../outings/destinations.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { session } from '../../state/session.js';

export function* visitWaterfall(pet) {
  walkTo(pet, -3.9, -2.25, true);
  yield untilStill(pet);
  const y = angleTo(pet, {
    x: -4.6,
    z: -3.6,
  });
  if (pet.model.cat && !['van', 'coon', 'coons', 'savan', 'bengal'].includes(pet.data.breed)) {
    holdPose(pet, 'sit', y, vec3(-4.6, 1.4, -4));
    setStatus(pet, 'watching the waterfall');
    yield seconds(3);
    holdPose(pet, 'five', y);
    yield seconds(0.6);
    emitParticles('drop', vec3(-4.1, 0.2, -2.9), 3, {
      z: 0.06,
      g: 3,
    });
    pet.shake2 = 0.5;
    yield seconds(0.8);
    say(pet.data.name + ' will admire it from here, thanks.');
    holdPose(pet, 'groom');
    yield seconds(2.5);
    return;
  }
  setStatus(pet, 'splashing in the pool');
  holdPose(pet, 'bow', y);
  pet.wiggleTimer = 1;
  sound.voice(pet);
  yield seconds(0.8);
  pet.free = true;
  for (let i = 0; i < 5; i++) {
    const x = -4.6 + randomBetween(0.55, -0.55);
    const z = -3.15 + randomBetween(0.2, -0.2);
    pet.leap(x, -0.06, z);
    yield () => !pet.leapArc;
    sound.splash();
    emitParticles('drop', vec3(x, 0.2, z), 8, {
      z: 0.1,
      g: 3.4,
      sp: 2,
      vy: 1.4,
    });
    pet.delight = 1;
    pet.wantYaw = randomBetween(3, -3);
    yield seconds(0.45);
  }
  holdPose(pet, 'eat', Math.PI);
  changeNeed(pet, 'water', 30);
  yield seconds(1.6);
  pet.leap(-3.6, 0, -1.9);
  yield () => !pet.leapArc;
  pet.free = false;
  holdPose(pet, 'stand', 0);
  wetShake(pet);
  changeNeed(pet, 'joy', 14);
  changeNeed(pet, 'clean', 8);
  changeNeed(pet, 'energy', -6);
  if (pet === session.selectedPet) {
    say('Freezing cold and completely worth it.');
  }
  yield seconds(1.6);
  changeNeed(pet, 'joy', 2);
}
