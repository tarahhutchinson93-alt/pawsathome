import { sound } from '../../audio/sound-effects.js';
import { clamp, randomBetween } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { camera3d } from '../../engine/renderer.js';
import { say } from '../../game/session.js';
import { freeCell, walkableBounds } from '../../house/pathfinding.js';
import { clearYaw } from '../behavior/decisions.js';
import { setStatus } from '../behavior/furniture-use.js';
import { angleToCamera } from './persona-habits.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { session } from '../../state/session.js';

export function* guardAlone(pet) {
  const b = walkableBounds();
  const g = pet.gx || [chance(0.5) ? b.x0 + 0.2 : b.x1 - 0.2, randomBetween(1, -0.5)];
  pet.gx = null;
  const q = freeCell(clamp(g[0], b.x0 + 0.2, b.x1 - 0.2), clamp(g[1], b.z0, b.z1));
  setStatus(pet, 'on guard');
  walkTo(pet, q[0], q[1], true);
  yield untilStill(pet);
  holdPose(pet, 'stand', clearYaw(pet, Math.atan2(g[0], 0.4)), null);
  for (let i = 0; i < 3; i++) {
    if (!pet.model.cat) {
      pet.open(0.25);
      sound.voice(pet);
      pet.hop(0.05);
    } else {
      pet.open(0.1);
      pet.wiggleTimer = 0.3;
    }
    yield seconds(0.9);
  }
  holdPose(pet, 'sniff');
  yield seconds(1.2);
  holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
  pet.delight = 0.5;
  if (pet === session.selectedPet) {
    say('All clear, says ' + pet.data.name + '.');
  }
  yield seconds(2);
}
