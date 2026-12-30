import { pick, randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell, walkableBounds } from '../../house/pathfinding.js';
import { mouthAt, setStatus, toyMesh } from '../behavior/furniture-use.js';
import { angleToCamera, spotInFront } from './persona-habits.js';
import { holdPose, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';

export function* fetchyAlone(pet) {
  const o = (pet.toy = toyMesh(pick(['plush', 'ball', 'sock'])));
  const b = walkableBounds();
  setStatus(pet, 'carrying a toy around');
  for (let i = 0; i < 3; i++) {
    const q = i === 2 ? spotInFront(pet) : freeCell(randomBetween(b.x1, b.x0), randomBetween(b.z1, b.z0));
    walkTo(pet, q[0], q[1], false);
    while (pet.activity === 'walk') {
      o.position.copy(mouthAt(pet));
      o.rotation.y = pet.yaw;
      yield seconds(0);
    }
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    for (let t = 0; t < 1; t += clock.frameSeconds) {
      o.position.copy(mouthAt(pet));
      yield seconds(0);
    }
  }
  o.userData.bye = 1;
  o.userData.fl = 0.07;
  pet.toy = null;
  pet.wag = 1;
  holdPose(pet, 'bow', angleToCamera(pet), camera3d.position);
  if (pet === session.selectedPet) {
    say(pet.data.name + ' brought it all the way back. That’s the whole job.');
  }
  changeNeed(pet, 'joy', 8);
  yield seconds(2);
}
