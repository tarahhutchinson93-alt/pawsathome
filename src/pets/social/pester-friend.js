import { sound } from '../../audio/sound-effects.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { freeCell } from '../../house/pathfinding.js';
import { angleTo, setStatus } from '../behavior/furniture-use.js';
import { stageOf } from '../growth/life-stages.js';
import { freeSpot } from '../movement/personal-space.js';
import { hasPersonality } from '../personality/personas.js';
import { pointBeside } from './chemistry.js';
import { midpoint } from './together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* pesterFriend(petA, petB) {
  setStatus(petB, hasPersonality(petB, 'sleepy') ? 'trying to nap' : 'having some peace');
  holdPose(petB, hasPersonality(petB, 'proud') ? 'loaf' : 'lie', null, null);
  for (let i = 0; i < 3; i++) {
    const q = freeCell(petB.pos.x + (i % 2 ? -1 : 1) * 0.85, petB.pos.z + 0.35);
    walkTo(petA, q[0], q[1], true);
    yield untilStill(petA);
    holdPose(petA, 'bow', angleTo(petA, petB.pos), petB.headPos());
    petA.wiggleTimer = 0.8;
    petA.open(0.3);
    sound.voice(petA);
    yield seconds(0.8);
    holdPose(petA, 'five');
    yield seconds(0.4);
    if (i === 0) {
      petB.look = petA.headPos();
    }
  }
  if (stageOf(petB.data) === 3 || hasPersonality(petB, 'gentle')) {
    holdPose(petB, 'five', angleTo(petB, petA.pos), petA.headPos());
    yield seconds(0.8);
    holdPose(petB, 'lie');
    holdPose(petA, 'sit', null, petB.headPos());
    yield seconds(0.8);
    const q = pointBeside(petA, petB, 1);
    walkTo(petA, q[0], q[1]);
    yield untilStill(petA);
    holdPose(petA, 'lie', petB.yaw);
    yield seconds(1);
    holdPose(petA, 'sleep');
    emitParticles('heart', midpoint(petA, petB, 0.5), 3);
    yield seconds(2.5);
    return petB.data.name + ' put one paw on ' + petA.data.name + '. Somehow, that worked.';
  }
  if (hasPersonality(petB, 'proud')) {
    holdPose(petB, petB.model.cat ? 'arch' : 'stand', angleTo(petB, petA.pos), petA.headPos());
    petB.open(0.4);
    sound.tone(petB.model.cat ? 700 : 170, petB.model.cat ? 480 : 110, 0.35, 'sawtooth', 0.05);
    yield seconds(0.8);
    holdPose(petB, 'five');
    yield seconds(0.3);
    sound.pop();
    petA.hop(0.15);
    holdPose(petA, 'crouch');
    yield seconds(1);
    const f = freeSpot(petB, petB.pos.x > 0 ? -2.4 : 2.4, -0.4);
    walkTo(petB, f[0], f[1]);
    yield untilStill(petB);
    holdPose(petB, 'sit', null, null);
    holdPose(petA, 'sit', angleTo(petA, petB.pos), petB.headPos());
    petA.headTiltTimer = 1.4;
    petA.headTiltAngle = 0.3;
    yield seconds(1.4);
    return petB.data.name + ' has moved to a different seat. ' + petA.data.name + ' doesn’t get it.';
  }
  holdPose(petB, 'lie', petB.yaw + 2.4);
  yield seconds(0.8);
  petB.sideRollAngle = 1.45;
  yield seconds(1.6);
  holdPose(petA, 'lie', angleTo(petA, petB.pos), petB.headPos());
  yield seconds(1.6);
  petB.sideRollAngle = 0;
  yield seconds(0.5);
  return petB.data.name + ' rolled over and pretended ' + petA.data.name + ' wasn’t there.';
}
