import { isSnowPile, leafPileModel, snowPile } from './paw-painting.js';
import { sound } from '../../audio/sound-effects.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { props } from '../../state/props.js';

export function* divePile(pet) {
  props.leafPile = isSnowPile() ? snowPile : leafPileModel;
  props.leafPile.visible = true;
  props.leafPile.scale.setScalar(1);
  walkTo(pet, -1.6, 0.6, true);
  yield untilStill(pet);
  holdPose(pet, 'crouch', Math.PI / 2);
  pet.wiggleTimer = 1;
  yield seconds(1.1);
  pet.fast = true;
  while (pet.pos.x < 0.3) {
    pet.activity = 'do';
    pet.pose = 'stand';
    pet.forcedSpeed = 2.4;
    pet.wantYaw = Math.PI / 2;
    yield seconds(0);
  }
  pet.forcedSpeed = 0;
  pet.free = true;
  pet.leap(1.25, 0.12, 0.6);
  yield () => !pet.leapArc;
  for (let i = 0; i < 3; i++) {
    emitParticles(isSnowPile() ? 'snow' : 'leaf', vec3(1.3, 0.4, 0.7), 12, {
      z: 0.13,
      g: 2.6,
      vy: 1.9,
      sp: 4,
    });
  }
  props.leafPile.scale.set(1.35, 0.55, 1.35);
  sound.tone(260, 90, 0.2, 'triangle', 0.2);
  holdPose(pet, 'lie', 0.5, camera3d.position);
  pet.delight = 1;
  changeNeed(pet, 'joy', 10);
  say(
    isSnowPile()
      ? pet.data.name + ' vanished into the snow pile!'
      : pet.data.name + ' dived into the leaves!',
  );
  yield seconds(2.4);
  if (pet.model.cat) {
    holdPose(pet, 'groom');
    yield seconds(2);
  } else {
    pet.wiggleTimer = 1.2;
    emitParticles(isSnowPile() ? 'snow' : 'leaf', vec3(1.3, 0.4, 0.7), 8, {
      z: 0.12,
      g: 2.6,
      vy: 1.4,
      sp: 4,
    });
    sound.voice(pet);
    yield seconds(1.6);
  }
  pet.leap(0.3, 0, 1.2);
  yield () => !pet.leapArc;
  pet.shake = 0.8;
  yield seconds(1);
}
