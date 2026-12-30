import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { freeCell } from '../../house/pathfinding.js';
import { chemistry, pointBeside } from './chemistry.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* leanOnFriend(petA, petB) {
  holdPose(petB, 'sit', null, null);
  const q = pointBeside(petA, petB, petA.pos.x < petB.pos.x ? -1 : 1);
  walkTo(petA, q[0], q[1]);
  yield untilStill(petA);
  holdPose(petA, 'sit', petB.yaw, null);
  yield seconds(0.6);
  petA.headTiltTimer = 3;
  petA.headTiltAngle = petA.pos.x < petB.pos.x ? -0.3 : 0.3;
  emitParticles('heart', petA.headPos(), 3);
  yield seconds(1.4);
  if (chemistry(petA, petB) < -0.1) {
    holdPose(petB, 'stand');
    const f = freeCell(petB.pos.x + (petB.pos.x > petA.pos.x ? 0.8 : -0.8), petB.pos.z);
    walkTo(petB, f[0], f[1]);
    yield untilStill(petB);
    holdPose(petB, 'sit', null, null);
    yield seconds(0.8);
    const g = pointBeside(petA, petB, petA.pos.x < petB.pos.x ? -1 : 1);
    walkTo(petA, g[0], g[1]);
    yield untilStill(petA);
    holdPose(petA, 'sit', petB.yaw);
    petA.delight = 0.8;
    yield seconds(1.6);
    return petB.data.name + ' moved over. So did ' + petA.data.name + '.';
  }
  petB.headTiltTimer = 2;
  petB.headTiltAngle = petA.pos.x < petB.pos.x ? 0.25 : -0.25;
  petB.delight = 0.7;
  for (const pet of [petA, petB]) {
    pet.slowBlink();
  }
  yield seconds(1.8);
  return petA.data.name + ' leaned on ' + petB.data.name + ', and ' + petB.data.name + ' leaned back.';
}
