import { sound } from '../../audio/sound-effects.js';
import { clamp } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { OUTINGS } from '../../outings/destinations.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* followCrab(pet) {
  if (!OUTINGS.beach.crit[0]) {
    return;
  }
  const c = OUTINGS.beach.crit[0].o;
  setStatus(pet, 'following a crab');
  for (let t = 0; t < 9; t += clock.frameSeconds) {
    const d = Math.hypot(c.position.x - pet.pos.x, c.position.z + 0.55 - pet.pos.z);
    pet.activity = 'do';
    pet.pose = d < 0.7 ? (pet.model.cat ? 'crouch' : 'bow') : 'stand';
    pet.look = c.position;
    pet.wantYaw = Math.atan2(c.position.x - pet.pos.x, c.position.z - pet.pos.z);
    pet.forcedSpeed = clamp((d - 0.5) * 1.6, 0, 1.5);
    yield seconds(0);
  }
  pet.forcedSpeed = 0;
  holdPose(pet, 'sniff');
  yield seconds(0.7);
  pet.hop(0.3);
  pet.open(0.4);
  sound.voice(pet);
  say('Pinch! ' + pet.data.name + ' has learned something about crabs.');
  const q = freeCell(pet.pos.x, pet.pos.z + 1.4);
  walkTo(pet, q[0], q[1], true);
  yield untilStill(pet);
  holdPose(pet, pet.model.cat ? 'groom' : 'sit');
  pet.headTiltTimer = 1.6;
  pet.headTiltAngle = 0.35;
  changeNeed(pet, 'joy', 7);
  yield seconds(2);
}
