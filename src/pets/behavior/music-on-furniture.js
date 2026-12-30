import { sound } from '../../audio/sound-effects.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed } from '../../game/session.js';
import { angleTo, approach, setStatus } from './furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* musicOnFurniture(pet, it) {
  const a = approach(it);
  walkTo(pet, a[0], a[1]);
  yield untilStill(pet);
  holdPose(pet, 'five', angleTo(pet, it.o.position));
  yield seconds(0.7);
  const u = it.o.userData;
  u.spin = clock.now + 9;
  setStatus(pet, 'dancing');
  const N = [392, 494, 587, 494, 440, 523, 659, 523, 392, 494, 587, 784];
  for (let i = 0; i < N.length; i++) {
    sound.tone(N[i], N[i], 0.24, 'triangle', 0.13);
    sound.tone(N[i] / 2, N[i] / 2, 0.3, 'sine', 0.08, 0.18);
    if (i % 2 === 0) {
      emitParticles('note', vec3(it.o.position.x, 1, it.o.position.z), 1);
    }
    if (i === 1) {
      holdPose(pet, 'stand', randomBetween(0.5, -0.5), camera3d.position);
    }
    if (!pet.model.cat) {
      if (i % 4 === 2) {
        pet.hop(0.2);
      }
      if (i % 4 === 0) {
        pet.spinT = 1;
      }
      pet.wiggleTimer = 0.4;
    } else {
      pet.wantYaw = (pet.wantYaw || 0) + 0.4 * (i % 2 ? 1 : -1);
    }
    yield seconds(0.52);
  }
  changeNeed(pet, 'joy', 7);
  holdPose(pet, 'sit');
  yield seconds(1.4);
}
