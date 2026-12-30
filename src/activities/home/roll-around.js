import { isSnowPile } from './paw-painting.js';
import { sound } from '../../audio/sound-effects.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { sprawl } from '../../pets/behavior/resting.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';

export function* rollAround(pet) {
  if (isSnowPile() && pet.model.cat) {
    holdPose(pet, 'stand');
    say(pet.data.name + ' puts one paw in the snow…');
    yield seconds(1.2);
    for (let i = 0; i < 4; i++) {
      holdPose(pet, i % 2 ? 'stand' : 'shake');
      emitParticles('snow', pet.headPos().add(vec3(0, -0.4, 0.1)), 3, {
        z: 0.08,
        g: 3,
      });
      yield seconds(0.6);
    }
    holdPose(pet, 'sit', 0, camera3d.position);
    sound.voice(pet);
    say('…and shakes it off. Cold! ' + pet.data.name + ' would like that noted.');
    yield seconds(3);
    return;
  }
  {
    const q = sprawl(pet, 1.2, 0.7);
    walkTo(pet, q[0], q[1]);
    yield untilStill(pet);
  }
  holdPose(pet, 'sniff');
  yield seconds(0.7);
  holdPose(pet, 'bow');
  yield seconds(0.55);
  holdPose(pet, 'lie');
  yield seconds(0.55);
  pet.sideRollAngle = pet.model.cat ? 2.4 : 3;
  pet.delight = 1;
  yield seconds(0.8);
  for (let i = 0; i < 9; i++) {
    pet.wriggleUntil = clock.now + 0.7;
    pet.wiggleTimer = 0.6;
    pet.delight = 1;
    emitParticles(
      isSnowPile() ? 'snow' : session.outingKey === 'beach' ? 'dirt' : 'leaf',
      vec3(pet.pos.x, 0.12, pet.pos.z),
      2,
      {
        z: 0.1,
        g: 2.5,
        sp: 2.2,
      },
    );
    if (i % 4 === 0) {
      sound.tone(220, 140, 0.1, 'triangle', 0.1);
    }
    yield seconds(0.46);
  }
  pet.sideRollAngle = 1.45;
  yield seconds(1.2);
  changeNeed(pet, 'joy', 9);
  changeNeed(pet, 'clean', -4);
  pet.sideRollAngle = 0;
  yield seconds(1.1);
  holdPose(pet, 'stand');
  yield seconds(0.4);
  pet.shake = 0.8;
  yield seconds(1.1);
  say(
    session.outingKey === 'beach'
      ? pet.data.name + ' is now mostly sand.'
      : isSnowPile()
        ? 'Best snow ever. ' + pet.data.name + ' is covered in it.'
        : 'A proper roll in the grass. Bliss.',
  );
}
