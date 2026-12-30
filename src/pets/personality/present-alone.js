import { pick } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { mouthAt, setStatus, toyMesh } from '../behavior/furniture-use.js';
import { angleToCamera, spotInFront } from './persona-habits.js';
import { holdPose, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';

export function* presentAlone(pet) {
  const o = (pet.toy = toyMesh(pick(['plush', 'ball', 'bone'])));
  const q = spotInFront(pet);
  setStatus(pet, 'bringing you something');
  walkTo(pet, q[0], q[1], !pet.model.cat);
  while (pet.activity === 'walk') {
    o.position.copy(mouthAt(pet));
    o.rotation.y = pet.yaw;
    yield seconds(0);
  }
  holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
  for (let t = 0; t < 0.8; t += clock.frameSeconds) {
    o.position.copy(mouthAt(pet));
    yield seconds(0);
  }
  o.userData.bye = 1;
  o.userData.fl = o.userData.k === 'bone' ? 0.045 : 0.08;
  pet.toy = null;
  pet.delight = 1;
  changeNeed(pet, 'joy', 7);
  if (pet === session.selectedPet) {
    say(pet.data.name + ' brought you a present.');
  }
  yield seconds(2.4);
}
