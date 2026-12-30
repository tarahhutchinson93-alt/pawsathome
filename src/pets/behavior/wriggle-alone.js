import { sound } from '../../audio/sound-effects.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed } from '../../game/session.js';
import { setStatus } from './furniture-use.js';
import { sprawl } from './resting.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { season } from '../../state/season.js';
import { session } from '../../state/session.js';

export function* wriggleAlone(pet) {
  const q = sprawl(pet, 1.2, 0.7);
  walkTo(pet, q[0], q[1]);
  yield untilStill(pet);
  setStatus(pet, 'having a good wriggle');
  holdPose(pet, 'sniff');
  yield seconds(0.7);
  holdPose(pet, 'bow');
  yield seconds(0.5);
  holdPose(pet, 'lie');
  yield seconds(0.55);
  pet.sideRollAngle = pet.model.cat ? 2.5 : 3.0;
  yield seconds(0.9);
  for (let i = 0; i < 9; i++) {
    pet.wriggleUntil = clock.now + 0.7;
    pet.delight = 1;
    pet.wiggleTimer = 0.6;
    if (session.place === 'yard' && i % 2) {
      emitParticles(
        season.isWinter ? 'snow' : session.outingKey === 'beach' ? 'dirt' : 'leaf',
        vec3(pet.pos.x, 0.12, pet.pos.z),
        1,
        {
          z: 0.08,
          g: 2.5,
        },
      );
    }
    if (i === 4 && !pet.model.cat) {
      pet.open(0.3);
      sound.voice(pet);
    }
    yield seconds(0.5);
  }
  pet.sideRollAngle = 1.45;
  yield seconds(1.3);
  pet.sideRollAngle = 0;
  yield seconds(1.1);
  holdPose(pet, 'stand');
  yield seconds(0.4);
  pet.shake2 = 0.8;
  changeNeed(pet, 'joy', 8);
  yield seconds(1);
}
