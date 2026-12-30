import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { seconds } from '../../core/units.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { pumpkinModel } from '../../seasons/seasons.js';
import { clock } from '../../state/clock.js';

export function* rollPumpkin(pet) {
  pumpkinModel.position.set(-1.3, 0, 0.7);
  pumpkinModel.rotation.set(0, 0, 0);
  walkTo(pet, -2.3, 0.7);
  yield untilStill(pet);
  pet.wantYaw = Math.PI / 2;
  if (pet.model.cat) {
    holdPose(pet, 'sniff', Math.PI / 2);
    yield seconds(1.2);
    pet.free = true;
    pet.leap(-1.3, 0.36, 0.7);
    yield () => !pet.leapArc;
    holdPose(pet, 'loaf', 0.2, camera3d.position);
    say(pet.data.name + ' has claimed the pumpkin as a throne.');
    yield seconds(3.6);
    pet.slowBlink();
    yield seconds(1.6);
    pet.leap(-0.3, 0, 1.3);
    yield () => !pet.leapArc;
    pet.free = false;
    changeNeed(pet, 'joy', 8);
    yield seconds(0.6);
    return;
  }
  holdPose(pet, 'snoop', Math.PI / 2);
  yield seconds(1);
  setStatus(pet, 'pushing a pumpkin');
  let x = -1.3;
  for (let i = 0; i < 4; i++) {
    walkTo(pet, x - 0.72, 0.7, true, 'sniff');
    yield untilStill(pet);
    holdPose(pet, 'sniff', Math.PI / 2);
    yield seconds(0.25);
    sound.tone(150, 90, 0.12, 'triangle', 0.15);
    let v = 1.6;
    for (; v > 0.05; v *= 0.94 ** (clock.frameSeconds * 30)) {
      x += v * clock.frameSeconds;
      pumpkinModel.position.x = x;
      pumpkinModel.rotation.y += v * 2.5 * clock.frameSeconds;
      pumpkinModel.rotation.z = Math.sin(x * 7) * 0.09;
      yield seconds(0);
    }
  }
  holdPose(pet, 'bow', Math.PI / 2);
  sound.voice(pet);
  pet.delight = 0.8;
  changeNeed(pet, 'joy', 10);
  earnCoins(REWARDS.rollPumpkin.coins, 'pump', REWARDS.rollPumpkin.cooldownSeconds);
  say('Goal! Nobody knows the rules but ' + pet.data.name + ' won.');
  yield seconds(2.2);
}
