import { sound } from '../../audio/sound-effects.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { freeCell } from '../../house/pathfinding.js';
import { angleTo, setStatus } from '../behavior/furniture-use.js';
import { directionTo } from './meetings.js';
import { midpoint } from './together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* sneakAttack(a, b) {
  const c = a.model.cat ? a : b.model.cat ? b : a;
  const t = c === a ? b : a;
  const k = [Math.sin(t.yaw), Math.cos(t.yaw)];
  const q = freeCell(t.pos.x - k[0] * 1.7, t.pos.z - k[1] * 1.7);
  holdPose(t, t.model.cat ? 'groom' : 'sit', null, null);
  walkTo(c, q[0], q[1], false, 'crouch');
  yield untilStill(c);
  setStatus(c, 'plotting something');
  holdPose(c, 'crouch', angleTo(c, t.pos), t.headPos());
  yield seconds(1);
  c.wiggleTimer = 1.3;
  yield seconds(1.35);
  const e = directionTo(c, t);
  c.hop(0.42);
  c.nudge(t.pos.x - e[0] * 0.8, t.pos.z - e[1] * 0.8, 0.45);
  yield seconds(0.4);
  holdPose(t, 'stand');
  t.hop(0.38);
  t.open(0.3);
  sound.voice(t);
  t.wantYaw = angleTo(t, c.pos);
  emitParticles('star', midpoint(a, b), 5);
  yield seconds(0.7);
  const r = freeCell(c.pos.x - e[0] * 1.9, c.pos.z - e[1] * 1.9);
  walkTo(c, r[0], r[1], true);
  const w = chance(0.6);
  if (w) {
    yield seconds(0.25);
    walkTo(t, r[0] + e[0] * 1.1, r[1] + e[1] * 1.1, true);
  }
  yield untilStill(a, b);
  holdPose(c, c.model.cat ? 'groom' : 'bow');
  holdPose(t, t.model.cat ? 'sit' : 'bow');
  yield seconds(1.6);
  return c.data.name + ' pounced on ' + t.data.name + ' from behind. Got you!';
}
