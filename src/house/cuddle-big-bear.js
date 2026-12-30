import { sound } from '../audio/sound-effects.js';
import { chance, seconds } from '../core/units.js';
import { emitParticles } from '../engine/particles.js';
import { changeNeed, say } from '../game/session.js';
import { isStillUsing, pokeItem, screenMaterial } from './smart-furniture.js';
import { angleTo, setStatus } from '../pets/behavior/furniture-use.js';
import { settleDown } from '../pets/behavior/resting.js';
import { hasPersonality } from '../pets/personality/personas.js';
import { holdPose, localPoint } from '../scripting/script-runner.js';

export function* cuddleBigBear(pet, it) {
  const s = chance(0.5) ? -1 : 1;
  yield screenMaterial(pet, it, s * (it.F.w / 2 - 0.1), it.F.d / 2 + 0.3);
  setStatus(pet, 'cuddling the big bear');
  if (pet.model.cat) {
    holdPose(pet, 'knead', angleTo(pet, it.o.position));
    sound.purr();
    for (let i = 0; i < 3; i++) {
      pokeItem(it, 0.15);
      yield seconds(0.7);
    }
  } else {
    holdPose(pet, 'sniff', angleTo(pet, it.o.position));
    yield seconds(0.9);
    holdPose(pet, 'boop');
    pokeItem(it, 0.4);
    yield seconds(0.7);
  }
  pet.nudge(...localPoint(it.o, s * 0.36, it.F.d / 2 + 0.12), 0.6);
  yield seconds(0.6);
  yield* settleDown(pet);
  pet.wantYaw = it.o.rotation.y - s * 0.5;
  holdPose(pet, 'chin');
  pet.slowBlink();
  emitParticles('heart', pet.headPos(), 2);
  if (isStillUsing(pet)) {
    say(
      hasPersonality(pet, 'fearful')
        ? pet.data.name + ' feels braver with a big friend.'
        : 'The bear is a very good listener.',
    );
  }
  if (hasPersonality(pet, 'fearful')) {
    pet.fear = 0;
    pet.data.tru = Math.min(100, pet.data.tru + 1);
  }
  for (let i = 0; i < 4; i++) {
    changeNeed(pet, 'joy', 3);
    changeNeed(pet, 'energy', 3);
    yield seconds(2);
  }
}
