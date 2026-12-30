import { sound } from '../../audio/sound-effects.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { setStatus } from '../behavior/furniture-use.js';
import { angleToCamera, spotInFront } from './persona-habits.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* cuddleAlone(pet) {
  pet.pat = 0;
  const q = spotInFront(pet);
  walkTo(pet, q[0], q[1], !pet.model.cat);
  yield untilStill(pet);
  setStatus(pet, 'wants a cuddle');
  holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
  if (pet.model.cat) {
    sound.trill();
  } else {
    sound.voice(pet);
  }
  emitParticles('heart', pet.headPos(), 1);
  for (let t = 0; t < 9; t += 0.5) {
    yield seconds(0.5);
    if (t === 3 || t === 6) {
      holdPose(pet, 'five', angleToCamera(pet), camera3d.position);
      yield seconds(0.7);
      holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    }
    if (pet.pat > 1) {
      pet.delight = 1;
      changeNeed(pet, 'joy', 10);
      emitParticles('heart', pet.headPos(), 5);
      say('That’s all ' + pet.data.name + ' wanted.');
      yield seconds(2);
      return;
    }
  }
  pet.yawn();
  holdPose(pet, 'lie', angleToCamera(pet));
  yield seconds(3);
}
