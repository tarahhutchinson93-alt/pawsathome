import { pick, randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { changeNeed } from '../../game/session.js';
import { walkableBounds } from '../../house/pathfinding.js';
import { approach, mouthAt, setStatus, toyMesh } from './furniture-use.js';
import { freeSpot } from '../movement/personal-space.js';
import { noticeQuirk } from '../personality/quirks.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { roomState } from '../../state/room-state.js';

export function* hoardAlone(pet) {
  const it = roomState.items.find((i) => ['bed', 'cushion', 'tent', 'bigbed'].includes(i.k) && !i.busy);
  setStatus(pet, 'collecting toys');
  for (let n = 0; n < 2; n++) {
    const o = (pet.toy = toyMesh(pick(['ball', 'plush', 'bone', 'sock'])));
    const q = freeSpot(pet, randomBetween(2.8, -2.8), randomBetween(1.6, 0));
    o.position.set(q[0], 0.06, q[1]);
    walkTo(pet, q[0], q[1]);
    yield untilStill(pet);
    holdPose(pet, 'sniff');
    yield seconds(0.4);
    const a = it ? approach(it) : [walkableBounds().x0 + 0.6, 1];
    walkTo(pet, a[0], a[1]);
    while (pet.activity === 'walk') {
      o.position.copy(mouthAt(pet));
      yield seconds(0);
    }
    o.userData.bye = 1;
    o.userData.fl = 0.06;
    o.userData.lie = 9;
    pet.toy = null;
    yield seconds(0.5);
  }
  holdPose(pet, 'lie');
  noticeQuirk(pet, 'hoard');
  changeNeed(pet, 'joy', 9);
  yield seconds(4);
}
