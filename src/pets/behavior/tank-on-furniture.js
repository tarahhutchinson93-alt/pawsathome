import { sound } from '../../audio/sound-effects.js';
import { pick, randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { changeNeed } from '../../game/session.js';
import { chatter, setStatus } from './furniture-use.js';
import { holdPose, localPoint, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* tankOnFurniture(pet, it) {
  const [x, z] = localPoint(it.o, randomBetween(0.3, -0.3), 0.95);
  walkTo(pet, x, z);
  yield untilStill(pet);
  setStatus(pet, 'watching the fish');
  const f = it.o.userData.fish;
  const yw = it.o.rotation.y + Math.PI;
  holdPose(pet, 'sit', yw);
  for (let i = 0; i < 9; i++) {
    const q = pick(f);
    for (let t = 0; t < 1.1; t += clock.frameSeconds) {
      pet.look = q.getWorldPosition(vec3(0, 0, 0));
      yield seconds(0);
    }
    if (pet.model.cat && i % 3 === 1) {
      holdPose(pet, 'five', yw);
      sound.tone(900, 700, 0.05, 'sine', 0.08);
      yield seconds(0.9);
      holdPose(pet, 'sit', yw);
    }
    if (!pet.model.cat && i === 3) {
      pet.headTiltTimer = 1.6;
      pet.headTiltAngle = 0.35;
    }
    if (pet.model.cat && i === 6) {
      chatter(pet);
    }
  }
  changeNeed(pet, 'joy', 5);
}
