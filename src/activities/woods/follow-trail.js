import { DIG_FINDS, coinText, showBuriedFinds } from '../home/base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { pick, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { writeDiary } from '../../pets/personality/nature.js';
import { savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export function* followTrail(pet) {
  let ok = 0;
  setStatus(pet, 'tracking');
  for (let r = 0; r < 3; r++) {
    const a = (Math.random() * 3) | 0;
    const xs = [-2.7, 0, 2.7];
    walkTo(pet, 0, 1, false, 'sniff');
    yield untilStill(pet);
    holdPose(pet, 'sniff', Math.PI);
    yield seconds(1.1);
    let ch = null;
    for (let i = 0; i < 2; i++) {
      holdPose(pet, 'snoop', Math.PI - (a - 1) * 0.55, vec3(xs[a], 0.3, -2));
      yield seconds(0.55);
      holdPose(pet, 'sniff');
      yield seconds(0.5);
    }
    holdPose(pet, 'snoop', Math.PI, null);
    session.gameButtons = ['Left', 'Middle', 'Right'].map((n, i) => [
      n,
      () => {
        ch = i;
      },
    ]);
    drawTray();
    say('Which way is the smell? Watch where ' + pet.data.name + ' looks.');
    yield () => ch != null;
    if (ch == null) {
      ch = a;
    }
    session.gameButtons = null;
    drawTray();
    walkTo(pet, xs[ch], -1.5, true, null);
    yield untilStill(pet);
    holdPose(pet, 'sniff');
    yield seconds(0.9);
    if (ch === a) {
      ok++;
      emitParticles('star', pet.headPos(), 4);
      sound.coin();
      pet.wag = 1;
      say(r < 2 ? 'Yes! The trail goes on.' : 'Yes! ' + pet.data.name + ' found the end of the trail.');
    } else {
      emitParticles('q', pet.headPos(), 1, {
        z: 0.28,
      });
      pet.headTiltTimer = 1;
      pet.headTiltAngle = 0.3;
      say('Hmm, nothing here. Try again.');
    }
    yield seconds(1.1);
  }
  holdPose(pet, 'dig');
  for (let i = 0; i < 5; i++) {
    emitParticles('dirt', vec3(pet.pos.x, 0.12, pet.pos.z - 0.3), 2, {
      z: 0.1,
      g: 4,
      vy: 1.3,
    });
    yield seconds(0.28);
  }
  const left = DIG_FINDS.map((_, i) => i).filter((i) => !savedGame.finds.includes(i));
  if (ok === 3 && left.length) {
    const i = pick(left);
    savedGame.finds.push(i);
    showBuriedFinds();
    earnCoins(REWARDS.followTrail.coins, 'trail');
    sound.yay();
    say('A treasure at the end of the trail: ' + DIG_FINDS[i][0] + '! It’s on your shelf at home.');
    writeDiary(pet.data.name + ' tracked down ' + DIG_FINDS[i][0] + ' in the woods.');
  } else {
    earnCoins(Math.max(1, ok), 'trail');
    say(ok + ' of 3 right. ' + pet.data.name + ' earned ' + coinText(Math.max(1, ok)) + '.');
  }
  holdPose(pet, 'sit', 0, camera3d.position);
  pet.delight = 0.8;
  changeNeed(pet, 'joy', 6 + ok * 2);
  yield seconds(2.4);
}
