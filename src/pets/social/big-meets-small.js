import { sound } from '../../audio/sound-effects.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { freeCell } from '../../house/pathfinding.js';
import { angleTo, setStatus } from '../behavior/furniture-use.js';
import { stageOf } from '../growth/life-stages.js';
import { hasPersonality } from '../personality/personas.js';
import { directionTo } from './meetings.js';
import { midpoint, noseReach } from './together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* bigMeetsSmall(petA, petB) {
  holdPose(petB, 'stand', null, petA.headPos());
  holdPose(petA, 'lie', angleTo(petA, petB.pos), petB.headPos());
  setStatus(petA, 'getting down to ' + petB.data.name + '’s level');
  yield seconds(1.4);
  const k = directionTo(petA, petB);
  const q = freeCell(
    petA.pos.x + k[0] * (noseReach(petA) + noseReach(petB) + 0.05),
    petA.pos.z + k[1] * (noseReach(petA) + noseReach(petB) + 0.05),
  );
  walkTo(petB, q[0], q[1]);
  yield untilStill(petB);
  holdPose(petB, 'reach', angleTo(petB, petA.pos), petA.headPos());
  yield seconds(0.9);
  if (hasPersonality(petB, 'brave', 'playful', 'mischief') || stageOf(petB.data) === 0) {
    holdPose(petB, 'bow');
    petB.wiggleTimer = 0.6;
    petB.open(0.3);
    sound.voice(petB);
    yield seconds(0.8);
    holdPose(petB, 'five');
    yield seconds(0.4);
    petA.sideRollAngle = petA.model.cat ? 1.5 : 2.8;
    petA.delight = 0.9;
    yield seconds(2.2);
    petB.hop(0.25);
    petB.delight = 1;
    yield seconds(0.6);
    petA.sideRollAngle = 0;
    yield seconds(1.1);
    return 'Tiny ' + petB.data.name + ' won that fight. ' + petA.data.name + ' let it happen.';
  }
  holdPose(petB, 'boop');
  emitParticles('heart', midpoint(petA, petB, 0.4), 3);
  petA.slowBlink();
  yield seconds(1.4);
  return petA.data.name + ' made themselves small for ' + petB.data.name + '.';
}
