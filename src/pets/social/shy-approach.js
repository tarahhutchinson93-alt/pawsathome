import { sound } from '../../audio/sound-effects.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { freeCell } from '../../house/pathfinding.js';
import { angleTo, setStatus } from '../behavior/furniture-use.js';
import { hasPersonality } from '../personality/personas.js';
import { chemistry } from './chemistry.js';
import { approachPolitely } from './meetings.js';
import { midpoint } from './together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* shyApproach(petA, petB) {
  holdPose(petB, hasPersonality(petB, 'playful', 'mischief') ? 'bow' : 'sit', null, petA.headPos());
  setStatus(petA, 'plucking up courage');
  for (const g of [1.5, 1.1]) {
    const q = freeCell(
      petB.pos.x +
        ((petA.pos.x - petB.pos.x) / (Math.hypot(petA.pos.x - petB.pos.x, petA.pos.z - petB.pos.z) || 1)) * g,
      petB.pos.z +
        ((petA.pos.z - petB.pos.z) / (Math.hypot(petA.pos.x - petB.pos.x, petA.pos.z - petB.pos.z) || 1)) * g,
    );
    walkTo(petA, q[0], q[1], false, 'crouch');
    yield untilStill(petA);
    holdPose(petA, 'crouch', angleTo(petA, petB.pos), petB.headPos());
    yield seconds(1);
  }
  if (chemistry(petA, petB) < 0) {
    petB.hop(0.2);
    petB.open(0.3);
    sound.voice(petB);
    petA.fear = 0.9;
    const r = freeCell(petA.pos.x * 1.6 + (petA.pos.x > 0 ? 0.6 : -0.6), petA.pos.z - 0.6);
    walkTo(petA, r[0], r[1], true);
    yield untilStill(petA);
    holdPose(petA, 'crouch', angleTo(petA, petB.pos), petB.headPos());
    yield seconds(1.6);
    return 'Too fast! ' + petA.data.name + ' needs ' + petB.data.name + ' to slow down a bit.';
  }
  holdPose(petB, 'lie', null, petA.headPos());
  petB.slowBlink();
  yield seconds(1.2);
  yield* approachPolitely(petA, petB, 0.04);
  holdPose(petA, petA.model.cat ? 'boop' : 'sniff');
  yield seconds(1);
  petA.fear = 0.05;
  petA.delight = 0.8;
  petA.wag = 0.8;
  emitParticles('heart', midpoint(petA, petB, 0.5), 4);
  yield seconds(1.3);
  return petB.data.name + ' lay down to look small, and ' + petA.data.name + ' came all the way over.';
}
