import { sound } from '../../audio/sound-effects.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { midpoint } from './together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* danceTogether(a, b) {
  walkTo(a, -0.62, 0.8);
  walkTo(b, 0.62, 0.8);
  yield untilStill(a, b);
  holdPose(a, 'stand', 0.2, camera3d.position);
  holdPose(b, 'stand', -0.2, camera3d.position);
  yield seconds(0.5);
  const mv = ['spin', 'hop', 'beg', 'hop', 'bow', 'spin', 'beg', 'hop'];
  for (const [i, m] of mv.entries()) {
    for (const pet of [a, b]) {
      pet.pose = m === 'beg' || m === 'bow' ? m : 'stand';
      pet.wiggleTimer = 0.45;
      if (m === 'spin') {
        pet.spinT = 1;
      }
      if (m === 'hop') {
        pet.hop(0.24);
      }
      pet.delight = 0.6;
      if (i % 2 === (pet === a ? 0 : 1)) {
        emitParticles('note', pet.headPos().add(vec3(0, 0.2, 0)), 1);
      }
    }
    const n = [392, 494, 587, 494, 440, 523, 659, 784][i];
    sound.tone(n, n, 0.2, 'triangle', 0.18);
    sound.tone(n / 2, n / 2, 0.3, 'sine', 0.12, 0.2);
    yield seconds(0.62);
  }
  for (const p of [a, b]) {
    holdPose(p, 'sit');
  }
  emitParticles('star', midpoint(a, b), 6);
  yield seconds(1.4);
  return 'Bravo! What a pair.';
}
