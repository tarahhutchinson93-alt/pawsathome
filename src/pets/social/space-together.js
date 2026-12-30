import { randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { freeCell } from '../../house/pathfinding.js';
import { angleTo, setStatus } from '../behavior/furniture-use.js';
import { freeSpot } from '../movement/personal-space.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* spaceTogether(petA, petB) {
  holdPose(petA, petA.model.cat ? 'loaf' : 'sit', null, null);
  setStatus(petA, 'enjoying the quiet');
  const q = freeCell(petA.pos.x + (petB.pos.x > petA.pos.x ? 0.8 : -0.8), petA.pos.z + 0.2);
  walkTo(petB, q[0], q[1]);
  yield untilStill(petB);
  holdPose(petB, 'snoop', angleTo(petB, petA.pos), petA.headPos());
  yield seconds(0.9);
  petA.look = petB.headPos();
  yield seconds(0.7);
  petA.look = null;
  holdPose(petA, 'stand');
  petA.tw = 0.3;
  const f = freeSpot(petA, petA.pos.x > 0 ? -2.6 : 2.6, randomBetween(0.6, -0.8));
  walkTo(petA, f[0], f[1]);
  yield untilStill(petA);
  holdPose(petA, 'sit', angleTo(petA, petB.pos) + 2.6, null);
  holdPose(petB, 'sit', angleTo(petB, petA.pos), petA.headPos());
  petB.headTiltTimer = 1.2;
  petB.headTiltAngle = 0.3;
  yield seconds(1.8);
  holdPose(petA, 'groom');
  yield seconds(1.4);
  return petA.data.name + ' likes ' + petB.data.name + ' best from over there.';
}
