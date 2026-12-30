import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { chancePerFrame, randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles, particles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { sprinkler } from '../../seasons/seasons.js';
import { clock } from '../../state/clock.js';

export function* runSprinkler(pet) {
  const jets = (t) => {
    const a = t * 2.4;
    for (const s of [0, Math.PI]) {
      if (chancePerFrame(0.8)) {
        emitParticles('drop', vec3(Math.cos(a + s) * 0.2, 0.3, 0.5 + Math.sin(a + s) * 0.2), 1, {
          z: 0.08,
          g: 3.2,
          vy: 2.1,
          sp: 0.6,
        });
        particles[particles.length - 1].v.set(Math.cos(a + s) * 1.7, 2, Math.sin(a + s) * 1.7);
      }
    }
    sprinkler.children[2].rotation.y = -a;
    if (chancePerFrame(0.1)) {
      sound.tone(randomBetween(1300, 1000), 900, 0.04, 'sine', 0.02);
    }
  };
  let t = 0;
  const run = function* (sec) {
    for (let k = 0; k < sec; k += clock.frameSeconds) {
      t += clock.frameSeconds;
      jets(t);
      yield seconds(0);
    }
  };
  if (pet.model.cat) {
    walkTo(pet, 2.7, 0.9);
    yield untilStill(pet);
    holdPose(pet, 'sit', -Math.PI / 2, vec3(0, 0.4, 0.5));
    yield* run(2.2);
    pet.hop(0.24);
    pet.pos.x += 0.02;
    say('One drop landed on ' + pet.data.name + '. One.');
    yield* run(0.6);
    walkTo(pet, 3.7, 1.3, true);
    yield untilStill(pet);
    holdPose(pet, 'groom', -Math.PI / 2);
    changeNeed(pet, 'joy', 4);
    yield* run(2.6);
    return;
  }
  setStatus(pet, 'in the sprinkler');
  walkTo(pet, -2.2, 0.9, true);
  yield untilStill(pet);
  holdPose(pet, 'bow', Math.PI / 2);
  pet.wiggleTimer = 0.8;
  yield* run(1);
  sound.voice(pet);
  for (let i = 0; i < 3; i++) {
    const r = i % 2;
    walkTo(pet, r ? -2 : 2, r ? 1.35 : 1.2, true);
    let n = 0;
    while (pet.activity === 'walk' && (n += clock.frameSeconds * 30) < 150) {
      t += clock.frameSeconds;
      jets(t);
      if (chancePerFrame(0.03)) {
        pet.open(0.2);
      }
      yield seconds(0);
    }
    holdPose(pet, 'bow', r ? Math.PI / 2 : -Math.PI / 2);
    yield* run(0.5);
  }
  holdPose(pet, 'snoop', Math.atan2(-pet.pos.x, 0.5 - pet.pos.z), vec3(0, 0.5, 0.5));
  pet.open(0.8);
  yield* run(1.4);
  pet.shake = 1.1;
  changeNeed(pet, 'joy', 12);
  changeNeed(pet, 'clean', 5);
  changeNeed(pet, 'water', 8);
  earnCoins(REWARDS.runSprinkler.coins, 'sprink', REWARDS.runSprinkler.cooldownSeconds);
  say(pet.data.name + ' tried to eat the water. Partly worked.');
  yield seconds(1.8);
}
