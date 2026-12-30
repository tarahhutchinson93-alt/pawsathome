import { REWARDS } from '../../config/rewards.js';
import { chancePerFrame, lerp, randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* balanceOnLog(pet) {
  const a = [-4.7, -2.2];
  const b = [-2.05, -2.48];
  const y = 0.55;
  walkTo(pet, a[0] - 0.1, -1.2, true);
  yield untilStill(pet);
  holdPose(pet, pet.model.cat ? 'crouch' : 'snoop', Math.PI);
  yield seconds(0.5);
  pet.free = true;
  pet.leap(a[0], y, a[1]);
  yield () => !pet.leapArc;
  setStatus(pet, 'balancing');
  const yw = Math.atan2(b[0] - a[0], b[1] - a[1]);
  holdPose(pet, 'stand', yw);
  yield seconds(0.6);
  const T = pet.model.cat ? 3.2 : 4.6;
  pet.ride = 0;
  for (let t = 0; t < T; t += clock.frameSeconds) {
    const k = t / T;
    const x = lerp(a[0], b[0], k);
    const z = lerp(a[1], b[1], k);
    pet.activity = 'do';
    pet.pose = 'stand';
    pet.pos.set(x, y, z);
    pet.v = 2.7 / T;
    pet.sway = pet.model.cat ? 0 : Math.sin(t * 5) * 0.09;
    if (!pet.model.cat && chancePerFrame(0.012)) {
      pet.headTiltTimer = 0.5;
      pet.headTiltAngle = randomBetween(0.3, -0.3);
    }
    yield seconds(0);
  }
  pet.v = 0;
  pet.sway = 0;
  pet.leap(-1.5, 0, -1.3);
  yield () => !pet.leapArc;
  pet.free = false;
  holdPose(pet, 'sit', 0, camera3d.position);
  pet.delight = 0.7;
  emitParticles('star', pet.headPos(), 5);
  changeNeed(pet, 'joy', 9);
  earnCoins(REWARDS.balanceOnLog.coins, 'log', REWARDS.balanceOnLog.cooldownSeconds);
  say(
    pet.model.cat
      ? pet.data.name + ' crossed without looking down. Obviously.'
      : 'Wobbly, but ' + pet.data.name + ' made it!',
  );
  yield seconds(2);
}
