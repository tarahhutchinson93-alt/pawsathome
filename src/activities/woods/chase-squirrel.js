import { sound } from '../../audio/sound-effects.js';
import { pick, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { OUTINGS } from '../../outings/destinations.js';
import { chatter, setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* chaseSquirrel(p) {
  if (!OUTINGS.woods.crit[0]) {
    return;
  }
  const c = pick(OUTINGS.woods.crit);
  const d = freeCell(c.x + (c.x > 0 ? -1.2 : 1.2), c.z + 1.3);
  walkTo(p, d[0], d[1], false, 'crouch');
  yield untilStill(p);
  holdPose(p, 'crouch', Math.atan2(c.x - p.pos.x, c.z - p.pos.z), c.o.position);
  setStatus(p, 'stalking a squirrel');
  yield seconds(1.1);
  p.wiggleTimer = 1.1;
  yield seconds(1.1);
  c.t = 6;
  const q = freeCell(c.x > 0 ? 3.4 : -4.9, -1.7);
  walkTo(p, q[0], q[1], true);
  yield untilStill(p);
  holdPose(
    p,
    'reach',
    Math.atan2((c.x > 0 ? 4.2 : -6.2) - p.pos.x, -3 - p.pos.z),
    vec3(c.x > 0 ? 4.2 : -6.2, 2.6, -3),
  );
  if (p.model.cat) {
    chatter(p);
  } else {
    p.open();
    sound.voice(p);
  }
  yield seconds(1.6);
  holdPose(p, 'sit');
  say('So close! The squirrel is laughing from the tree.');
  changeNeed(p, 'joy', 8);
  yield seconds(2.4);
}
