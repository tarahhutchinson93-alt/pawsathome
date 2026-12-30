import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { OUTINGS } from '../../outings/destinations.js';
import { angleTo, climbOff, setStatus } from '../../pets/behavior/furniture-use.js';
import { seniorAmount } from '../../pets/growth/life-stages.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* climbRocks(pet) {
  const O = OUTINGS.hike;
  const s = O.st;
  walkTo(pet, 1.55, -1.05, true);
  yield untilStill(pet);
  pet.free = true;
  pet.off0 = [1.55, -1.05];
  setStatus(pet, 'climbing');
  for (const [x, z, y] of s) {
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
    yield pet.model.cat ? 0.3 : 0.5 + seniorAmount(pet.data) * 0.8;
    pet.leap(x, y, z);
    yield () => !pet.leapArc;
    emitParticles('dirt', vec3(x, y + 0.05, z), 2, {
      z: 0.05,
    });
    yield seconds(0.15);
  }
  holdPose(pet, 'sit', 0.2, vec3(0, 2, 9));
  setStatus(pet, 'at the top of the world');
  pet.wag = 1;
  yield seconds(1.4);
  pet.wantYaw = Math.PI * 0.95;
  yield seconds(1.6);
  pet.wantYaw = 0;
  pet.look = camera3d.position;
  sound.voice(pet);
  pet.delight = 1;
  changeNeed(pet, 'joy', 14);
  changeNeed(pet, 'energy', -6);
  earnCoins(REWARDS.climbRocks.coins, 'climb', REWARDS.climbRocks.cooldownSeconds);
  say(
    seniorAmount(pet.data) > 0.3
      ? pet.data.name + ' took it slowly, and still got the best view.'
      : pet.data.name + ' made it to the lookout. What a view!',
  );
  yield seconds(3);
  for (const [x, z, y] of [s[1], s[0]]) {
    pet.leap(x, y, z);
    yield () => !pet.leapArc;
    yield seconds(0.15);
  }
  yield* climbOff(pet);
}
