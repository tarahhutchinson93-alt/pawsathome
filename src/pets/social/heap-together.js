import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed } from '../../game/session.js';
import { setStatus } from '../behavior/furniture-use.js';
import { settleDown } from '../behavior/resting.js';
import { pointBeside } from './chemistry.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* heapTogether(petA, petB) {
  setStatus(petA, 'choosing a pillow');
  yield* settleDown(petB);
  const q = pointBeside(petA, petB, petA.pos.x < petB.pos.x ? -1 : 1, 0.12);
  walkTo(petA, q[0], q[1]);
  yield untilStill(petA);
  holdPose(petA, 'lie', petB.yaw + (petA.pos.x < petB.pos.x ? 0.5 : -0.5));
  yield seconds(1.2);
  petA.sideRollAngle = 1.4;
  holdPose(petB, 'chin');
  setStatus(petA, 'using ' + petB.data.name + ' as a pillow');
  setStatus(petB, 'being a pillow');
  for (let i = 0; i < 6; i++) {
    emitParticles('z', petA.headPos().add(vec3(0.1, 0.1, 0)), 1, {
      z: 0.16,
    });
    changeNeed(petA, 'energy', 4);
    changeNeed(petB, 'energy', 3);
    yield seconds(1.6);
  }
  petA.sideRollAngle = 0;
  yield seconds(1.2);
  holdPose(petA, 'stretch');
  yield seconds(1.2);
  return petA.data.name + ' has decided ' + petB.data.name + ' is the comfiest thing in the house.';
}
