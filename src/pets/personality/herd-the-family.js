import { clamp, pick, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { changeNeed, say } from '../../game/session.js';
import { blocked, walkableBounds } from '../../house/pathfinding.js';
import { petsHere } from '../../house/travel.js';
import { angleTo, setStatus } from '../behavior/furniture-use.js';
import { angleToCamera } from './persona-habits.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';

export function* herdTheFamily(pet) {
  const L = petsHere().filter(
    (other) => other !== pet && !other.isDozing && other.pos.y < 0.05 && !other.free,
  );
  setStatus(pet, 'rounding everybody up');
  const c = L.length ? pick(L) : null;
  const b = walkableBounds();
  for (let t = 0, n = 0; t < 9; t += clock.frameSeconds) {
    const cx = c ? c.pos.x : 0;
    const cz = c ? c.pos.z : 0.6;
    const a = Math.atan2(pet.pos.x - cx, pet.pos.z - cz) + 0.7;
    const r = c ? 1.15 : 1.5;
    const x = clamp(cx + Math.sin(a) * r, b.x0, b.x1);
    const z = clamp(cz + Math.cos(a) * r * 0.85, b.z0, b.z1);
    pet.activity = 'do';
    pet.look = vec3(cx, 0.35, cz);
    const low = t % 3 < 0.9;
    pet.pose = low ? 'crouch' : 'stand';
    pet.wantYaw = low
      ? angleTo(pet, {
          x: cx,
          z: cz,
        })
      : Math.atan2(x - pet.pos.x, z - pet.pos.z);
    pet.forcedSpeed = low ? 0 : 1.35;
    if (blocked(pet.pos.x, pet.pos.z) && n++ > 40) {
      break;
    }
    yield seconds(0);
  }
  pet.forcedSpeed = 0;
  holdPose(pet, 'sit', c ? angleTo(pet, c.pos) : angleToCamera(pet));
  pet.delight = 0.6;
  if (pet === session.selectedPet) {
    say(
      c
        ? c.data.name + ' has been herded. ' + pet.data.name + ' feels much better now.'
        : 'With no sheep around, ' + pet.data.name + ' herded the rug.',
    );
  }
  changeNeed(pet, 'joy', 9);
  yield seconds(1.8);
}
