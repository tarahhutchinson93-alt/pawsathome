import { sound } from '../../audio/sound-effects.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { meetFaceToFace, midpoint } from './together.js';
import { holdPose, walkTo } from '../../scripting/script-runner.js';

export function* sayHello(petA, petB) {
  yield* meetFaceToFace(petA, petB, 0.03);
  for (const p of [petA, petB]) {
    holdPose(p, p.model.cat ? 'boop' : 'sniff');
  }
  yield seconds(0.9);
  emitParticles('heart', midpoint(petA, petB), 3);
  if (petA.model.cat || petB.model.cat) {
    sound.trill();
  } else {
    sound.voice(petB);
  }
  yield seconds(0.8);
  const c = petA.model.cat ? petA : petB.model.cat ? petB : null;
  if (c) {
    const o = c === petA ? petB : petA;
    holdPose(o, 'sit');
    c.delight = 0.6;
    const k = Math.sign(o.pos.x - c.pos.x) || 1;
    walkTo(c, o.pos.x + k * 0.55, o.pos.z + 0.36, false);
    yield () => c.activity !== 'walk';
    o.headTiltTimer = 1.5;
    o.headTiltAngle = 0.25;
    o.delight = 0.7;
    emitParticles('heart', o.headPos(), 2);
    sound.purr();
    c.wantYaw = 0;
    holdPose(c, 'sit', 0);
    yield seconds(1.4);
    return c.data.name + ' rubbed right up against ' + o.data.name + '.';
  }
  for (const pet of [petA, petB]) {
    holdPose(pet, 'bow');
    pet.delight = 0.7;
  }
  sound.voice(petA);
  yield seconds(1.5);
  return petA.data.name + ' and ' + petB.data.name + ' sniffed hello. Tails up!';
}
