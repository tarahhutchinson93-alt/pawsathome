import { pick, randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell, walkableBounds } from '../../house/pathfinding.js';
import { setStatus } from '../behavior/furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { session } from '../../state/session.js';

export function* huntqAlone(pet) {
  const b = walkableBounds();
  const q = freeCell(randomBetween(b.x1, b.x0), randomBetween(b.z1, b.z0));
  setStatus(pet, 'hunting something invisible');
  walkTo(pet, q[0], q[1], false, 'crouch');
  yield untilStill(pet);
  holdPose(pet, 'crouch', null, vec3(pet.pos.x + Math.sin(pet.yaw), 0.05, pet.pos.z + Math.cos(pet.yaw)));
  pet.wiggleTimer = 1;
  yield seconds(1.2);
  const t = freeCell(pet.pos.x + Math.sin(pet.yaw) * 0.9, pet.pos.z + Math.cos(pet.yaw) * 0.9);
  pet.free = true;
  pet.leap(t[0], 0, t[1]);
  yield () => !pet.leapArc;
  pet.free = false;
  holdPose(pet, 'boop');
  yield seconds(0.5);
  pet.headTiltTimer = 1;
  pet.headTiltAngle = 0.3;
  changeNeed(pet, 'joy', 7);
  if (pet === session.selectedPet) {
    say(
      pick([
        'Got it. Whatever it was.',
        pet.data.name + ' caught a dust speck. Heroic.',
        'Missed. It was very fast, for a shadow.',
      ]),
    );
  }
  yield seconds(1.2);
}
