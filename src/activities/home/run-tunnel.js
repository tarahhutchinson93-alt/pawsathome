import { activityProps } from './base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { walkDirectly } from '../../pets/movement/personal-space.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* runTunnel(pet) {
  activityProps.tunnel.visible = true;
  walkTo(pet, -1.95, 0.7, true);
  yield untilStill(pet);
  holdPose(pet, pet.model.cat ? 'crouch' : 'sniff', Math.PI / 2);
  yield seconds(0.8);
  pet.free = true;
  const go = (x) => {
    pet.look = null;
    walkDirectly.call(
      pet,
      x,
      0.7,
      false,
      (other) => {
        other.activity = 'do';
        other.pose = 'crouch';
        other.t = 99;
      },
      'crouch',
    );
  };
  if (pet.model.cat) {
    go(0.55);
    yield untilStill(pet);
    holdPose(pet, 'loaf', Math.PI / 2, null);
    say(pet.data.name + ' has decided to live in here now.');
    yield seconds(3.5);
    pet.slowBlink();
    yield seconds(2.5);
  }
  go(1.9);
  yield untilStill(pet);
  if (!pet.model.cat) {
    holdPose(pet, 'stand', -0.2, camera3d.position);
    pet.hop(0.3);
    pet.delight = 1;
    sound.voice(pet);
    say('Out the other end! ' + pet.data.name + ' wants to go again.');
    yield seconds(0.9);
    walkTo(pet, 1.9, 0.72);
    yield untilStill(pet);
    pet.wantYaw = -Math.PI / 2;
    yield seconds(0.5);
    go(-1.95);
    yield untilStill(pet);
  }
  holdPose(pet, 'sit', 0.2, camera3d.position);
  emitParticles('star', pet.headPos(), 4);
  changeNeed(pet, 'joy', 8);
  yield seconds(1.4);
}
