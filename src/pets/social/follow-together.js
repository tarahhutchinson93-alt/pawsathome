import { chancePerFrame, clamp, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* followTogether(petA, petB) {
  walkTo(petB, petA.pos.x > 0 ? petA.pos.x - 1.1 : petA.pos.x + 1.1, petA.pos.z);
  yield untilStill(petB);
  for (const [x, z] of [
    [-1.9, 0.2],
    [-1.3, 1.6],
    [0.6, 1.7],
    [2, 0.9],
    [1.2, -0.3],
    [-0.4, 0.3],
  ]) {
    walkTo(petA, x, z);
    while (petA.activity === 'walk') {
      const d = Math.hypot(petA.pos.x - petB.pos.x, petA.pos.z - petB.pos.z);
      petB.activity = 'do';
      petB.pose = 'stand';
      petB.wantYaw = Math.atan2(petA.pos.x - petB.pos.x, petA.pos.z - petB.pos.z);
      petB.look = petA.headPos();
      petB.forcedSpeed = clamp((d - 1.12) * 2.2, 0, 1.5);
      if (chancePerFrame(0.012)) {
        emitParticles('note', petA.headPos().add(vec3(0, 0.2, 0)), 1);
      }
      yield seconds(0);
    }
  }
  petB.forcedSpeed = 0;
  holdPose(petA, 'sit', 0.3, camera3d.position);
  holdPose(petB, 'sit', -0.1, camera3d.position);
  petA.delight = petB.delight = 0.7;
  yield seconds(1.4);
  return petB.data.name + ' followed ' + petA.data.name + ' the whole way round.';
}
