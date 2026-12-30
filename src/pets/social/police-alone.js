import { sound } from '../../audio/sound-effects.js';
import { randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { freeCell } from '../../house/pathfinding.js';
import { angleTo, setStatus } from '../behavior/furniture-use.js';
import { midpoint } from './together.js';
import { holdPose, scripts, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* policeAlone(pet) {
  const s = scripts.find((s) => s.key === 'pal' && s.ps.length > 1 && !s.ps.includes(pet));
  if (!s) {
    return;
  }
  const m = () => midpoint(s.ps[0], s.ps[1], 0.4);
  const c = m();
  const k = Math.hypot(pet.pos.x - c.x, pet.pos.z - c.z) || 1;
  const q = freeCell(c.x + ((pet.pos.x - c.x) / k) * 1.35, c.z + ((pet.pos.z - c.z) / k) * 1.35);
  setStatus(pet, 'being the fun police');
  walkTo(pet, q[0], q[1], true);
  yield untilStill(pet);
  for (let i = 0; i < 4; i++) {
    const c = m();
    holdPose(pet, i % 2 ? 'bow' : 'stand', angleTo(pet, c), c);
    pet.open(0.3);
    pet.hop(0.08);
    if (i % 2 === 0) {
      sound.voice(pet);
    }
    yield randomBetween(0.9, 0.5);
  }
  holdPose(pet, 'sit', angleTo(pet, m()));
  pet.headTiltTimer = 1.2;
  pet.headTiltAngle = 0.3;
  yield seconds(1.8);
}
