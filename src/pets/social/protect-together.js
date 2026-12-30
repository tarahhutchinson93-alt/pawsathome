import { sound } from '../../audio/sound-effects.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { freeCell } from '../../house/pathfinding.js';
import { setStatus } from '../behavior/furniture-use.js';
import { pointBeside } from './chemistry.js';
import { midpoint } from './together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* protectTogether(petA, petB) {
  const s = petA.pos.x < petB.pos.x ? 1 : -1;
  const x = freeCell(petB.pos.x - s * 0.9, petB.pos.z + 0.1);
  holdPose(petB, 'crouch', null, petA.headPos());
  petB.fear = Math.max(petB.fear, 0.5);
  walkTo(petA, x[0], x[1]);
  yield untilStill(petA);
  holdPose(petA, 'stand', -s * 1.2, vec3(petA.pos.x - s * 3, 0.6, petA.pos.z + 1));
  setStatus(petA, 'standing guard');
  petA.open(0.25);
  sound.voice(petA);
  yield seconds(1);
  petA.open(0.2);
  sound.voice(petA);
  yield seconds(0.8);
  const q = pointBeside(petB, petA, s, -0.1);
  walkTo(petB, q[0], q[1], false, 'crouch');
  yield untilStill(petB);
  holdPose(petB, 'sit', petA.yaw, null);
  petB.fear = 0.1;
  petB.data.tru = Math.min(100, petB.data.tru + 1);
  emitParticles('heart', midpoint(petA, petB), 3);
  petA.look = petB.headPos();
  yield seconds(2);
  return petB.data.name + ' feels braver with ' + petA.data.name + ' standing there.';
}
