import { pick, randomBetween } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell, walkableBounds } from '../../house/pathfinding.js';
import { angleTo, approach, setStatus } from '../behavior/furniture-use.js';
import { angleToCamera } from '../personality/persona-habits.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { roomState } from '../../state/room-state.js';
import { session } from '../../state/session.js';

export function* mappingAlone(pet) {
  const b = walkableBounds();
  setStatus(pet, 'mapping the room by nose');
  const L = session.place === 'yard' ? [] : roomState.items.filter((i) => !i.F.flat && !i.busy);
  for (let i = 0; i < 4; i++) {
    const it = L.length ? pick(L) : null;
    const q = it ? approach(it) : freeCell(i % 2 ? b.x0 : b.x1, randomBetween(b.z1, b.z0));
    walkTo(pet, q[0], q[1], false, 'sniff');
    yield untilStill(pet);
    holdPose(pet, 'sniff', it ? angleTo(pet, it.o.position) : null);
    yield seconds(0.9);
    if (it) {
      pet.data.map = pet.data.map || {};
      if (!pet.data.map[session.roomKey + it.k]) {
        pet.data.map[session.roomKey + it.k] = 1;
        pet.tw = 0.3;
        holdPose(pet, 'boop');
        yield seconds(0.5);
        if (pet === session.selectedPet && chance(0.5)) {
          say(pet.data.name + ' found the ' + it.F.n.toLowerCase() + '. Noted.');
        }
      }
    }
  }
  holdPose(pet, 'sit', angleToCamera(pet));
  pet.delight = 0.6;
  changeNeed(pet, 'joy', 6);
  yield seconds(1.4);
}
