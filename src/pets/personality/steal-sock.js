import { REWARDS } from '../../config/rewards.js';
import { randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { walkableBounds } from '../../house/pathfinding.js';
import { mouthAt, setStatus, toyMesh } from '../behavior/furniture-use.js';
import { angleToCamera, isPetHere } from './persona-habits.js';
import { holdPose, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* stealSock(pet) {
  const o = (pet.toy = toyMesh('sock'));
  setStatus(pet, 'stealing a sock');
  pet.pat = 0;
  const c = () => {
    o.position.copy(mouthAt(pet));
    o.rotation.set(0, pet.yaw, Math.sin(clock.now * 9) * 0.3);
  };
  const b = walkableBounds();
  if (isPetHere(pet)) {
    say(pet.data.name + ' has your sock! Tap them to get it back.');
  }
  for (let n = 0; n < 4; n++) {
    walkTo(pet, randomBetween(b.x1, b.x0), randomBetween(b.z1, b.z0), true);
    while (pet.activity === 'walk') {
      c();
      if (pet.pat > 0.12) {
        break;
      }
      yield seconds(0);
    }
    if (pet.pat > 0.12) {
      break;
    }
    holdPose(pet, pet.model.cat ? 'crouch' : 'bow', angleToCamera(pet), camera3d.position);
    pet.wiggleTimer = 0.9;
    for (let t = 0; t < 1.1; t += clock.frameSeconds) {
      c();
      if (pet.pat > 0.12) {
        break;
      }
      yield seconds(0);
    }
  }
  const got = pet.pat > 0.12;
  holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
  if (got) {
    pet.toy.userData.bye = 1;
    pet.toy = null;
    earnCoins(REWARDS.sockReturned.coins, 'sock', REWARDS.sockReturned.cooldownSeconds);
    pet.headTiltTimer = 1.2;
    pet.headTiltAngle = 0.3;
    changeNeed(pet, 'joy', 10);
    say('Got it! ' + pet.data.name + ' had the best time.');
  } else {
    changeNeed(pet, 'joy', 12);
  }
  yield seconds(1.8);
}
