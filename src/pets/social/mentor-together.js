import { sound } from '../../audio/sound-effects.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { angleTo, setStatus } from '../behavior/furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* mentorTogether(petA, petB) {
  setStatus(petA, 'giving a lesson');
  setStatus(petB, 'paying attention, mostly');
  holdPose(petA, 'sit', null, null);
  const q = freeCell(petA.pos.x + (petB.pos.x > petA.pos.x ? 0.85 : -0.85), petA.pos.z + 0.15);
  walkTo(petB, q[0], q[1], true);
  yield untilStill(petB);
  petB.wantYaw = petA.yaw;
  holdPose(petB, 'stand', null, petA.headPos());
  yield seconds(0.6);
  for (const m of ['sit', petA.model.cat ? 'groom' : 'lie', 'five']) {
    petA.pose = m;
    yield seconds(1);
    if (chance(0.3)) {
      petB.hop(0.15);
      holdPose(petB, 'bow');
      petB.wiggleTimer = 0.6;
      yield seconds(0.7);
    }
    petB.pose = m;
    petB.headTiltTimer = 0.5;
    petB.headTiltAngle = 0.3;
    sound.pop();
    yield seconds(1);
  }
  holdPose(petB, 'lie');
  petB.sideRollAngle = 1.5;
  yield seconds(1.2);
  petB.sideRollAngle = 0;
  holdPose(petA, 'lick', angleTo(petA, petB.pos), petB.headPos());
  emitParticles('heart', petB.headPos(), 3);
  yield seconds(1.8);
  changeNeed(petB, 'joy', 8);
  return (
    petA.data.name + ' showed ' + petB.data.name + ' how it’s done. ' + petB.data.name + ' got most of it.'
  );
}
