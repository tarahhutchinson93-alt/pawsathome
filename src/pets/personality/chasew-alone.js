import { sound } from '../../audio/sound-effects.js';
import { clamp } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { visitor } from '../../creatures/visitors.js';
import { changeNeed } from '../../game/session.js';
import { walkableBounds } from '../../house/pathfinding.js';
import { angleTo, chatter, setStatus } from '../behavior/furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* chasewAlone(pet) {
  setStatus(
    pet,
    visitor.k === 'fly'
      ? 'chasing a butterfly'
      : visitor.k === 'bird'
        ? 'stalking a bird'
        : 'chasing a squirrel',
  );
  if (pet.model.cat) {
    holdPose(pet, 'crouch', angleTo(pet, visitor.o.position), visitor.o.position);
    pet.wiggleTimer = 1;
    yield seconds(1.1);
  }
  const b = walkableBounds();
  for (let t = 0; t < 7 && visitor.on; t += clock.frameSeconds) {
    const w = visitor.o.position;
    const d = Math.hypot(w.x - pet.pos.x, w.z - pet.pos.z);
    pet.activity = 'do';
    pet.pose = 'stand';
    pet.look = w;
    pet.fast = true;
    pet.wantYaw = angleTo(pet, w);
    pet.forcedSpeed = clamp((d - 0.5) * 2.4, 0, pet.model.cat ? 2.3 : 2.7);
    if (d < 0.8 && pet.jumpTime > 1.4) {
      pet.hop(pet.model.cat ? 0.4 : 0.26);
      pet.open(0.2);
      visitor.flee = 1;
    }
    if (w.x < b.x0 - 0.3 || w.x > b.x1 + 0.3 || w.z < b.z0 - 0.2) {
      break;
    }
    yield seconds(0);
  }
  pet.forcedSpeed = 0;
  holdPose(pet, 'sit', angleTo(pet, visitor.o.position), visitor.o.position);
  if (pet.model.cat) {
    chatter(pet);
  } else {
    pet.open();
    sound.voice(pet);
  }
  changeNeed(pet, 'joy', 9);
  changeNeed(pet, 'energy', -4);
  yield seconds(2.2);
}
