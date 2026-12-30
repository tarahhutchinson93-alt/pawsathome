import { sound } from '../../audio/sound-effects.js';
import { vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { camera3d } from '../../engine/renderer.js';
import { say } from '../../game/session.js';
import { currentPlaceKey } from '../../house/travel.js';
import { angleTo, approach, climbOff, setStatus, toppleItem } from './furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* knockVase(pet, it) {
  const v = it.o.userData.vase;
  const a = approach(it);
  walkTo(pet, a[0], a[1]);
  yield untilStill(pet);
  if (!pet.model.cat) {
    holdPose(pet, 'snoop', angleTo(pet, it.o.position));
    pet.wag = 1;
    yield seconds(0.9);
    pet.wantYaw += 2.4;
    pet.delight = 0.6;
    yield seconds(0.7);
    if (chance(0.6)) {
      yield* toppleItem(pet, it, v);
    }
    yield seconds(0.8);
    return;
  }
  pet.off0 = a;
  holdPose(pet, 'crouch', angleTo(pet, it.o.position));
  pet.wiggleTimer = 0.5;
  yield seconds(0.8);
  pet.free = true;
  pet.leap(...[it.o.position.x - 0.1, 0.76, it.o.position.z - 0.02]);
  yield () => !pet.leapArc;
  holdPose(pet, 'sit', it.o.rotation.y + 0.5);
  setStatus(pet, 'looking innocent');
  pet.look = camera3d.position;
  yield seconds(1.6);
  for (let i = 0; i < 3; i++) {
    pet.look = v.getWorldPosition(vec3(0, 0, 0));
    holdPose(pet, 'five');
    yield seconds(0.5);
    v.position.x += 0.07;
    v.position.z += 0.03;
    sound.tone(500, 460, 0.04, 'sine', 0.12);
    holdPose(pet, 'sit', null, camera3d.position);
    yield seconds(0.9);
  }
  yield* toppleItem(pet, it, v);
  pet.slowBlink();
  if (pet.loc === currentPlaceKey()) {
    say(pet.data.name + ' looked you in the eye. And pushed it off.');
  }
  yield seconds(2);
  holdPose(pet, 'groom');
  yield seconds(2.6);
  yield* climbOff(pet);
}
