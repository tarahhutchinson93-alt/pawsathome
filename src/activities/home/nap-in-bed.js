import { activityProps } from './base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed, say } from '../../game/session.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* napInBed(pet) {
  const o = activityProps.bed;
  pet.free = true;
  walkTo(pet, o.position.x + 0.75, o.position.z + 0.1);
  yield untilStill(pet);
  pet.leap(o.position.x - 0.1, 0.1, o.position.z - 0.24);
  yield untilStill(pet);
  holdPose(pet, 'stand');
  pet.spinT = 1;
  yield seconds(1.2);
  pet.spinT = 1;
  yield seconds(1.2);
  holdPose(pet, pet.model.cat ? 'knead' : 'lie', 0.4);
  if (pet.model.cat) {
    sound.purr();
  }
  yield seconds(2);
  holdPose(pet, 'sleep');
  say('Two turns, then straight to sleep. Goodnight, ' + pet.data.name + '.');
  for (let i = 0; i < 9; i++) {
    emitParticles('z', pet.headPos().add(vec3(0.1, 0.15, 0)), 1, {
      z: 0.2,
    });
    changeNeed(pet, 'joy', 1);
    yield seconds(1.5);
  }
  holdPose(pet, 'stretch');
  yield seconds(1.6);
}
