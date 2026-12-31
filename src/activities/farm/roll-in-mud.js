import { sound } from '../../audio/sound-effects.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { animalSpeak } from '../../creatures/animal-behavior.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed, say } from '../../game/session.js';
import { OUTINGS, wetShake } from '../../outings/destinations.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { hasPersonality } from '../../pets/personality/personas.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* rollInMud(pet) {
  const g = OUTINGS.farm.crit.find((q) => q.k === 'pig');
  if (!g) return;
  const cl = (pet.model.cat && pet.data.breed !== 'van') || hasPersonality(pet, 'proud');
  walkTo(pet, cl ? -2.35 : -3.1, cl ? 0.9 : 0.75, true);
  yield untilStill(pet);
  animalSpeak('pig', g, 3);
  if (cl) {
    holdPose(pet, 'sit', angleTo(pet, g.o.position), g.o.position);
    setStatus(pet, 'judging a pig');
    yield seconds(2.4);
    holdPose(pet, 'groom');
    say(pet.data.name + ' would never. ' + pet.data.name + ' is clean just thinking about it.');
    yield seconds(3);
    changeNeed(pet, 'clean', 4);
    return;
  }
  g.own = 1;
  try {
    setStatus(pet, 'rolling in the mud');
    holdPose(pet, 'bow', angleTo(pet, g.o.position));
    pet.wiggleTimer = 1;
    yield seconds(0.7);
    walkTo(pet, -3.65, 0.45, true);
    yield untilStill(pet);
    holdPose(pet, 'lie');
    yield seconds(0.8);
    pet.sideRollAngle = 2.75;
    pet.wriggleUntil = clock.now + 4;
    for (let i = 0; i < 9; i++) {
      emitParticles(
        'dirtB',
        vec3(pet.pos.x + randomBetween(0.5, -0.5), 0.15, pet.pos.z + randomBetween(0.3, -0.3)),
        2,
        {
          z: 0.09,
          g: 4,
          vy: 1.3,
        },
      );
      if (i % 2) {
        sound.splash();
      }
      if (i % 3 === 1) {
        animalSpeak('pig', g, 2);
      }
      pet.delight = 1;
      yield seconds(0.45);
    }
    pet.sideRollAngle = 0;
    yield seconds(1);
    pet.data.clean = Math.min(pet.data.clean, 16);
    holdPose(pet, 'stand');
    wetShake(pet);
    changeNeed(pet, 'joy', 18);
    say(pet.data.name + ' and the pig agree: best day ever. Somebody needs a bath.');
    yield seconds(1.8);
  } finally {
    g.own = 0;
  }
}
