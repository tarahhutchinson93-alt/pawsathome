import { sound } from '../audio/sound-effects.js';
import { REWARDS } from '../config/rewards.js';
import { clamp, randomBetween } from '../core/helpers.js';
import { chance, seconds } from '../core/units.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d } from '../engine/renderer.js';
import { earnCoins } from '../game/coins.js';
import { changeNeed, say } from '../game/session.js';
import { isStillUsing } from './smart-furniture.js';
import { climbOff, climbOn, setStatus } from '../pets/behavior/furniture-use.js';
import { careOf } from '../pets/care/special-needs.js';
import { holdPose } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';

export function* useBalanceBoard(pet, it) {
  yield* climbOn(pet, it, 0, 0, 0.27);
  const b = it.o.userData.bd;
  const y = it.o.rotation.y + Math.PI / 2;
  const k = (pet.data.bal = (pet.data.bal || 0) + 1);
  const c = careOf(pet.data);
  setStatus(pet, 'keeping their balance');
  holdPose(pet, 'stand', y, null);
  let a = b.rotation.z;
  let v = 0;
  const T = Math.min(10, 4.5 + k * 0.7);
  for (let t = 0; t < T; t += clock.frameSeconds) {
    v +=
      (-a * 7 - v * 1.4 + (Math.sin(clock.now * 2.1) * 2.2) / (1 + k * 0.12) + randomBetween(1.4, -1.4)) *
      clock.frameSeconds;
    a = clamp(a + v * clock.frameSeconds, -0.17, 0.17);
    b.rotation.z = a;
    pet.sway = a * 0.5;
    pet.pos.y = 0.27;
    if (chance(clock.frameSeconds * 0.9)) {
      sound.tone(150, 120, 0.06, 'triangle', 0.05);
    }
    yield seconds(0);
  }
  pet.sway = 0;
  holdPose(pet, 'sit', it.o.rotation.y, camera3d.position);
  b.rotation.z = 0;
  pet.delight = 1;
  emitParticles('star', pet.headPos(), 4);
  changeNeed(pet, 'joy', 9);
  if (isStillUsing(pet)) {
    say(
      c.wob || c.gone
        ? 'Look at that! ' + pet.data.name + ' held it ' + Math.round(T) + ' whole seconds.'
        : pet.data.name + ' balanced for ' + Math.round(T) + ' seconds. Practice adds more.',
    );
    earnCoins(REWARDS.bal.coins, 'bal', REWARDS.bal.cooldownSeconds);
  }
  yield seconds(1.4);
  yield* climbOff(pet);
  b.rotation.z = 0.14;
}
