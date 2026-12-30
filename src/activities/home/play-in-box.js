import { activityProps } from './base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { seconds } from '../../core/units.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* playInBox(pet) {
  const o = activityProps.box;
  o.visible = true;
  walkTo(pet, -0.35, 0.75, !pet.model.cat);
  yield untilStill(pet);
  holdPose(
    pet,
    pet.model.cat ? 'crouch' : 'sniff',
    Math.atan2(o.position.x - pet.pos.x, o.position.z - pet.pos.z),
  );
  pet.wiggleTimer = pet.model.cat ? 0.9 : 0;
  yield seconds(1.1);
  pet.free = true;
  pet.leap(o.position.x - 0.1, 0.03, o.position.z);
  yield untilStill(pet);
  pet.wantYaw = o.rotation.y + 1.15;
  holdPose(pet, pet.model.cat ? 'loaf' : 'sit', null, camera3d.position);
  sound.pop();
  changeNeed(pet, 'joy', 8);
  if (pet.model.cat) {
    say('If it fits, ' + pet.data.name + ' sits.');
    pet.slowBlink();
    sound.trill();
    yield seconds(5);
    holdPose(pet, 'groom');
    yield seconds(3);
    holdPose(pet, 'loaf');
    yield seconds(6);
  } else {
    pet.delight = 1;
    say(pet.data.name + ' only just fits, and is very proud of it.');
    sound.voice(pet);
    yield seconds(4);
    pet.wiggleTimer = 1;
    yield seconds(1);
    holdPose(pet, 'lie');
    yield seconds(5);
  }
}
