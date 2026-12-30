import { REWARDS } from '../../config/rewards.js';
import { clamp, randomBetween, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { walkableBounds } from '../../house/pathfinding.js';
import { clearYaw } from '../behavior/decisions.js';
import { setStatus } from '../behavior/furniture-use.js';
import { leaveMess, pointBehind, recordPottyBreak } from './potty.js';
import { freeSpot } from '../movement/personal-space.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { season } from '../../state/season.js';
import { session } from '../../state/session.js';

export function* takePottyBreak(pet) {
  const b = walkableBounds();
  setStatus(pet, 'finding the right spot');
  for (let i = 0; i < 2; i++) {
    const q = freeSpot(
      pet,
      clamp(pet.pos.x + randomBetween(1.6, -1.6), b.x0, b.x1),
      clamp(randomBetween(b.z0 + 1.2, b.z0), b.z0, b.z1),
    );
    walkTo(pet, q[0], q[1], false, 'sniff');
    yield untilStill(pet);
    holdPose(pet, 'sniff');
    yield seconds(0.8);
  }
  pet.wantYaw = pet.yaw + 2.4;
  yield seconds(0.7);
  pet.wantYaw = pet.yaw + 2.2;
  yield seconds(0.7);
  const k = recordPottyBreak(pet);
  holdPose(pet, 'squat', clearYaw(pet, pet.yaw), null);
  setStatus(pet, 'busy');
  yield k === 'poo' ? 3 : 2.2;
  leaveMess(k, ...pointBehind(pet));
  pet.data.potty = 100;
  pet.data.house = Math.min(10, (pet.data.house || 0) + 1);
  yield seconds(0.4);
  holdPose(pet, 'stand');
  if (!pet.model.cat) {
    holdPose(pet, 'dig');
    for (let i = 0; i < 4; i++) {
      emitParticles(
        season.isWinter ? 'snow' : 'leaf',
        vec3(...((q) => [q[0], 0.1, q[1]])(pointBehind(pet, 0.5))),
        1,
        {
          z: 0.08,
          g: 3,
          vy: 1,
        },
      );
      yield seconds(0.2);
    }
  }
  holdPose(pet, 'stand');
  pet.delight = 0.8;
  changeNeed(pet, 'joy', 5);
  if (pet === session.selectedPet) {
    say(
      'Good ' +
        (pet.model.cat ? 'cat' : 'dog') +
        ', ' +
        pet.data.name +
        '!' +
        (k === 'poo' ? ' Tap it to scoop it up.' : ''),
    );
    earnCoins(REWARDS.dugUpPlant.coins, 'pot', REWARDS.dugUpPlant.cooldownSeconds);
  }
  yield seconds(1);
  if (chance(0.5)) {
    pet.hop(0.12);
  }
}
