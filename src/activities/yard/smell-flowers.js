import { sound } from '../../audio/sound-effects.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* smellFlowers(pet) {
  walkTo(pet, -1.2, -1.9, false, pet.model.cat ? null : 'sniff');
  yield untilStill(pet);
  holdPose(pet, 'snoop', Math.PI);
  yield seconds(0.8);
  holdPose(pet, 'sniff');
  for (let i = 0; i < 3; i++) {
    emitParticles('petal', pet.headPos(), 2, {
      z: 0.09,
      vy: 0.3,
    });
    yield seconds(0.6);
  }
  holdPose(pet, 'snoop');
  pet.headTiltTimer = 0.6;
  pet.headTiltAngle = 0.25;
  yield seconds(0.6);
  pet.open(0.5);
  pet.hop(0.1);
  emitParticles('petal', pet.headPos(), 9, {
    z: 0.09,
    sp: 2.4,
    vy: 0.9,
    g: 0.6,
  });
  sound.tone(900, 300, 0.12, 'square', 0.07);
  pet.shake2 = 0.5;
  say('Achoo! ' + pet.data.name + ' got a nose full of pollen.');
  yield seconds(1.2);
  walkTo(pet, 0.6, -1.7);
  yield untilStill(pet);
  holdPose(pet, pet.model.cat ? 'lie' : 'sit', 0, camera3d.position);
  pet.delight = 0.7;
  changeNeed(pet, 'joy', 8);
  say(pet.data.name + ' picked a favorite flower. It’s the yellow one.');
  yield seconds(2.2);
}
