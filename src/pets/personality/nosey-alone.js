import { speak, voiceKind } from '../../audio/voices.js';
import { clamp, pick, randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell, walkableBounds } from '../../house/pathfinding.js';
import { setStatus } from '../behavior/furniture-use.js';
import { angleToCamera } from './persona-habits.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { session } from '../../state/session.js';

export function* noseyAlone(pet) {
  const b = walkableBounds();
  setStatus(pet, 'on a very important scent');
  let x = pet.pos.x;
  let z = pet.pos.z;
  for (let i = 0; i < 6; i++) {
    x = clamp(x + randomBetween(1.4, -1.4), b.x0, b.x1);
    z = clamp(z + randomBetween(1, -1), b.z0, b.z1);
    const q = freeCell(x, z);
    walkTo(pet, q[0], q[1], false, 'sniff');
    yield untilStill(pet);
    holdPose(pet, 'sniff');
    yield seconds(0.5);
  }
  holdPose(pet, 'snoop');
  pet.headTiltTimer = 0.9;
  pet.headTiltAngle = 0.3;
  yield seconds(0.8);
  if (voiceKind(pet.data) === 'bay') {
    holdPose(pet, 'sit', angleToCamera(pet));
    pet.open(0.6);
    speak(pet, 'alert');
    yield seconds(1);
  }
  if (pet === session.selectedPet) {
    say('The trail ended at ' + pick(['a crumb.', 'the sofa.', 'its own tail.', 'last Tuesday’s dinner.']));
  }
  changeNeed(pet, 'joy', 8);
  yield seconds(1.2);
}
