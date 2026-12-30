import { sound } from '../../audio/sound-effects.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed } from '../../game/session.js';
import { approachPolitely, directionTo } from './meetings.js';
import { noseReach } from './together.js';
import { holdPose } from '../../scripting/script-runner.js';

export function* groomNaturally(petA, petB) {
  yield* approachPolitely(petA, petB, -0.06);
  const p2 = petB.model.cat ? 'loaf' : 'lie';
  holdPose(petB, p2, null, null);
  yield seconds(0.7);
  const k = directionTo(petA, petB);
  {
    const r = noseReach(petA) * 0.96 + noseReach(petB) * 0.52;
    petA.nudge(petB.pos.x - k[0] * r + k[1] * 0.1, petB.pos.z - k[1] * r - k[0] * 0.1, 0.4);
  }
  yield seconds(0.5);
  holdPose(petA, 'lick');
  for (let i = 0; i < 6; i++) {
    petB.slowBlinkTimer = 1.2;
    petB.headTiltTimer = 0.9;
    petB.headTiltAngle = i % 2 ? 0.22 : -0.16;
    if (petA.model.cat || petB.model.cat) {
      sound.purr();
    }
    if (i % 2) {
      emitParticles('heart', petB.headPos(), 1);
    }
    yield seconds(0.85);
  }
  changeNeed(petB, 'clean', 6);
  if (chance(0.5) && petA.model.cat && petB.model.cat) {
    holdPose(petB, 'lick');
    holdPose(petA, 'sit');
    petA.slowBlinkTimer = 2;
    yield seconds(2.2);
    return petA.data.name + ' washed ' + petB.data.name + '’s ears, and got a wash back.';
  }
  holdPose(petA, 'sit');
  petB.yawn();
  yield seconds(1.7);
  return petA.data.name + ' gave ' + petB.data.name + ' a thorough wash.';
}
