import { sound } from '../../audio/sound-effects.js';
import { chancePerFrame, clamp, randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { midpoint } from './together.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* chaseEachOther(a, b) {
  let lead = a;
  let run = b;
  let t = 0;
  holdPose(b, b.model.cat ? 'crouch' : 'bow');
  b.wantYaw = Math.atan2(a.pos.x - b.pos.x, a.pos.z - b.pos.z);
  b.wiggleTimer = 0.7;
  yield seconds(0.8);
  sound.voice(b);
  for (let i = 0; i < 2; i++) {
    t = 0;
    while (t < 3.6) {
      t += clock.frameSeconds;
      for (const [pet, isLeading] of [
        [lead, true],
        [run, false],
      ]) {
        const g = Math.atan2((pet.pos.z - 0.65) / 0.95, pet.pos.x / 1.9) + 0.55;
        const x = Math.cos(g) * 1.9;
        const z = 0.65 + Math.sin(g) * 0.95;
        pet.activity = 'do';
        pet.pose = 'stand';
        pet.fast = true;
        pet.wantYaw = Math.atan2(x - pet.pos.x, z - pet.pos.z);
        const d = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z);
        pet.forcedSpeed = isLeading ? 2.5 : clamp(2.3 + (d - 1.1) * 0.6, 1.6, 2.9);
        pet.look = null;
        if (pet.model.cat && pet.jumpTime > 2 && chancePerFrame(0.006)) {
          pet.hop(0.3);
        }
      }
      yield seconds(0);
    }
    [lead, run] = [run, lead];
    emitParticles('star', midpoint(a, b), 4);
    sound.pop();
  }
  for (const pet of [a, b]) {
    pet.forcedSpeed = 0;
    holdPose(pet, pet.model.cat ? 'groom' : 'lie', randomBetween(0.4, -0.4));
    pet.delight = 0.5;
  }
  yield seconds(2);
  return 'Round and round they went! Everyone’s puffed out.';
}
