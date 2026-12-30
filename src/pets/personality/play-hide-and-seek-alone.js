import { REWARDS } from '../../config/rewards.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell, walkableBounds } from '../../house/pathfinding.js';
import { approach, climbOff, climbOn, setStatus } from '../behavior/furniture-use.js';
import { angleToCamera, isPetHere } from './persona-habits.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { roomState } from '../../state/room-state.js';
import { session } from '../../state/session.js';

export function* playHideAndSeekAlone(pet) {
  const it =
    session.place === 'yard'
      ? null
      : ['tent', 'box', 'bed', 'tower', 'chair', 'sofa']
          .map((k) => roomState.items.find((i) => i.k === k && !i.busy))
          .find(Boolean);
  const b = walkableBounds();
  pet.fear = 1;
  pet.pat = 0;
  setStatus(pet, 'hiding');
  let q;
  if (it && ['tent', 'box', 'bed'].includes(it.k)) {
    it.busy = pet;
    pet.hidI = it;
    yield* climbOn(pet, it, 0, 0, it.F.h);
  } else {
    q = it ? approach(it, [-it.F.w / 2 - 0.42, -0.1]) : freeCell(pet.pos.x > 0 ? b.x1 : b.x0, b.z0);
    walkTo(pet, q[0], q[1], true);
    yield untilStill(pet);
  }
  holdPose(pet, 'crouch', angleToCamera(pet), null);
  if (isPetHere(pet)) {
    say(pet.data.name + ' got a fright and is hiding. Stroke them slowly.');
  }
  for (let t = 0; t < 26; t += 0.5) {
    pet.fear = Math.max(pet.fear, 0.8 - t * 0.02);
    if (chance(0.2)) {
      pet.shake2 = 0.25;
    }
    yield seconds(0.5);
    if (pet.pat > 1.6) {
      pet.fear = 0.1;
      pet.data.tru = Math.min(100, pet.data.tru + 7);
      changeNeed(pet, 'joy', 14);
      emitParticles('heart', pet.headPos(), 4);
      holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
      say(pet.data.name + ' feels safe with you. Trust went up.');
      earnCoins(REWARDS.calmedDown.coins, 'calm', REWARDS.calmedDown.cooldownSeconds);
      yield seconds(1.4);
      break;
    }
  }
  if (it) {
    if (it.busy === pet) {
      it.busy = null;
    }
    yield* climbOff(pet);
  }
}
