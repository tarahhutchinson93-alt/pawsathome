import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { chancePerFrame, smoothstep, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { wetShake } from '../../outings/destinations.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* goSwimming(pet) {
  if (pet.model.cat) {
    walkTo(pet, 0.6, -2.1);
    yield untilStill(pet);
    holdPose(pet, 'sit', Math.PI, vec3(0.6, 0, -4));
    yield seconds(1.4);
    holdPose(pet, 'five');
    yield seconds(0.7);
    sound.splash();
    emitParticles('drop', vec3(pet.pos.x, 0.3, pet.pos.z - 0.5), 4, {
      z: 0.08,
      g: 3,
    });
    holdPose(pet, 'stand');
    yield seconds(0.3);
    pet.wantYaw = 0;
    pet.shake2 = 0.6;
    say(pet.data.name + ' touched the sea. Once. That’s plenty.');
    walkTo(pet, 0.4, 0.8, true);
    yield untilStill(pet);
    holdPose(pet, 'groom', 0);
    yield seconds(3);
    return;
  }
  walkTo(pet, 0.3, -2.05, true);
  yield untilStill(pet);
  holdPose(pet, 'bow', Math.PI);
  pet.wiggleTimer = 0.7;
  yield seconds(0.9);
  pet.free = true;
  setStatus(pet, 'swimming');
  say(pet.data.name + ' is in!');
  pet.mill = 1;
  const z0 = pet.pos.z;
  const x0 = pet.pos.x;
  for (let t = 0; t < 11; t += clock.frameSeconds) {
    const k = smoothstep(0, 1.6, t) * (1 - smoothstep(9.4, 11, t));
    const a = t * 0.85;
    const x = x0 + Math.sin(a) * 1.9 * k;
    const z = z0 - 2.9 * k - Math.cos(a * 0.8) * 0.45 * k;
    const dx = x - pet.pos.x;
    const dz = z - pet.pos.z;
    pet.activity = 'do';
    pet.pose = 'stand';
    pet.pos.set(x, -0.27 * pet.root.scale.x * smoothstep(0.25, 0.8, k) * (0.95 + 0.05 * Math.sin(t * 5)), z);
    if (Math.hypot(dx, dz) > 0.002) {
      pet.wantYaw = Math.atan2(dx, dz);
    }
    pet.v = 1;
    pet.look = null;
    if (chancePerFrame(0.25 * k)) {
      emitParticles('drop', vec3(x, 0.12, z), 1, {
        z: 0.07,
        g: 3,
        vy: 0.8,
      });
    }
    if (chancePerFrame(0.04)) {
      sound.splash();
    }
    yield seconds(0);
  }
  pet.mill = 0;
  pet.v = 0;
  pet.pos.y = 0;
  pet.free = false;
  holdPose(pet, 'stand', 0);
  yield seconds(0.3);
  wetShake(pet);
  sound.splash();
  say('…and that’s everyone soaked.');
  changeNeed(pet, 'joy', 14);
  changeNeed(pet, 'clean', 12);
  changeNeed(pet, 'energy', -9);
  earnCoins(REWARDS.goSwimming.coins, 'swim', REWARDS.goSwimming.cooldownSeconds);
  yield seconds(1.6);
}
