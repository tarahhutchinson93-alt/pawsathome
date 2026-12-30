import { sound } from '../../audio/sound-effects.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* copyTogether(petA, petB) {
  walkTo(petA, -0.65, 0.8);
  walkTo(petB, 0.65, 0.8);
  yield untilStill(petA, petB);
  holdPose(petA, 'sit', 0.35);
  holdPose(petB, 'sit', -0.5, petA.headPos());
  petB.look = petA.headPos();
  yield seconds(0.5);
  const L = ['beg', 'lie', petA.model.cat ? 'groom' : 'shake', petA.model.cat ? 'stretch' : 'bow'];
  for (const m of L) {
    petA.pose = m;
    sound.pop();
    yield seconds(0.85);
    petB.pose = m;
    petB.headTiltTimer = 0.4;
    petB.headTiltAngle = 0.2;
    yield seconds(0.85);
  }
  petB.delight = petA.delight = 1;
  holdPose(petA, 'sit');
  holdPose(petB, 'sit');
  emitParticles('star', petB.headPos(), 4);
  yield seconds(1.3);
  return petB.data.name + ' copied every move ' + petA.data.name + ' made.';
}
