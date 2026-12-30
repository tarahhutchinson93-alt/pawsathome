import { sound } from '../../audio/sound-effects.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* chaseWaves(pet) {
  walkTo(pet, -1.2, -1.5, true);
  yield untilStill(pet);
  setStatus(pet, 'chasing waves');
  for (let i = 0; i < 4; i++) {
    holdPose(pet, pet.model.cat ? 'crouch' : 'bow', Math.PI, vec3(pet.pos.x, 0, -4));
    yield () => Math.sin(clock.now * 0.9) < -0.2;
    walkTo(pet, pet.pos.x + randomBetween(0.7, -0.3), -2.25, true);
    yield untilStill(pet);
    holdPose(pet, 'stand', Math.PI);
    yield seconds(0.3);
    yield () => Math.sin(clock.now * 0.9) > 0.15;
    pet.open();
    if (!pet.model.cat) {
      sound.voice(pet);
    }
    sound.splash();
    emitParticles('drop', vec3(pet.pos.x, 0.15, pet.pos.z - 0.3), 5, {
      z: 0.09,
      g: 3,
    });
    walkTo(pet, pet.pos.x, -1.1, true);
    yield untilStill(pet);
  }
  holdPose(pet, 'sit', 0, camera3d.position);
  pet.delight = 0.8;
  changeNeed(pet, 'joy', 10);
  say('The sea keeps coming back. ' + pet.data.name + ' keeps telling it off.');
  yield seconds(2);
}
