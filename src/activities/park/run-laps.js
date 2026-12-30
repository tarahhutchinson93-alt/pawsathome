import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { chancePerFrame, randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { walkableBounds } from '../../house/pathfinding.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* runLaps(pet) {
  holdPose(pet, pet.model.cat ? 'crouch' : 'bow', Math.PI / 2);
  pet.wiggleTimer = 0.8;
  yield seconds(0.9);
  sound.voice(pet);
  say('Look at ' + pet.data.name + ' go!');
  const b = walkableBounds();
  for (let t = 0; t < 9; t += clock.frameSeconds) {
    const a = Math.atan2((pet.pos.z + 0.1) / 1.75, pet.pos.x / (b.x1 * 0.8)) + 0.5;
    const x = Math.cos(a) * b.x1 * 0.8;
    const z = -0.1 + Math.sin(a) * 1.75;
    pet.activity = 'do';
    pet.pose = 'stand';
    pet.fast = true;
    pet.look = null;
    pet.wantYaw = Math.atan2(x - pet.pos.x, z - pet.pos.z);
    pet.forcedSpeed = pet.model.cat ? 2.7 : 3.1;
    if (chancePerFrame(0.004)) {
      pet.hop(0.25);
    }
    yield seconds(0);
  }
  pet.forcedSpeed = 0;
  yield seconds(0.5);
  holdPose(pet, 'lie', randomBetween(0.4, -0.4));
  pet.wag = 1;
  changeNeed(pet, 'joy', 12);
  changeNeed(pet, 'energy', -12);
  earnCoins(REWARDS.runLaps.coins, 'laps', REWARDS.runLaps.cooldownSeconds);
  say(pet.data.name + ' needed that. Time for some water.');
  yield seconds(3);
}
