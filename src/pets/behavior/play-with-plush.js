import { TAU, seconds } from '../../core/units.js';
import { changeNeed } from '../../game/session.js';
import { angleTo, mouthAt, setStatus, toyMesh } from './furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* playWithPlush(pet) {
  const o = (pet.toy = toyMesh('plush'));
  setStatus(pet, 'playing with a toy');
  o.position.set(pet.pos.x + Math.sin(pet.yaw) * 0.8, 0.08, pet.pos.z + Math.cos(pet.yaw) * 0.8);
  if (pet.model.cat) {
    for (let n = 0; n < 3; n++) {
      holdPose(pet, 'crouch', angleTo(pet, o.position), o.position);
      pet.wiggleTimer = 0.7;
      yield seconds(0.9);
      pet.hop(0.22);
      pet.v = 1.2;
      yield seconds(0.4);
      pet.v = 0;
      for (let t = 0; t < 0.5; t += clock.frameSeconds) {
        o.position.y = 0.08 + Math.sin(t * TAU) * 0.45;
        o.rotation.x += 6 * clock.frameSeconds;
        yield seconds(0);
      }
      o.position.y = 0.08;
      yield seconds(0.3);
    }
    holdPose(pet, 'lie', angleTo(pet, o.position));
    yield seconds(0.5);
    pet.sideRollAngle = 1.35;
    for (let t = 0; t < 2.4; t += clock.frameSeconds) {
      o.position.copy(mouthAt(pet));
      pet.wiggleTimer = 0.1;
      yield seconds(0);
    }
    pet.sideRollAngle = 0;
    yield seconds(0.7);
    o.position.y = 0.08;
  } else {
    holdPose(pet, 'sniff', angleTo(pet, o.position));
    yield seconds(0.7);
    holdPose(pet, 'snoop');
    for (let n = 0; n < 3; n++) {
      for (let t = 0; t < 1.1; t += clock.frameSeconds) {
        pet.headTiltTimer = 0;
        pet.sway = 0;
        pet.headShake = Math.sin(clock.now * 26) * 0.5;
        o.position.copy(mouthAt(pet));
        o.rotation.z = pet.headShake * 1.5;
        yield seconds(0);
      }
      pet.headShake = 0;
      for (let t = 0; t < 0.6; t += clock.frameSeconds) {
        o.position.copy(mouthAt(pet));
        yield seconds(0);
      }
    }
    holdPose(pet, 'bow');
    for (let t = 0; t < 0.7; t += clock.frameSeconds) {
      o.position.y = Math.max(0.08, 0.5 - t * t * 3);
      yield seconds(0);
    }
  }
  changeNeed(pet, 'joy', 7);
}
