import { pick, randomBetween } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed } from '../../game/session.js';
import { freeCell, walkableBounds } from '../../house/pathfinding.js';
import { angleTo, approach, setStatus } from '../behavior/furniture-use.js';
import { angleToCamera } from './persona-habits.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { roomState } from '../../state/room-state.js';
import { session } from '../../state/session.js';

export function* inspectAlone(pet) {
  const L = session.place === 'yard' ? [] : roomState.items.filter((i) => !i.F.flat && !i.busy);
  setStatus(pet, 'investigating');
  for (let n = 0; n < 2; n++) {
    const it = L.length ? pick(L) : null;
    const b = walkableBounds();
    const q = it ? approach(it) : freeCell(randomBetween(b.x1, b.x0), randomBetween(b.z1, b.z0));
    walkTo(pet, q[0], q[1], false, pet.model.cat ? null : 'sniff');
    yield untilStill(pet);
    if (it) {
      pet.wantYaw = angleTo(pet, it.o.position);
    }
    holdPose(pet, 'sniff');
    yield seconds(1.2);
    pet.headTiltTimer = 0.9;
    pet.headTiltAngle = 0.35;
    holdPose(pet, 'snoop');
    yield seconds(1);
    if (it && chance(0.5)) {
      holdPose(pet, 'five');
      yield seconds(0.5);
    }
  }
  holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
  changeNeed(pet, 'joy', 5);
  yield seconds(1.6);
}
