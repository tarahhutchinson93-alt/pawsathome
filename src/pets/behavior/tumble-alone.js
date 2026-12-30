import { sound } from '../../audio/sound-effects.js';
import { randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { setStatus } from './furniture-use.js';
import { freeSpot } from '../movement/personal-space.js';
import { angleToCamera, isPetHere } from '../personality/persona-habits.js';
import { holdPose, walkTo } from '../../scripting/script-runner.js';

export function* tumbleAlone(pet) {
  const q = freeSpot(pet, randomBetween(2.6, -2.6), randomBetween(1.6, -0.8));
  setStatus(pet, 'learning to run');
  walkTo(pet, q[0], q[1], true);
  yield () => pet.activity !== 'walk' || Math.hypot(pet.pos.x - q[0], pet.pos.z - q[1]) < 0.8;
  pet.hop(0.12);
  holdPose(pet, 'bow');
  pet.v = 0.5;
  yield seconds(0.25);
  holdPose(pet, 'lie');
  pet.sideRollAngle = 1.5;
  sound.pop();
  emitParticles('star', pet.headPos(), 3);
  yield seconds(1.1);
  pet.sideRollAngle = 0;
  yield seconds(0.8);
  holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
  pet.headTiltTimer = 1.4;
  pet.headTiltAngle = 0.35;
  if (isPetHere(pet)) {
    say(pet.data.name + ' tripped over their own paws, and is fine.');
  }
  changeNeed(pet, 'joy', 4);
  yield seconds(1.8);
}
