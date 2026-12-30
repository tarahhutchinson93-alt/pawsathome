import { sound } from '../../audio/sound-effects.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed } from '../../game/session.js';
import { angleTo, setStatus } from '../behavior/furniture-use.js';
import { pointBeside } from './chemistry.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* comfortTogether(petA, petB) {
  setStatus(petB, 'feeling low');
  holdPose(petB, 'chin', null, null);
  const s = petA.pos.x < petB.pos.x ? -1 : 1;
  const q = pointBeside(petA, petB, s, 0.02);
  walkTo(petA, q[0], q[1]);
  yield untilStill(petA);
  setStatus(petA, 'keeping ' + petB.data.name + ' company');
  holdPose(petA, 'snoop', angleTo(petA, petB.pos), petB.headPos());
  yield seconds(1);
  holdPose(petA, 'lie', petB.yaw);
  yield seconds(1.3);
  holdPose(petA, 'lick', null, null);
  for (let i = 0; i < 3; i++) {
    emitParticles('heart', petB.headPos(), 1);
    changeNeed(petB, 'joy', 5);
    if (petA.model.cat) {
      sound.purr();
    }
    yield seconds(0.8);
  }
  holdPose(petA, 'chin');
  petB.fear = 0;
  yield seconds(3);
  holdPose(petB, 'sit', null, petA.headPos());
  petB.delight = 0.6;
  yield seconds(1.2);
  return petA.data.name + ' lay down beside ' + petB.data.name + ' until everything felt better.';
}
