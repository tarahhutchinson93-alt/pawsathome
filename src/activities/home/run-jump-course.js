import { walkAllTheWay } from '../activity-kit.js';
import { coinText, hurdles } from './base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { byId, lerp, perFrameBlend, randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { petsHere } from '../../house/travel.js';
import { roamTo } from '../../pets/movement/personal-space.js';
import { isPetFree } from '../../pets/social/together.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

const START = { x: -3.1, z: 0.75, settle: 0.4 };

export function* runJumpCourse(pet) {
  hurdles.forEach((h) => {
    h.visible = true;
    h.userData.b.position.y = 0.24;
    h.userData.b.rotation.set(0, 0, 0);
    h.userData.f = 0;
  });
  yield* walkAllTheWay(pet, START.x, START.z);
  pet.nudge(START.x, START.z, START.settle);
  yield START.settle;
  pet.free = true;
  holdPose(pet, pet.model.cat ? 'crouch' : 'bow', Math.PI / 2, null);
  pet.wiggleTimer = 0.9;
  say('Get ready… tap Jump! at each fence');
  session.gameButtons = [
    [
      'Jump!',
      () => {
        if (pet.jumpTime > 1) {
          pet.hop(0.5);
          sound.pop();
        }
      },
    ],
  ];
  drawTray();
  byId('tray').querySelector('button').focus();
  yield seconds(1.5);
  for (const q of petsHere()) {
    if (q !== pet && isPetFree(q) && Math.abs(q.pos.z - 0.75) < 0.9) {
      roamTo(q, randomBetween(3, -3), -1.2, false);
    }
  }
  let clear = 0;
  let i = 0;
  let x0 = pet.pos.x;
  pet.pose = 'stand';
  while (pet.pos.x < 2.9) {
    x0 += 0.66 * clock.frameSeconds;
    if (pet.pos.x < x0) {
      pet.pos.x = x0;
    }
    pet.activity = 'do';
    pet.pose = 'stand';
    pet.fast = true;
    pet.forcedSpeed = 1.75;
    pet.wantYaw = Math.PI / 2;
    pet.pos.z = lerp(pet.pos.z, 0.75, perFrameBlend(0.1));
    const h = hurdles[i];
    if (h && pet.pos.x > h.position.x) {
      const a = pet.jumpTime < 1 ? Math.sin(pet.jumpTime * Math.PI) * pet.jumpHeight : 0;
      if (a > 0.12) {
        clear++;
        emitParticles('star', vec3(h.position.x, 0.7, 0.75), 3);
        sound.coin();
      } else {
        h.userData.f = 1;
        sound.tone(200, 90, 0.15, 'square', 0.15);
      }
      i++;
    }
    for (const h of hurdles) {
      if (h.userData.f) {
        const b = h.userData.b;
        b.position.y = Math.max(0.03, b.position.y - 0.9 * clock.frameSeconds);
        b.rotation.y += b.position.y > 0.04 ? 1.5 * clock.frameSeconds : 0;
      }
    }
    yield seconds(0);
  }
  pet.forcedSpeed = 0;
  session.gameButtons = null;
  drawTray();
  holdPose(pet, pet.model.cat ? 'groom' : 'sit', 0, camera3d.position);
  pet.delight = 0.8;
  changeNeed(pet, 'joy', 4 + clear * 2);
  if (clear) {
    earnCoins(clear, 'cr');
  }
  if (clear === 3) {
    sound.yay();
  }
  say(
    clear === 3
      ? 'A clear round! ' + coinText(3) + ' for ' + pet.data.name + '.'
      : clear +
          ' of 3 cleared. ' +
          (pet.model.cat ? pet.data.name + ' says the fences were in the wrong place.' : 'Another go?'),
  );
  yield seconds(2.5);
}
