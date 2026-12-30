import { randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { changeNeed } from '../../game/session.js';
import { setStatus } from './furniture-use.js';
import { walkDirectly } from '../movement/personal-space.js';
import { holdPose, localPoint, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* tubeOnFurniture(pet, it) {
  const r = it.o.rotation.y;
  const [x, z] = localPoint(it.o, -1.75, 0);
  const [c, d] = localPoint(it.o, 1.75, 0);
  walkTo(pet, x, z, true);
  yield untilStill(pet);
  holdPose(pet, pet.model.cat ? 'crouch' : 'sniff', r + Math.PI / 2);
  pet.wiggleTimer = 0.6;
  yield seconds(0.8);
  pet.free = true;
  setStatus(pet, 'in the tunnel');
  const go = (a, b) => {
    pet.look = null;
    walkDirectly.call(
      pet,
      a,
      b,
      false,
      (other) => {
        other.activity = 'do';
        other.pose = 'crouch';
        other.t = 99;
      },
      'crouch',
    );
  };
  if (pet.model.cat) {
    go(...localPoint(it.o, 0.5, 0));
    yield untilStill(pet);
    holdPose(pet, 'loaf', r + Math.PI / 2);
    yield randomBetween(8, 4);
  }
  go(c, d);
  yield untilStill(pet);
  pet.free = false;
  holdPose(pet, 'stand');
  pet.hop(0.2);
  pet.delight = 0.7;
  changeNeed(pet, 'joy', 6);
  yield seconds(1);
}
