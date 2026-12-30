import { sound } from '../../audio/sound-effects.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed, say } from '../../game/session.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { props } from '../../state/props.js';

export function* splashInPool(pet) {
  props.tub.visible = true;
  sound.splash();
  walkTo(pet, pet.model.cat ? -1.35 : -1.5, 0.9, true);
  yield untilStill(pet);
  if (pet.model.cat) {
    holdPose(pet, 'sit', Math.PI / 2, vec3(0, 0.2, 0.9));
    yield seconds(1);
    for (let i = 0; i < 4; i++) {
      holdPose(pet, 'five');
      emitParticles('drop', vec3(-0.7, 0.4, 0.9), 3, {
        z: 0.08,
        g: 3,
      });
      sound.splash();
      yield seconds(0.5);
      holdPose(pet, 'sit');
      yield seconds(0.4);
    }
    say(pet.data.name + ' prefers to supervise the water.');
    holdPose(pet, 'groom');
    yield seconds(2.5);
    return;
  }
  pet.free = true;
  pet.leap(0, 0.03, 0.9);
  yield () => !pet.leapArc;
  for (let i = 0; i < 9; i++) {
    pet.wantYaw = randomBetween(1.2, -1.2);
    pet.pose = i % 3 === 2 ? 'bow' : 'stand';
    pet.hop(0.13);
    pet.delight = 0.8;
    emitParticles('drop', vec3(pet.pos.x, 0.4, pet.pos.z), 7, {
      z: 0.1,
      g: 4,
      vy: 1.8,
      sp: 3,
    });
    sound.splash();
    yield seconds(0.5);
  }
  say('Splash! ' + pet.data.name + ' got everyone wet.');
  changeNeed(pet, 'joy', 10);
  changeNeed(pet, 'clean', 8);
  pet.leap(0.2, 0, 2);
  yield () => !pet.leapArc;
  pet.shake = 1;
  yield seconds(1.2);
}
