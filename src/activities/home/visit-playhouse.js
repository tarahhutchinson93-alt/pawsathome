import { activityProps } from './base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { holdPose, localPoint, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* visitPlayhouse(pet) {
  const o = activityProps.house;
  const [a, b] = localPoint(o, 0, 1.35);
  const [c, d] = localPoint(o, 0, 0.42);
  pet.free = true;
  walkTo(pet, a, b, !pet.model.cat);
  yield untilStill(pet);
  holdPose(pet, 'sniff', o.rotation.y + Math.PI);
  yield seconds(1);
  pet.hid = true;
  emitParticles('star', vec3(a, 0.5, b), 2);
  sound.pop();
  yield seconds(0.7);
  pet.pos.set(c, 0.02, d);
  pet.yaw = pet.wantYaw = o.rotation.y;
  holdPose(pet, pet.model.cat ? 'loaf' : 'lie', null, camera3d.position);
  pet.hid = false;
  pet.delight = 0.8;
  say('Peekaboo! ' + pet.data.name + ' is keeping watch from the little house.');
  changeNeed(pet, 'joy', 6);
  yield seconds(9);
  if (pet.model.cat) {
    pet.slowBlink();
  } else {
    sound.voice(pet);
  }
  yield seconds(3);
  pet.leap(a, 0, b);
  yield untilStill(pet);
}
