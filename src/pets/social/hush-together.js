import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { angleTo } from '../behavior/furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* hushTogether(petA, petB) {
  const q = freeCell(petB.pos.x + (petA.pos.x > petB.pos.x ? 0.8 : -0.8), petB.pos.z + 0.1);
  walkTo(petA, q[0], q[1]);
  yield untilStill(petA);
  holdPose(petA, 'sit', angleTo(petA, petB.pos), petB.headPos());
  petA.slowBlink();
  yield seconds(1.4);
  holdPose(petB, 'sit', angleTo(petB, petA.pos), petA.headPos());
  petB.slowBlink();
  yield seconds(1.2);
  holdPose(petA, 'lick');
  petB.delight = 0.7;
  for (let i = 0; i < 3; i++) {
    emitParticles('heart', petB.headPos(), 1);
    yield seconds(0.8);
  }
  holdPose(petA, 'lie');
  holdPose(petB, 'lie');
  yield seconds(2);
  changeNeed(petA, 'joy', 5);
  changeNeed(petB, 'joy', 6);
  return petA.data.name + ' and ' + petB.data.name + ' shared a quiet minute.';
}
