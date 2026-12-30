import { sound } from '../../audio/sound-effects.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { voicePitch } from '../growth/aging.js';
import { hasPersonality } from '../personality/personas.js';
import { approachPolitely } from './meetings.js';
import { midpoint } from './together.js';
import { holdPose } from '../../scripting/script-runner.js';

export function* duetTogether(petA, petB) {
  yield* approachPolitely(petA, petB, 0.4);
  holdPose(petA, 'sit', null, vec3(petA.pos.x, 3, petA.pos.z + 1));
  for (let i = 0; i < 5; i++) {
    const pet = i % 2 ? petB : petA;
    holdPose(pet, 'sit', null, vec3(pet.pos.x, 3, pet.pos.z + 1));
    pet.open(0.6);
    const k = voicePitch(pet);
    if (pet.model.cat) {
      sound.meow(k);
    } else {
      sound.tone(320 * k, 440 * k, 0.6, 'sawtooth', 0.12, 0, [600, 1200, 800]);
    }
    emitParticles('note', pet.headPos().add(vec3(0, 0.2, 0)), 1);
    if (hasPersonality(petB, 'proud', 'sleepy') && i === 1) {
      break;
    }
    yield seconds(0.75);
  }
  if (hasPersonality(petB, 'proud', 'sleepy')) {
    petB.headTiltTimer = 0;
    holdPose(petB, 'chin');
    petB.look = null;
    yield seconds(1);
    petA.open(0.3);
    sound.voice(petA);
    yield seconds(1.2);
    return petA.data.name + ' talked. ' + petB.data.name + ' closed their eyes and hoped.';
  }
  petA.delight = petB.delight = 1;
  emitParticles('heart', midpoint(petA, petB), 3);
  yield seconds(1.2);
  return 'A duet by ' + petA.data.name + ' and ' + petB.data.name + '. The neighbors have opinions.';
}
