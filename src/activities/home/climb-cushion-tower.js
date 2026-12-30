import { activityProps } from './base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { seconds } from '../../core/units.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { holdPose, localPoint, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* climbCushionTower(pet) {
  const o = activityProps.tower;
  const [fx, fz] = localPoint(o, -0.75, 1);
  pet.free = true;
  walkTo(pet, fx, fz, true);
  yield untilStill(pet);
  if (!pet.model.cat) {
    holdPose(pet, 'reach', Math.atan2(o.position.x - pet.pos.x, o.position.z - pet.pos.z));
    sound.voice(pet);
    say('Too tall! ' + pet.data.name + ' is guarding it from down here.');
    yield seconds(3);
    holdPose(pet, 'sit');
    pet.headTiltTimer = 2;
    pet.headTiltAngle = 0.35;
    yield seconds(2.4);
    return;
  }
  const [a, b] = localPoint(o, -0.42, 0.12);
  const [c, d] = localPoint(o, 0.45, -0.12);
  holdPose(pet, 'crouch', Math.atan2(a - pet.pos.x, b - pet.pos.z));
  pet.wiggleTimer = 0.7;
  yield seconds(0.8);
  pet.leap(a, 0.83, b);
  yield untilStill(pet);
  holdPose(pet, 'stand');
  yield seconds(0.4);
  holdPose(pet, 'crouch', Math.atan2(c - a, d - b));
  yield seconds(0.5);
  pet.leap(c, 1.55, d);
  yield untilStill(pet);
  holdPose(pet, 'sit', -0.5, camera3d.position);
  pet.slowBlink();
  say(pet.data.name + ' has claimed the top. Naturally.');
  changeNeed(pet, 'joy', 6);
  yield seconds(4);
  holdPose(pet, 'groom');
  yield seconds(3);
  holdPose(pet, 'loaf', -0.7);
  yield seconds(14);
  pet.leap(a, 0.83, b);
  yield untilStill(pet);
  pet.leap(fx - 0.3, 0, fz);
  yield untilStill(pet);
}
