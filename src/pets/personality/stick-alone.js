import { randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed } from '../../game/session.js';
import { mouthAt, setStatus, toyMesh } from '../behavior/furniture-use.js';
import { freeSpot } from '../movement/personal-space.js';
import { angleToCamera } from './persona-habits.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* stickAlone(pet) {
  const o = (pet.toy = toyMesh('stick'));
  const q = freeSpot(pet, randomBetween(3, -3), randomBetween(1.6, -1.6));
  o.position.set(q[0], 0.03, q[1]);
  setStatus(pet, 'found a stick');
  walkTo(pet, q[0], q[1], true);
  yield untilStill(pet);
  holdPose(pet, 'sniff');
  yield seconds(0.6);
  const c = () => {
    o.position.copy(mouthAt(pet));
    o.rotation.set(0, pet.yaw, 0);
  };
  for (let n = 0; n < 2; n++) {
    const r = freeSpot(pet, randomBetween(3, -3), randomBetween(1.8, -1.4));
    walkTo(pet, r[0], r[1], true);
    while (pet.activity === 'walk') {
      c();
      yield seconds(0);
    }
    holdPose(pet, 'bow', angleToCamera(pet), camera3d.position);
    pet.wiggleTimer = 0.6;
    for (let t = 0; t < 0.9; t += clock.frameSeconds) {
      c();
      yield seconds(0);
    }
  }
  holdPose(pet, 'lie');
  for (let t = 0; t < 0.7; t += clock.frameSeconds) {
    c();
    yield seconds(0);
  }
  holdPose(pet, 'gnaw');
  for (let t = 0; t < 6; t += clock.frameSeconds) {
    c();
    yield seconds(0);
  }
  changeNeed(pet, 'joy', 8);
}
