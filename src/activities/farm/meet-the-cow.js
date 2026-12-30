import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { animalSpeak } from '../../creatures/animal-behavior.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { OUTINGS } from '../../outings/destinations.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { hasPersonality } from '../../pets/personality/personas.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* meetTheCow(pet) {
  const c = OUTINGS.farm.crit.find((q) => q.k === 'cow');
  const big = pet.root.scale.x * pet.model.H > 0.6;
  walkTo(pet, -0.1, -2.2, false, pet.model.cat ? null : 'sniff');
  yield untilStill(pet);
  c.lk = clock.now + 12;
  holdPose(pet, 'snoop', angleTo(pet, c.o.position), vec3(-0.1, 1, -4));
  setStatus(pet, 'meeting the cow');
  yield seconds(1.3);
  if (hasPersonality(pet, 'fearful') && pet.data.tru < 92) {
    pet.fear = 0.7;
    holdPose(pet, 'crouch', Math.PI);
    say('That is a very large dog…');
    yield seconds(1.6);
  }
  animalSpeak('cow', c);
  if (!big) {
    pet.hop(0.14);
  }
  yield seconds(1.4);
  pet.headTiltTimer = 1.2;
  pet.headTiltAngle = 0.4;
  yield seconds(1.2);
  holdPose(pet, 'beg', Math.PI, vec3(-0.1, 1.1, -3.9));
  yield seconds(1);
  emitParticles('heart', vec3(-0.1, 1, -3), 4);
  pet.shake2 = 0.3;
  changeNeed(pet, 'joy', 11);
  changeNeed(pet, 'clean', -4);
  pet.fear = 0;
  say('One enormous slobbery lick. ' + pet.data.name + ' is changed forever.');
  yield seconds(1.6);
  holdPose(pet, pet.model.cat ? 'groom' : 'sit', 0, camera3d.position);
  yield seconds(2.4);
}
