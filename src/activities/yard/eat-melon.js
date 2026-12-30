import { sound } from '../../audio/sound-effects.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { melon } from '../../seasons/seasons.js';

export function* eatMelon(pet) {
  melon.scale.setScalar(1);
  walkTo(pet, 0, 0.15, true);
  yield untilStill(pet);
  pet.nudge(0, 0.12, 0.3);
  holdPose(pet, 'sniff', 0, vec3(0, 0.2, 1));
  yield seconds(1.1);
  if (pet.model.cat) {
    pet.headTiltTimer = 1;
    pet.headTiltAngle = 0.3;
    yield seconds(0.8);
    holdPose(pet, 'five');
    yield seconds(0.3);
    melon.rotation.z = 0.12;
    yield seconds(0.5);
    melon.rotation.z = 0;
    say(pet.data.name + ' asks if there is a fish one.');
    walkTo(pet, 1.6, 0.4);
    yield untilStill(pet);
    holdPose(pet, 'sit');
    changeNeed(pet, 'joy', 3);
    yield seconds(1.8);
    return;
  }
  holdPose(pet, 'eat', 0, null);
  for (let i = 0; i < 7; i++) {
    melon.scale.setScalar(1 - i * 0.11);
    emitParticles('conf0', vec3(0, 0.25, 1), 2, {
      z: 0.05,
      g: 3,
      vy: 0.9,
    });
    sound.tone(randomBetween(260, 200), 130, 0.05, 'square', 0.04);
    yield seconds(0.45);
  }
  melon.scale.setScalar(0.01);
  holdPose(pet, 'sit', 0, camera3d.position);
  pet.delight = 0.9;
  changeNeed(pet, 'joy', 9);
  changeNeed(pet, 'food', 12);
  changeNeed(pet, 'water', 14);
  say('Seeds out, rind off, all gone.');
  yield seconds(2.2);
}
