import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { OUTINGS } from '../../outings/destinations.js';
import { angleTo, climbOff, setStatus, slumber } from '../../pets/behavior/furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* jumpInHay(pet) {
  const h = OUTINGS.farm.hay;
  walkTo(pet, 3.7, -1.45, true);
  yield untilStill(pet);
  pet.off0 = [3.7, -1.45];
  pet.free = true;
  setStatus(pet, 'climbing the hay');
  for (const [x, z, y] of [h[0], h[2]]) {
    holdPose(
      pet,
      'crouch',
      angleTo(pet, {
        x,
        z,
      }),
      vec3(x, y + 0.2, z),
    );
    pet.wiggleTimer = 0.4;
    yield seconds(0.5);
    pet.leap(x, y, z);
    yield () => !pet.leapArc;
    emitParticles('dirt', vec3(x, y, z), 2, {
      z: 0.05,
    });
    sound.tone(randomBetween(500, 400), 200, 0.08, 'sawtooth', 0.02);
    yield seconds(0.25);
  }
  holdPose(pet, 'sit', 0.1, camera3d.position);
  pet.delight = 0.7;
  yield seconds(1.4);
  if (pet.model.cat || pet.data.energy < 60) {
    yield* slumber(pet, randomBetween(20, 12), 0.3);
  } else {
    sound.voice(pet);
    say('Top of the hay! ' + pet.data.name + ' can see the whole farm.');
    yield seconds(2.6);
  }
  changeNeed(pet, 'joy', 9);
  earnCoins(REWARDS.jumpInHay.coins, 'hay', REWARDS.jumpInHay.cooldownSeconds);
  pet.leap(h[0][0], h[0][2], h[0][1]);
  yield () => !pet.leapArc;
  yield seconds(0.2);
  yield* climbOff(pet);
}
