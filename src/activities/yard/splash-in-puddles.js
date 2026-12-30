import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { season } from '../../state/season.js';

export function* splashInPuddles(pet) {
  const P0 = [
    [-1.7, 0.9],
    [0.4, 0.5],
    [2.2, 1.1],
  ];
  season.wetness = Math.max(season.wetness, 0.6);
  if (pet.model.cat) {
    walkTo(pet, -1, 0.9);
    yield untilStill(pet);
    holdPose(pet, 'crouch', -Math.PI / 2, vec3(-1.7, 0, 0.9));
    yield seconds(1.2);
    for (let i = 0; i < 3; i++) {
      holdPose(pet, 'five');
      yield seconds(0.25);
      sound.splash();
      emitParticles('drop', vec3(-1.5, 0.08, 0.9), 3, {
        z: 0.06,
        g: 3,
      });
      holdPose(pet, 'sit');
      yield seconds(0.7);
    }
    pet.shake2 = 0.5;
    say(pet.data.name + ' has confirmed it: wet.');
    walkTo(pet, 0.9, 1.5);
    yield untilStill(pet);
    holdPose(pet, 'groom');
    changeNeed(pet, 'joy', 5);
    yield seconds(2.6);
    return;
  }
  setStatus(pet, 'puddle jumping');
  walkTo(pet, -2.9, 1, true);
  yield untilStill(pet);
  holdPose(pet, 'bow', Math.PI / 2);
  pet.wiggleTimer = 0.7;
  yield seconds(0.8);
  for (const [x, z] of P0) {
    const d = Math.hypot(x - pet.pos.x, z - pet.pos.z);
    const k = Math.max(0, d - 0.85) / d;
    walkTo(pet, pet.pos.x + (x - pet.pos.x) * k, pet.pos.z + (z - pet.pos.z) * k, true);
    yield untilStill(pet);
    pet.free = true;
    pet.leap(x, 0, z);
    yield () => !pet.leapArc;
    pet.free = false;
    sound.splash();
    emitParticles('drop', vec3(x, 0.15, z), 14, {
      z: 0.1,
      g: 4,
      vy: 1.9,
      sp: 3.5,
    });
    pet.delight = 0.6;
    holdPose(pet, 'dig');
    for (let i = 0; i < 5; i++) {
      emitParticles(
        'drop',
        vec3(pet.pos.x + Math.sin(pet.yaw) * 0.3, 0.1, pet.pos.z + Math.cos(pet.yaw) * 0.3),
        4,
        {
          z: 0.08,
          g: 4,
          vy: 1.4,
          sp: 2.4,
        },
      );
      if (i % 2 === 0) {
        sound.splash();
      }
      yield seconds(0.24);
    }
    holdPose(pet, 'bow');
    pet.wiggleTimer = 0.5;
    pet.open(0.3);
    yield seconds(0.55);
    holdPose(pet, 'stand');
    yield seconds(0.15);
  }
  pet.free = false;
  holdPose(pet, 'stand');
  pet.shake = 1.1;
  changeNeed(pet, 'joy', 12);
  changeNeed(pet, 'clean', -9);
  earnCoins(REWARDS.splashInPuddles.coins, 'puddle', REWARDS.splashInPuddles.cooldownSeconds);
  say('All four paws, every puddle. Bath later?');
  yield seconds(1.8);
}
