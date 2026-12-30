import { lerp, perFrameBlend, randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { changeNeed, say } from '../../game/session.js';
import { climbOff, setStatus } from './furniture-use.js';
import { holdPose, localPoint, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';

export function* wheelOnFurniture(pet, it) {
  const [x, z] = localPoint(it.o, 0, 0.95);
  walkTo(pet, x, z, true);
  yield untilStill(pet);
  const u = it.o.userData;
  pet.off0 = [x, z];
  pet.free = true;
  pet.leap(it.o.position.x, 0.13, it.o.position.z);
  yield () => !pet.leapArc;
  const yw = it.o.rotation.y + Math.PI / 2;
  holdPose(pet, 'stand', yw, null);
  yield seconds(0.7);
  setStatus(pet, 'running in the wheel');
  u.dir = 1;
  pet.mill = 1;
  for (let t = 0, T = randomBetween(9, 6); t < T; t += clock.frameSeconds) {
    u.run = clock.now + 0.2;
    pet.v = lerp(pet.v, 2.3, perFrameBlend(0.05));
    pet.wag = 0.8;
    yield seconds(0);
  }
  pet.mill = 0;
  pet.v = 0;
  yield seconds(1);
  changeNeed(pet, 'joy', 9);
  changeNeed(pet, 'energy', -7);
  if (pet === session.selectedPet) {
    say(pet.data.name + ' ran a very long way without going anywhere.');
  }
  yield* climbOff(pet);
}
