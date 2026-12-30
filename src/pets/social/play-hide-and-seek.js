import { activityProps } from '../../activities/home/base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { say } from '../../game/session.js';
import { midpoint } from './together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* playHideAndSeek(petA, petB) {
  const o = activityProps.box;
  o.visible = true;
  walkTo(petA, -1.7, 0.9);
  walkTo(petB, 0.25, 0.85, true);
  yield untilStill(petA, petB);
  holdPose(petA, 'sit', -Math.PI / 2, null);
  petA.delight = 1;
  petB.free = true;
  petB.leap(o.position.x - 0.1, 0.03, o.position.z);
  yield () => !petB.leapArc;
  petB.wantYaw = o.rotation.y + 1.15;
  holdPose(petB, 'sleep', null, null);
  say(petA.data.name + ' is counting. No peeking!');
  for (let i = 0; i < 3; i++) {
    petA.delight = 1;
    yield seconds(0.7);
  }
  walkTo(petA, -0.9, 1.5, false, 'sniff');
  yield untilStill(petA);
  holdPose(petA, 'sniff');
  yield seconds(0.7);
  walkTo(petA, -0.4, -0.2, false, 'sniff');
  yield untilStill(petA);
  emitParticles('q', petA.headPos(), 1, {
    z: 0.28,
  });
  petA.headTiltTimer = 1;
  petA.headTiltAngle = 0.35;
  holdPose(petA, 'sit');
  yield seconds(1.1);
  walkTo(petA, 0.05, 0.75, true);
  yield untilStill(petA);
  holdPose(petA, 'sniff', Math.atan2(o.position.x - petA.pos.x, o.position.z - petA.pos.z));
  yield seconds(0.8);
  holdPose(petB, 'sit', null, petA.headPos());
  petB.delight = 1;
  petB.hop(0.12);
  sound.voice(petA);
  emitParticles('star', petB.headPos(), 6);
  emitParticles('heart', midpoint(petA, petB), 3);
  yield seconds(1.8);
  return 'Found you! ' + petB.data.name + ' was in the box all along.';
}
